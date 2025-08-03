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

// Get all workspaces (Platform Owner only)
export const getWorkspaces: RequestHandler = async (req, res) => {
  try {
    const workspaces = await readWorkspaces();
    
    res.json({
      success: true,
      workspaces,
      total: workspaces.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get workspaces:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get workspaces'
    });
  }
};

// Create new workspace
export const createWorkspace: RequestHandler = async (req, res) => {
  try {
    const workspaceData = req.body;
    console.log('Creating workspace with data:', workspaceData);
    
    // Validate required fields
    const missingFields = [];
    if (!workspaceData.firmName || !workspaceData.firmName.trim()) {
      missingFields.push('firmName');
    }
    if (!workspaceData.ownerEmail || !workspaceData.ownerEmail.trim()) {
      missingFields.push('ownerEmail');
    }
    if (!workspaceData.ownerName || !workspaceData.ownerName.trim()) {
      missingFields.push('ownerName');
    }
    if (!workspaceData.subscriptionPlanId) {
      missingFields.push('subscriptionPlanId');
    }
    
    if (missingFields.length > 0) {
      console.error('Workspace creation validation failed. Missing fields:', missingFields);
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')} are required`
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(workspaceData.ownerEmail.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    const workspaces = await readWorkspaces();
    
    // Check if workspace with same firm name or owner email already exists
    const existingByName = workspaces.find((ws: any) => 
      ws.firmName.toLowerCase() === workspaceData.firmName.toLowerCase()
    );
    
    if (existingByName) {
      return res.status(400).json({
        success: false,
        error: `A workspace with firm name "${workspaceData.firmName}" already exists`
      });
    }

    const existingByEmail = workspaces.find((ws: any) => 
      ws.ownerEmail.toLowerCase() === workspaceData.ownerEmail.toLowerCase()
    );
    
    if (existingByEmail) {
      return res.status(400).json({
        success: false,
        error: `A workspace with owner email "${workspaceData.ownerEmail}" already exists`
      });
    }

    // Generate workspace subdomain/slug
    const generateSlug = (name: string) => {
      return name.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 30);
    };

    let slug = generateSlug(workspaceData.firmName);
    let slugCounter = 1;
    while (workspaces.find((ws: any) => ws.slug === slug)) {
      slug = `${generateSlug(workspaceData.firmName)}-${slugCounter}`;
      slugCounter++;
    }

    // Create new workspace
    const newWorkspace = {
      id: `workspace_${Date.now()}`,
      firmName: workspaceData.firmName.trim(),
      slug: slug,
      
      // Owner Information
      ownerName: workspaceData.ownerName.trim(),
      ownerEmail: workspaceData.ownerEmail.trim().toLowerCase(),
      ownerPhone: workspaceData.ownerPhone?.trim() || '',
      
      // Business Information
      businessAddress: workspaceData.businessAddress?.trim() || '',
      businessPhone: workspaceData.businessPhone?.trim() || '',
      businessWebsite: workspaceData.businessWebsite?.trim() || '',
      businessLicense: workspaceData.businessLicense?.trim() || '',
      
      // Branding
      logoUrl: workspaceData.logoUrl || '',
      primaryColor: workspaceData.primaryColor || '#3b82f6',
      secondaryColor: workspaceData.secondaryColor || '#60a5fa',
      
      // Subscription
      subscriptionPlanId: workspaceData.subscriptionPlanId,
      subscriptionStatus: 'trial', // trial, active, suspended, cancelled
      subscriptionStartDate: new Date().toISOString(),
      subscriptionEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 day trial
      
      // Usage & Limits
      currentJobsThisMonth: 0,
      totalJobsAllTime: 0,
      totalRevenue: 0,

      // Storage tracking (S3 usage)
      storageUsedBytes: 0,
      storageQuotaBytes: 5 * 1024 * 1024 * 1024, // 5GB default quota
      
      // Settings
      allowHiveJobs: workspaceData.allowHiveJobs !== false, // default true
      autoAssignJobs: workspaceData.autoAssignJobs !== false, // default true
      emailNotifications: workspaceData.emailNotifications !== false, // default true
      smsNotifications: workspaceData.smsNotifications || false,
      
      // Status
      status: 'active', // active, suspended, cancelled
      isVerified: false,
      
      // Metadata
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString()
    };

    workspaces.push(newWorkspace);
    await writeWorkspaces(workspaces);
    
    console.log('Workspace created successfully:', newWorkspace.id);

    res.json({
      success: true,
      workspace: newWorkspace,
      message: 'Workspace created successfully'
    });

  } catch (error) {
    console.error('Failed to create workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create workspace'
    });
  }
};

// Get single workspace
export const getWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    
    const workspaces = await readWorkspaces();
    const workspace = workspaces.find((ws: any) => ws.id === workspaceId || ws.slug === workspaceId);
    
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    res.json({
      success: true,
      workspace
    });

  } catch (error) {
    console.error('Failed to get workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get workspace'
    });
  }
};

// Update workspace
export const updateWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const updates = req.body;
    
    const workspaces = await readWorkspaces();
    const workspaceIndex = workspaces.findIndex((ws: any) => ws.id === workspaceId);
    
    if (workspaceIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    // Update workspace while preserving ID and createdAt
    const updatedWorkspace = {
      ...workspaces[workspaceIndex],
      ...updates,
      id: workspaces[workspaceIndex].id, // Preserve original ID
      createdAt: workspaces[workspaceIndex].createdAt, // Preserve creation date
      updatedAt: new Date().toISOString()
    };

    workspaces[workspaceIndex] = updatedWorkspace;
    await writeWorkspaces(workspaces);

    res.json({
      success: true,
      workspace: updatedWorkspace,
      message: 'Workspace updated successfully'
    });

  } catch (error) {
    console.error('Failed to update workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update workspace'
    });
  }
};

// Delete workspace
export const deleteWorkspace: RequestHandler = async (req, res) => {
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

    const deletedWorkspace = workspaces[workspaceIndex];
    workspaces.splice(workspaceIndex, 1);
    await writeWorkspaces(workspaces);

    res.json({
      success: true,
      message: 'Workspace deleted successfully',
      workspace: deletedWorkspace
    });

  } catch (error) {
    console.error('Failed to delete workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete workspace'
    });
  }
};

// Update subscription usage (for billing)
export const updateWorkspaceUsage: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { jobsIncrement = 0, revenueIncrement = 0 } = req.body;
    
    const workspaces = await readWorkspaces();
    const workspaceIndex = workspaces.findIndex((ws: any) => ws.id === workspaceId);
    
    if (workspaceIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found'
      });
    }

    const workspace = workspaces[workspaceIndex];
    
    // Update usage
    workspace.currentJobsThisMonth += jobsIncrement;
    workspace.totalJobsAllTime += jobsIncrement;
    workspace.totalRevenue += revenueIncrement;
    workspace.updatedAt = new Date().toISOString();
    workspace.lastActiveAt = new Date().toISOString();

    workspaces[workspaceIndex] = workspace;
    await writeWorkspaces(workspaces);

    res.json({
      success: true,
      workspace,
      message: 'Workspace usage updated successfully'
    });

  } catch (error) {
    console.error('Failed to update workspace usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update workspace usage'
    });
  }
};
