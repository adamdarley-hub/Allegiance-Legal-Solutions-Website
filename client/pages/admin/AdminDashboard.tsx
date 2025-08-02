import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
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
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useApi } from "../../contexts/ApiContext";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import MigrationStatusBanner from "../../components/MigrationStatusBanner";
import SystemInitializationBanner from "../../components/SystemInitializationBanner";
import SampleDataBanner from "../../components/SampleDataBanner";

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
  severity: "info" | "success" | "warning" | "error";
}

interface TopClient {
  name: string;
  jobs: number;
  revenue: number;
  status: string;
}

const getActivityIcon = (type: string) => {
  switch (type) {
    case "job_created":
      return <Briefcase className="h-4 w-4 text-blue-600" />;
    case "job_completed":
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case "payment_received":
      return <DollarSign className="h-4 w-4 text-green-600" />;
    case "job_overdue":
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    case "new_client":
      return <UserPlus className="h-4 w-4 text-blue-600" />;
    default:
      return <Activity className="h-4 w-4 text-gray-600" />;
  }
};

const getActivityBgColor = (severity: string) => {
  switch (severity) {
    case "success":
      return "bg-green-50 border-green-200";
    case "warning":
      return "bg-yellow-50 border-yellow-200";
    case "error":
      return "bg-red-50 border-red-200";
    default:
      return "bg-blue-50 border-blue-200";
  }
};

const getTimeAgo = (dateString: string): string => {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString();
};

