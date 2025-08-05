import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const SERVERS_FILE = path.join(DATA_DIR, 'servers.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read servers from file
const readServers = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(SERVERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Helper function to write servers to file
const writeServers = async (servers: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(SERVERS_FILE, JSON.stringify(servers, null, 2));
  } catch (error) {
    console.error('Failed to write servers file:', error);
    throw error;
  }
};

// Get all servers (filtered by workspace if applicable)
export const getLocalServers: RequestHandler = async (req, res) => {
  try {
    console.log('getLocalServers called with query:', req.query);
    const { workspaceId } = req.query;
    let servers = await readServers();
    console.log('Read servers from file:\', servers.length, \'servers\');ervers\');s.length, \'servers\');s.length, \'servers');

    // Filter by workspace if specified
    if (workspaceId && workspaceId !== 'null') {
      servers = servers.filter((server: any) => server.workspaceId === workspaceId);
    }

    res.json({
      success: true,
      servers,
      total: servers.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local servers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get servers'
    });
  }
};

// Create new server
export const createLocalServer: RequestHandler = async (req, res) => {
  try {
    const serverData = req.body;
    console.log('Creating server with data:', JSON.stringify(serverData, null, 2));
    console.log('Server data type check:', {
      hasName: !!serverData.name,
      nameType: typeof serverData.name,
      nameValue: serverData.name,
      hasEmail: !!serverData.email,
      emailType: typeof serverData.email,
      emailValue: serverData.email
    });
    
    // Validate required fields
    const missingFields = [];
    if (!serverData.name || !serverData.name.trim()) {
      missingFields.push('name');
    }
    if (!serverData.email || !serverData.email.trim()) {
      missingFields.push('email');
    }

    if (missingFields.length > 0) {
      console.error('Server creation validation failed. Missing fields:', missingFields);
      console.error('Received data:', JSON.stringify(serverData, null, 2));
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')} are required`,
        debug: {
          missingFields,
          receivedData: serverData
        }
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(serverData.email.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    const servers = await readServers();
    console.log('Current servers count:', servers.length);

    // Check if email already exists
    const existingServer = servers.find((server: any) =>
      server.email.toLowerCase() === serverData.email.toLowerCase()
    );

    if (existingServer) {
      console.log('Duplicate email found:', serverData.email);
      return res.status(400).json({
        success: false,
        error: `A server with email ${serverData.email} already exists`
      });
    }

    // Create new server with generated ID and defaults
    const newServer = {
      id: serverData.id || `server_${Date.now()}`,
      workspaceId: serverData.workspaceId || null,
      name: serverData.name,
      firstName: serverData.firstName || '',
      lastName: serverData.lastName || '',
      companyName: serverData.companyName || '',
      email: serverData.email.toLowerCase(),
      phone: serverData.phone || '',
      address: serverData.address || '',
      city: serverData.city || '',
      state: serverData.state || '',
      zipCode: serverData.zipCode || '',
      hourlyRate: serverData.hourlyRate || 0,

      // Enhanced ZIP-based service areas
      zipServiceAreas: serverData.zipServiceAreas || [],
      defaultRoutinePrice: serverData.defaultRoutinePrice || 85.00,
      defaultRushPrice: serverData.defaultRushPrice || 120.00,

      // Legacy service areas field
      serviceAreas: serverData.serviceAreas || '',
      serviceAreasText: serverData.serviceAreasText || serverData.serviceAreas || '',

      specializations: serverData.specializations || '',
      certifications: serverData.certifications || '',
      status: serverData.status || 'active',
      rating: serverData.rating || 0,
      completedJobs: serverData.completedJobs || 0,
      totalEarnings: serverData.totalEarnings || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    servers.push(newServer);
    await writeServers(servers);

    console.log('Server created successfully:', newServer.id);

    res.json({
      success: true,
      server: newServer,
      message: 'Server created successfully'
    });

  } catch (error) {
    console.error('Failed to create server:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create server'
    });
  }
};

// Update server
export const updateLocalServer: RequestHandler = async (req, res) => {
  try {
    const { serverId } = req.params;
    const updates = req.body;
    
    const servers = await readServers();
    const serverIndex = servers.findIndex((server: any) => server.id === serverId);
    
    if (serverIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Server not found'
      });
    }

    // Update server while preserving ID and createdAt
    const updatedServer = {
      ...servers[serverIndex],
      ...updates,
      id: servers[serverIndex].id, // Preserve original ID
      createdAt: servers[serverIndex].createdAt, // Preserve creation date
      lastActiveAt: new Date().toISOString()
    };

    servers[serverIndex] = updatedServer;
    await writeServers(servers);

    res.json({
      success: true,
      server: updatedServer,
      message: 'Server updated successfully'
    });

  } catch (error) {
    console.error('Failed to update server:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update server'
    });
  }
};

// Delete server
export const deleteLocalServer: RequestHandler = async (req, res) => {
  try {
    const { serverId } = req.params;
    
    const servers = await readServers();
    const serverIndex = servers.findIndex((server: any) => server.id === serverId);
    
    if (serverIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Server not found'
      });
    }

    const deletedServer = servers[serverIndex];
    servers.splice(serverIndex, 1);
    await writeServers(servers);

    res.json({
      success: true,
      message: 'Server deleted successfully',
      server: deletedServer
    });

  } catch (error) {
    console.error('Failed to delete server:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete server'
    });
  }
};

// Get single server
export const getLocalServer: RequestHandler = async (req, res) => {
  try {
    const { serverId } = req.params;
    
    const servers = await readServers();
    const server = servers.find((server: any) => server.id === serverId);
    
    if (!server) {
      return res.status(404).json({
        success: false,
        error: 'Server not found'
      });
    }

    res.json({
      success: true,
      server
    });

  } catch (error) {
    console.error('Failed to get server:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get server'
    });
  }
};
