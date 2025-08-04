import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../components/ui/table';
import {
  Building,
  DollarSign,
  Users,
  TrendingUp,
  Activity,
  Crown,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  Database,
  BarChart3
} from 'lucide-react';
import { toast } from 'sonner';
import { logAuditEvent, validateSession } from '../../utils/soc2Security';

interface Workspace {
  id: string;
  firmName: string;
  ownerEmail: string;
  subscriptionPlanId: string;
  subscriptionStatus: string;
  subscriptionEndDate?: string;
  currentJobsThisMonth: number;
  storageUsedBytes?: number;
  createdAt: string;
  totalRevenue: number;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  jobsPerMonth: number;
}

const AdminDashboard = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);

  // Log admin dashboard access
  useEffect(() => {
    const logAdminAccess = async () => {
      const session = validateSession();
      if (session) {
        await logAuditEvent({
          eventType: 'admin_dashboard_access',
          userId: session.userId,
          userRole: session.role,
          resource: '/admin/dashboard',
          action: 'view',
          details: {
            timestamp: new Date().toISOString(),
            dashboardSection: 'business_overview'
          }
        });
      }
    };
    logAdminAccess();
  }, []);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Load workspaces (subscribers)
      const workspacesResponse = await fetch('/api/workspaces');
      if (!workspacesResponse.ok) {
        throw new Error(`Failed to fetch workspaces: ${workspacesResponse.status}`);
      }
      const workspacesResult = await workspacesResponse.json();

      // Load subscription plans
      const plansResponse = await fetch('/api/subscription-plans');
      if (!plansResponse.ok) {
        throw new Error(`Failed to fetch plans: ${plansResponse.status}`);
      }
      const plansResult = await plansResponse.json();

      if (workspacesResult.success) {
        setWorkspaces(workspacesResult.workspaces || []);
      }

      if (plansResult.success) {
        setSubscriptionPlans(plansResult.plans || []);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
      // Set empty arrays to prevent undefined errors
      setWorkspaces([]);
      setSubscriptionPlans([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate business metrics
  const businessMetrics = useMemo(() => {
    const totalSubscribers = workspaces.length;
    const activeSubscribers = workspaces.filter(w => w.subscriptionStatus === 'active').length;
    const trialSubscribers = workspaces.filter(w => w.subscriptionStatus === 'trial').length;
    const churnedSubscribers = workspaces.filter(w => ['cancelled', 'suspended'].includes(w.subscriptionStatus)).length;
    
    // Monthly Recurring Revenue (MRR)
    const mrr = workspaces
      .filter(w => w.subscriptionStatus === 'active')
      .reduce((total, workspace) => {
        const plan = subscriptionPlans.find(p => p.id === workspace.subscriptionPlanId);
        return total + (plan ? plan.price : 0);
      }, 0);
    
    // Total storage usage across all subscribers
    const totalStorageGB = workspaces.reduce((total, w) => {
      return total + ((w.storageUsedBytes || 0) / (1024 * 1024 * 1024));
    }, 0);
    
    // Average usage rate across subscribers
    const usageRates = workspaces.map(workspace => {
      const plan = subscriptionPlans.find(p => p.id === workspace.subscriptionPlanId);
      if (plan && plan.jobsPerMonth !== -1) {
        return (workspace.currentJobsThisMonth / plan.jobsPerMonth) * 100;
      }
      return 0;
    }).filter(rate => rate > 0);
    
    const avgUsageRate = usageRates.length > 0 
      ? usageRates.reduce((sum, rate) => sum + rate, 0) / usageRates.length 
      : 0;
    
    // High usage subscribers (over 80% of plan)
    const highUsageSubscribers = workspaces.filter(workspace => {
      const plan = subscriptionPlans.find(p => p.id === workspace.subscriptionPlanId);
      if (plan && plan.jobsPerMonth !== -1) {
        return (workspace.currentJobsThisMonth / plan.jobsPerMonth) > 0.8;
      }
      return false;
    }).length;
    
    return {
      totalSubscribers,
      activeSubscribers,
      trialSubscribers,
      churnedSubscribers,
      mrr,
      totalStorageGB,
      avgUsageRate,
      highUsageSubscribers
    };
  }, [workspaces, subscriptionPlans]);

  // Recent activity and alerts
  const recentActivity = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const newSubscribers = workspaces.filter(w => 
      new Date(w.createdAt) > thirtyDaysAgo
    );
    
    const expiringTrials = workspaces.filter(w => 
      w.subscriptionStatus === 'trial' && 
      w.subscriptionEndDate && 
      new Date(w.subscriptionEndDate) < new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    );
    
    return {
      newSubscribers,
      expiringTrials
    };
  }, [workspaces]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading platform metrics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Platform Overview</h1>
          <p className="text-slate-600">SaaS business metrics and subscriber management</p>
        </div>
        <Button onClick={loadDashboardData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      {/* Key Business Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Subscribers</p>
                <p className="text-3xl font-bold text-slate-900">{businessMetrics.totalSubscribers}</p>
                <p className="text-sm text-slate-600 mt-1">
                  <span className="text-green-600">{businessMetrics.activeSubscribers} active</span> • 
                  <span className="text-blue-600 ml-1">{businessMetrics.trialSubscribers} trial</span>
                </p>
              </div>
              <Building className="h-12 w-12 text-slate-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Monthly Recurring Revenue</p>
                <p className="text-3xl font-bold text-green-600">${businessMetrics.mrr.toLocaleString()}</p>
                <p className="text-sm text-slate-600 mt-1">
                  ${(businessMetrics.mrr * 12).toLocaleString()} ARR
                </p>
              </div>
              <DollarSign className="h-12 w-12 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Platform Storage</p>
                <p className="text-3xl font-bold text-purple-600">{businessMetrics.totalStorageGB.toFixed(1)} GB</p>
                <p className="text-sm text-slate-600 mt-1">
                  S3 usage across all subscribers
                </p>
              </div>
              <Database className="h-12 w-12 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Avg Plan Usage</p>
                <p className="text-3xl font-bold text-orange-600">{Math.round(businessMetrics.avgUsageRate)}%</p>
                <p className="text-sm text-slate-600 mt-1">
                  {businessMetrics.highUsageSubscribers} near plan limits
                </p>
              </div>
              <BarChart3 className="h-12 w-12 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-yellow-500" />
              Platform Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.expiringTrials.length > 0 ? (
              <div className="border border-yellow-200 bg-yellow-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-yellow-600 mr-2" />
                  <span className="font-medium text-yellow-800">
                    {recentActivity.expiringTrials.length} trial{recentActivity.expiringTrials.length > 1 ? 's' : ''} expiring soon
                  </span>
                </div>
                <div className="mt-2 space-y-1">
                  {recentActivity.expiringTrials.slice(0, 3).map(workspace => (
                    <p key={workspace.id} className="text-sm text-yellow-700">
                      {workspace.firmName} - expires {new Date(workspace.subscriptionEndDate || '').toLocaleDateString()}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center text-green-600">
                <CheckCircle className="h-4 w-4 mr-2" />
                <span>No immediate alerts</span>
              </div>
            )}

            {businessMetrics.highUsageSubscribers > 0 && (
              <div className="border border-orange-200 bg-orange-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <TrendingUp className="h-4 w-4 text-orange-600 mr-2" />
                  <span className="font-medium text-orange-800">
                    {businessMetrics.highUsageSubscribers} subscriber{businessMetrics.highUsageSubscribers > 1 ? 's' : ''} near plan limits
                  </span>
                </div>
                <p className="text-sm text-orange-700 mt-1">
                  Consider reaching out for upsell opportunities
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="h-5 w-5 mr-2 text-blue-500" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.newSubscribers.length > 0 ? (
                <div>
                  <h4 className="font-medium text-slate-900 mb-2">New Subscribers (Last 30 days)</h4>
                  <div className="space-y-2">
                    {recentActivity.newSubscribers.slice(0, 5).map(workspace => (
                      <div key={workspace.id} className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">{workspace.firmName}</span>
                        <Badge variant="outline" className="text-green-600">
                          {new Date(workspace.createdAt).toLocaleDateString()}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 text-sm">No new subscribers in the last 30 days</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Subscribers by Revenue */}
      <Card>
        <CardHeader>
          <CardTitle>Top Subscribers by Plan Value</CardTitle>
          <CardDescription>Highest value subscribers and their usage patterns</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subscriber</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Usage This Month</TableHead>
                <TableHead>Storage</TableHead>
                <TableHead>Monthly Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workspaces
                .sort((a, b) => {
                  const planA = subscriptionPlans.find(p => p.id === a.subscriptionPlanId);
                  const planB = subscriptionPlans.find(p => p.id === b.subscriptionPlanId);
                  return (planB?.price || 0) - (planA?.price || 0);
                })
                .slice(0, 10)
                .map(workspace => {
                  const plan = subscriptionPlans.find(p => p.id === workspace.subscriptionPlanId);
                  const storageGB = (workspace.storageUsedBytes || 0) / (1024 * 1024 * 1024);
                  const usagePercent = plan && plan.jobsPerMonth !== -1 
                    ? Math.round((workspace.currentJobsThisMonth / plan.jobsPerMonth) * 100)
                    : 0;
                  
                  return (
                    <TableRow key={workspace.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{workspace.firmName}</p>
                          <p className="text-sm text-slate-500">{workspace.ownerEmail}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{plan?.name || workspace.subscriptionPlanId}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={
                          workspace.subscriptionStatus === 'active' ? 'bg-green-100 text-green-800' :
                          workspace.subscriptionStatus === 'trial' ? 'bg-blue-100 text-blue-800' :
                          'bg-red-100 text-red-800'
                        }>
                          {workspace.subscriptionStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <span>{workspace.currentJobsThisMonth}</span>
                          {plan && plan.jobsPerMonth !== -1 && (
                            <span className="text-sm text-slate-500">/ {plan.jobsPerMonth}</span>
                          )}
                          {usagePercent > 0 && (
                            <Badge variant="outline" className={
                              usagePercent > 90 ? 'text-red-600 border-red-300' :
                              usagePercent > 70 ? 'text-yellow-600 border-yellow-300' :
                              'text-green-600 border-green-300'
                            }>
                              {usagePercent}%
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{storageGB.toFixed(2)} GB</span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-green-600">${plan?.price || 0}</span>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
