import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const COURTS_FILE = path.join(DATA_DIR, 'courts.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read courts from file
const readCourts = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(COURTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Helper function to write courts to file
const writeCourts = async (courts: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(COURTS_FILE, JSON.stringify(courts, null, 2));
  } catch (error) {
    console.error('Failed to write courts file:', error);
    throw error;
  }
};

// Get all courts (filtered by workspace if applicable)
export const getLocalCourts: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.query;
    let courts = await readCourts();

    // Filter by workspace if specified
    if (workspaceId && workspaceId !== 'null') {
      courts = courts.filter((court: any) => court.workspaceId === workspaceId);
    }

    res.json({
      success: true,
      courts,
      total: courts.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local courts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get courts'
    });
  }
};

// Create new court
export const createLocalCourt: RequestHandler = async (req, res) => {
  try {
    const { courtName, address, cityStateZip, county } = req.body;
    
    // Validate required fields
    const missingFields = [];
    if (!courtName || !courtName.trim()) {
      missingFields.push('courtName');
    }
    if (!address || !address.trim()) {
      missingFields.push('address');
    }
    if (!cityStateZip || !cityStateZip.trim()) {
      missingFields.push('cityStateZip');
    }

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`,
        receivedData: { courtName, address, cityStateZip, county }
      });
    }

    const courts = await readCourts();
    
    // Check for duplicate court name
    const existingCourt = courts.find((court: any) => 
      court.courtName.toLowerCase() === courtName.toLowerCase()
    );
    
    if (existingCourt) {
      return res.status(400).json({
        success: false,
        error: 'A court with this name already exists'
      });
    }

    // Create new court
    const newCourt = {
      id: `court_${Date.now()}`,
      courtName: courtName.trim(),
      address: address.trim(),
      cityStateZip: cityStateZip.trim(),
      county: county?.trim() || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    courts.push(newCourt);
    await writeCourts(courts);

    res.json({
      success: true,
      court: newCourt,
      message: 'Court created successfully'
    });

  } catch (error) {
    console.error('Failed to create court:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create court'
    });
  }
};

// Update court
export const updateLocalCourt: RequestHandler = async (req, res) => {
  try {
    const { courtId } = req.params;
    const updates = req.body;
    
    const courts = await readCourts();
    const courtIndex = courts.findIndex((court: any) => court.id === courtId);
    
    if (courtIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Court not found'
      });
    }

    // Update court while preserving ID and createdAt
    const updatedCourt = {
      ...courts[courtIndex],
      ...updates,
      id: courts[courtIndex].id, // Preserve original ID
      createdAt: courts[courtIndex].createdAt, // Preserve creation date
      updatedAt: new Date().toISOString()
    };

    courts[courtIndex] = updatedCourt;
    await writeCourts(courts);

    res.json({
      success: true,
      court: updatedCourt,
      message: 'Court updated successfully'
    });

  } catch (error) {
    console.error('Failed to update court:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update court'
    });
  }
};

// Delete court
export const deleteLocalCourt: RequestHandler = async (req, res) => {
  try {
    const { courtId } = req.params;
    
    const courts = await readCourts();
    const courtIndex = courts.findIndex((court: any) => court.id === courtId);
    
    if (courtIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Court not found'
      });
    }

    const deletedCourt = courts[courtIndex];
    courts.splice(courtIndex, 1);
    await writeCourts(courts);

    res.json({
      success: true,
      message: 'Court deleted successfully',
      court: deletedCourt
    });

  } catch (error) {
    console.error('Failed to delete court:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete court'
    });
  }
};
