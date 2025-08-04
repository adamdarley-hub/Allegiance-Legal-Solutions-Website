import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const TEMPLATES_FILE = path.join(DATA_DIR, 'templates.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty templates file if it doesn't exist
if (!fs.existsSync(TEMPLATES_FILE)) {
  fs.writeFileSync(TEMPLATES_FILE, JSON.stringify([]));
}

interface Template {
  id: string;
  name: string;
  label?: string;
  description?: string;
  type: 'note' | 'email' | 'document' | 'sms' | 'letter';
  category: string;
  content: string;
  variables: string[];
  jobTypes: string[];
  isActive: boolean;
  isDefault: boolean;
  clientVisible: boolean;
  clientEmailSharing: boolean;
  serverVisible: boolean;
  serverEmailSharing: boolean;
  usageCount: number;
  lastUsed?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export const getLocalTemplates = (req: Request, res: Response) => {
  try {
    const templates = JSON.parse(fs.readFileSync(TEMPLATES_FILE, 'utf8'));
    res.json({ success: true, templates });
  } catch (error) {
    console.error('Error reading templates:', error);
    res.json({ success: true, templates: [] });
  }
};

export const createLocalTemplate = (req: Request, res: Response) => {
  try {
    const templates = JSON.parse(fs.readFileSync(TEMPLATES_FILE, 'utf8'));
    const newTemplate: Template = {
      id: `template_${Date.now()}`,
      ...req.body,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    templates.push(newTemplate);
    fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(templates, null, 2));
    
    res.json({ success: true, template: newTemplate });
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({ success: false, error: 'Failed to create template' });
  }
};

export const updateLocalTemplate = (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const templates = JSON.parse(fs.readFileSync(TEMPLATES_FILE, 'utf8'));
    const index = templates.findIndex((t: Template) => t.id === templateId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }
    
    templates[index] = {
      ...templates[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    
    fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(templates, null, 2));
    res.json({ success: true, template: templates[index] });
  } catch (error) {
    console.error('Error updating template:', error);
    res.status(500).json({ success: false, error: 'Failed to update template' });
  }
};

export const deleteLocalTemplate = (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const templates = JSON.parse(fs.readFileSync(TEMPLATES_FILE, 'utf8'));
    const filteredTemplates = templates.filter((t: Template) => t.id !== templateId);
    
    fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(filteredTemplates, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting template:', error);
    res.status(500).json({ success: false, error: 'Failed to delete template' });
  }
};
