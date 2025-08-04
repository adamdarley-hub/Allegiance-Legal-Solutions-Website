import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Users,
  FileText,
  DollarSign,
  MapPin,
  Calendar,
  Activity,
  Zap,
  Target,
  Briefcase,
  Bell,
  Eye,
  Filter,
  RefreshCw,
  Download,
  Settings,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useApi } from '../contexts/ApiContext';
import { toast } from 'sonner';
import { format, isToday, isYesterday, startOfWeek, endOfWeek } from 'date-fns';
import { AlertType, AlertSeverity, AlertManager, DEFAULT_SLA_CONFIG } from '../../shared/types/alerts';
import { UserRole, Permission, PermissionChecker } from '../../shared/types/roles';

interface DashboardMetrics {
  pendingJobs: number;
  slaRisks: number;
  overdueJobs: number;
  unpaidInvoices: number;
  flaggedServers: number;
  todayCompletions: number;
  weeklyRevenue: number;
  activeServers: number;
  averageCompletionTime: number;
  successRate: number;
}

interface AlertSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
  recent: any[];
}

const Dashboard = () => {
  const { user } = useAuth();
  const { jobs, clients } = useApi();
  
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    pendingJobs: 0,
    slaRisks: 0,
    overdueJobs: 0,
    unpaidInvoices: 0,
    flaggedServers: 0,
    todayCompletions: 0,
    weeklyRevenue: 0,
    activeServers: 0,
    averageCompletionTime: 0,
    successRate: 0
  });
  
  const [alerts, setAlerts] = useState<AlertSummary>({
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    total: 0,
    recent: []
  });
  
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState('7d');
  const [showOnlyMyItems, setShowOnlyMyItems] = useState(false);

  // Mock permissions based on user role
  const userPermissions = useMemo(() => ({
    userId: user?.id || '',
    role: (user?.role as UserRole) || UserRole.CLIENT_CONTACT,
    permissions: user?.role === 'admin' 
      ? Object.values(Permission)
      : user?.role === 'client' 
        ? [Permission.VIEW_ALL_JOBS, Permission.CREATE_JOBS, Permission.VIEW_INVOICES]
        : [Permission.VIEW_ASSIGNED_JOBS],
    workspaceId: 'current'
  }), [user]);

  const canViewAnalytics = PermissionChecker.hasPermission(userPermissions, Permission.VIEW_ANALYTICS);
  const canViewAllJobs = PermissionChecker.hasPermission(userPermissions, Permission.VIEW_ALL_JOBS);
  const canManageJobs = PermissionChecker.hasPermission(userPermissions, Permission.EDIT_JOBS);

  useEffect(() => {
    loadDashboardData();
  }, [selectedTimeframe, showOnlyMyItems, user]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Load jobs and calculate metrics
      const allJobs = jobs || [];

      // Filter jobs based on user role and preferences
      let filteredJobs = allJobs;

      // If user is a client, only show their jobs
      if (user?.role === 'client') {
        filteredJobs = allJobs.filter(job =>
          job.client?.email === user.email ||
          job.client?.name === user.company ||
          job.clientEmail === user.email
        );
      } else if (showOnlyMyItems) {
        // For workspace owners/admins, filter by assigned/created jobs when requested
        filteredJobs = allJobs.filter(job => job.assignedTo === user?.id || job.createdBy === user?.id);
      }

      // Calculate metrics
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekStart = startOfWeek(now);
      const weekEnd = endOfWeek(now);

      // Generate alerts for all jobs
      const allAlerts = [];
      for (const job of filteredJobs) {
        allAlerts.push(...AlertManager.evaluateJobSLA(job, DEFAULT_SLA_CONFIG));
        allAlerts.push(...AlertManager.evaluateAffidavitOverdue(job, DEFAULT_SLA_CONFIG));
        allAlerts.push(...AlertManager.evaluateFailedAttempts(job, DEFAULT_SLA_CONFIG));
      }

      const pendingJobs = filteredJobs.filter(job => 
        ['pending', 'in_progress', 'assigned'].includes(job.status)
      ).length;

      const slaRisks = allAlerts.filter(alert => 
        alert.type === AlertType.SLA_RISK
      ).length;

      const overdueJobs = allAlerts.filter(alert => 
        alert.type === AlertType.DEADLINE_MISSED
      ).length;

      const todayCompletions = filteredJobs.filter(job => 
        job.status === 'completed' && 
        new Date(job.updatedAt) >= todayStart
      ).length;

      const completedJobs = filteredJobs.filter(job => job.status === 'completed');
      const successRate = filteredJobs.length > 0 
        ? (completedJobs.length / filteredJobs.length) * 100 
        : 0;

      const averageCompletionTime = completedJobs.length > 0
        ? completedJobs.reduce((sum, job) => {
            const start = new Date(job.createdAt);
            const end = new Date(job.updatedAt);
            return sum + (end.getTime() - start.getTime());
          }, 0) / (completedJobs.length * 1000 * 60 * 60) // Convert to hours
        : 0;

      setMetrics({
        pendingJobs,
        slaRisks,
        overdueJobs,
        unpaidInvoices: Math.floor(Math.random() * 5), // Mock data
        flaggedServers: Math.floor(Math.random() * 3), // Mock data
        todayCompletions,
        weeklyRevenue: Math.floor(Math.random() * 50000), // Mock data
        activeServers: Math.floor(Math.random() * 15) + 5, // Mock data
        averageCompletionTime,
        successRate
      });

      setAlerts({
        critical: allAlerts.filter(a => a.severity === AlertSeverity.CRITICAL).length,
        high: allAlerts.filter(a => a.severity === AlertSeverity.HIGH).length,
        medium: allAlerts.filter(a => a.severity === AlertSeverity.MEDIUM).length,
        low: allAlerts.filter(a => a.severity === AlertSeverity.LOW).length,
        total: allAlerts.length,
        recent: allAlerts.slice(0, 5)
      });

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getMetricTrend = (current: number, previous: number) => {
    if (previous === 0) return { direction: 'stable', percentage: 0 };
    const change = ((current - previous) / previous) * 100;
    return {
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
      percentage: Math.abs(change)
    };
  };

  const getSeverityColor = (severity: AlertSeverity) => {
    switch (severity) {
      case AlertSeverity.CRITICAL: return 'text-red-600 bg-red-50 border-red-200';
      case AlertSeverity.HIGH: return 'text-orange-600 bg-orange-50 border-orange-200';
      case AlertSeverity.MEDIUM: return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case AlertSeverity.LOW: return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return format(date, 'MMM dd');
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isToday(new Date()) ? 'Today' : isYesterday(new Date()) ? 'Yesterday' : 'Dashboard'}
          </h1>
          <p className="text-muted-foreground">
            {format(new Date(), 'EEEE, MMMM do, yyyy')}
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            variant={showOnlyMyItems ? "default" : "outline"}
            size="sm"
            onClick={() => setShowOnlyMyItems(!showOnlyMyItems)}
          >
            <Users className="h-4 w-4 mr-2" />
            {showOnlyMyItems ? 'My Items' : 'All Items'}
          </Button>
          
          <Button variant="outline" size="sm" onClick={loadDashboardData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          
          {canViewAnalytics && (
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          )}
        </div>
      </div>

      {/* Alert Bar */}
      {alerts.total > 0 && (
        <Alert className="border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              <strong>{alerts.total} active alerts</strong> - 
              {alerts.critical > 0 && <span className="text-red-600 ml-1">{alerts.critical} critical</span>}
              {alerts.high > 0 && <span className="text-orange-600 ml-1">{alerts.high} high</span>}
              {alerts.medium > 0 && <span className="text-yellow-600 ml-1">{alerts.medium} medium</span>}
            </span>
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-2" />
              View All
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Pending Jobs */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Jobs</p>
                <p className="text-3xl font-bold">{metrics.pendingJobs}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {metrics.slaRisks > 0 && (
                    <span className="text-orange-600">
                      {metrics.slaRisks} at risk
                    </span>
                  )}
                </p>
              </div>
              <div className="h-12 w-12 bg-blue-50 rounded-lg flex items-center justify-center">
                <Briefcase className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SLA Risks */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">SLA Risks</p>
                <p className="text-3xl font-bold text-orange-600">{metrics.slaRisks}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {metrics.overdueJobs > 0 && (
                    <span className="text-red-600">
                      {metrics.overdueJobs} overdue
                    </span>
                  )}
                </p>
              </div>
              <div className="h-12 w-12 bg-orange-50 rounded-lg flex items-center justify-center">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Unpaid Invoices */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unpaid Invoices</p>
                <p className="text-3xl font-bold text-red-600">{metrics.unpaidInvoices}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  ${(metrics.unpaidInvoices * 125).toLocaleString()} outstanding
                </p>
              </div>
              <div className="h-12 w-12 bg-red-50 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Today's Completions */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Today's Completions</p>
                <p className="text-3xl font-bold text-green-600">{metrics.todayCompletions}</p>
                <p className="text-xs text-green-600 mt-1 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {Math.round(metrics.successRate)}% success rate
                </p>
              </div>
              <div className="h-12 w-12 bg-green-50 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Overview */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2" />
              Performance Overview
            </CardTitle>
            <CardDescription>
              Key performance indicators for the selected timeframe
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Success Rate */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Success Rate</span>
                <span className="text-sm text-muted-foreground">
                  {Math.round(metrics.successRate)}%
                </span>
              </div>
              <Progress value={metrics.successRate} className="h-2" />
            </div>

            {/* Average Completion Time */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Avg. Completion Time</span>
                <span className="text-sm text-muted-foreground">
                  {Math.round(metrics.averageCompletionTime)}h
                </span>
              </div>
              <Progress value={Math.min((72 - metrics.averageCompletionTime) / 72 * 100, 100)} className="h-2" />
            </div>

            {/* Active Servers */}
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{metrics.activeServers}</p>
                <p className="text-sm text-muted-foreground">Active Servers</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">${metrics.weeklyRevenue.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Weekly Revenue</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                Recent Alerts
              </span>
              {alerts.total > 0 && (
                <Badge variant="secondary">{alerts.total}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {alerts.recent.length > 0 ? (
              <div className="space-y-3">
                {alerts.recent.map((alert, index) => (
                  <div key={index} className={`p-3 rounded-lg border ${getSeverityColor(alert.severity)}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{alert.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {alert.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatTimeAgo(alert.createdAt)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                ))}
                <Button variant="outline" size="sm" className="w-full">
                  View All Alerts
                </Button>
              </div>
            ) : (
              <div className="text-center py-6">
                <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No active alerts</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      {canManageJobs && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Zap className="h-5 w-5 mr-2" />
              Quick Actions
            </CardTitle>
            <CardDescription>
              Frequently used actions and shortcuts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
                <Briefcase className="h-6 w-6" />
                <span className="text-sm">New Job</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
                <FileText className="h-6 w-6" />
                <span className="text-sm">Bulk Actions</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
                <Users className="h-6 w-6" />
                <span className="text-sm">Assign Servers</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col items-center space-y-2">
                <BarChart3 className="h-6 w-6" />
                <span className="text-sm">Reports</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
