import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { Badge } from "../../components/ui/badge";
import { Separator } from "../../components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Globe,
  CreditCard,
  Shield,
  Download,
  RefreshCw,
  Calendar,
  BarChart3,
  Settings,
  Mail,
  Bell,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";

interface BillingData {
  currentMonth: {
    radar: { cost: number; requests: number; avgPerRequest: number };
    stripe: { cost: number; transactions: number; volume: number };
    supabase: { cost: number; plan: string; storage: string };
    total: number;
  };
  history: Array<{
    month: string;
    total: number;
    change: number;
    apis: number;
  }>;
  usage: {
    radar: {
      autocomplete: number;
      geocode: number;
      tracking: number;
      geofencing: number;
      avgDaily: number;
    };
    stripe: {
      transactions: number;
      volume: number;
      avgTransaction: number;
    };
  };
  alerts: {
    monthlyThreshold: number;
    dailyReports: boolean;
    enabled: boolean;
  };
}

const AdminBilling = () => {
  const [billingData, setBillingData] = useState<BillingData | null>(null);
  
  const [dateRange, setDateRange] = useState("30days");
  const [isLoading, setIsLoading] = useState(true);
  const [alertSettings, setAlertSettings] = useState({
    monthlyThreshold: 100,
    dailyReports: false,
    enabled: true,
  });

  // Load billing data on component mount and when date range changes
  useEffect(() => {
    loadBillingData();
  }, [dateRange]);

  const loadBillingData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/billing/data?dateRange=${dateRange}`);
      const result = await response.json();

      if (result.success) {
        setBillingData(result.data);
        setAlertSettings(result.data.alerts);
      } else {
        toast.error("Failed to load billing data");
      }
    } catch (error) {
      console.error("Error loading billing data:", error);
      toast.error("Failed to load billing data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    await loadBillingData();
    toast.success("Billing data refreshed");
  };

  const handleExportBilling = () => {
    if (!billingData) {
      toast.error("No billing data available to export");
      return;
    }

    const csvData = [
      ["Service", "Cost", "Usage", "Details"],
      ["Radar.io API", `$${billingData.currentMonth.radar.cost}`, `${billingData.currentMonth.radar.requests} requests`, `$${billingData.currentMonth.radar.avgPerRequest}/request`],
      ["Stripe", `$${billingData.currentMonth.stripe.cost}`, `${billingData.currentMonth.stripe.transactions} transactions`, `$${billingData.currentMonth.stripe.volume} volume`],
      ["Supabase", `$${billingData.currentMonth.supabase.cost}`, billingData.currentMonth.supabase.plan, billingData.currentMonth.supabase.storage],
      ["", "", "", ""],
      ["Monthly History", "", "", ""],
      ...billingData.history.map(month => [month.month, `$${month.total}`, `${month.change >= 0 ? '+' : ''}${month.change}%`, `${month.apis} APIs`]),
    ];

    const csvContent = csvData.map(row => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `api-billing-report-${dateRange}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Show loading state
  if (isLoading || !billingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-slate-400" />
        <span className="ml-2 text-slate-600">Loading billing data...</span>
      </div>
    );
  }

  const saveAlertSettings = async () => {
    try {
      const response = await fetch("/api/billing/alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(alertSettings),
      });

      const result = await response.json();

      if (result.success) {
        setBillingData(prev => prev ? { ...prev, alerts: alertSettings } : null);
        toast.success("Alert settings saved successfully");
      } else {
        toast.error("Failed to save alert settings");
      }
    } catch (error) {
      console.error("Error saving alert settings:", error);
      toast.error("Failed to save alert settings");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Usage & Billing
          </h1>
          <p className="text-slate-600">
            Monitor API costs and usage across all services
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
          <Button variant="outline" onClick={handleExportBilling}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Current Month Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total This Month</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${billingData.currentMonth.total}</div>
            <div className="flex items-center text-xs">
              <TrendingDown className="h-3 w-3 mr-1 text-green-600" />
              <span className="text-green-600">-5% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Radar.io</CardTitle>
            <Globe className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${billingData.currentMonth.radar.cost}</div>
            <div className="text-xs text-slate-600">
              {billingData.currentMonth.radar.requests} requests
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stripe</CardTitle>
            <CreditCard className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${billingData.currentMonth.stripe.cost}</div>
            <div className="text-xs text-slate-600">
              {billingData.currentMonth.stripe.transactions} transactions
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Supabase</CardTitle>
            <Shield className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${billingData.currentMonth.supabase.cost}</div>
            <div className="text-xs text-slate-600">
              {billingData.currentMonth.supabase.plan} plan
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="usage">Usage Details</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cost Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="mr-2 h-5 w-5" />
                  Cost Breakdown
                </CardTitle>
                <CardDescription>
                  Current month API costs by service
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Globe className="h-6 w-6 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-900">Radar.io Location Services</p>
                      <p className="text-sm text-blue-600">{billingData.currentMonth.radar.requests} requests</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-blue-700">${billingData.currentMonth.radar.cost}</p>
                    <p className="text-xs text-blue-600">${billingData.currentMonth.radar.avgPerRequest}/request</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <CreditCard className="h-6 w-6 text-purple-600" />
                    <div>
                      <p className="font-medium text-purple-900">Stripe</p>
                      <p className="text-sm text-purple-600">{billingData.currentMonth.stripe.transactions} transactions</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-purple-700">${billingData.currentMonth.stripe.cost}</p>
                    <p className="text-xs text-purple-600">2.9% + $0.30</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Shield className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="font-medium text-green-900">Supabase</p>
                      <p className="text-sm text-green-600">{billingData.currentMonth.supabase.storage} storage</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-700">${billingData.currentMonth.supabase.cost}</p>
                    <p className="text-xs text-green-600">{billingData.currentMonth.supabase.plan} plan</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Projected Costs */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly Projection</CardTitle>
                <CardDescription>
                  Estimated end-of-month costs based on current usage
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded">
                  <span>Current Month (to date)</span>
                  <span className="font-semibold">${billingData.currentMonth.total}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                  <span>Projected Total</span>
                  <span className="font-semibold text-blue-600">$85.30</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded">
                  <span>Budget Remaining</span>
                  <span className="font-semibold text-yellow-600">$14.70</span>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Days remaining:</span>
                    <span>18 days</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Avg daily cost:</span>
                    <span>$5.54</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Budget status:</span>
                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                      On Track
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Usage Details Tab */}
        <TabsContent value="usage" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Radar.io API Usage</CardTitle>
                <CardDescription>Last 7 days breakdown</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Autocomplete requests</span>
                  <span className="font-semibold">{billingData.usage.radar.autocomplete}</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Geocoding requests</span>
                  <span className="font-semibold">{billingData.usage.radar.geocode}</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Tracking requests</span>
                  <span className="font-semibold">{billingData.usage.radar.tracking}</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Geofencing requests</span>
                  <span className="font-semibold">{billingData.usage.radar.geofencing}</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Average per day</span>
                  <span className="font-semibold">{billingData.usage.radar.avgDaily}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 border border-blue-200 rounded">
                  <span className="font-medium">Total cost (7 days)</span>
                  <span className="font-semibold text-blue-700">$1.44</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Stripe Processing</CardTitle>
                <CardDescription>Last 7 days breakdown</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Transactions processed</span>
                  <span className="font-semibold">{billingData.usage.stripe.transactions}</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Total volume</span>
                  <span className="font-semibold">${billingData.usage.stripe.volume.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded">
                  <span>Average transaction</span>
                  <span className="font-semibold">${billingData.usage.stripe.avgTransaction}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-purple-50 border border-purple-200 rounded">
                  <span className="font-medium">Total fees (7 days)</span>
                  <span className="font-semibold text-purple-700">$8.42</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Cost History</CardTitle>
              <CardDescription>
                API costs over the last 6 months
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {billingData.history.map((month, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded"
                  >
                    <div>
                      <p className="font-medium">{month.month}</p>
                      <p className="text-sm text-slate-600">{month.apis} active APIs</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${month.total}</p>
                      <p className={`text-sm ${month.change >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {month.change >= 0 ? '+' : ''}{month.change}% {index === 0 ? 'vs Nov' : 'vs prev'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="mr-2 h-5 w-5" />
                Cost Alert Settings
              </CardTitle>
              <CardDescription>
                Configure notifications for API cost monitoring
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Cost Alerts</Label>
                  <p className="text-sm text-slate-600">
                    Turn on/off all cost monitoring alerts
                  </p>
                </div>
                <Switch
                  checked={alertSettings.enabled}
                  onCheckedChange={(checked) =>
                    setAlertSettings(prev => ({ ...prev, enabled: checked }))
                  }
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Monthly Spending Alert</Label>
                    <p className="text-sm text-slate-600">
                      Get notified when monthly API costs exceed threshold
                    </p>
                  </div>
                  <Switch
                    checked={alertSettings.enabled}
                    onCheckedChange={(checked) =>
                      setAlertSettings(prev => ({ ...prev, enabled: checked }))
                    }
                    disabled={!alertSettings.enabled}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="cost-threshold">Alert Threshold ($)</Label>
                  <Input
                    id="cost-threshold"
                    type="number"
                    value={alertSettings.monthlyThreshold}
                    onChange={(e) =>
                      setAlertSettings(prev => ({
                        ...prev,
                        monthlyThreshold: parseFloat(e.target.value) || 0
                      }))
                    }
                    className="w-32"
                    disabled={!alertSettings.enabled}
                  />
                  <p className="text-xs text-slate-500">
                    Current month: ${billingData.currentMonth.total} / ${alertSettings.monthlyThreshold}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Daily Usage Reports</Label>
                  <p className="text-sm text-slate-600">
                    Receive daily email reports of API usage and costs
                  </p>
                </div>
                <Switch
                  checked={alertSettings.dailyReports}
                  onCheckedChange={(checked) =>
                    setAlertSettings(prev => ({ ...prev, dailyReports: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>

              <div className="flex items-center space-x-2 pt-4">
                <Button onClick={saveAlertSettings}>
                  <Settings className="h-4 w-4 mr-2" />
                  Save Alert Settings
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.open('mailto:billing@servemanager.com', '_blank')}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Contact Billing Support
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminBilling;