const AdminDashboard = () => {
  const {
    jobs,
    clients,
    servers,
    invoices,
    loadingJobs,
    loadingClients,
    loadingServers,
    loadingInvoices,
    refreshJobs,
    refreshClients,
    refreshServers,
    refreshInvoices,
  } = useApi();
  const [stats, setStats] = useState<DashboardStats>({
    totalClients: 0,
    activeJobs: 0,
    pendingJobs: 0,
    completedJobs: 0,
    overdueJobs: 0,
    totalRevenue: 0,
    totalServers: 0,
    activeServers: 0,
    avgCompletionTime: 0,
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [topClients, setTopClients] = useState<TopClient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Auto-refresh when page loads
  useAutoRefresh();

  // Calculate stats from real data
  useEffect(() => {
    if (
      !loadingJobs &&
      !loadingClients &&
      !loadingServers &&
      !loadingInvoices
    ) {
      // Calculate job statistics
      const activeJobs = jobs.filter((job) =>
        ["pending", "in_progress", "assigned"].includes(job.status),
      ).length;
      const pendingJobs = jobs.filter((job) => job.status === "pending").length;
      const completedJobs = jobs.filter((job) =>
        ["completed", "served"].includes(job.status),
      ).length;

      // Calculate overdue jobs (jobs past due date)
      const now = new Date();
      const overdueJobs = jobs.filter((job) => {
        if (!job.dueDate) return false;
        const dueDate = new Date(job.dueDate);
        return dueDate < now && !["completed", "served"].includes(job.status);
      }).length;

      // Calculate revenue from invoices
      const totalRevenue = invoices.reduce((sum, invoice) => {
        if (invoice.status === "paid" || invoice.status === "issued") {
          return sum + parseFloat(invoice.total || "0");
        }
        return sum;
      }, 0);

      // Calculate server statistics
      const activeServers = servers.filter(
        (server) => server.status === "active",
      ).length;

      // Calculate average completion time (simplified)
      const completedJobsWithDates = jobs.filter(
        (job) =>
          ["completed", "served"].includes(job.status) &&
          job.createdAt &&
          job.updatedAt,
      );

      const avgCompletionTime =
        completedJobsWithDates.length > 0
          ? completedJobsWithDates.reduce((sum, job) => {
              const created = new Date(job.createdAt!);
              const completed = new Date(job.updatedAt!);
              const diffDays =
                (completed.getTime() - created.getTime()) / (1000 * 3600 * 24);
              return sum + diffDays;
            }, 0) / completedJobsWithDates.length
          : 0;

      setStats({
        totalClients: clients.length,
        activeJobs,
        pendingJobs,
        completedJobs,
        overdueJobs,
        totalRevenue,
        totalServers: servers.length,
        activeServers,
        avgCompletionTime: Math.round(avgCompletionTime * 10) / 10,
      });

      // Generate recent activity from real data
      const activities: RecentActivity[] = [];

      // Add recent jobs
      const recentJobs = jobs
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, 3);

      recentJobs.forEach((job) => {
        const timeAgo = getTimeAgo(job.createdAt);
        activities.push({
          id: `job-${job.id}`,
          type: "job_created",
          message: `New job ${job.clientJobNumber || job.id} created for ${job.client.name}`,
          timestamp: timeAgo,
          severity: "info",
        });
      });

      // Add completed jobs
      const recentCompleted = jobs
        .filter((job) => ["completed", "served"].includes(job.status))
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        )
        .slice(0, 2);

      recentCompleted.forEach((job) => {
        const timeAgo = getTimeAgo(job.updatedAt);
        activities.push({
          id: `completed-${job.id}`,
          type: "job_completed",
          message: `Job ${job.clientJobNumber || job.id} completed${job.server ? ` by ${job.server.name}` : ""}`,
          timestamp: timeAgo,
          severity: "success",
        });
      });

      // Add overdue notifications
      if (overdueJobs > 0) {
        activities.push({
          id: "overdue-alert",
          type: "job_overdue",
          message: `${overdueJobs} job${overdueJobs > 1 ? "s are" : " is"} now overdue`,
          timestamp: "Current",
          severity: "warning",
        });
      }

      setRecentActivity(activities.slice(0, 5));

      // Calculate top clients by job count and revenue
      const clientStats = clients
        .map((client) => {
          // Match jobs using multiple strategies
          const clientJobs = jobs.filter((job) => {
            return (
              job.client.id === client.id ||
              job.client.id?.toString() === client.id?.toString() ||
              job.client.name === client.name
            );
          });

          // Calculate revenue from job amounts directly
          const revenue = clientJobs.reduce(
            (sum, job) => sum + (job.amount || 0),
            0,
          );

          // Determine if client is active based on recent jobs
          const hasActiveJobs = clientJobs.some((job) =>
            ["pending", "in_progress", "assigned"].includes(job.status),
          );

          return {
            name: client.name,
            jobs: clientJobs.length,
            revenue,
            status: hasActiveJobs ? "Active" : "Inactive",
          };
        })
        .sort((a, b) => b.jobs - a.jobs)
        .slice(0, 5);

      console.log("Dashboard Client Stats Debug:", {
        totalClients: clients.length,
        totalJobs: jobs.length,
        clientStats: clientStats.slice(0, 3),
        sampleMatching: clients[0]
          ? {
              clientId: clients[0].id,
              clientName: clients[0].name,
              matchingJobs: jobs.filter(
                (job) =>
                  job.client.id === clients[0].id ||
                  job.client.id?.toString() === clients[0].id?.toString() ||
                  job.client.name === clients[0].name,
              ).length,
            }
          : "No clients",
      });

      setTopClients(clientStats);
      setIsLoading(false);
    }
  }, [
    jobs,
    clients,
    servers,
    invoices,
    loadingJobs,
    loadingClients,
    loadingServers,
    loadingInvoices,
  ]);

  const handleRefresh = async () => {
    setIsLoading(true);
    await Promise.all([
      refreshJobs(),
      refreshClients(),
      refreshServers(),
      refreshInvoices(),
    ]);
  };

  return (
    <div className="space-y-6">
      {/* System Initialization Banner */}
      <SystemInitializationBanner />

      {/* Migration Status Banner */}
      <MigrationStatusBanner />

      {/* Sample Data Banner */}
      <SampleDataBanner />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-slate-600">
            Monitor and manage your ServeManager system
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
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
            <div className="text-2xl font-bold">{stats.totalClients}</div>
            <div className="flex items-center text-xs text-slate-600 mt-1">
              <Calendar className="h-3 w-3 mr-1" />
              Active clients
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeJobs}</div>
            <div className="flex items-center text-xs text-slate-600 mt-1">
              <Clock className="h-3 w-3 mr-1" />
              {stats.pendingJobs} pending
              {stats.overdueJobs > 0 && (
                <span className="ml-2 text-red-600">
                  • {stats.overdueJobs} overdue
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Monthly Revenue
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${stats.totalRevenue.toLocaleString()}
            </div>
            <div className="flex items-center text-xs text-slate-600 mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              From {invoices.length} invoices
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Servers
            </CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.activeServers}/{stats.totalServers}
            </div>
            <div className="flex items-center text-xs text-slate-600 mt-1">
              <Zap className="h-3 w-3 mr-1" />
              {stats.totalServers > 0
                ? Math.round((stats.activeServers / stats.totalServers) * 100)
                : 0}
              % online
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
            <CardDescription>Latest system events and updates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.length > 0 ? (
                recentActivity.map((activity) => (
                  <div
                    key={activity.id}
                    className={`flex items-start space-x-3 p-3 rounded-lg border ${getActivityBgColor(activity.severity)}`}
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-slate-700">
                        {activity.message}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {activity.timestamp}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Activity className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No recent activity</p>
                </div>
              )}
            </div>
            <div className="mt-4">
              <Button variant="outline" className="w-full" asChild>
                <Link to="/admin/jobs">View All Jobs</Link>
              </Button>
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
              Highest volume clients by job count
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topClients.length > 0 ? (
                topClients.map((client, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-sm">
                          {client.name}
                        </span>
                        <Badge
                          variant={
                            client.status === "Active" ? "default" : "secondary"
                          }
                        >
                          {client.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {client.jobs} jobs • ${client.revenue.toLocaleString()}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to="/admin/clients">View</Link>
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No clients found</p>
                </div>
              )}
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
          {servers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {servers.map((server, index) => {
                const serverJobs = jobs.filter(
                  (job) =>
                    job.server?.id === server.id &&
                    ["pending", "in_progress"].includes(job.status),
                );
                return (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{server.name}</h4>
                      <Badge
                        variant={
                          server.status === "active" ? "default" : "secondary"
                        }
                      >
                        {server.status}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-sm text-slate-600">
                      <div className="flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        {server.location || "Not specified"}
                      </div>
                      <div className="flex items-center">
                        <Briefcase className="h-3 w-3 mr-1" />
                        {serverJobs.length} active jobs
                      </div>
                      <div className="flex items-center">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {server.completionRate || 0}% completion rate
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <Server className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No servers found</p>
            </div>
          )}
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
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              asChild
            >
              <Link to="/admin/clients">
                <UserPlus className="h-6 w-6" />
                <span>Add Client</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              asChild
            >
              <Link to="/job-create">
                <Briefcase className="h-6 w-6" />
                <span>Create Job</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              asChild
            >
              <Link to="/admin/servers">
                <Server className="h-6 w-6" />
                <span>Manage Servers</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col space-y-2"
              asChild
            >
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
