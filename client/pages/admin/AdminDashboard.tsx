import { useState, useEffect } from 'react';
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
  Zap,
  RefreshCw
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../../contexts/ApiContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

interface DashboardStats {
  totalClients: number;
  activeJobs: number;
  pendingJobs: number;
  completedJobs: number;
  overdueJobs: number;
  totalRevenue: number;
  totalServers: number;
  activeServers: number;
  avgCompletionTime: number;
}

interface RecentActivity {
  id: string;
  type: string;
  message: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

interface TopClient {
  name: string;
  jobs: number;
  revenue: number;
  status: string;
}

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
