import { RequestHandler } from "express";
import { v4 as uuidv4 } from 'uuid';
import { promises as fs } from "fs";
import path from "path";

// Fallback local storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const WORKSPACES_FILE = path.join(DATA_DIR, 'workspaces.json');

// Check if Supabase is configured
const isSupabaseConfigured = () => {
  // Force local file storage for now due to Supabase connection issues
  console.log('Forcing local file storage (Supabase connection failing)');
  return false;

  // Original implementation (commented out)
  // const supabaseUrl = process.env.SUPABASE_URL;
  // const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // const isConfigured = supabaseUrl &&
  //        supabaseServiceKey &&
  //        !supabaseUrl.includes('your-project-id') &&
  //        !supabaseServiceKey.includes('your-service-role-key');
  //
  // console.log('Supabase configuration check:', {
  //   hasUrl: !!supabaseUrl,
  //   hasKey: !!supabaseServiceKey,
  //   urlValid: supabaseUrl && !supabaseUrl.includes('your-project-id'),
  //   keyValid: supabaseServiceKey && !supabaseServiceKey.includes('your-service-role-key'),
  //   isConfigured
  // });
  //
  // return isConfigured;
};

// Helper function to read workspaces from local file
const readWorkspacesFromFile = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const data = await fs.readFile(WORKSPACES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Get all workspaces (admin only - for debugging)
export const getWorkspaces: RequestHandler = async (req, res) => {
  try {
    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      console.log('Supabase not configured, using local file storage for workspaces');
      const workspaces = await readWorkspacesFromFile();
      return res.json({
        success: true,
        workspaces: workspaces || [],
        source: 'local_file'
      });
    }

    // Use Supabase if configured
    const { supabase } = await import("../lib/supabase");
    const { data: workspaces, error } = await supabase
      .from('workspaces')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      workspaces: workspaces || [],
      source: 'supabase'
    });

  } catch (error) {
    console.error('Failed to get workspaces:', error);

    // Try fallback to local file if Supabase fails
    try {
      const workspaces = await readWorkspacesFromFile();
      res.json({
        success: true,
        workspaces: workspaces || [],
        source: 'local_file_fallback'
      });
    } catch (fallbackError) {
      res.status(500).json({
        success: false,
        error: 'Failed to fetch workspaces from both Supabase and local storage'
      });
    }
  }
};

// Get workspace by ID
export const getWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      console.log('Supabase not configured, using local file storage for workspace lookup');
      const workspaces = await readWorkspacesFromFile();
      const workspace = workspaces.find((w: any) => w.id === workspaceId);

      if (!workspace) {
        return res.status(404).json({
          success: false,
          error: 'Workspace not found'
        });
      }

      return res.json({
        success: true,
        workspace,
        source: 'local_file'
      });
    }

    // Use Supabase if configured
    const { supabase } = await import("../lib/supabase");
    const { data: workspace, error } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Workspace not found'
        });
      }
      throw error;
    }

    res.json({
      success: true,
      workspace
    });

  } catch (error) {
    console.error('Failed to get workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch workspace'
    });
  }
};

// Get workspace by subdomain for client branding
export const getWorkspaceBySubdomain: RequestHandler = async (req, res) => {
  try {
    const { subdomain } = req.params;

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      console.log('Supabase not configured, using local file storage for workspace lookup');
      const workspaces = await readWorkspacesFromFile();
      const workspace = workspaces.find((w: any) =>
        w.slug === subdomain ||
        w.customDomain === subdomain ||
        w.customDomain === `${subdomain}.com` ||
        w.customDomain === `www.${subdomain}.com`
      );

      if (!workspace) {
        return res.status(404).json({
          success: false,
          error: 'Workspace not found'
        });
      }

      return res.json({
        success: true,
        workspace,
        source: 'local_file'
      });
    }

    // Use Supabase if configured
    const { supabase } = await import("../lib/supabase");

    // Try to find workspace by slug first, then by custom domain
    let { data: workspace, error } = await supabase
      .from('workspaces')
      .select('*')
      .eq('slug', subdomain)
      .single();

    // If not found by slug, try custom domain
    if (error && error.code === 'PGRST116') {
      const { data: domainWorkspace, error: domainError } = await supabase
        .from('workspaces')
        .select('*')
        .or(`custom_domain.eq.${subdomain},custom_domain.eq.${subdomain}.com,custom_domain.eq.www.${subdomain}.com`)
        .single();

      if (domainError && domainError.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Workspace not found'
        });
      }

      if (domainError) {
        throw domainError;
      }

      workspace = domainWorkspace;
    } else if (error) {
      throw error;
    }

    res.json({
      success: true,
      workspace
    });

  } catch (error) {
    console.error('Failed to get workspace by subdomain:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch workspace'
    });
  }
};

