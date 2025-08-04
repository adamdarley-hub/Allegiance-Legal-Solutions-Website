import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const WEBHOOKS_FILE = path.join(DATA_DIR, 'webhooks.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty webhooks file if it doesn't exist
if (!fs.existsSync(WEBHOOKS_FILE)) {
  fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify([]));
}

interface WebhookConfig {
  id: string;
  name: string;
  description?: string;
  url: string;
  secret: string;
  events: string[];
  isEnabled: boolean;
  retryAttempts: number;
  timeout: number;
  lastTriggered?: string;
  lastStatus?: 'success' | 'failed' | 'pending';
  successCount: number;
  failureCount: number;
  headers?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

// Generate a secure webhook secret
const generateSecret = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export const getLocalWebhooks = (req: Request, res: Response) => {
  try {
    const webhooks = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, 'utf8'));
    res.json({ success: true, webhooks });
  } catch (error) {
    console.error('Error reading webhooks:', error);
    res.json({ success: true, webhooks: [] });
  }
};

export const createLocalWebhook = (req: Request, res: Response) => {
  try {
    const webhooks = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, 'utf8'));
    const secret = generateSecret();
    
    const newWebhook: WebhookConfig = {
      id: `webhook_${Date.now()}`,
      ...req.body,
      secret,
      successCount: 0,
      failureCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    webhooks.push(newWebhook);
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(webhooks, null, 2));
    
    res.json({ success: true, webhook: newWebhook });
  } catch (error) {
    console.error('Error creating webhook:', error);
    res.status(500).json({ success: false, error: 'Failed to create webhook' });
  }
};

export const toggleWebhook = (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;
    const { isEnabled } = req.body;
    const webhooks = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, 'utf8'));
    const index = webhooks.findIndex((w: WebhookConfig) => w.id === webhookId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Webhook not found' });
    }
    
    webhooks[index].isEnabled = isEnabled;
    webhooks[index].updatedAt = new Date().toISOString();
    
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(webhooks, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error toggling webhook:', error);
    res.status(500).json({ success: false, error: 'Failed to toggle webhook' });
  }
};

export const testWebhook = (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;
    const webhooks = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, 'utf8'));
    const index = webhooks.findIndex((w: WebhookConfig) => w.id === webhookId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Webhook not found' });
    }
    
    // Simulate webhook test
    webhooks[index].lastTriggered = new Date().toISOString();
    webhooks[index].lastStatus = 'success';
    webhooks[index].successCount += 1;
    webhooks[index].updatedAt = new Date().toISOString();
    
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(webhooks, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error testing webhook:', error);
    res.status(500).json({ success: false, error: 'Failed to test webhook' });
  }
};

export const deleteLocalWebhook = (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;
    const webhooks = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, 'utf8'));
    const filteredWebhooks = webhooks.filter((w: WebhookConfig) => w.id !== webhookId);
    
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(filteredWebhooks, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting webhook:', error);
    res.status(500).json({ success: false, error: 'Failed to delete webhook' });
  }
};
