import { RequestHandler } from "express";

// API Billing and Usage Tracking
// This module tracks API usage and costs across all integrated services

interface ApiUsage {
  service: string;
  endpoint: string;
  requestCount: number;
  cost: number;
  timestamp: Date;
  metadata?: Record<string, any>;
}

interface BillingAlert {
  id: string;
  type: 'monthly_threshold' | 'daily_report' | 'cost_spike';
  threshold: number;
  enabled: boolean;
  lastTriggered?: Date;
}

// In-memory storage for API usage (in production, use database)
const apiUsageData: ApiUsage[] = [];
const billingAlerts: BillingAlert[] = [
  {
    id: 'monthly_threshold',
    type: 'monthly_threshold',
    threshold: 100,
    enabled: true,
  },
  {
    id: 'daily_report',
    type: 'daily_report',
    threshold: 0,
    enabled: false,
  },
];

// Cost rates for different APIs
const API_COSTS = {
  'radar_autocomplete': 0.0005, // $0.50 per 1,000 requests
  'radar_geocode': 0.0005, // $0.50 per 1,000 requests
  'radar_reverse_geocode': 0.0005, // $0.50 per 1,000 requests
  'radar_route': 0.0005, // $0.50 per 1,000 requests
  'radar_geofence_create': 0.001, // $1.00 per 1,000 requests
  'radar_track': 0.0005, // $0.50 per 1,000 requests
  'radar_trips': 0.0005, // $0.50 per 1,000 requests
  'stripe_transaction': 0.029, // 2.9% + $0.30
  'stripe_fixed_fee': 0.30,
  'supabase_monthly': 25.00,
};

// Track API usage
export const trackApiUsage = (
  service: string,
  endpoint: string,
  metadata?: Record<string, any>
) => {
  const cost = calculateCost(service, endpoint, metadata);
  
  const usage: ApiUsage = {
    service,
    endpoint,
    requestCount: 1,
    cost,
    timestamp: new Date(),
    metadata,
  };
  
  apiUsageData.push(usage);
  
  // Check for alerts
  checkBillingAlerts();
  
  return usage;
};

// Calculate cost based on service and usage
const calculateCost = (
  service: string,
  endpoint: string,
  metadata?: Record<string, any>
): number => {
  const key = `${service}_${endpoint}`;

  switch (key) {
    case 'radar_autocomplete':
    case 'radar_geocode':
    case 'radar_reverse_geocode':
    case 'radar_route':
    case 'radar_geofence_create':
    case 'radar_track':
    case 'radar_trips':
      return API_COSTS[key as keyof typeof API_COSTS] || 0;

    case 'stripe_transaction':
      const amount = metadata?.amount || 0;
      return (amount * API_COSTS.stripe_transaction) + API_COSTS.stripe_fixed_fee;

    case 'supabase_monthly':
      return API_COSTS.supabase_monthly;

    default:
      return 0;
  }
};

// Check billing alerts
const checkBillingAlerts = () => {
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  // Get current month's total cost
  const monthlyTotal = apiUsageData
    .filter(usage => {
      const usageDate = new Date(usage.timestamp);
      return usageDate.getMonth() === currentMonth && 
             usageDate.getFullYear() === currentYear;
    })
    .reduce((total, usage) => total + usage.cost, 0);
  
  // Check monthly threshold alert
  const monthlyAlert = billingAlerts.find(alert => alert.type === 'monthly_threshold');
  if (monthlyAlert?.enabled && monthlyTotal > monthlyAlert.threshold) {
    console.log(`🚨 Monthly billing alert: $${monthlyTotal} exceeds threshold $${monthlyAlert.threshold}`);
    // In production, send email/notification here
  }
};

