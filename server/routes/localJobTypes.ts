import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const JOB_TYPES_FILE = path.join(DATA_DIR, 'jobTypes.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize with default job types if file doesn't exist
if (!fs.existsSync(JOB_TYPES_FILE)) {
  const defaultJobTypes = [
    {
      id: 'standard-service',
      name: 'Standard Service',
      description: 'Regular process service of legal documents',
      icon: '📄',
      color: '#3b82f6',
      estimatedDays: 5,
      isRushEligible: true,
      isActive: true,
      category: 'standard'
    },
    {
      id: 'rush-service',
      name: 'Rush Service',
      description: 'Expedited service within 1-2 business days',
      icon: '⚡',
      color: '#f59e0b',
      estimatedDays: 2,
      isRushEligible: false,
      isActive: true,
      category: 'urgent'
    },
    {
      id: 'personal-service',
      name: 'Personal Service',
      description: 'Direct hand-to-hand service to individual',
      icon: '👤',
      color: '#059669',
      estimatedDays: 5,
      isRushEligible: true,
      isActive: true,
      category: 'standard'
    },
    {
      id: 'substituted-service',
      name: 'Substituted Service',
      description: 'Alternative service when personal service unavailable',
      icon: '🏠',
      color: '#7c3aed',
      estimatedDays: 7,
      isRushEligible: true,
      isActive: true,
      category: 'standard'
    },
    {
      id: 'publication-service',
      name: 'Publication Service',
      description: 'Service by publication in newspaper',
      icon: '📰',
      color: '#dc2626',
      estimatedDays: 30,
      isRushEligible: false,
      isActive: true,
      category: 'special'
    },
    {
      id: 'skip-trace',
      name: 'Skip Trace',
      description: 'Locate individuals for service',
      icon: '🔍',
      color: '#ec4899',
      estimatedDays: 10,
      isRushEligible: true,
      isActive: true,
      category: 'special'
    },
    {
      id: 'document-filing',
      name: 'Document Filing',
      description: 'Court document filing and retrieval',
      icon: '📁',
      color: '#10b981',
      estimatedDays: 3,
      isRushEligible: true,
      isActive: true,
      category: 'court'
    },
    {
      id: 'subpoena',
      name: 'Subpoena Service',
      description: 'Service of subpoenas for court appearances',
      icon: '⚖️',
      color: '#8b5cf6',
      estimatedDays: 3,
      isRushEligible: true,
      isActive: true,
      category: 'court'
    }
  ];
  fs.writeFileSync(JOB_TYPES_FILE, JSON.stringify(defaultJobTypes, null, 2));
}

interface JobType {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  estimatedDays: number;
  isRushEligible: boolean;
  isActive: boolean;
  category: 'standard' | 'court' | 'special' | 'urgent';
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export const getLocalJobTypes = (req: Request, res: Response) => {
  try {
    const jobTypes = JSON.parse(fs.readFileSync(JOB_TYPES_FILE, 'utf8'));
    res.json({ success: true, jobTypes });
  } catch (error) {
    console.error('Error reading job types:', error);
    res.json({ success: true, jobTypes: [] });
  }
};

export const createLocalJobType = (req: Request, res: Response) => {
  try {
    const jobTypes = JSON.parse(fs.readFileSync(JOB_TYPES_FILE, 'utf8'));
    const newJobType: JobType = {
      id: `jobtype_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    jobTypes.push(newJobType);
    fs.writeFileSync(JOB_TYPES_FILE, JSON.stringify(jobTypes, null, 2));
    
    res.json({ success: true, jobType: newJobType });
  } catch (error) {
    console.error('Error creating job type:', error);
    res.status(500).json({ success: false, error: 'Failed to create job type' });
  }
};

export const updateLocalJobType = (req: Request, res: Response) => {
  try {
    const { jobTypeId } = req.params;
    const jobTypes = JSON.parse(fs.readFileSync(JOB_TYPES_FILE, 'utf8'));
    const index = jobTypes.findIndex((jt: JobType) => jt.id === jobTypeId);
    
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Job type not found' });
    }
    
    jobTypes[index] = {
      ...jobTypes[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    
    fs.writeFileSync(JOB_TYPES_FILE, JSON.stringify(jobTypes, null, 2));
    res.json({ success: true, jobType: jobTypes[index] });
  } catch (error) {
    console.error('Error updating job type:', error);
    res.status(500).json({ success: false, error: 'Failed to update job type' });
  }
};

export const deleteLocalJobType = (req: Request, res: Response) => {
  try {
    const { jobTypeId } = req.params;
    const jobTypes = JSON.parse(fs.readFileSync(JOB_TYPES_FILE, 'utf8'));
    const filteredJobTypes = jobTypes.filter((jt: JobType) => jt.id !== jobTypeId);
    
    fs.writeFileSync(JOB_TYPES_FILE, JSON.stringify(filteredJobTypes, null, 2));
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting job type:', error);
    res.status(500).json({ success: false, error: 'Failed to delete job type' });
  }
};
