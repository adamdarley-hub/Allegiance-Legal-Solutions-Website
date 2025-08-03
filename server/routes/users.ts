import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read users from file
const readUsers = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // Return default platform admin if no users exist
    return [{
      id: 'platform_admin_1',
      email: 'admin@servemanager.com',
      password: 'admin123', // In real app, this would be hashed
      role: 'platform_admin',
      name: 'Platform Administrator',
      workspaceId: null, // Platform admin doesn't belong to a workspace
      status: 'active',
      isVerified: true,
      permissions: ['all'],
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    }];
  }
};

// Helper function to write users to file
const writeUsers = async (users: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.error('Failed to write users file:', error);
    throw error;
  }
};

// User roles and permissions
export const USER_ROLES = {
  PLATFORM_ADMIN: 'platform_admin',     // Platform owner (Adam) - Can create/manage all workspaces
  WORKSPACE_OWNER: 'workspace_owner',   // Process service firm owner - Manages their own workspace only
  WORKSPACE_ADMIN: 'workspace_admin',   // Firm administrator - Manages workspace operations
  WORKSPACE_USER: 'workspace_user',     // Firm employee - Basic workspace access
  CLIENT: 'client',                     // Attorney/Legal staff (the workspace owner's clients)
  PROCESS_SERVER: 'process_server'      // Actual process servers who perform services
};

export const PERMISSIONS = {
  // Platform-level permissions (Platform Admin only)
  MANAGE_WORKSPACES: 'manage_workspaces',              // Create/delete workspaces
  MANAGE_SUBSCRIPTION_PLANS: 'manage_subscription_plans',
  VIEW_ALL_ANALYTICS: 'view_all_analytics',
  MANAGE_HIVE_SETTINGS: 'manage_hive_settings',
  MANAGE_PLATFORM_USERS: 'manage_platform_users',

  // Workspace-level permissions (Workspace Owner/Admin)
  MANAGE_WORKSPACE_SETTINGS: 'manage_workspace_settings',
  MANAGE_WORKSPACE_USERS: 'manage_workspace_users',
  MANAGE_CLIENTS: 'manage_clients',                    // Manage attorney/legal clients
  MANAGE_JOBS: 'manage_jobs',
  MANAGE_PROCESS_SERVERS: 'manage_process_servers',    // Manage actual process servers
  MANAGE_INVOICES: 'manage_invoices',
  VIEW_ANALYTICS: 'view_analytics',

  // Job-level permissions
  CREATE_JOBS: 'create_jobs',
  ASSIGN_JOBS: 'assign_jobs',
  VIEW_JOBS: 'view_jobs',
  COMPLETE_JOBS: 'complete_jobs',
  BROADCAST_TO_HIVE: 'broadcast_to_hive',

  // Client-level permissions (Attorneys/Legal staff)
  VIEW_OWN_JOBS: 'view_own_jobs',
  CREATE_OWN_JOBS: 'create_own_jobs',
  UPLOAD_DOCUMENTS: 'upload_documents',
  MAKE_PAYMENTS: 'make_payments',

  // Process Server permissions
  ACCEPT_JOBS: 'accept_jobs',
  UPDATE_JOB_STATUS: 'update_job_status',
  UPLOAD_PROOF_OF_SERVICE: 'upload_proof_of_service'
};

