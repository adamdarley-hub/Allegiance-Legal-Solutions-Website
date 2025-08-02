import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');

// Initialize the complete multi-tenant system
export const initializeSystem: RequestHandler = async (req, res) => {
  try {
    console.log('Initializing multi-tenant SaaS system...');
    
    // Initialize subscription plans
    const plansResponse = await fetch('http://localhost:3000/api/admin/subscription-plans/initialize', {
      method: 'POST'
    });
    
    console.log('Subscription plans initialized');
    
    // Create a demo workspace
    const demoWorkspace = {
      firmName: 'Demo Process Services LLC',
      ownerName: 'John Demo',
      ownerEmail: 'demo@processservices.com',
      ownerPhone: '(555) 123-4567',
      businessAddress: '123 Business Street, Austin, TX 78701',
      businessPhone: '(555) 123-4567',
      businessWebsite: 'https://demoprocessservices.com',
      subscriptionPlanId: 'professional',
      allowHiveJobs: true
    };

    const workspaceResponse = await fetch('http://localhost:3000/api/workspaces/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(demoWorkspace)
    });

    let workspaceResult;
    if (workspaceResponse.ok) {
      workspaceResult = await workspaceResponse.json();
      console.log('Demo workspace created:', workspaceResult.workspace?.id);
    }

    // Create demo users
    const demoUsers = [
      {
        email: 'admin@processservices.com',
        name: 'John Demo',
        role: 'workspace_owner',
        workspaceId: workspaceResult?.workspace?.id,
        password: 'demo123',
        phone: '(555) 123-4567'
      },
      {
        email: 'server1@processservices.com',
        name: 'Mike Server',
        role: 'process_server',
        workspaceId: workspaceResult?.workspace?.id,
        password: 'server123',
        phone: '(555) 234-5678',
        location: 'Austin, TX',
        coverageAreas: ['Austin', 'Round Rock', 'Cedar Park'],
        skills: ['Standard Service', 'Rush Service', 'Skiptracing']
      }
    ];

    for (const user of demoUsers) {
      try {
        await fetch('http://localhost:3000/api/users/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(user)
        });
        console.log('Created demo user:', user.email);
      } catch (error) {
        console.error('Failed to create demo user:', user.email, error);
      }
    }

    res.json({
      success: true,
      message: 'Multi-tenant SaaS system initialized successfully',
      data: {
        subscriptionPlans: 'initialized',
        demoWorkspace: workspaceResult?.workspace?.id,
        demoUsers: demoUsers.length
      }
    });

  } catch (error) {
    console.error('Failed to initialize system:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize system'
    });
  }
};

// Get system status
export const getSystemStatus: RequestHandler = async (req, res) => {
  try {
    const status = {
      dataDirectory: await fs.access(DATA_DIR).then(() => true).catch(() => false),
      subscriptionPlans: 0,
      workspaces: 0,
      users: 0,
      hiveJobs: 0
    };

    // Count subscription plans
    try {
      const plansData = await fs.readFile(path.join(DATA_DIR, 'subscriptionPlans.json'), 'utf-8');
      status.subscriptionPlans = JSON.parse(plansData).length;
    } catch {}

    // Count workspaces
    try {
      const workspacesData = await fs.readFile(path.join(DATA_DIR, 'workspaces.json'), 'utf-8');
      status.workspaces = JSON.parse(workspacesData).length;
    } catch {}

    // Count users
    try {
      const usersData = await fs.readFile(path.join(DATA_DIR, 'users.json'), 'utf-8');
      status.users = JSON.parse(usersData).length;
    } catch {}

    // Count hive jobs
    try {
      const hiveJobsData = await fs.readFile(path.join(DATA_DIR, 'hiveJobs.json'), 'utf-8');
      status.hiveJobs = JSON.parse(hiveJobsData).length;
    } catch {}

    res.json({
      success: true,
      status
    });

  } catch (error) {
    console.error('Failed to get system status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get system status'
    });
  }
};
