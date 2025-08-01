import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { 
  Users, 
  Briefcase, 
  DollarSign, 
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  UserPlus,
  MapPin,
  Calendar,
  Activity,
  Server,
  Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';

// Mock admin data - in real app this would come from ServeManager API
const mockAdminStats = {
  totalClients: 47,
  activeJobs: 156,
  totalRevenue: 45230.00,
  monthlyGrowth: 12.5,
  totalServers: 8,
  activeServers: 6,
  pendingJobs: 23,
  completedJobs: 892,
  overdueJobs: 7,
  avgCompletionTime: 3.2,
};

const mockRecentActivity = [
  {
    id: 1,
    type: 'job_created',
    message: 'New job SRV-2024-156 created for Smith & Associates',
    timestamp: '2 minutes ago',
    severity: 'info'
  },
  {
    id: 2,
    type: 'job_completed',
    message: 'Job SRV-2024-148 completed by Mike Johnson',
    timestamp: '15 minutes ago',
    severity: 'success'
  },
  {
    id: 3,
    type: 'payment_received',
    message: '$125.00 payment received from Johnson Law Group',
    timestamp: '1 hour ago',
    severity: 'success'
  },
  {
    id: 4,
    type: 'job_overdue',
    message: 'Job SRV-2024-142 is now overdue',
    timestamp: '2 hours ago',
    severity: 'warning'
  },
  {
    id: 5,
    type: 'new_client',
    message: 'New client registration: Davis & Partners',
    timestamp: '3 hours ago',
    severity: 'info'
  },
];

const mockTopClients = [
  { name: 'Smith & Associates', jobs: 23, revenue: 5240.00, status: 'Active' },
  { name: 'Johnson Law Group', jobs: 18, revenue: 4180.00, status: 'Active' },
  { name: 'Davis & Partners', jobs: 15, revenue: 3650.00, status: 'Active' },
  { name: 'Wilson Legal', jobs: 12, revenue: 2890.00, status: 'Active' },
  { name: 'Brown & Co', jobs: 8, revenue: 1920.00, status: 'Inactive' },
];

const mockServerStatus = [
  { name: 'Mike Johnson', location: 'Downtown', activeJobs: 8, status: 'Active', completionRate: 94 },
  { name: 'Sarah Davis', location: 'Westside', activeJobs: 6, status: 'Active', completionRate: 97 },
  { name: 'Tom Wilson', location: 'Eastside', activeJobs: 5, status: 'Active', completionRate: 89 },
  { name: 'Lisa Chen', location: 'Northside', activeJobs: 4, status: 'Active', completionRate: 92 },
  { name: 'Mark Roberts', location: 'Southside', activeJobs: 0, status: 'Offline', completionRate: 87 },
  { name: 'Amy Taylor', location: 'Central', activeJobs: 0, status: 'Offline', completionRate: 91 },
];

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'job_created':
      return <Briefcase className="h-4 w-4 text-blue-600" />;
    case 'job_completed':
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case 'payment_received':
      return <DollarSign className="h-4 w-4 text-green-600" />;
    case 'job_overdue':
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    case 'new_client':
      return <UserPlus className="h-4 w-4 text-blue-600" />;
    default:
      return <Activity className="h-4 w-4 text-gray-600" />;
  }
};

const getActivityBgColor = (severity: string) => {
  switch (severity) {
    case 'success':
      return 'bg-green-50 border-green-200';
    case 'warning':
      return 'bg-yellow-50 border-yellow-200';
    case 'error':
      return 'bg-red-50 border-red-200';
    default:
      return 'bg-blue-50 border-blue-200';
  }
};

const AdminDashboard = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-600">Monitor and manage your ServeManager system</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" asChild>
            <Link to="/admin/jobs">View All Jobs</Link>
          </Button>
          <Button asChild>
            <Link to="/admin/settings">System Settings</Link>
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockAdminStats.totalClients}</div>
            <div className="flex items-center text-xs text-green-600 mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              +3 this month
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockAdminStats.activeJobs}</div>
            <div className="flex items-center text-xs text-slate-600 mt-1">
              <Clock className="h-3 w-3 mr-1" />
              {mockAdminStats.pendingJobs} pending
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${mockAdminStats.totalRevenue.toLocaleString()}</div>
            <div className="flex items-center text-xs text-green-600 mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              +{mockAdminStats.monthlyGrowth}% from last month
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Servers</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockAdminStats.activeServers}/{mockAdminStats.totalServers}</div>
            <div className="flex items-center text-xs text-slate-600 mt-1">
              <Zap className="h-3 w-3 mr-1" />
              {Math.round((mockAdminStats.activeServers / mockAdminStats.totalServers) * 100)}% online
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="mr-2 h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest system events and updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {mockRecentActivity.map((activity) => (
                <div key={activity.id} className={`flex items-start space-x-3 p-3 rounded-lg border ${getActivityBgColor(activity.severity)}`}>
                  <div className="flex-shrink-0 mt-0.5">
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-slate-700">{activity.message}</p>
                    <p className="text-xs text-slate-500 mt-1">{activity.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Button variant="outline" className="w-full">View All Activity</Button>
            </div>
          </CardContent>
        </Card>

        {/* Top Clients */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="mr-2 h-5 w-5" />
              Top Clients
            </CardTitle>
            <CardDescription>
              Highest volume clients this month
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {mockTopClients.map((client, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-sm">{client.name}</span>
                      <Badge variant={client.status === 'Active' ? 'default' : 'secondary'}>
                        {client.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">{client.jobs} jobs • ${client.revenue.toLocaleString()}</p>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/admin/clients">View</Link>
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Button variant="outline" className="w-full" asChild>
                <Link to="/admin/clients">View All Clients</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Server Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Server className="mr-2 h-5 w-5" />
            Server Status
          </CardTitle>
          <CardDescription>
            Current status of all process servers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mockServerStatus.map((server, index) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium">{server.name}</h4>
                  <Badge variant={server.status === 'Active' ? 'default' : 'secondary'}>
                    {server.status}
                  </Badge>
                </div>
                <div className="space-y-1 text-sm text-slate-600">
                  <div className="flex items-center">
                    <MapPin className="h-3 w-3 mr-1" />
                    {server.location}
                  </div>
                  <div className="flex items-center">
                    <Briefcase className="h-3 w-3 mr-1" />
                    {server.activeJobs} active jobs
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    {server.completionRate}% completion rate
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Button variant="outline" className="w-full" asChild>
              <Link to="/admin/servers">Manage Servers</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex-col space-y-2" asChild>
              <Link to="/admin/clients">
                <UserPlus className="h-6 w-6" />
                <span>Add Client</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2" asChild>
              <Link to="/admin/jobs">
                <Briefcase className="h-6 w-6" />
                <span>Create Job</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2" asChild>
              <Link to="/admin/servers">
                <Server className="h-6 w-6" />
                <span>Manage Servers</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2" asChild>
              <Link to="/admin/analytics">
                <TrendingUp className="h-6 w-6" />
                <span>View Reports</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
