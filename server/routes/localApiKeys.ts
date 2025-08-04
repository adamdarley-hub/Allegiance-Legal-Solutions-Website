import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const API_KEYS_FILE = path.join(DATA_DIR, 'apiKeys.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty API keys file if it doesn't exist
if (!fs.existsSync(API_KEYS_FILE)) {
  fs.writeFileSync(API_KEYS_FILE, JSON.stringify([]));
}

interface ApiKey {
  id: string;
  title: string;
  description?: string;
  keyPreview: string;
  fullKey?: string;
  permissions: string[];
  isActive: boolean;
  expiresAt?: string;
  lastUsedAt?: string;
  lastUserAgent?: string;
  usageCount: number;
  rateLimit?: number;
  ipWhitelist?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

// Generate a secure API key
const generateApiKey = (): string => {
  return 'sk_' + crypto.randomBytes(32).toString('hex');
};

export const getLocalApiKeys = (req: Request, res: Response) => {
  try {
    const apiKeys = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
    res.json({ success: true, apiKeys });
  } catch (error) {
    console.error('Error reading API keys:', error);
    res.json({ success: true, apiKeys: [] });
  }
};

export const createLocalApiKey = (req: Request, res: Response) => {
  try {
    const apiKeys = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
    const fullKey = generateApiKey();
    const keyPreview = fullKey.substring(0, 12) + '...';
    
    const newApiKey: ApiKey = {
      id: `apikey_${Date.now()}`,
      ...req.body,
      keyPreview,
      fullKey,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    apiKeys.push(newApiKey);
    fs.writeFileSync(API_KEYS_FILE, JSON.stringify(apiKeys, null, 2));
    
    res.json({ success: true, apiKey: newApiKey });
  } catch (error) {
    console.error('Error creating API key:', error);
    res.status(500).json({ success: false, error: 'Failed to create API key' });
  }
};

export const toggleApiKey = (req: Request, res: Response) => {
  try {
    const { keyId } = req.params;
    const { isEnabled } = req.body;
    const apiKeys = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
    const index = apiKeys.findIndex((k: ApiKey) => k.id === keyId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'API key not found' });
    }
    
    apiKeys[index].isActive = isEnabled;
    apiKeys[index].updatedAt = new Date().toISOString();
    
    fs.writeFileSync(API_KEYS_FILE, JSON.stringify(apiKeys, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error toggling API key:', error);
    res.status(500).json({ success: false, error: 'Failed to toggle API key' });
  }
};

export const deleteLocalApiKey = (req: Request, res: Response) => {
  try {
    const { keyId } = req.params;
    const apiKeys = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
    const filteredKeys = apiKeys.filter((k: ApiKey) => k.id !== keyId);
    
    fs.writeFileSync(API_KEYS_FILE, JSON.stringify(filteredKeys, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting API key:', error);
    res.status(500).json({ success: false, error: 'Failed to delete API key' });
  }
};
