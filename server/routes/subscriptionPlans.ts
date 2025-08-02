import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const PLANS_FILE = path.join(DATA_DIR, 'subscriptionPlans.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read plans from file
const readPlans = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(PLANS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // Return default plans if file doesn't exist
    return getDefaultPlans();
  }
};

// Helper function to write plans to file
const writePlans = async (plans: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(PLANS_FILE, JSON.stringify(plans, null, 2));
  } catch (error) {
    console.error('Failed to write plans file:', error);
    throw error;
  }
};

// Default subscription plans
const getDefaultPlans = () => [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Perfect for small process service firms getting started',
    price: 49.99,
    billingPeriod: 'monthly',
    jobsPerMonth: 50,
    features: [
      'Up to 50 jobs per month',
      'Basic job management',
      'Client portal access',
      'Email notifications',
      'Standard support',
      'Basic reporting'
    ],
    limitations: {
      maxUsers: 3,
      maxClients: 100,
      maxServers: 5,
      hiveAccess: false,
      customBranding: false,
      apiAccess: false,
      advancedReporting: false
    },
    isPopular: false,
    sortOrder: 1,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'Ideal for growing firms with moderate volume',
    price: 149.99,
    billingPeriod: 'monthly',
    jobsPerMonth: 200,
    features: [
      'Up to 200 jobs per month',
      'Advanced job management',
      'Client portal access',
      'SMS & Email notifications',
      'Priority support',
      'Advanced reporting',
      'Hive job broadcasting',
      'Custom branding'
    ],
    limitations: {
      maxUsers: 10,
      maxClients: 500,
      maxServers: 20,
      hiveAccess: true,
      customBranding: true,
      apiAccess: false,
      advancedReporting: true
    },
    isPopular: true,
    sortOrder: 2,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'For large firms with high volume needs',
    price: 399.99,
    billingPeriod: 'monthly',
    jobsPerMonth: 1000,
    features: [
      'Up to 1,000 jobs per month',
      'Full platform access',
      'White-label client portals',
      'Multi-channel notifications',
      'Dedicated support',
      'Custom reporting & analytics',
      'Full Hive access',
      'API access',
      'Custom integrations',
      'Advanced user management'
    ],
    limitations: {
      maxUsers: 50,
      maxClients: 2000,
      maxServers: 100,
      hiveAccess: true,
      customBranding: true,
      apiAccess: true,
      advancedReporting: true
    },
    isPopular: false,
    sortOrder: 3,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'unlimited',
    name: 'Unlimited',
    description: 'For enterprise clients with unlimited job requirements',
    price: 999.99,
    billingPeriod: 'monthly',
    jobsPerMonth: -1, // -1 means unlimited
    features: [
      'Unlimited jobs per month',
      'Full platform access',
      'White-label everything',
      'All notification channels',
      '24/7 dedicated support',
      'Custom development',
      'Full Hive management',
      'Full API access',
      'Custom integrations',
      'Unlimited users',
      'SLA guarantees'
    ],
    limitations: {
      maxUsers: -1, // unlimited
      maxClients: -1, // unlimited
      maxServers: -1, // unlimited
      hiveAccess: true,
      customBranding: true,
      apiAccess: true,
      advancedReporting: true
    },
    isPopular: false,
    sortOrder: 4,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Get all subscription plans
export const getSubscriptionPlans: RequestHandler = async (req, res) => {
  try {
    const plans = await readPlans();
    
    // Filter to only active plans for public API
    const activePlans = plans.filter((plan: any) => plan.isActive);
    
    res.json({
      success: true,
      plans: activePlans.sort((a: any, b: any) => a.sortOrder - b.sortOrder),
      total: activePlans.length
    });
  } catch (error) {
    console.error('Failed to get subscription plans:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get subscription plans'
    });
  }
};

// Get all plans (including inactive) - Admin only
export const getAllSubscriptionPlans: RequestHandler = async (req, res) => {
  try {
    const plans = await readPlans();
    
    res.json({
      success: true,
      plans: plans.sort((a: any, b: any) => a.sortOrder - b.sortOrder),
      total: plans.length
    });
  } catch (error) {
    console.error('Failed to get all subscription plans:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get subscription plans'
    });
  }
};

