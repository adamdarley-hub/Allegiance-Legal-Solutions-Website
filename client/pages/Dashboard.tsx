import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import {
  Briefcase,
  CheckCircle,
  Clock,
  Archive,
  AlertTriangle,
  Calendar,
  DollarSign,
  TrendingUp,
  Settings,
  RefreshCw,
  Plus,
  Eye
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../contexts/ApiContext';
import { useAuth } from '../contexts/AuthContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { toast } from 'sonner';

const Dashboard = () => {
  const { user } = useAuth();
  const { jobs, servers, clients, loadingJobs, refreshJobs, isConnected, connectionError } = useApi();

  // Auto-refresh data when this page loads
  useAutoRefresh();

  // Calculate stats from real data
  const stats = useMemo(() => {
    const total = jobs.length;
    const active = jobs.filter(job => !['completed', 'served'].includes(job.status)).length;
    const inProgress = jobs.filter(job => job.status === 'in_progress' || job.status === 'assigned').length;
    const served = jobs.filter(job => job.status === 'served' || job.status === 'completed').length;
    const overdue = jobs.filter(job => 
      job.dueDate && 
      new Date(job.dueDate) < new Date() && 
      !['served', 'completed'].includes(job.status)
    ).length;

    return { total, active, inProgress, served, overdue };
  }, [jobs]);

  // Get recent jobs (last 5)
  const recentJobs = useMemo(() => {
    return jobs
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  }, [jobs]);

  // Calculate revenue data for admin, spending data for clients
  const financialData = useMemo(() => {
    const totalAmount = jobs.reduce((sum, job) => sum + job.amount, 0);
    const thisMonth = jobs.filter(job => {
      const jobDate = new Date(job.createdAt);
      const now = new Date();
      return jobDate.getMonth() === now.getMonth() && jobDate.getFullYear() === now.getFullYear();
    }).reduce((sum, job) => sum + job.amount, 0);

    // For clients, calculate outstanding balance (unpaid invoices)
    const outstandingBalance = user?.role === 'client' ?
      jobs.filter(job => !['served', 'completed'].includes(job.status)).reduce((sum, job) => sum + job.amount, 0) :
      totalAmount;

    return {
      total: totalAmount,
      thisMonth,
      outstanding: outstandingBalance
    };
  }, [jobs, user?.role]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'served':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'not_served':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const handleRefresh = async () => {
    const toastId = toast.loading('Refreshing dashboard...');
    try {
      await refreshJobs();
      toast.dismiss(toastId);
      toast.success('Dashboard refreshed successfully');
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Failed to refresh dashboard');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back{user?.name ? `, ${user.name}` : ''}!
          </h1>
          <p className="text-slate-600">
            Here's what's happening with your legal service operations today.
          </p>
          {user?.role === 'client' && (
            <p className="text-xs text-blue-600 mt-1">
              Client view: Showing jobs for {user.email} (Total: {jobs.length})
            </p>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={handleRefresh} disabled={loadingJobs}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingJobs ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {user?.role === 'admin' && (
            <Link to="/admin/settings">
              <Button variant="outline">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Connection Status Alert */}
      {!isConnected && connectionError && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-amber-800">API Configuration Required</h3>
                <p className="text-sm text-amber-700 mt-1">
                  {connectionError}
                </p>
                {user?.role === 'admin' && (
                  <Link to="/admin/settings" className="inline-block mt-2">
                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white">
                      <Settings className="h-4 w-4 mr-2" />
                      Configure API Settings
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Jobs</p>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-slate-500">All time</p>
              </div>
              <Briefcase className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">In Progress</p>
                <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
                <p className="text-xs text-slate-500">{stats.active} active total</p>
              </div>
              <Clock className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{stats.served}</p>
                <p className="text-xs text-slate-500">Successfully served</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
                <p className="text-xs text-slate-500">Need attention</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Jobs */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Jobs</CardTitle>
                <CardDescription>Latest job updates and activity</CardDescription>
              </div>
              <Link to="/jobs">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View All
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loadingJobs ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                <span className="text-sm text-slate-600">Loading jobs...</span>
              </div>
            ) : recentJobs.length === 0 ? (
              <div className="text-center py-8">
                <Briefcase className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600">No jobs found</p>
                <p className="text-xs text-slate-500">Jobs will appear here when loaded from ServeManager</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentJobs.map((job) => (
                  <div key={job.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div>
                          <p className="font-medium text-sm">{job.id}</p>
                          <p className="text-xs text-slate-500">{job.clientJobNumber}</p>
                        </div>
                        <Badge className={getStatusColor(job.status)}>
                          {formatStatus(job.status)}
                        </Badge>
                      </div>
                      <div className="mt-1">
                        <p className="text-sm text-slate-600">{job.recipient.name}</p>
                        <p className="text-xs text-slate-500">{job.client.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">${job.amount.toFixed(2)}</p>
                      {job.dueDate && (
                        <p className="text-xs text-slate-500">
                          Due: {new Date(job.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats & Actions */}
        <div className="space-y-6">
          {/* Financial Information Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                {user?.role === 'admin' ? 'Revenue' : 'Service Costs'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {user?.role === 'admin' ? (
                  <>
                    <div>
                      <p className="text-sm text-slate-600">This Month</p>
                      <p className="text-2xl font-bold">${financialData.thisMonth.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">All Time</p>
                      <p className="text-lg font-semibold text-slate-700">${financialData.total.toLocaleString()}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-sm text-slate-600">Outstanding Balance</p>
                      <p className="text-2xl font-bold text-orange-600">${financialData.outstanding.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Total Spent</p>
                      <p className="text-lg font-semibold text-slate-700">${financialData.total.toLocaleString()}</p>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* System Overview */}
          {user?.role === 'admin' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2" />
                  System Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Total Clients</span>
                    <span className="font-semibold">{clients.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Active Servers</span>
                    <span className="font-semibold">{servers.filter(s => s.status === 'active').length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Total Servers</span>
                    <span className="font-semibold">{servers.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Success Rate</span>
                    <span className="font-semibold text-green-600">
                      {stats.total > 0 ? Math.round((stats.served / stats.total) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {user?.role === 'admin' && (
                  <>
                    <Link to="/admin/jobs" className="block">
                      <Button variant="outline" className="w-full justify-start">
                        <Briefcase className="h-4 w-4 mr-2" />
                        Manage Jobs
                      </Button>
                    </Link>
                    <Link to="/admin/servers" className="block">
                      <Button variant="outline" className="w-full justify-start">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        View Servers
                      </Button>
                    </Link>
                    <Link to="/admin/clients" className="block">
                      <Button variant="outline" className="w-full justify-start">
                        <Archive className="h-4 w-4 mr-2" />
                        Manage Clients
                      </Button>
                    </Link>
                  </>
                )}
                <Link to="/jobs" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Eye className="h-4 w-4 mr-2" />
                    View My Jobs
                  </Button>
                </Link>
                <Link to="/invoices" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <DollarSign className="h-4 w-4 mr-2" />
                    View Invoices
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
