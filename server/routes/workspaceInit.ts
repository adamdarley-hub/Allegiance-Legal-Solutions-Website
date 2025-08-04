import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');
const SERVERS_FILE = path.join(DATA_DIR, 'servers.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');
const COURTS_FILE = path.join(DATA_DIR, 'courts.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper functions for file operations
const readJsonFile = async (filePath: string) => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeJsonFile = async (filePath: string, data: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Failed to write ${filePath}:`, error);
    throw error;
  }
};

// Initialize workspace with empty data (no demo content)
export const initializeWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    console.log(`Initializing workspace: ${workspaceId}`);

    // Load existing data to check if workspace already exists
    const [clients, servers, jobs, courts] = await Promise.all([
      readJsonFile(CLIENTS_FILE),
      readJsonFile(SERVERS_FILE),
      readJsonFile(JOBS_FILE),
      readJsonFile(COURTS_FILE)
    ]);

    // Check if workspace already has any data
    const existingClients = clients.filter((c: any) => c.workspaceId === workspaceId);
    const existingServers = servers.filter((s: any) => s.workspaceId === workspaceId);
    const existingJobs = jobs.filter((j: any) => j.workspaceId === workspaceId);
    const existingCourts = courts.filter((c: any) => c.workspaceId === workspaceId);

    if (existingClients.length > 0 || existingServers.length > 0 || existingJobs.length > 0 || existingCourts.length > 0) {
      return res.json({
        success: true,
        message: 'Workspace already initialized',
        stats: {
          clients: existingClients.length,
          servers: existingServers.length,
          jobs: existingJobs.length,
          courts: existingCourts.length
        }
      });
    }

    // New workspaces start completely empty - no demo data
    console.log(`Workspace ${workspaceId} initialized as empty workspace`);

    res.json({
      success: true,
      message: 'Workspace initialized successfully (empty)',
      stats: {
        clients: 0,
        servers: 0,
        jobs: 0,
        courts: 0
      }
    });

  } catch (error) {
    console.error('Failed to initialize workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize workspace'
    });
  }
};