// Create new subscription plan
export const createSubscriptionPlan: RequestHandler = async (req, res) => {
  try {
    const planData = req.body;
    console.log('Creating subscription plan with data:', planData);
    
    // Validate required fields
    const missingFields = [];
    if (!planData.name || !planData.name.trim()) {
      missingFields.push('name');
    }
    if (!planData.price || planData.price < 0) {
      missingFields.push('price');
    }
    if (!planData.jobsPerMonth || planData.jobsPerMonth < -1) {
      missingFields.push('jobsPerMonth');
    }
    
    if (missingFields.length > 0) {
      console.error('Plan creation validation failed. Missing fields:', missingFields);
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')} are required`
      });
    }

    const plans = await readPlans();
    
    // Generate ID from name
    const generateId = (name: string) => {
      return name.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    };

    let planId = generateId(planData.name);
    let idCounter = 1;
    while (plans.find((plan: any) => plan.id === planId)) {
      planId = `${generateId(planData.name)}-${idCounter}`;
      idCounter++;
    }

    // Create new plan
    const newPlan = {
      id: planId,
      name: planData.name.trim(),
      description: planData.description?.trim() || '',
      price: parseFloat(planData.price),
      billingPeriod: planData.billingPeriod || 'monthly',
      jobsPerMonth: parseInt(planData.jobsPerMonth),
      features: planData.features || [],
      limitations: {
        maxUsers: parseInt(planData.limitations?.maxUsers) || 10,
        maxClients: parseInt(planData.limitations?.maxClients) || 100,
        maxServers: parseInt(planData.limitations?.maxServers) || 10,
        hiveAccess: !!planData.limitations?.hiveAccess,
        customBranding: !!planData.limitations?.customBranding,
        apiAccess: !!planData.limitations?.apiAccess,
        advancedReporting: !!planData.limitations?.advancedReporting
      },
      isPopular: !!planData.isPopular,
      sortOrder: parseInt(planData.sortOrder) || plans.length + 1,
      isActive: planData.isActive !== false, // default true
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    plans.push(newPlan);
    await writePlans(plans);
    
    console.log('Subscription plan created successfully:', newPlan.id);

    res.json({
      success: true,
      plan: newPlan,
      message: 'Subscription plan created successfully'
    });

  } catch (error) {
    console.error('Failed to create subscription plan:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create subscription plan'
    });
  }
};

// Update subscription plan
export const updateSubscriptionPlan: RequestHandler = async (req, res) => {
  try {
    const { planId } = req.params;
    const updates = req.body;
    
    const plans = await readPlans();
    const planIndex = plans.findIndex((plan: any) => plan.id === planId);
    
    if (planIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Subscription plan not found'
      });
    }

    // Update plan while preserving ID and createdAt
    const updatedPlan = {
      ...plans[planIndex],
      ...updates,
      id: plans[planIndex].id, // Preserve original ID
      createdAt: plans[planIndex].createdAt, // Preserve creation date
      updatedAt: new Date().toISOString()
    };

    plans[planIndex] = updatedPlan;
    await writePlans(plans);

    res.json({
      success: true,
      plan: updatedPlan,
      message: 'Subscription plan updated successfully'
    });

  } catch (error) {
    console.error('Failed to update subscription plan:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update subscription plan'
    });
  }
};

// Delete subscription plan
export const deleteSubscriptionPlan: RequestHandler = async (req, res) => {
  try {
    const { planId } = req.params;
    
    const plans = await readPlans();
    const planIndex = plans.findIndex((plan: any) => plan.id === planId);
    
    if (planIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Subscription plan not found'
      });
    }

    const deletedPlan = plans[planIndex];
    plans.splice(planIndex, 1);
    await writePlans(plans);

    res.json({
      success: true,
      message: 'Subscription plan deleted successfully',
      plan: deletedPlan
    });

  } catch (error) {
    console.error('Failed to delete subscription plan:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete subscription plan'
    });
  }
};

// Initialize default plans if none exist
export const initializeDefaultPlans: RequestHandler = async (req, res) => {
  try {
    const existingPlans = await readPlans();
    
    if (existingPlans.length === 0) {
      const defaultPlans = getDefaultPlans();
      await writePlans(defaultPlans);
      
      res.json({
        success: true,
        message: 'Default subscription plans initialized',
        plans: defaultPlans
      });
    } else {
      res.json({
        success: true,
        message: 'Subscription plans already exist',
        plans: existingPlans
      });
    }
  } catch (error) {
    console.error('Failed to initialize default plans:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize default plans'
    });
  }
};
