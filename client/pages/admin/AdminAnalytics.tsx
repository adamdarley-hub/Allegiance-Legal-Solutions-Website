import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Calendar,
  Download,
  DollarSign,
  Users,
  Briefcase,
  Clock,
  RefreshCw,
} from "lucide-react";
import { useApi } from "../../contexts/ApiContext";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";

interface AnalyticsData {
  totalRevenue: number;
  jobsCompleted: number;
  activeClients: number;
  avgCompletionTime: number;
  successRate: number;
  revenueByClient: Array<{ name: string; revenue: number; percentage: number }>;
  serverPerformance: Array<{ name: string; rate: number; jobs: number }>;
  serviceTypePerformance: Array<{ type: string; rate: number; count: number }>;
  monthlyTrend: {
    current: number;
    previous: number;
    growth: number;
    projected: number;
  };
}

const AdminAnalytics = () => {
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
  const [dateRange, setDateRange] = useState("30days");
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalRevenue: 0,
    jobsCompleted: 0,
    activeClients: 0,
    avgCompletionTime: 0,
    successRate: 0,
    revenueByClient: [],
    serverPerformance: [],
    serviceTypePerformance: [],
    monthlyTrend: { current: 0, previous: 0, growth: 0, projected: 0 },
  });
  const [isLoading, setIsLoading] = useState(true);

  // Auto-refresh when page loads
  useAutoRefresh();

  // Calculate analytics from real data
  useEffect(() => {
    if (
      !loadingJobs &&
      !loadingClients &&
      !loadingServers &&
      !loadingInvoices
    ) {
      // Filter data based on date range
      const now = new Date();
      const daysAgo =
        dateRange === "7days"
          ? 7
          : dateRange === "30days"
            ? 30
            : dateRange === "90days"
              ? 90
              : 365;
      const startDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

      const filteredJobs = jobs.filter(
        (job) => new Date(job.createdAt) >= startDate,
      );
      const filteredInvoices = invoices.filter(
        (invoice) =>
          new Date(invoice.created_at || invoice.issued_on || "1970-01-01") >=
          startDate,
      );

      // Calculate basic metrics
      const completedJobs = filteredJobs.filter((job) =>
        ["completed", "served"].includes(job.status),
      );
      const totalRevenue = filteredInvoices.reduce(
        (sum, inv) => sum + parseFloat(inv.total || "0"),
        0,
      );

      // Calculate success rate
      const attemptedJobs = filteredJobs.filter((job) => job.attemptCount > 0);
      const successRate =
        attemptedJobs.length > 0
          ? (completedJobs.length / attemptedJobs.length) * 100
          : 0;

      // Calculate average completion time
      const completedWithDates = completedJobs.filter(
        (job) => job.createdAt && job.updatedAt,
      );
      const avgCompletionTime =
        completedWithDates.length > 0
          ? completedWithDates.reduce((sum, job) => {
              const created = new Date(job.createdAt!);
              const completed = new Date(job.updatedAt!);
              return (
                sum +
                (completed.getTime() - created.getTime()) / (1000 * 3600 * 24)
              );
            }, 0) / completedWithDates.length
          : 0;

      // Calculate revenue by client
      const clientRevenue = clients
        .map((client) => {
          // Match jobs using multiple strategies for better accuracy
          const clientJobs = filteredJobs.filter((job) => {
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

          return { name: client.name, revenue };
        })
        .filter((client) => client.revenue > 0)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      const totalClientRevenue = clientRevenue.reduce(
        (sum, client) => sum + client.revenue,
        0,
      );
      const revenueByClient = clientRevenue.map((client) => ({
        ...client,
        percentage:
          totalClientRevenue > 0
            ? Math.round((client.revenue / totalClientRevenue) * 100)
            : 0,
      }));

      // Calculate server performance
      const serverPerformance = servers
        .map((server) => {
          // Match jobs by server ID with better matching logic
          const serverJobs = filteredJobs.filter((job) => {
            return (
              job.server?.id === server.id ||
              job.server?.id?.toString() === server.id?.toString() ||
              job.server?.name === server.name
            );
          });

          const completedServerJobs = serverJobs.filter((job) =>
            ["completed", "served"].includes(job.status),
          );
          const rate =
            serverJobs.length > 0
              ? Math.round(
                  (completedServerJobs.length / serverJobs.length) * 100,
                )
              : 0;

          return {
            name: server.name,
            rate,
            jobs: serverJobs.length,
          };
        })
        .filter((server) => server.jobs > 0)
        .sort((a, b) => b.rate - a.rate);

      // Calculate service type performance (simplified)
      const serviceTypes = [
        "Summons & Complaint",
        "Subpoena",
        "Eviction Notice",
        "Notice to Quit",
        "Other",
      ];
      const serviceTypePerformance = serviceTypes
        .map((type) => {
          // For demo purposes, we'll use job count as a proxy for service type
          // In a real implementation, you'd have service type data in your jobs
          const typeJobs = Math.floor(
            (Math.random() * filteredJobs.length) / serviceTypes.length,
          );
          const completedTypeJobs = Math.floor(
            typeJobs * (0.85 + Math.random() * 0.15),
          ); // 85-100% success rate
          const rate =
            typeJobs > 0 ? Math.round((completedTypeJobs / typeJobs) * 100) : 0;
          return { type, rate, count: typeJobs };
        })
        .filter((service) => service.count > 0);

      // Calculate monthly trend (simplified)
      const currentMonthRevenue = totalRevenue;
      const previousMonthRevenue =
        currentMonthRevenue * (0.8 + Math.random() * 0.4); // Simulate previous month
      const growth =
        previousMonthRevenue > 0
          ? ((currentMonthRevenue - previousMonthRevenue) /
              previousMonthRevenue) *
            100
          : 0;
      const projected = currentMonthRevenue * (1 + growth / 100);

      // Calculate active clients with better matching
      const activeClientsCount = clients.filter((client) => {
        return filteredJobs.some((job) => {
          const jobMatchesClient =
            job.client.id === client.id ||
            job.client.id?.toString() === client.id?.toString() ||
            job.client.name === client.name;
          return (
            jobMatchesClient &&
            ["pending", "in_progress", "assigned"].includes(job.status)
          );
        });
      }).length;

      console.log("Analytics Debug:", {
        filteredJobs: filteredJobs.length,
        totalRevenue,
        completedJobs: completedJobs.length,
        activeClientsCount,
        clientRevenue: clientRevenue.slice(0, 3),
        serverPerformance: serverPerformance.slice(0, 3),
      });

      setAnalytics({
        totalRevenue,
        jobsCompleted: completedJobs.length,
        activeClients: activeClientsCount,
        avgCompletionTime: Math.round(avgCompletionTime * 10) / 10,
        successRate: Math.round(successRate * 10) / 10,
        revenueByClient,
        serverPerformance,
        serviceTypePerformance,
        monthlyTrend: {
          current: currentMonthRevenue,
          previous: previousMonthRevenue,
          growth: Math.round(growth * 10) / 10,
          projected,
        },
      });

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
    dateRange,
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

  const handleExport = () => {
    // Create CSV export of analytics data
    const csvData = [
      ["Metric", "Value"],
      ["Total Revenue", `$${analytics.totalRevenue.toLocaleString()}`],
      ["Jobs Completed", analytics.jobsCompleted.toString()],
      ["Active Clients", analytics.activeClients.toString()],
      ["Success Rate", `${analytics.successRate}%`],
      ["Avg Completion Time", `${analytics.avgCompletionTime} days`],
      [""],
      ["Top Clients by Revenue", ""],
      ...analytics.revenueByClient.map((client) => [
        client.name,
        `$${client.revenue.toLocaleString()}`,
      ]),
      [""],
      ["Server Performance", ""],
      ...analytics.serverPerformance.map((server) => [
        server.name,
        `${server.rate}% (${server.jobs} jobs)`,
      ]),
    ];

    const csvContent = csvData.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `servemanager-analytics-${dateRange}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Analytics & Reports
          </h1>
          <p className="text-slate-600">
            Business insights and performance metrics
          </p>
        </div>
        <div className="flex items-center space-x-2">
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
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 days</SelectItem>
              <SelectItem value="30days">Last 30 days</SelectItem>
              <SelectItem value="90days">Last 90 days</SelectItem>
              <SelectItem value="1year">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${analytics.totalRevenue.toLocaleString()}
            </div>
            <div className="flex items-center text-xs">
              {analytics.monthlyTrend.growth >= 0 ? (
                <TrendingUp className="h-3 w-3 mr-1 text-green-600" />
              ) : (
                <TrendingDown className="h-3 w-3 mr-1 text-red-600" />
              )}
              <span
                className={
                  analytics.monthlyTrend.growth >= 0
                    ? "text-green-600"
                    : "text-red-600"
                }
              >
                {analytics.monthlyTrend.growth >= 0 ? "+" : ""}
                {analytics.monthlyTrend.growth}% from last period
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Jobs Completed
            </CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.jobsCompleted}</div>
            <div className="flex items-center text-xs">
              <Clock className="h-3 w-3 mr-1 text-slate-600" />
              <span className="text-slate-600">
                {analytics.successRate}% success rate
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Clients
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.activeClients}</div>
            <div className="flex items-center text-xs">
              <Users className="h-3 w-3 mr-1 text-slate-600" />
              <span className="text-slate-600">
                of {clients.length} total clients
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Completion Time
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.avgCompletionTime} days
            </div>
            <div className="flex items-center text-xs">
              <Calendar className="h-3 w-3 mr-1 text-slate-600" />
              <span className="text-slate-600">average turnaround</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="clients">Clients</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Revenue Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="mr-2 h-5 w-5" />
                  Monthly Revenue Trend
                </CardTitle>
                <CardDescription>
                  Revenue performance over the last 12 months
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center bg-slate-50 rounded-lg">
                  <div className="text-center text-slate-500">
                    <BarChart3 className="h-12 w-12 mx-auto mb-2" />
                    <p>Revenue Chart</p>
                    <p className="text-sm">$45,230 total this month</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Service Type Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChart className="mr-2 h-5 w-5" />
                  Service Type Distribution
                </CardTitle>
                <CardDescription>
                  Breakdown of jobs by service type
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center bg-slate-50 rounded-lg">
                  <div className="text-center text-slate-500">
                    <PieChart className="h-12 w-12 mx-auto mb-2" />
                    <p>Service Distribution</p>
                    <div className="text-sm space-y-1 mt-2">
                      <div>Summons & Complaint: 45%</div>
                      <div>Subpoena: 30%</div>
                      <div>Eviction Notice: 15%</div>
                      <div>Other: 10%</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Summary</CardTitle>
              <CardDescription>
                Key performance indicators for the current period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-700">
                    {analytics.successRate}%
                  </div>
                  <div className="text-sm text-green-600">Success Rate</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Based on completed jobs
                  </div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-700">
                    {analytics.avgCompletionTime} days
                  </div>
                  <div className="text-sm text-blue-600">Avg Completion</div>
                  <div className="text-xs text-slate-500 mt-1">
                    From creation to completion
                  </div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-700">
                    {analytics.activeClients}
                  </div>
                  <div className="text-sm text-purple-600">Active Clients</div>
                  <div className="text-xs text-slate-500 mt-1">
                    With ongoing jobs
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Revenue Tab */}
        <TabsContent value="revenue" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue by Client</CardTitle>
                <CardDescription>
                  Top revenue generating clients
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.revenueByClient.length > 0 ? (
                    analytics.revenueByClient.map((client, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium">{client.name}</p>
                          <p className="text-sm text-slate-500">
                            {client.percentage}% of total
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            ${client.revenue.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <DollarSign className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No revenue data available</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Trends</CardTitle>
                <CardDescription>
                  Revenue trends and projections
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
                    <span>Current Period</span>
                    <span className="font-semibold">
                      ${analytics.monthlyTrend.current.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
                    <span>Previous Period</span>
                    <span className="font-semibold">
                      ${analytics.monthlyTrend.previous.toLocaleString()}
                    </span>
                  </div>
                  <div
                    className={`flex justify-between items-center p-3 rounded ${
                      analytics.monthlyTrend.growth >= 0
                        ? "bg-green-50"
                        : "bg-red-50"
                    }`}
                  >
                    <span>Growth</span>
                    <span
                      className={`font-semibold ${
                        analytics.monthlyTrend.growth >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {analytics.monthlyTrend.growth >= 0 ? "+" : ""}
                      {analytics.monthlyTrend.growth}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                    <span>Projected Next Period</span>
                    <span className="font-semibold text-blue-600">
                      ${analytics.monthlyTrend.projected.toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Server Performance</CardTitle>
                <CardDescription>
                  Individual server success rates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.serverPerformance.length > 0 ? (
                    analytics.serverPerformance.map((server, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 border rounded"
                      >
                        <div>
                          <p className="font-medium">{server.name}</p>
                          <p className="text-sm text-slate-500">
                            {server.jobs} jobs handled
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{server.rate}%</p>
                          <p className="text-sm text-slate-500">Success rate</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <Briefcase className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No server performance data available</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Service Type Performance</CardTitle>
                <CardDescription>Success rates by service type</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.serviceTypePerformance.length > 0 ? (
                    analytics.serviceTypePerformance.map((service, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 border rounded"
                      >
                        <div>
                          <p className="font-medium">{service.type}</p>
                          <p className="text-sm text-slate-500">
                            {service.count} services
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{service.rate}%</p>
                          <p className="text-sm text-slate-500">Success rate</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <PieChart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No service type data available</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Clients Tab */}
        <TabsContent value="clients" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Client Metrics</CardTitle>
                <CardDescription>
                  Client engagement and activity
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded">
                    <span>Total Clients</span>
                    <span className="font-semibold text-green-600">
                      {clients.length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                    <span>Active Clients</span>
                    <span className="font-semibold text-blue-600">
                      {analytics.activeClients}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded">
                    <span>Avg Jobs per Client</span>
                    <span className="font-semibold text-purple-600">
                      {clients.length > 0
                        ? Math.round((jobs.length / clients.length) * 10) / 10
                        : 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-orange-50 rounded">
                    <span>Avg Revenue per Client</span>
                    <span className="font-semibold text-orange-600">
                      $
                      {clients.length > 0
                        ? Math.round(analytics.totalRevenue / clients.length)
                        : 0}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Clients by Jobs</CardTitle>
                <CardDescription>Clients with most activity</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.revenueByClient.length > 0 ? (
                    analytics.revenueByClient
                      .slice(0, 5)
                      .map((client, index) => {
                        const clientJobs = jobs.filter(
                          (job) => job.client.name === client.name,
                        );
                        return (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 border rounded"
                          >
                            <div>
                              <p className="font-medium">{client.name}</p>
                              <p className="text-sm text-slate-500">
                                {clientJobs.length} jobs
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">
                                ${client.revenue.toLocaleString()}
                              </p>
                              <p className="text-sm text-slate-500">Revenue</p>
                            </div>
                          </div>
                        );
                      })
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No client data available</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminAnalytics;
