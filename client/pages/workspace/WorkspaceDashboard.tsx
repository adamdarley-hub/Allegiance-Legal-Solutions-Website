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
  Briefcase,
  Users,
  DollarSign,
  Activity,
  TrendingUp,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  FileText,
  Database
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

interface Job {
  id: string;
  title: string;
  client: { name: string };
  status: string;
  amount: number;
  dueDate: string;
  createdAt: string;
}

interface Client {
  id: string;
  name: string;
  email: string;
  status: string;
}

const WorkspaceDashboard = () => {
  const [workspaceInfo, setWorkspaceInfo] = useState<any>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const workspaceId = localStorage.getItem('workspaceId');

      // Load workspace info
      const workspaceResponse = await fetch(`/api/workspaces/${workspaceId}`);
      if (workspaceResponse.ok) {
        const workspaceResult = await workspaceResponse.json();
        if (workspaceResult.success) {
          setWorkspaceInfo(workspaceResult.workspace);
        }
      }

      // Load jobs
      const jobsResponse = await fetch('/api/jobs');
      if (jobsResponse.ok) {
        const jobsResult = await jobsResponse.json();
        if (jobsResult.success) {
          setJobs(jobsResult.jobs || []);
        }
      }

      // Load clients
      const clientsResponse = await fetch('/api/clients');
      if (clientsResponse.ok) {
        const clientsResult = await clientsResponse.json();
        if (clientsResult.success) {
          setClients(clientsResult.clients || []);
        }
      }

      // Auto-initialize workspace with sample data if empty (only once)
      const hasInitialized = localStorage.getItem(`workspace_${workspaceId}_initialized`);
      if ((jobs.length === 0 && clients.length === 0) && workspaceId && workspaceId !== 'demo-workspace' && !hasInitialized) {
        console.log('Workspace appears empty, initializing with sample data...');
        localStorage.setItem(`workspace_${workspaceId}_initialized`, 'true');
        try {
          const initResponse = await fetch(`/api/workspaces/${workspaceId}/initialize`, {
            method: 'POST'
          });

          if (initResponse.ok) {
            const initResult = await initResponse.json();
            if (initResult.success) {
              toast.success(`Workspace initialized with ${initResult.stats.clients} clients, ${initResult.stats.servers} servers, and ${initResult.stats.jobs} sample jobs!`);
              // Reload data after initialization
              setTimeout(() => {
                window.location.reload();
              }, 2000);
              return;
            }
          }
        } catch (initError) {
          console.error('Failed to initialize workspace:', initError);
        }
      }

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalJobs = jobs.length;
    const activeJobs = jobs.filter(job => ['pending', 'in_progress', 'assigned'].includes(job.status)).length;
    const completedJobs = jobs.filter(job => ['completed', 'served'].includes(job.status)).length;
    const totalRevenue = jobs.reduce((sum, job) => sum + (job.amount || 0), 0);
    
    const thisMonth = new Date();
    const thisMonthJobs = jobs.filter(job => {
      const jobDate = new Date(job.createdAt);
      return jobDate.getMonth() === thisMonth.getMonth() && 
             jobDate.getFullYear() === thisMonth.getFullYear();
    });
    
    const storageGB = workspaceInfo ? (workspaceInfo.storageUsedBytes || 0) / (1024 * 1024 * 1024) : 0;
    const storageQuotaGB = workspaceInfo ? (workspaceInfo.storageQuotaBytes || 0) / (1024 * 1024 * 1024) : 5;
    
    return {
      totalJobs,
      activeJobs,
      completedJobs,
      totalRevenue,
      thisMonthJobs: thisMonthJobs.length,
      storageGB,
      storageQuotaGB,
      storageUsagePercent: Math.round((storageGB / storageQuotaGB) * 100)
    };
  }, [jobs, workspaceInfo]);

  // Recent jobs for dashboard
  const recentJobs = useMemo(() => {
    return jobs
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [jobs]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
      case 'served':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Activity className="h-6 w-6 animate-spin mr-2" />
        <span>Loading workspace dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back!
          </h1>
          <p className="text-slate-600">
            Here's what's happening with {workspaceInfo?.firmName || 'your workspace'} today.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button asChild>
            <Link to="/workspace/jobs/new">
              <Plus className="h-4 w-4 mr-2" />
              Create Job
            </Link>
          </Button>
        </div>
      </div>

      {/* Subscription Alert */}
      {workspaceInfo?.subscriptionStatus === 'trial' && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center">
              <Clock className="h-5 w-5 text-blue-600 mr-3" />
              <div className="flex-1">
                <h3 className="font-medium text-blue-900">Free Trial Active</h3>
                <p className="text-sm text-blue-700">
                  Your trial expires on {new Date(workspaceInfo.subscriptionEndDate).toLocaleDateString()}. 
                  <Link to="/workspace/billing" className="ml-1 font-medium underline">
                    Upgrade now
                  </Link> to continue using all features.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Active Jobs</p>
                <p className="text-3xl font-bold text-blue-600">{metrics.activeJobs}</p>
                <p className="text-sm text-slate-600 mt-1">
                  {metrics.completedJobs} completed
                </p>
              </div>
              <Briefcase className="h-12 w-12 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">This Month</p>
                <p className="text-3xl font-bold text-green-600">{metrics.thisMonthJobs}</p>
                <p className="text-sm text-slate-600 mt-1">
                  jobs created
                </p>
              </div>
              <Calendar className="h-12 w-12 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Revenue</p>
                <p className="text-3xl font-bold text-purple-600">${metrics.totalRevenue.toLocaleString()}</p>
                <p className="text-sm text-slate-600 mt-1">
                  all time
                </p>
              </div>
              <DollarSign className="h-12 w-12 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Storage Used</p>
                <p className="text-3xl font-bold text-orange-600">{metrics.storageGB.toFixed(1)} GB</p>
                <p className="text-sm text-slate-600 mt-1">
                  of {metrics.storageQuotaGB} GB
                </p>
              </div>
              <Database className="h-12 w-12 text-orange-400" />
            </div>
            <div className="mt-3">
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    metrics.storageUsagePercent > 90 ? 'bg-red-500' : 
                    metrics.storageUsagePercent > 70 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(metrics.storageUsagePercent, 100)}%` }}
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Jobs */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Jobs</CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link to="/workspace/jobs">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentJobs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentJobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{job.title || `Job #${job.id.slice(-6)}`}</p>
                          <p className="text-sm text-slate-500">
                            {new Date(job.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{job.client?.name || 'Unknown'}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(job.status)}>
                          {job.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">${job.amount?.toLocaleString() || '0'}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No jobs yet</h3>
                <p className="text-slate-500 mb-4">Get started by creating your first job</p>
                <Button asChild>
                  <Link to="/workspace/jobs/new">
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Job
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" asChild>
              <Link to="/workspace/jobs/new">
                <Plus className="h-4 w-4 mr-2" />
                Create New Job
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/workspace/clients">
                <Users className="h-4 w-4 mr-2" />
                Manage Clients
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/workspace/servers">
                <Activity className="h-4 w-4 mr-2" />
                Process Servers
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/workspace/analytics">
                <TrendingUp className="h-4 w-4 mr-2" />
                View Analytics
              </Link>
            </Button>
            <Button variant="outline" className="w-full justify-start" asChild>
              <Link to="/workspace/invoices">
                <FileText className="h-4 w-4 mr-2" />
                Invoices & Billing
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WorkspaceDashboard;