// Get permissions for role
const getPermissionsForRole = (role: string) => {
  switch (role) {
    case USER_ROLES.PLATFORM_ADMIN:
      return ['all']; // Platform admin has all permissions
      
    case USER_ROLES.WORKSPACE_OWNER:
      return [
        PERMISSIONS.MANAGE_WORKSPACE_SETTINGS,   // Can manage their own workspace only
        PERMISSIONS.MANAGE_WORKSPACE_USERS,
        PERMISSIONS.MANAGE_CLIENTS,              // Manage attorney/legal clients
        PERMISSIONS.MANAGE_JOBS,
        PERMISSIONS.MANAGE_PROCESS_SERVERS,      // Manage actual process servers
        PERMISSIONS.MANAGE_INVOICES,
        PERMISSIONS.VIEW_ANALYTICS,
        PERMISSIONS.CREATE_JOBS,
        PERMISSIONS.ASSIGN_JOBS,
        PERMISSIONS.VIEW_JOBS,
        PERMISSIONS.BROADCAST_TO_HIVE
        // NOTE: Cannot create new workspaces - only Platform Admin can do that
      ];
      
    case USER_ROLES.WORKSPACE_ADMIN:
      return [
        PERMISSIONS.MANAGE_WORKSPACE_USERS,
        PERMISSIONS.MANAGE_CLIENTS,
        PERMISSIONS.MANAGE_JOBS,
        PERMISSIONS.MANAGE_PROCESS_SERVERS,
        PERMISSIONS.VIEW_ANALYTICS,
        PERMISSIONS.CREATE_JOBS,
        PERMISSIONS.ASSIGN_JOBS,
        PERMISSIONS.VIEW_JOBS,
        PERMISSIONS.BROADCAST_TO_HIVE
      ];
      
    case USER_ROLES.WORKSPACE_USER:
      return [
        PERMISSIONS.MANAGE_JOBS,
        PERMISSIONS.CREATE_JOBS,
        PERMISSIONS.ASSIGN_JOBS,
        PERMISSIONS.VIEW_JOBS
      ];
      
    case USER_ROLES.CLIENT:
      return [
        PERMISSIONS.VIEW_OWN_JOBS,
        PERMISSIONS.CREATE_OWN_JOBS,
        PERMISSIONS.UPLOAD_DOCUMENTS,
        PERMISSIONS.MAKE_PAYMENTS
      ];
      
    case USER_ROLES.PROCESS_SERVER:
      return [
        PERMISSIONS.VIEW_JOBS,                   // Can see jobs assigned to them
        PERMISSIONS.ACCEPT_JOBS,                 // Can accept jobs from Hive
        PERMISSIONS.UPDATE_JOB_STATUS,           // Can update job progress
        PERMISSIONS.UPLOAD_PROOF_OF_SERVICE,    // Can upload service completion proof
        PERMISSIONS.COMPLETE_JOBS
      ];
      
    default:
      return [];
  }
};

// Get all users (filtered by workspace for non-platform admins)
export const getUsers: RequestHandler = async (req, res) => {
  try {
    const { workspaceId, role } = req.query;
    let users = await readUsers();
    
    // Filter by workspace if specified
    if (workspaceId) {
      users = users.filter((user: any) => user.workspaceId === workspaceId);
    }
    
    // Filter by role if specified
    if (role) {
      users = users.filter((user: any) => user.role === role);
    }
    
    // Remove password from response
    users = users.map((user: any) => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json({
      success: true,
      users,
      total: users.length
    });
  } catch (error) {
    console.error('Failed to get users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get users'
    });
  }
};

// Create new user
export const createUser: RequestHandler = async (req, res) => {
  try {
    const userData = req.body;
    console.log('Creating user with data:', userData);
    
    // Validate required fields
    const missingFields = [];
    if (!userData.email || !userData.email.trim()) {
      missingFields.push('email');
    }
    if (!userData.name || !userData.name.trim()) {
      missingFields.push('name');
    }
    if (!userData.role) {
      missingFields.push('role');
    }
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')} are required`
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Validate role
    if (!Object.values(USER_ROLES).includes(userData.role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user role'
      });
    }

    const users = await readUsers();
    
    // Check if user with email already exists
    const existingUser = users.find((user: any) => 
      user.email.toLowerCase() === userData.email.toLowerCase()
    );
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: `A user with email "${userData.email}" already exists`
      });
    }

    // Generate password if not provided
    let password = userData.password;
    if (!password) {
      const generatePassword = () => {
        const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        return Array.from({ length: 12 }, () => charset[Math.floor(Math.random() * charset.length)]).join("");
      };
      password = generatePassword();
    }

    // Create new user
    const newUser = {
      id: `user_${Date.now()}`,
      email: userData.email.trim().toLowerCase(),
      password: password, // In real app, this would be hashed
      role: userData.role,
      name: userData.name.trim(),
      
      // Workspace assignment
      workspaceId: userData.workspaceId || null,
      
      // Profile
      phone: userData.phone?.trim() || '',
      avatar: userData.avatar || '',
      bio: userData.bio?.trim() || '',
      
      // Process Server specific fields (for actual process servers)
      ...(userData.role === USER_ROLES.PROCESS_SERVER && {
        location: userData.location?.trim() || '',
        coverageAreas: userData.coverageAreas || [],
        specialties: userData.specialties || [], // Legal specialties (civil, criminal, etc.)
        rating: 5.0,
        completionRate: 100,
        isAvailable: true,
        vehicleInfo: userData.vehicleInfo || '',
        licenseNumber: userData.licenseNumber?.trim() || '',
        bondInfo: userData.bondInfo?.trim() || '',
        hourlyRate: userData.hourlyRate || 0,
        mileageRate: userData.mileageRate || 0
      }),

      // Client specific fields (for attorneys/legal staff)
      ...(userData.role === USER_ROLES.CLIENT && {
        lawFirm: userData.lawFirm?.trim() || '',
        barNumber: userData.barNumber?.trim() || '',
        practiceAreas: userData.practiceAreas || [],
        billingAddress: userData.billingAddress?.trim() || '',
        paymentMethod: userData.paymentMethod || 'invoice'
      }),
      
      // Permissions
      permissions: getPermissionsForRole(userData.role),
      customPermissions: userData.customPermissions || [],
      
      // Status
      status: userData.status || 'active', // active, inactive, suspended
      isVerified: userData.isVerified !== false, // default true
      emailVerifiedAt: userData.isVerified !== false ? new Date().toISOString() : null,
      
      // Settings
      notificationSettings: {
        email: userData.notificationSettings?.email !== false, // default true
        sms: userData.notificationSettings?.sms || false,
        push: userData.notificationSettings?.push !== false, // default true
        jobUpdates: userData.notificationSettings?.jobUpdates !== false,
        hiveAlerts: userData.notificationSettings?.hiveAlerts !== false
      },
      
      // Metadata
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: null,
      lastActiveAt: new Date().toISOString()
    };

    users.push(newUser);
    await writeUsers(users);
    
    console.log('User created successfully:', newUser.id);

    // Remove password from response
    const { password: _, ...userResponse } = newUser;

    res.json({
      success: true,
      user: userResponse,
      generatedPassword: userData.password ? null : password, // Only return generated password
      message: 'User created successfully'
    });

  } catch (error) {
    console.error('Failed to create user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create user'
    });
  }
};

