import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const WORKSPACES_FILE = path.join(DATA_DIR, 'workspaces.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read workspaces from file
const readWorkspaces = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(WORKSPACES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Helper function to write workspaces to file
const writeWorkspaces = async (workspaces: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(WORKSPACES_FILE, JSON.stringify(workspaces, null, 2));
  } catch (error) {
    console.error('Failed to write workspaces file:', error);
    throw error;
  }
};

// Check if domain is available (not taken by another workspace)
export const checkDomainAvailability: RequestHandler = async (req, res) => {
  try {
    const { domain } = req.body;
    
    if (!domain) {
      return res.status(400).json({
        success: false,
        error: 'Domain is required'
      });
    }

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domain)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid domain format'
      });
    }

    const workspaces = await readWorkspaces();
    
    // Check if domain is already taken by another workspace
    const existingWorkspace = workspaces.find((ws: any) => 
      ws.customDomain && ws.customDomain.toLowerCase() === domain.toLowerCase()
    );

    res.json({
      success: true,
      available: !existingWorkspace,
      domain: domain
    });

  } catch (error) {
    console.error('Domain availability check failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check domain availability'
    });
  }
};

// Setup custom domain for workspace
export const setupCustomDomain: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { domain } = req.body;
    
    if (!domain) {
      return res.status(400).json({
        success: false,
        error: 'Domain is required'
      });
    }

    // Basic domain validation
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    if (!domainRegex.test(domain)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid domain format'
      });
    }

    const workspaces = await readWorkspaces();
    const workspaceIndex = workspaces.findIndex((ws: any) => ws.id === workspaceId);
    
    if (workspaceIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    // Check if domain is already taken by another workspace
    const existingWorkspace = workspaces.find((ws: any, index: number) => 
      ws.customDomain && 
      ws.customDomain.toLowerCase() === domain.toLowerCase() && 
      index !== workspaceIndex
    );

    if (existingWorkspace) {
      return res.status(400).json({
        success: false,
        error: 'Domain is already taken by another workspace'
      });
    }

    // Generate DNS records for domain verification
    const dnsRecords = {
      cname: {
        type: 'CNAME',
        name: domain.startsWith('www.') ? domain : `www.${domain}`,
        value: 'your-app-domain.vercel.app', // This would be your actual Vercel domain
        ttl: 3600
      },
      txt: {
        type: 'TXT',
        name: `_verification.${domain}`,
        value: `verify-${workspaceId}-${Date.now()}`,
        ttl: 3600
      }
    };

    // Update workspace with custom domain info
    workspaces[workspaceIndex] = {
      ...workspaces[workspaceIndex],
      customDomain: domain,
      customDomainVerified: false,
      customDomainStatus: 'pending',
      customDomainDnsRecords: dnsRecords,
      customDomainSetupDate: new Date().toISOString()
    };

    await writeWorkspaces(workspaces);

    res.json({
      success: true,
      message: 'Domain setup initiated',
      dnsRecords: dnsRecords,
      workspace: workspaces[workspaceIndex]
    });

  } catch (error) {
    console.error('Domain setup failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to setup custom domain'
    });
  }
};

// Verify custom domain DNS configuration
export const verifyCustomDomain: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { domain } = req.body;
    
    const workspaces = await readWorkspaces();
    const workspaceIndex = workspaces.findIndex((ws: any) => ws.id === workspaceId);
    
    if (workspaceIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    const workspace = workspaces[workspaceIndex];
    
    if (workspace.customDomain !== domain) {
      return res.status(400).json({
        success: false,
        error: 'Domain does not match workspace configuration'
      });
    }

    // In a real implementation, you would:
    // 1. Check DNS records using DNS lookup
    // 2. Verify CNAME points to your domain
    // 3. Verify TXT record exists
    // 4. Test actual HTTP connectivity
    
    // For demo purposes, we'll simulate verification
    const verified = true; // In reality, this would be the result of DNS checks
    
    // Update workspace verification status
    workspaces[workspaceIndex] = {
      ...workspace,
      customDomainVerified: verified,
      customDomainStatus: verified ? 'verified' : 'failed',
      customDomainVerifiedDate: verified ? new Date().toISOString() : null
    };

    await writeWorkspaces(workspaces);

    res.json({
      success: true,
      verified: verified,
      message: verified ? 'Domain verified successfully' : 'Domain verification failed',
      workspace: workspaces[workspaceIndex]
    });

  } catch (error) {
    console.error('Domain verification failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify custom domain'
    });
  }
};

// Get custom domain status for workspace
export const getCustomDomainStatus: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    
    const workspaces = await readWorkspaces();
    const workspace = workspaces.find((ws: any) => ws.id === workspaceId);
    
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    const domainInfo = {
      domain: workspace.customDomain || null,
      verified: workspace.customDomainVerified || false,
      status: workspace.customDomainStatus || 'none',
      dnsRecords: workspace.customDomainDnsRecords || null,
      setupDate: workspace.customDomainSetupDate || null,
      verifiedDate: workspace.customDomainVerifiedDate || null
    };

    res.json({
      success: true,
      domainInfo
    });

  } catch (error) {
    console.error('Failed to get domain status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get custom domain status'
    });
  }
};

// Remove custom domain from workspace
export const removeCustomDomain: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    
    const workspaces = await readWorkspaces();
    const workspaceIndex = workspaces.findIndex((ws: any) => ws.id === workspaceId);
    
    if (workspaceIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    // Remove custom domain fields
    const updatedWorkspace = { ...workspaces[workspaceIndex] };
    delete updatedWorkspace.customDomain;
    delete updatedWorkspace.customDomainVerified;
    delete updatedWorkspace.customDomainStatus;
    delete updatedWorkspace.customDomainDnsRecords;
    delete updatedWorkspace.customDomainSetupDate;
    delete updatedWorkspace.customDomainVerifiedDate;

    workspaces[workspaceIndex] = updatedWorkspace;
    await writeWorkspaces(workspaces);

    res.json({
      success: true,
      message: 'Custom domain removed successfully',
      workspace: updatedWorkspace
    });

  } catch (error) {
    console.error('Failed to remove custom domain:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove custom domain'
    });
  }
};
