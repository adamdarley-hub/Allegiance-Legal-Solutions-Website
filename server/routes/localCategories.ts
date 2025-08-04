import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize with default categories if file doesn't exist
if (!fs.existsSync(CATEGORIES_FILE)) {
  const defaultCategories = [
    {
      id: 'service-process',
      name: 'Service Process',
      description: 'Process serving and legal document delivery',
      color: '#3b82f6',
      emoji: '⚖️',
      isActive: true,
      type: 'template'
    },
    {
      id: 'court-filing',
      name: 'Court Filing',
      description: 'Court filing and administrative services',
      color: '#059669',
      emoji: '📄',
      isActive: true,
      type: 'template'
    },
    {
      id: 'client-communication',
      name: 'Client Communication',
      description: 'Client-facing communications and updates',
      color: '#dc2626',
      emoji: '📮',
      isActive: true,
      type: 'template'
    },
    {
      id: 'service-fees',
      name: 'Service Fees',
      description: 'Standard service charges and fees',
      color: '#7c3aed',
      emoji: '💰',
      isActive: true,
      type: 'product'
    },
    {
      id: 'filing-fees',
      name: 'Filing Fees',
      description: 'Court filing and administrative fees',
      color: '#f59e0b',
      emoji: '📄',
      isActive: true,
      type: 'product'
    },
    {
      id: 'travel-costs',
      name: 'Travel Costs',
      description: 'Mileage and travel-related expenses',
      color: '#ec4899',
      emoji: '🚛',
      isActive: true,
      type: 'product'
    },
    {
      id: 'server-fees',
      name: 'Server Fees',
      description: 'Process server compensation and rates',
      color: '#10b981',
      emoji: '👤',
      isActive: true,
      type: 'payable'
    }
  ];
  fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(defaultCategories, null, 2));
}

interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  emoji: string;
  isActive: boolean;
  type: 'template' | 'product' | 'payable' | 'general';
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export const getLocalCategories = (req: Request, res: Response) => {
  try {
    const categories = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf8'));
    const { type } = req.query;
    
    let filteredCategories = categories;
    if (type) {
      filteredCategories = categories.filter((cat: Category) => cat.type === type || cat.type === 'general');
    }
    
    res.json({ success: true, categories: filteredCategories });
  } catch (error) {
    console.error('Error reading categories:', error);
    res.json({ success: true, categories: [] });
  }
};

export const createLocalCategory = (req: Request, res: Response) => {
  try {
    const categories = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf8'));
    const newCategory: Category = {
      id: `category_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    categories.push(newCategory);
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(categories, null, 2));
    
    res.json({ success: true, category: newCategory });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ success: false, error: 'Failed to create category' });
  }
};

export const updateLocalCategory = (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;
    const categories = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf8'));
    const index = categories.findIndex((c: Category) => c.id === categoryId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    
    categories[index] = {
      ...categories[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(categories, null, 2));
    res.json({ success: true, category: categories[index] });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ success: false, error: 'Failed to update category' });
  }
};

export const deleteLocalCategory = (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;
    const categories = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf8'));
    const filteredCategories = categories.filter((c: Category) => c.id !== categoryId);
    
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(filteredCategories, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ success: false, error: 'Failed to delete category' });
  }
};
