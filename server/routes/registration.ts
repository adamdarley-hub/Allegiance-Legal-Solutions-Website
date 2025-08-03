import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const WORKSPACES_FILE = path.join(DATA_DIR, 'workspaces.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper functions for file operations
const readWorkspaces = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(WORKSPACES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeWorkspaces = async (workspaces: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(WORKSPACES_FILE, JSON.stringify(workspaces, null, 2));
  } catch (error) {
    console.error('Failed to write workspaces file:', error);
    throw error;
  }
};

const readUsers = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [{
      id: 'platform_admin_1',
      email: 'admin@servemanager.com',
      password: 'admin123',
      role: 'platform_admin',
      name: 'Platform Administrator',
      workspaceId: null,
      status: 'active',
      isVerified: true,
      permissions: ['all'],
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    }];
  }
};

const writeUsers = async (users: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.error('Failed to write users file:', error);
    throw error;
  }
};

// Generate S3-like bucket name (simulate bucket creation)
const generateBucketName = (firmName: string) => {
  const cleanName = firmName.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 30);
  
  const timestamp = Date.now().toString().slice(-6);
  return `servemanager-${cleanName}-${timestamp}`;
};

// Simulate S3 bucket creation (in real implementation, this would call AWS S3 API)
const createS3Bucket = async (bucketName: string) => {
  console.log(`Creating S3 bucket: ${bucketName}`);
  
  // In a real implementation, you would:
  // 1. Create the S3 bucket
  // 2. Set up proper IAM policies
  // 3. Configure bucket settings (encryption, versioning, etc.)
  // 4. Set up lifecycle policies for cost optimization
  
  // For now, we'll simulate this
  const bucketConfig = {
    bucketName,
    region: 'us-east-1',
    encryption: 'AES256',
    versioning: true,
    publicAccess: false,
    createdAt: new Date().toISOString(),
    quotaGB: 5, // 5GB initial quota
    usedBytes: 0
  };
  
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  console.log(`S3 bucket created successfully: ${bucketName}`);
  return bucketConfig;
};

