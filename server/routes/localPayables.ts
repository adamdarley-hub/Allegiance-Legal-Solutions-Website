import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const PAYABLES_FILE = path.join(DATA_DIR, 'payables.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty payables file if it doesn't exist
if (!fs.existsSync(PAYABLES_FILE)) {
  fs.writeFileSync(PAYABLES_FILE, JSON.stringify([]));
}

interface PayableRate {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  rateType: 'fixed' | 'hourly' | 'per_job' | 'percentage' | 'mileage';
  category: string;
  isDefault: boolean;
  isActive: boolean;
  applicableJobTypes: string[];
  minimumAmount?: number;
  maximumAmount?: number;
  effectiveDate: string;
  expirationDate?: string;
  paymentTerms: string;
  taxable: boolean;
  requiresApproval: boolean;
  autoCalculate: boolean;
  notes?: string;
  usageCount: number;
  totalPaid: number;
  lastUsed?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export const getLocalPayables = (req: Request, res: Response) => {
  try {
    const payables = JSON.parse(fs.readFileSync(PAYABLES_FILE, 'utf8'));
    res.json({ success: true, payables });
  } catch (error) {
    console.error('Error reading payables:', error);
    res.json({ success: true, payables: [] });
  }
};

export const createLocalPayable = (req: Request, res: Response) => {
  try {
    const payables = JSON.parse(fs.readFileSync(PAYABLES_FILE, 'utf8'));
    const newPayable: PayableRate = {
      id: `payable_${Date.now()}`,
      ...req.body,
      usageCount: 0,
      totalPaid: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    payables.push(newPayable);
    fs.writeFileSync(PAYABLES_FILE, JSON.stringify(payables, null, 2));
    
    res.json({ success: true, payable: newPayable });
  } catch (error) {
    console.error('Error creating payable:', error);
    res.status(500).json({ success: false, error: 'Failed to create payable' });
  }
};

export const updateLocalPayable = (req: Request, res: Response) => {
  try {
    const { payableId } = req.params;
    const payables = JSON.parse(fs.readFileSync(PAYABLES_FILE, 'utf8'));
    const index = payables.findIndex((p: PayableRate) => p.id === payableId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Payable not found' });
    }
    
    payables[index] = {
      ...payables[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    
    fs.writeFileSync(PAYABLES_FILE, JSON.stringify(payables, null, 2));
    res.json({ success: true, payable: payables[index] });
  } catch (error) {
    console.error('Error updating payable:', error);
    res.status(500).json({ success: false, error: 'Failed to update payable' });
  }
};

export const deleteLocalPayable = (req: Request, res: Response) => {
  try {
    const { payableId } = req.params;
    const payables = JSON.parse(fs.readFileSync(PAYABLES_FILE, 'utf8'));
    const filteredPayables = payables.filter((p: PayableRate) => p.id !== payableId);
    
    fs.writeFileSync(PAYABLES_FILE, JSON.stringify(filteredPayables, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting payable:', error);
    res.status(500).json({ success: false, error: 'Failed to delete payable' });
  }
};