// Create new workspace (auto-creation during signup)
export const createWorkspace: RequestHandler = async (req, res) => {
  try {
    const {
      firmName,
      ownerName,
      ownerEmail,
      slug
    } = req.body;

    if (!firmName || !ownerName || !ownerEmail || !slug) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: firmName, ownerName, ownerEmail, slug'
      });
    }

    // Check if slug is already taken
    const { data: existingWorkspace } = await supabase
      .from('workspaces')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existingWorkspace) {
      return res.status(400).json({
        success: false,
        error: 'Workspace slug is already taken'
      });
    }

    // Create workspace with default settings
    const workspaceData = {
      slug,
      firm_name: firmName,
      owner_name: ownerName,
      owner_email: ownerEmail,
      primary_color: '#3b82f6',
      secondary_color: '#60a5fa',
      font_family: 'Inter',
      email_notifications: true,
      sms_notifications: false,
      job_updates: true,
      hive_alerts: true,
      client_notifications: true,
      server_notifications: true,
      allow_hive_jobs: true,
      auto_assign_jobs: true,
      require_client_approval: false,
      enable_gps_tracking: false,
      enable_two_factor_auth: false,
      allow_client_portal: true,
      subscription_status: 'trial',
      subscription_start_date: new Date().toISOString(),
      subscription_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      current_jobs_this_month: 0,
      total_jobs_all_time: 0,
      total_revenue: 0,
      storage_used_bytes: 0,
      storage_quota_bytes: 5368709120, // 5GB
      custom_domain_verified: false,
      custom_domain_status: 'none',
      is_active: true,
      is_verified: false
    };

    const { data: workspace, error } = await supabase
      .from('workspaces')
      .insert([workspaceData])
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Create storage bucket for this workspace
    try {
      await supabase.storage.createBucket(`workspace-${workspace.id}`, {
        public: false,
        fileSizeLimit: 52428800, // 50MB per file
        allowedMimeTypes: ['application/pdf', 'image/*', 'text/*']
      });
    } catch (storageError) {
      console.warn('Storage bucket creation failed (may already exist):', storageError);
    }

    res.status(201).json({
      success: true,
      message: 'Workspace created successfully',
      workspace
    });

  } catch (error) {
    console.error('Failed to create workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create workspace'
    });
  }
};

// Update workspace
// Helper function to write workspaces to local file
const writeWorkspacesToFile = async (workspaces: any[]) => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(WORKSPACES_FILE, JSON.stringify(workspaces, null, 2));
  } catch (error) {
    console.error('Failed to write workspaces file:', error);
    throw error;
  }
};

export const updateWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const updates = req.body;

    console.log('UpdateWorkspace called with ID:', workspaceId);
    console.log('Updates payload keys:', Object.keys(updates));

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      console.log('Supabase not configured, using local file storage for workspace update');

      // Read existing workspaces
      const workspaces = await readWorkspacesFromFile();
      const workspaceIndex = workspaces.findIndex((w: any) => w.id === workspaceId);

      if (workspaceIndex === -1) {
        return res.status(404).json({
          success: false,
          error: 'Workspace not found'
        });
      }

      // Update the workspace with new data
      const updatedWorkspace = {
        ...workspaces[workspaceIndex],
        ...updates,
        updatedAt: new Date().toISOString()
      };

      workspaces[workspaceIndex] = updatedWorkspace;

      // Write back to file
      await writeWorkspacesToFile(workspaces);

      return res.json({
        success: true,
        message: 'Workspace updated successfully',
        workspace: updatedWorkspace,
        source: 'local_file'
      });
    }

    // Convert camelCase to snake_case for database
    const dbUpdates: any = {};
    
    // Map frontend fields to database fields
    const fieldMapping: Record<string, string> = {
      firmName: 'firm_name',
      ownerName: 'owner_name',
      ownerEmail: 'owner_email',
      ownerPhone: 'owner_phone',
      businessAddress: 'business_address',
      businessPhone: 'business_phone',
      businessWebsite: 'business_website',
      businessLicense: 'business_license',
      logoUrl: 'logo_url',
      primaryColor: 'primary_color',
      secondaryColor: 'secondary_color',
      fontFamily: 'font_family',
      customCss: 'custom_css',
      emailNotifications: 'email_notifications',
      smsNotifications: 'sms_notifications',
      jobUpdates: 'job_updates',
      hiveAlerts: 'hive_alerts',
      clientNotifications: 'client_notifications',
      serverNotifications: 'server_notifications',
      allowHiveJobs: 'allow_hive_jobs',
      autoAssignJobs: 'auto_assign_jobs',
      requireClientApproval: 'require_client_approval',
      enableGpsTracking: 'enable_gps_tracking',
      enableTwoFactorAuth: 'enable_two_factor_auth',
      allowClientPortal: 'allow_client_portal',
      jobNumberPrefix: 'job_number_prefix',
      jobNumberStarting: 'job_number_starting',
      jobNumberCurrent: 'job_number_current',
      jobNumberLength: 'job_number_length',
      jobNumberFormat: 'job_number_format',
      jobNumberSeparator: 'job_number_separator',
      customDomain: 'custom_domain',
      customDomainVerified: 'custom_domain_verified',
      customDomainStatus: 'custom_domain_status',
      customDomainDnsRecords: 'custom_domain_dns_records',
      // Client branding fields
      clientLogoUrl: 'client_logo_url',
      clientBackgroundColor: 'client_background_color',
      clientTextColor: 'client_text_color',
      clientLogoBackgroundColor: 'client_logo_background_color',
      clientFontFamily: 'client_font_family',
      clientLoginBackgroundColor: 'client_login_background_color'
    };

    // Convert fields
    Object.keys(updates).forEach(key => {
      const dbField = fieldMapping[key] || key;
      dbUpdates[dbField] = updates[key];
    });

    // Import Supabase for database operations
    const { supabase } = await import("../lib/supabase");
    const { data: workspace, error } = await supabase
      .from('workspaces')
      .update(dbUpdates)
      .eq('id', workspaceId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Workspace not found'
        });
      }
      throw error;
    }

    res.json({
      success: true,
      message: 'Workspace updated successfully',
      workspace
    });

  } catch (error) {
    console.error('Failed to update workspace:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      name: error instanceof Error ? error.name : 'Unknown error type'
    });
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update workspace'
    });
  }
};