// Authenticate user
export const authenticateUser: RequestHandler = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    const users = await readUsers();
    const user = users.find((u: any) => 
      u.email.toLowerCase() === email.toLowerCase() && 
      u.password === password
    );
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        error: 'Account is not active'
      });
    }

    // Update last login
    const userIndex = users.findIndex((u: any) => u.id === user.id);
    users[userIndex].lastLoginAt = new Date().toISOString();
    users[userIndex].lastActiveAt = new Date().toISOString();
    await writeUsers(users);

    // Remove password from response
    const { password: _, ...userResponse } = users[userIndex];

    res.json({
      success: true,
      user: userResponse,
      message: 'Authentication successful'
    });

  } catch (error) {
    console.error('Failed to authenticate user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to authenticate user'
    });
  }
};

// Update user
export const updateUser: RequestHandler = async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;
    
    const users = await readUsers();
    const userIndex = users.findIndex((user: any) => user.id === userId);
    
    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Don't allow updating certain protected fields through this endpoint
    const protectedFields = ['id', 'createdAt', 'permissions'];
    protectedFields.forEach(field => delete updates[field]);

    // Update user while preserving protected fields
    const updatedUser = {
      ...users[userIndex],
      ...updates,
      id: users[userIndex].id,
      createdAt: users[userIndex].createdAt,
      updatedAt: new Date().toISOString()
    };

    // Update permissions if role changed
    if (updates.role && updates.role !== users[userIndex].role) {
      updatedUser.permissions = getPermissionsForRole(updates.role);
    }

    users[userIndex] = updatedUser;
    await writeUsers(users);

    // Remove password from response
    const { password, ...userResponse } = updatedUser;

    res.json({
      success: true,
      user: userResponse,
      message: 'User updated successfully'
    });

  } catch (error) {
    console.error('Failed to update user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user'
    });
  }
};

// Delete user
export const deleteUser: RequestHandler = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const users = await readUsers();
    const userIndex = users.findIndex((user: any) => user.id === userId);
    
    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const deletedUser = users[userIndex];
    users.splice(userIndex, 1);
    await writeUsers(users);

    res.json({
      success: true,
      message: 'User deleted successfully',
      user: { id: deletedUser.id, email: deletedUser.email }
    });

  } catch (error) {
    console.error('Failed to delete user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete user'
    });
  }
};

// Get user by ID
export const getUser: RequestHandler = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const users = await readUsers();
    const user = users.find((u: any) => u.id === userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Remove password from response
    const { password, ...userResponse } = user;

    res.json({
      success: true,
      user: userResponse
    });

  } catch (error) {
    console.error('Failed to get user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user'
    });
  }
};
