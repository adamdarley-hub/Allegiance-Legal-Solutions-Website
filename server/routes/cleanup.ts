import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), 'data');

// Development cleanup endpoint - remove in production
export const clearAllData: RequestHandler = async (req, res) => {
  try {
    const files = ['clients.json', 'servers.json', 'jobs.json', 'courts.json'];
    
    for (const file of files) {
      const filePath = path.join(DATA_DIR, file);
      try {
        await fs.writeFile(filePath, '[]');
        console.log(`Cleared ${file}`);
      } catch (error) {
        console.log(`Could not clear ${file}:`, error);
      }
    }

    res.json({
      success: true,
      message: 'All local data cleared'
    });
  } catch (error) {
    console.error('Failed to clear data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear data'
    });
  }
};

// Check specific emails
export const checkEmails: RequestHandler = async (req, res) => {
  try {
    const results = {};
    
    // Check clients
    try {
      const clientsData = await fs.readFile(path.join(DATA_DIR, 'clients.json'), 'utf-8');
      const clients = JSON.parse(clientsData);
      results['clients'] = clients.map((c: any) => ({ id: c.id, email: c.email, name: c.name }));
    } catch {
      results['clients'] = [];
    }

    // Check servers
    try {
      const serversData = await fs.readFile(path.join(DATA_DIR, 'servers.json'), 'utf-8');
      const servers = JSON.parse(serversData);
      results['servers'] = servers.map((s: any) => ({ id: s.id, email: s.email, name: s.name }));
    } catch {
      results['servers'] = [];
    }

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check emails'
    });
  }
};