// Delete workspace
export const deleteWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    // Delete the workspace (cascade will handle related data)
    const { error } = await supabase
      .from('workspaces')
      .delete()
      .eq('id', workspaceId);

    if (error) {
      throw error;
    }

    // Delete storage bucket
    try {
      await supabase.storage.deleteBucket(`workspace-${workspaceId}`);
    } catch (storageError) {
      console.warn('Storage bucket deletion failed:', storageError);
    }

    res.json({
      success: true,
      message: 'Workspace deleted successfully'
    });

  } catch (error) {
    console.error('Failed to delete workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete workspace'
    });
  }
};

// Update workspace usage (for tracking storage, jobs, etc.)
export const updateWorkspaceUsage: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { storageUsedBytes, jobsThisMonth, totalJobs, totalRevenue } = req.body;

    const updates: any = {};
    
    if (storageUsedBytes !== undefined) updates.storage_used_bytes = storageUsedBytes;
    if (jobsThisMonth !== undefined) updates.current_jobs_this_month = jobsThisMonth;
    if (totalJobs !== undefined) updates.total_jobs_all_time = totalJobs;
    if (totalRevenue !== undefined) updates.total_revenue = totalRevenue;

    const { data: workspace, error } = await supabase
      .from('workspaces')
      .update(updates)
      .eq('id', workspaceId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      message: 'Workspace usage updated',
      workspace
    });

  } catch (error) {
    console.error('Failed to update workspace usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update workspace usage'
    });
  }
};

// Check workspace slug availability
export const checkSlugAvailability: RequestHandler = async (req, res) => {
  try {
    const { slug } = req.body;

    if (!slug) {
      return res.status(400).json({
        success: false,
        error: 'Slug is required'
      });
    }

    const { data: existingWorkspace } = await supabase
      .from('workspaces')
      .select('id')
      .eq('slug', slug)
      .single();

    res.json({
      success: true,
      available: !existingWorkspace,
      slug
    });

  } catch (error) {
    console.error('Failed to check slug availability:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check slug availability'
    });
  }
};

// Auto-create workspace for new user signup
export const autoCreateWorkspace: RequestHandler = async (req, res) => {
  try {
    const { email, name, companyName } = req.body;

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        error: 'Email and name are required'
      });
    }

    // Generate unique slug from company name or email
    const baseSlug = (companyName || email.split('@')[0])
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    
    let slug = baseSlug;
    let counter = 1;

    // Ensure slug is unique
    while (true) {
      const { data: existing } = await supabase
        .from('workspaces')
        .select('id')
        .eq('slug', slug)
        .single();

      if (!existing) break;
      
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Create the workspace
    const createResult = await createWorkspace({
      body: {
        firmName: companyName || `${name}'s Firm`,
        ownerName: name,
        ownerEmail: email,
        slug
      }
    } as any, res as any);

    // The createWorkspace function already sends the response
    return;

  } catch (error) {
    console.error('Failed to auto-create workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to auto-create workspace'
    });
  }
};