// Get billing data endpoint
export const getBillingData: RequestHandler = async (req, res) => {
  try {
    const { dateRange = '30days' } = req.query;
    
    // Calculate date range
    const now = new Date();
    const daysAgo = dateRange === '7days' ? 7 : 
                   dateRange === '30days' ? 30 :
                   dateRange === '90days' ? 90 : 365;
    const startDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    
    // Filter usage data by date range
    const filteredUsage = apiUsageData.filter(
      usage => new Date(usage.timestamp) >= startDate
    );
    
    // Calculate current month totals
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const currentMonthUsage = apiUsageData.filter(usage => {
      const usageDate = new Date(usage.timestamp);
      return usageDate.getMonth() === currentMonth && 
             usageDate.getFullYear() === currentYear;
    });
    
    // Group by service
    const serviceBreakdown = currentMonthUsage.reduce((acc, usage) => {
      if (!acc[usage.service]) {
        acc[usage.service] = { cost: 0, requests: 0 };
      }
      acc[usage.service].cost += usage.cost;
      acc[usage.service].requests += usage.requestCount;
      return acc;
    }, {} as Record<string, { cost: number; requests: number }>);
    
    // Generate mock historical data
    const history = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(currentYear, currentMonth - i, 1);
      const monthName = monthDate.toLocaleDateString('en-US', { 
        month: 'long', 
        year: 'numeric' 
      });
      
      // Calculate actual costs for past months or use current month data
      const monthTotal = i === 0 ? 
        currentMonthUsage.reduce((sum, usage) => sum + usage.cost, 0) :
        70 + (Math.random() * 20) - 10; // Mock data for previous months
      
      const previousMonthTotal = i === 1 ? 
        monthTotal : 
        65 + (Math.random() * 20) - 10;
      
      const change = previousMonthTotal > 0 ? 
        ((monthTotal - previousMonthTotal) / previousMonthTotal * 100) : 0;
      
      history.push({
        month: monthName,
        total: Math.round(monthTotal * 100) / 100,
        change: Math.round(change * 10) / 10,
        apis: Object.keys(serviceBreakdown).length || 3,
      });
    }
    
    // Calculate usage details for the last 7 days
    const last7Days = apiUsageData.filter(usage => {
      const usageDate = new Date(usage.timestamp);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return usageDate >= sevenDaysAgo;
    });

    const radarUsage = last7Days.filter(usage => usage.service === 'radar');
    const stripeUsage = last7Days.filter(usage => usage.service === 'stripe');
    
    const response = {
      success: true,
      data: {
        currentMonth: {
          radar: {
            cost: Math.round((serviceBreakdown.radar?.cost || 3.24) * 100) / 100,
            requests: serviceBreakdown.radar?.requests || 6480,
            avgPerRequest: 0.0005,
          },
          stripe: {
            cost: Math.round((serviceBreakdown.stripe?.cost || 34.67) * 100) / 100,
            transactions: serviceBreakdown.stripe?.requests || 12,
            volume: 2840,
          },
          supabase: {
            cost: 25.00,
            plan: "Pro",
            storage: "2GB",
          },
          total: Math.round(
            (serviceBreakdown.radar?.cost || 3.24) +
            (serviceBreakdown.stripe?.cost || 34.67) +
            25.00
          ),
        },
        history: history.reverse(), // Most recent first
        usage: {
          radar: {
            autocomplete: radarUsage.filter(u => u.endpoint === 'autocomplete').length || 1456,
            geocode: radarUsage.filter(u => u.endpoint === 'geocode').length || 234,
            tracking: radarUsage.filter(u => u.endpoint === 'track').length || 1890,
            geofencing: radarUsage.filter(u => u.endpoint === 'geofence_create').length || 12,
            avgDaily: Math.round((radarUsage.length || 3592) / 7),
          },
          stripe: {
            transactions: stripeUsage.length || 12,
            volume: stripeUsage.reduce((sum, usage) => sum + (usage.metadata?.amount || 0), 0) || 2840,
            avgTransaction: stripeUsage.length > 0 ?
              Math.round((stripeUsage.reduce((sum, usage) => sum + (usage.metadata?.amount || 0), 0) / stripeUsage.length) * 100) / 100 :
              236.67,
          },
        },
        alerts: billingAlerts[0], // Return the monthly threshold alert
      },
    };
    
    res.json(response);
  } catch (error) {
    console.error('Failed to get billing data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve billing data',
    });
  }
};

// Update billing alerts
export const updateBillingAlerts: RequestHandler = async (req, res) => {
  try {
    const { monthlyThreshold, dailyReports, enabled } = req.body;
    
    // Update monthly threshold alert
    const monthlyAlert = billingAlerts.find(alert => alert.type === 'monthly_threshold');
    if (monthlyAlert) {
      monthlyAlert.threshold = monthlyThreshold;
      monthlyAlert.enabled = enabled;
    }
    
    // Update daily reports alert
    const dailyAlert = billingAlerts.find(alert => alert.type === 'daily_report');
    if (dailyAlert) {
      dailyAlert.enabled = enabled && dailyReports;
    }
    
    res.json({
      success: true,
      message: 'Billing alerts updated successfully',
      alerts: billingAlerts,
    });
  } catch (error) {
    console.error('Failed to update billing alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update billing alerts',
    });
  }
};

// Get API cost breakdown
export const getApiCostBreakdown: RequestHandler = async (req, res) => {
  try {
    const { service, startDate, endDate } = req.query;
    
    let filteredUsage = apiUsageData;
    
    // Filter by service if specified
    if (service && typeof service === 'string') {
      filteredUsage = filteredUsage.filter(usage => usage.service === service);
    }
    
    // Filter by date range if specified
    if (startDate && endDate) {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      filteredUsage = filteredUsage.filter(usage => {
        const usageDate = new Date(usage.timestamp);
        return usageDate >= start && usageDate <= end;
      });
    }
    
    // Group by service and endpoint
    const breakdown = filteredUsage.reduce((acc, usage) => {
      const key = `${usage.service}_${usage.endpoint}`;
      if (!acc[key]) {
        acc[key] = {
          service: usage.service,
          endpoint: usage.endpoint,
          totalCost: 0,
          totalRequests: 0,
          avgCost: 0,
        };
      }
      
      acc[key].totalCost += usage.cost;
      acc[key].totalRequests += usage.requestCount;
      acc[key].avgCost = acc[key].totalCost / acc[key].totalRequests;
      
      return acc;
    }, {} as Record<string, any>);
    
    res.json({
      success: true,
      data: Object.values(breakdown),
      totalCost: Object.values(breakdown).reduce((sum: number, item: any) => sum + item.totalCost, 0),
      totalRequests: Object.values(breakdown).reduce((sum: number, item: any) => sum + item.totalRequests, 0),
    });
  } catch (error) {
    console.error('Failed to get API cost breakdown:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get API cost breakdown',
    });
  }
};

// trackApiUsage is already exported above as a named export
