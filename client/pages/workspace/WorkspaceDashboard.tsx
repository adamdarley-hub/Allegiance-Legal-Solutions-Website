import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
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
  UserCog,
  Activity,
  Target,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  FileText,
  MapPin,
  TrendingUp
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
  recipient?: { address?: string; zipCode?: string; county?: string };
}

interface Client {
  id: string;
  name: string;
  email: string;
  status: string;
  createdAt: string;
}

interface Server {
  id: string;
  name: string;
  createdAt: string;
}

interface Attempt {
  id: string;
  jobId: string;
  outcome: string;
  isSuccessful: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  location?: {
    zipCode?: string;
    county?: string;
  };
}

const WorkspaceDashboard = () => {
  const [workspaceInfo, setWorkspaceInfo] = useState<any>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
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

      // Load servers
      const serversResponse = await fetch('/api/servers');
      if (serversResponse.ok) {
        const serversResult = await serversResponse.json();
        if (serversResult.success) {
          setServers(serversResult.servers || []);
        }
      }

      // Load all attempts
      const attemptsResponse = await fetch('/api/attempts/stats');
      if (attemptsResponse.ok) {
        const attemptsResult = await attemptsResponse.json();
        // Load individual attempts for detailed analysis
        const allAttemptsResponse = await fetch('/api/attempts');
        if (allAttemptsResponse.ok) {
          const allAttemptsResult = await allAttemptsResponse.json();
          setAttempts(allAttemptsResult.attempts || []);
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
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    // Total Jobs Created (this month)
    const totalJobsThisMonth = jobs.filter(job => {
      const jobDate = new Date(job.createdAt);
      return jobDate >= thisMonth;
    }).length;

    // Attempt Success Rate
    const totalAttempts = attempts.length;
    const successfulAttempts = attempts.filter(attempt => attempt.isSuccessful).length;
    const attemptSuccessRate = totalAttempts > 0 ? Math.round((successfulAttempts / totalAttempts) * 100) : 0;

    // Active Clients (those who created jobs this month)
    const activeClientIds = new Set(
      jobs
        .filter(job => new Date(job.createdAt) >= thisMonth)
        .map(job => job.client?.name)
        .filter(Boolean)
    );
    const activeClients = activeClientIds.size;

    // Active Process Servers (who logged attempts this month)
    const activeServerIds = new Set(
      attempts
        .filter(attempt => new Date(attempt.createdAt) >= thisMonth)
        .map(attempt => attempt.createdBy)
        .filter(Boolean)
    );
    const activeProcessServers = activeServerIds.size;

    // Upcoming Deadlines (jobs due in next 7 days, not yet served)
    const upcomingDeadlines = jobs.filter(job => {
      if (!job.dueDate || ['completed', 'served'].includes(job.status)) return false;
      const dueDate = new Date(job.dueDate);
      return dueDate >= now && dueDate <= nextWeek;
    }).length;

    // Most Active ZIP Codes/Counties by attempt volume
    const locationStats: { [key: string]: number } = {};
    attempts.forEach(attempt => {
      const location = attempt.location?.zipCode || attempt.location?.county || 'Unknown';
      locationStats[location] = (locationStats[location] || 0) + 1;
    });
    
    // Get top locations
    const topLocations = Object.entries(locationStats)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([location, count]) => ({ location, count }));

    return {
      totalJobsThisMonth,
      attemptSuccessRate,
      activeClients,
      activeProcessServers,
      upcomingDeadlines,
      topLocations,
      totalAttempts,
      successfulAttempts
    };
  }, [jobs, clients, servers, attempts]);

  // Recent jobs for dashboard
  const recentJobs = useMemo(() => {
    return jobs
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [jobs]);

  // Upcoming deadlines list
  const upcomingDeadlineJobs = useMemo(() => {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return jobs
      .filter(job => {
        if (!job.dueDate || ['completed', 'served'].includes(job.status)) return false;
        const dueDate = new Date(job.dueDate);
        return dueDate >= now && dueDate <= nextWeek;
      })
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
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

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Activity className="h-6 w-6 animate-spin mr-2" />
        <span>Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-slate-900">
            Dashboard
          </h1>
          <p className="text-lg text-slate-600 mt-2">
            Welcome back to {workspaceInfo?.firmName || 'your workspace'}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button asChild size="lg">
            <Link to="/workspace/jobs/new">
              <Plus className="h-5 w-5 mr-2" />
              Create Job
            </Link>
          </Button>
        </div>
      </div>

      {/* Subscription Alert */}
      {workspaceInfo?.subscriptionStatus === 'trial' && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-center">
              <Clock className="h-5 w-5 text-amber-600 mr-3" />
              <div className="flex-1">
                <h3 className="font-medium text-amber-900">Free Trial Active</h3>
                <p className="text-sm text-amber-700">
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

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {/* Total Jobs Created (this month) */}
        <Card className="col-span-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Jobs This Month</p>
                <p className="text-3xl font-bold text-blue-600">{metrics.totalJobsThisMonth}</p>
                <p className="text-sm text-slate-500 mt-1">Total created</p>
              </div>
              <Briefcase className="h-10 w-10 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        {/* Attempt Success Rate */}
        <Card className="col-span-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Success Rate</p>
                <p className="text-3xl font-bold text-green-600">{metrics.attemptSuccessRate}%</p>
                <p className="text-sm text-slate-500 mt-1">
                  {metrics.successfulAttempts} of {metrics.totalAttempts} served
                </p>
              </div>
              <Target className="h-10 w-10 text-green-400" />
            </div>
          </CardContent>
        </Card>

        {/* Active Clients */}
        <Card className="col-span-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Active Clients</p>
                <p className="text-3xl font-bold text-purple-600">{metrics.activeClients}</p>
                <p className="text-sm text-slate-500 mt-1">This month</p>
              </div>
              <Users className="h-10 w-10 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        {/* Active Process Servers */}
        <Card className="col-span-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Active Servers</p>
                <p className="text-3xl font-bold text-indigo-600">{metrics.activeProcessServers}</p>
                <p className="text-sm text-slate-500 mt-1">This month</p>
              </div>
              <UserCog className="h-10 w-10 text-indigo-400" />
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card className="col-span-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Upcoming Deadlines</p>
                <p className="text-3xl font-bold text-orange-600">{metrics.upcomingDeadlines}</p>
                <p className="text-sm text-slate-500 mt-1">Next 7 days</p>
              </div>
              <Calendar className="h-10 w-10 text-orange-400" />
            </div>
          </CardContent>
        </Card>

        {/* Most Active Location */}
        <Card className="col-span-1">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Top Location</p>
                <p className="text-2xl font-bold text-pink-600">
                  {metrics.topLocations[0]?.location || 'None'}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  {metrics.topLocations[0]?.count || 0} attempts
                </p>
              </div>
              <MapPin className="h-10 w-10 text-pink-400" />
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
                <CardTitle className="text-xl">Recent Jobs</CardTitle>
                <CardDescription>Latest jobs created in your workspace</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/workspace/jobs">
                  <FileText className="h-4 w-4 mr-2" />
                  View All
                </Link>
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

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Upcoming Deadlines */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2 text-orange-500" />
                Upcoming Deadlines
              </CardTitle>
              <CardDescription>Jobs due in the next 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingDeadlineJobs.length > 0 ? (
                <div className="space-y-3">
                  {upcomingDeadlineJobs.map((job) => {
                    const daysUntil = getDaysUntilDue(job.dueDate);
                    return (
                      <div key={job.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{job.title || `Job #${job.id.slice(-6)}`}</p>
                          <p className="text-xs text-slate-600">{job.client?.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-orange-600">
                            {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(job.dueDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6">
                  <CheckCircle className="h-8 w-8 text-green-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">No upcoming deadlines</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Locations */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-blue-500" />
                Most Active Areas
              </CardTitle>
              <CardDescription>Locations by attempt volume</CardDescription>
            </CardHeader>
            <CardContent>
              {metrics.topLocations.length > 0 ? (
                <div className="space-y-3">
                  {metrics.topLocations.map((location, index) => (
                    <div key={location.location} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-medium flex items-center justify-center mr-3">
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium">{location.location}</span>
                      </div>
                      <span className="text-sm text-slate-600">{location.count} attempts</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <MapPin className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">No location data yet</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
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
                  <UserCog className="h-4 w-4 mr-2" />
                  Process Servers
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/workspace/analytics">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  View Analytics
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceDashboard;
