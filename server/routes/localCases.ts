import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const CASES_FILE = path.join(DATA_DIR, 'cases.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read cases from file
const readCases = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(CASES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Helper function to write cases to file
const writeCases = async (cases: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(CASES_FILE, JSON.stringify(cases, null, 2));
  } catch (error) {
    console.error('Failed to write cases file:', error);
    throw error;
  }
};

// Get all cases
export const getLocalCases: RequestHandler = async (req, res) => {
  try {
    const cases = await readCases();
    
    res.json({
      success: true,
      cases,
      total: cases.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local cases:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get cases'
    });
  }
};

// Create new case
export const createLocalCase: RequestHandler = async (req, res) => {
  try {
    const { caseNumber, caseName, plaintiff, defendant, courtId, caseType, filingDate, description, status } = req.body;
    
    // Validate required fields
    if (!caseNumber || !caseName || !plaintiff || !defendant) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: caseNumber, caseName, plaintiff, and defendant are required'
      });
    }

    const cases = await readCases();
    
    // Check for duplicate case number
    const existingCase = cases.find((caseItem: any) => 
      caseItem.caseNumber.toLowerCase() === caseNumber.toLowerCase()
    );
    
    if (existingCase) {
      return res.status(400).json({
        success: false,
        error: 'A case with this number already exists'
      });
    }

    // Create new case
    const newCase = {
      id: `case_${Date.now()}`,
      caseNumber: caseNumber.trim(),
      caseName: caseName.trim(),
      plaintiff: plaintiff.trim(),
      defendant: defendant.trim(),
      courtId: courtId || '',
      caseType: caseType || '',
      filingDate: filingDate || '',
      description: description?.trim() || '',
      status: status || 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    cases.push(newCase);
    await writeCases(cases);

    res.json({
      success: true,
      case: newCase,
      message: 'Case created successfully'
    });

  } catch (error) {
    console.error('Failed to create case:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create case'
    });
  }
};

// Update case
export const updateLocalCase: RequestHandler = async (req, res) => {
  try {
    const { caseId } = req.params;
    const updates = req.body;
    
    const cases = await readCases();
    const caseIndex = cases.findIndex((caseItem: any) => caseItem.id === caseId);
    
    if (caseIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Case not found'
      });
    }

    // Update case while preserving ID and createdAt
    const updatedCase = {
      ...cases[caseIndex],
      ...updates,
      id: cases[caseIndex].id, // Preserve original ID
      createdAt: cases[caseIndex].createdAt, // Preserve creation date
      updatedAt: new Date().toISOString()
    };

    cases[caseIndex] = updatedCase;
    await writeCases(cases);

    res.json({
      success: true,
      case: updatedCase,
      message: 'Case updated successfully'
    });

  } catch (error) {
    console.error('Failed to update case:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update case'
    });
  }
};

// Delete case
export const deleteLocalCase: RequestHandler = async (req, res) => {
  try {
    const { caseId } = req.params;
    
    const cases = await readCases();
    const caseIndex = cases.findIndex((caseItem: any) => caseItem.id === caseId);
    
    if (caseIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Case not found'
      });
    }

    const deletedCase = cases[caseIndex];
    cases.splice(caseIndex, 1);
    await writeCases(cases);

    res.json({
      success: true,
      message: 'Case deleted successfully',
      case: deletedCase
    });

  } catch (error) {
    console.error('Failed to delete case:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete case'
    });
  }
};

// Get single case
export const getLocalCase: RequestHandler = async (req, res) => {
  try {
    const { caseId } = req.params;
    
    const cases = await readCases();
    const caseItem = cases.find((caseItem: any) => caseItem.id === caseId);
    
    if (!caseItem) {
      return res.status(404).json({
        success: false,
        error: 'Case not found'
      });
    }

    res.json({
      success: true,
      case: caseItem
    });

  } catch (error) {
    console.error('Failed to get case:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get case'
    });
  }
};