// Self-service workspace registration
export const registerWorkspace: RequestHandler = async (req, res) => {
  try {
    const registrationData = req.body;
    console.log('Processing workspace registration:', {
      firmName: registrationData.firmName,
      ownerEmail: registrationData.ownerEmail
    });
    
    // Validate required fields
    const requiredFields = ['firmName', 'ownerName', 'ownerEmail', 'ownerPhone', 'password'];
    const missingFields = requiredFields.filter(field => !registrationData[field]?.trim());
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(registrationData.ownerEmail.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    const workspaces = await readWorkspaces();
    const users = await readUsers();
    
    // Check if workspace with same firm name already exists
    const existingWorkspace = workspaces.find((ws: any) => 
      ws.firmName.toLowerCase() === registrationData.firmName.toLowerCase()
    );
    
    if (existingWorkspace) {
      return res.status(400).json({
        success: false,
        error: `A workspace for "${registrationData.firmName}" already exists`
      });
    }

    // Check if user with email already exists
    const existingUser = users.find((user: any) => 
      user.email.toLowerCase() === registrationData.ownerEmail.toLowerCase()
    );
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: `A user with email "${registrationData.ownerEmail}" already exists`
      });
    }

    // Generate workspace subdomain/slug
    const generateSlug = (name: string) => {
      return name.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 30);
    };

    let slug = generateSlug(registrationData.firmName);
    let slugCounter = 1;
    while (workspaces.find((ws: any) => ws.slug === slug)) {
      slug = `${generateSlug(registrationData.firmName)}-${slugCounter}`;
      slugCounter++;
    }

    // Create S3 bucket for the workspace
    const bucketName = generateBucketName(registrationData.firmName);
    console.log(`Creating S3 bucket for workspace: ${bucketName}`);
    
    let bucketConfig;
    try {
      bucketConfig = await createS3Bucket(bucketName);
    } catch (bucketError) {
      console.error('Failed to create S3 bucket:', bucketError);
      return res.status(500).json({
        success: false,
        error: 'Failed to provision storage bucket. Please try again.'
      });
    }

    // Create new workspace
    const workspaceId = `workspace_${Date.now()}`;
    const newWorkspace = {
      id: workspaceId,
      firmName: registrationData.firmName.trim(),
      slug: slug,
      
      // Owner Information
      ownerName: registrationData.ownerName.trim(),
      ownerEmail: registrationData.ownerEmail.trim().toLowerCase(),
      ownerPhone: registrationData.ownerPhone.trim(),
      
      // Business Information
      businessAddress: registrationData.businessAddress?.trim() || '',
      businessPhone: registrationData.businessPhone?.trim() || '',
      businessWebsite: registrationData.businessWebsite?.trim() || '',
      businessLicense: registrationData.businessLicense?.trim() || '',
      
      // Branding
      logoUrl: '',
      primaryColor: '#3b82f6',
      secondaryColor: '#60a5fa',
      
      // Subscription (Default to Starter plan for self-registration)
      subscriptionPlanId: 'starter',
      subscriptionStatus: 'trial', // Start with 14-day trial
      subscriptionStartDate: new Date().toISOString(),
      subscriptionEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 day trial
      
      // Usage & Limits
      currentJobsThisMonth: 0,
      totalJobsAllTime: 0,
      totalRevenue: 0,
      
      // Storage configuration
      s3BucketName: bucketConfig.bucketName,
      s3BucketRegion: bucketConfig.region,
      storageUsedBytes: bucketConfig.usedBytes,
      storageQuotaBytes: bucketConfig.quotaGB * 1024 * 1024 * 1024, // Convert GB to bytes
      
      // Settings
      allowHiveJobs: true,
      autoAssignJobs: true,
      emailNotifications: true,
      smsNotifications: false,
      
      // Status
      status: 'active',
      isVerified: false,
      
      // Metadata
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      
      // Registration source
      registrationSource: 'self_service',
      bucketConfig: bucketConfig
    };

    // Create workspace owner user
    const userId = `user_${Date.now()}`;
    const newUser = {
      id: userId,
      email: registrationData.ownerEmail.trim().toLowerCase(),
      password: registrationData.password, // In real app, this would be hashed
      role: 'workspace_owner',
      name: registrationData.ownerName.trim(),
      
      // Workspace assignment
      workspaceId: workspaceId,
      
      // Profile
      phone: registrationData.ownerPhone.trim(),
      avatar: '',
      bio: '',
      
      // Permissions
      permissions: [
        'manage_workspace_settings',
        'manage_workspace_users',
        'manage_clients',
        'manage_jobs',
        'manage_process_servers',
        'manage_invoices',
        'view_analytics',
        'create_jobs',
        'assign_jobs',
        'view_jobs',
        'broadcast_to_hive'
      ],
      customPermissions: [],
      
      // Status
      status: 'active',
      isVerified: true, // Auto-verify self-registered users
      emailVerifiedAt: new Date().toISOString(),
      
      // Settings
      notificationSettings: {
        email: true,
        sms: false,
        push: true,
        jobUpdates: true,
        hiveAlerts: true
      },
      
      // Metadata
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: null,
      lastActiveAt: new Date().toISOString()
    };

    // Save to files
    workspaces.push(newWorkspace);
    users.push(newUser);
    
    await writeWorkspaces(workspaces);
    await writeUsers(users);
    
    console.log('Workspace and user created successfully:', {
      workspaceId: newWorkspace.id,
      userId: newUser.id,
      bucketName: bucketConfig.bucketName
    });

    // Send welcome email (simulate)
    console.log(`Welcome email would be sent to: ${registrationData.ownerEmail}`);

    res.json({
      success: true,
      workspace: {
        id: newWorkspace.id,
        firmName: newWorkspace.firmName,
        slug: newWorkspace.slug,
        subscriptionStatus: newWorkspace.subscriptionStatus,
        trialEndDate: newWorkspace.subscriptionEndDate
      },
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role
      },
      message: 'Workspace created successfully! Your 14-day trial has started.',
      nextSteps: [
        'Check your email for welcome instructions',
        'Complete your workspace setup',
        'Invite team members',
        'Upload your first documents'
      ]
    });

  } catch (error) {
    console.error('Failed to register workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create workspace. Please try again.'
    });
  }
};

// Check if email/company is available
export const checkAvailability: RequestHandler = async (req, res) => {
  try {
    const { email, firmName } = req.query;
    
    const workspaces = await readWorkspaces();
    const users = await readUsers();
    
    const availability = {
      emailAvailable: true,
      firmNameAvailable: true,
      suggestions: []
    };
    
    if (email) {
      const emailExists = users.find((user: any) => 
        user.email.toLowerCase() === (email as string).toLowerCase()
      );
      availability.emailAvailable = !emailExists;
    }
    
    if (firmName) {
      const firmExists = workspaces.find((ws: any) => 
        ws.firmName.toLowerCase() === (firmName as string).toLowerCase()
      );
      availability.firmNameAvailable = !firmExists;
      
      if (firmExists) {
        // Generate suggestions
        const baseName = firmName as string;
        const suggestions = [];
        for (let i = 1; i <= 3; i++) {
          const suggestion = `${baseName} ${i}`;
          const suggestionExists = workspaces.find((ws: any) => 
            ws.firmName.toLowerCase() === suggestion.toLowerCase()
          );
          if (!suggestionExists) {
            suggestions.push(suggestion);
          }
        }
        availability.suggestions = suggestions;
      }
    }
    
    res.json({
      success: true,
      availability
    });
    
  } catch (error) {
    console.error('Failed to check availability:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check availability'
    });
  }
};
