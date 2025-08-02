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
import { Textarea } from "../../components/ui/textarea";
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
  Settings,
  CreditCard,
  Database,
  Mail,
  Bell,
  Shield,
  Globe,
  Key,
  Eye,
  EyeOff,
  Save,
  TestTube,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import AdminMigration from "./AdminMigration";

const AdminSettings = () => {
  // API Keys State
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  const [stripePublishableKey, setStripePublishableKey] = useState("");
  const [serveManagerApiKey, setServeManagerApiKey] = useState("");
  const [showStripeSecret, setShowStripeSecret] = useState(false);
  const [showServeManagerKey, setShowServeManagerKey] = useState(false);

  // Load existing settings on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem("companySettings");
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      setCompanyName(settings.name || "ServeManager Solutions");
      setCompanyLogo(settings.logo || "");
    }

    const savedTheme = localStorage.getItem("themeSettings");
    if (savedTheme) {
      const theme = JSON.parse(savedTheme);
      setSidebarColor(theme.sidebarColor || "#0f172a");
      setSidebarTextColor(theme.sidebarTextColor || "#ffffff");
      setPrimaryColor(theme.primaryColor || "#3b82f6");
      setAccentColor(theme.accentColor || "#60a5fa");
    }
  }, []);

  // Connection Status
  const [connectionStatus, setConnectionStatus] = useState({
    stripe: "unknown" as "unknown" | "connected" | "pending" | "error",
    serveManager: "unknown" as "unknown" | "connected" | "pending" | "error",
  });

  // System Settings State
  const [companyName, setCompanyName] = useState("ServeManager Solutions");
  const [companyLogo, setCompanyLogo] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [supportEmail, setSupportEmail] = useState("support@servemanager.com");
  const [defaultTimeZone, setDefaultTimeZone] = useState("America/New_York");
  const [autoAssignJobs, setAutoAssignJobs] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);

  // Theme Settings State
  const [sidebarColor, setSidebarColor] = useState("#0f172a"); // slate-900
  const [sidebarTextColor, setSidebarTextColor] = useState("#ffffff");
  const [primaryColor, setPrimaryColor] = useState("#3b82f6"); // blue-500
  const [accentColor, setAccentColor] = useState("#60a5fa"); // blue-400

  // Check API status and load saved configuration on mount
  useEffect(() => {
    loadSavedConfiguration();
  }, []);

  const loadSavedConfiguration = async () => {
    try {
      const response = await fetch("/api/servemanager/config");
      const data = await response.json();

      if (data.success) {
        // Update connection status
        setConnectionStatus({
          stripe: data.config.hasStripeSecretKey ? "connected" : "pending",
          serveManager: data.config.hasServeManagerKey
            ? "connected"
            : "pending",
        });

        // Restore saved values to the form
        if (data.config.stripePublishableKey) {
          setStripePublishableKey(data.config.stripePublishableKey);
        }

        // Note: We don't restore secret keys for security reasons, but we show that they exist
        if (data.config.hasStripeSecretKey) {
          // Show placeholder to indicate key is saved
          setStripeSecretKey("••••••••••••••••"); // Placeholder to show it's saved
        }

        if (data.config.hasServeManagerKey) {
          // Show placeholder to indicate key is saved
          setServeManagerApiKey("••••••••••••••••"); // Placeholder to show it's saved
        }
      }
    } catch (error) {
      console.error("Failed to load saved configuration:", error);
      toast.error("Failed to load saved API configuration");
    }
  };

  // Test API connections
  const testStripeConnection = async () => {
    if (!stripeSecretKey || stripeSecretKey === "••••••••••••••••") {
      toast.error("Please enter Stripe Secret Key first");
      return;
    }

    const loadingToastId = toast.loading("Testing Stripe connection...");

    try {
      // Test Stripe API by listing customers (limited to 1 for testing)
      const response = await fetch(
        "https://api.stripe.com/v1/customers?limit=1",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${stripeSecretKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
        },
      );

      toast.dismiss(loadingToastId);

      if (response.ok) {
        toast.success("Stripe connection successful!");
        setConnectionStatus((prev) => ({ ...prev, stripe: "connected" }));
      } else {
        // Try to get error details from Stripe
        let errorMessage = `Stripe API returned ${response.status}`;
        try {
          const errorData = await response.json();
          if (errorData.error && errorData.error.message) {
            errorMessage = errorData.error.message;
          }
        } catch (jsonError) {
          // If we can't parse the error, use the default message
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Stripe connection test failed:", error);
      toast.error(
        `Stripe connection failed: ${error instanceof Error ? error.message : "Please check your API key"}`,
      );
      setConnectionStatus((prev) => ({ ...prev, stripe: "error" }));
    }
  };

  const testServeManagerConnection = async (demoMode: boolean = false) => {
    // Ensure demoMode is a boolean to prevent circular reference errors
    const isDemoMode = Boolean(demoMode);

    // For non-demo mode, check if we have an API key or if one is saved
    if (!isDemoMode) {
      const hasApiKey = serveManagerApiKey && serveManagerApiKey !== "";
      const hasSavedKey =
        connectionStatus.serveManager === "connected" ||
        serveManagerApiKey === "••••••••••••••••";

      if (!hasApiKey && !hasSavedKey) {
        toast.error("Please enter ServeManager API Key first");
        return;
      }

      // Basic API key format validation (only for new keys, not saved ones)
      if (
        hasApiKey &&
        serveManagerApiKey !== "••••••••••••••••" &&
        serveManagerApiKey.length < 10
      ) {
        toast.error(
          "API key appears to be too short. Please check your ServeManager API key.",
        );
        return;
      }
    }

    const loadingToastId = toast.loading(
      isDemoMode
        ? "Testing demo mode..."
        : "Testing ServeManager API connection...",
    );

    try {
      const response = await fetch("/api/servemanager/test-connection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          apiKey: isDemoMode
            ? "demo"
            : serveManagerApiKey === "••••••••••••••••"
              ? "USE_SAVED"
              : serveManagerApiKey,
          baseUrl: "https://www.servemanager.com/api",
          demoMode: isDemoMode,
        }),
      });

      // Always try to parse the JSON response
      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        throw new Error("Invalid response from server");
      }

      toast.dismiss(loadingToastId);

      if (data.success) {
        if (isDemoMode) {
          toast.success(
            "Demo mode activated! Using mock data for development.",
          );
        } else {
          toast.success("ServeManager API connection successful!");
        }
        // Update connection status
        setConnectionStatus((prev) => ({ ...prev, serveManager: "connected" }));
      } else {
        throw new Error(data.error || "Connection test failed");
      }
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("ServeManager connection test failed:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Please check your API key";

      if (isDemoMode) {
        toast.error(`Demo mode failed: ${errorMessage}`);
      } else {
        // Provide helpful suggestions for common errors
        let helpfulError = errorMessage;
        if (
          errorMessage.includes("503") ||
          errorMessage.includes("Service Unavailable")
        ) {
          helpfulError = `${errorMessage}. The ServeManager API might be temporarily down.`;
        } else if (
          errorMessage.includes("404") ||
          errorMessage.includes("Not Found")
        ) {
          helpfulError = `${errorMessage}. Please verify your ServeManager API URL is correct.`;
        }

        toast.error(`ServeManager API connection failed: ${helpfulError}`);
      }
      setConnectionStatus((prev) => ({ ...prev, serveManager: "error" }));
    }
  };

  const saveApiKeys = async () => {
    // Only save new values, keep existing if placeholder is shown
    const actualServeManagerKey =
      serveManagerApiKey === "••••••••••••••••"
        ? undefined
        : serveManagerApiKey;
    const actualStripeSecretKey =
      stripeSecretKey === "••••••••••••••••" ? undefined : stripeSecretKey;

    try {
      const loadingToastId = toast.loading("Saving API keys...");

      const response = await fetch("/api/servemanager/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(actualServeManagerKey !== undefined && {
            serveManagerApiKey: actualServeManagerKey,
          }),
          serveManagerBaseUrl: "https://www.servemanager.com/api",
          ...(actualStripeSecretKey !== undefined && {
            stripeSecretKey: actualStripeSecretKey,
          }),
          stripePublishableKey,
        }),
      });

      const data = await response.json();

      toast.dismiss(loadingToastId);

      if (data.success) {
        toast.success("API keys saved successfully");
        // Refresh configuration to show updated status
        loadSavedConfiguration();
      } else {
        throw new Error(data.error || "Failed to save API keys");
      }
    } catch (error) {
      console.error("Failed to save API keys:", error);
      toast.error("Failed to save API keys. Please try again.");
    }
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be smaller than 5MB");
        return;
      }

      setLogoFile(file);

      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setCompanyLogo(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveSystemSettings = () => {
    // Save company settings to localStorage (in real app, save to backend)
    const companySettings = {
      name: companyName,
      logo: companyLogo,
    };
    localStorage.setItem("companySettings", JSON.stringify(companySettings));

    // Save theme settings
    const themeSettings = {
      sidebarColor,
      sidebarTextColor,
      primaryColor,
      accentColor,
    };
    localStorage.setItem("themeSettings", JSON.stringify(themeSettings));

    // Trigger events to update the layout
    window.dispatchEvent(
      new CustomEvent("companySettingsUpdated", { detail: companySettings }),
    );
    window.dispatchEvent(
      new CustomEvent("themeSettingsUpdated", { detail: themeSettings }),
    );

    toast.success("System settings saved successfully");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>
          <p className="text-slate-600">Configure your ServeManager system</p>
        </div>
      </div>

      <Tabs defaultValue="api-keys" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="api-keys">API Keys</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="migration">Migration</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        {/* API Keys Tab */}
        <TabsContent value="api-keys" className="space-y-6">
          {/* Stripe Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="mr-2 h-5 w-5" />
                Stripe Payment Configuration
              </CardTitle>
              <CardDescription>
                Configure Stripe to enable payment processing for invoices
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="stripe-publishable">
                  Stripe Publishable Key
                </Label>
                <Input
                  id="stripe-publishable"
                  placeholder="pk_live_..."
                  value={stripePublishableKey}
                  onChange={(e) => setStripePublishableKey(e.target.value)}
                />
                <p className="text-xs text-slate-500">
                  This key is safe to use in your frontend code
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stripe-secret">Stripe Secret Key</Label>
                <div className="relative">
                  <Input
                    id="stripe-secret"
                    type={showStripeSecret ? "text" : "password"}
                    placeholder="sk_live_..."
                    value={stripeSecretKey}
                    onChange={(e) => setStripeSecretKey(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowStripeSecret(!showStripeSecret)}
                  >
                    {showStripeSecret ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-slate-500">
                  Keep this key secret and secure
                </p>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Button
                  onClick={() => testStripeConnection()}
                  variant="outline"
                  size="sm"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Test Connection
                </Button>
                <Button onClick={() => saveApiKeys()} size="sm">
                  <Save className="h-4 w-4 mr-2" />
                  Save Stripe Keys
                </Button>
              </div>

              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">Stripe Webhook Setup Required</p>
                    <p className="mt-1">
                      Configure webhook endpoint:{" "}
                      <code className="bg-blue-100 px-1 rounded">
                        https://yourapp.com/api/stripe/webhook
                      </code>
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ServeManager API */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Database className="mr-2 h-5 w-5" />
                ServeManager API Configuration
              </CardTitle>
              <CardDescription>
                Connect to your ServeManager API for job and client data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="servemanager-url">API Base URL</Label>
                <Input
                  id="servemanager-url"
                  placeholder="https://www.servemanager.com/api"
                  defaultValue="https://www.servemanager.com/api"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="servemanager-key">API Key</Label>
                <div className="relative">
                  <Input
                    id="servemanager-key"
                    type={showServeManagerKey ? "text" : "password"}
                    placeholder="sm_api_..."
                    value={serveManagerApiKey}
                    onChange={(e) => setServeManagerApiKey(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowServeManagerKey(!showServeManagerKey)}
                  >
                    {showServeManagerKey ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Button
                  onClick={() => testServeManagerConnection(false)}
                  variant="outline"
                  size="sm"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Test Connection
                </Button>
                <Button
                  onClick={() => testServeManagerConnection(true)}
                  variant="outline"
                  size="sm"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Test Demo Mode
                </Button>
                <Button onClick={() => saveApiKeys()} size="sm">
                  <Save className="h-4 w-4 mr-2" />
                  Save API Key
                </Button>
              </div>

              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">
                      ServeManager API Configuration
                    </p>
                    <p className="mt-1">
                      <strong>API Key:</strong> Get from{" "}
                      <a
                        href="https://www.servemanager.com/api_keys"
                        target="_blank"
                        className="underline"
                      >
                        https://www.servemanager.com/api_keys
                      </a>
                      <br />
                      <strong>Base URL:</strong>{" "}
                      https://www.servemanager.com/api
                      <br />
                      <strong>Auth:</strong> Basic Auth (API key as username,
                      empty password)
                      <br />
                      <strong>Note:</strong> Make sure your API key has proper
                      permissions to access jobs and employees
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Status */}
          <Card>
            <CardHeader>
              <CardTitle>API Connection Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    {connectionStatus.stripe === "connected" ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : connectionStatus.stripe === "error" ? (
                      <XCircle className="h-5 w-5 text-red-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-yellow-600" />
                    )}
                    <div>
                      <p className="font-medium">Stripe API</p>
                      <p className="text-sm text-slate-600">
                        {connectionStatus.stripe === "connected"
                          ? "Connected and operational"
                          : connectionStatus.stripe === "error"
                            ? "Connection failed"
                            : "Configuration required"}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      connectionStatus.stripe === "connected"
                        ? "bg-green-50 text-green-700"
                        : connectionStatus.stripe === "error"
                          ? "bg-red-50 text-red-700"
                          : "bg-yellow-50 text-yellow-700"
                    }
                  >
                    {connectionStatus.stripe === "connected"
                      ? "Connected"
                      : connectionStatus.stripe === "error"
                        ? "Error"
                        : "Pending"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    {connectionStatus.serveManager === "connected" ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : connectionStatus.serveManager === "error" ? (
                      <XCircle className="h-5 w-5 text-red-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-yellow-600" />
                    )}
                    <div>
                      <p className="font-medium">ServeManager API</p>
                      <p className="text-sm text-slate-600">
                        {connectionStatus.serveManager === "connected"
                          ? "Connected and operational"
                          : connectionStatus.serveManager === "error"
                            ? "Connection failed"
                            : "Configuration required"}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      connectionStatus.serveManager === "connected"
                        ? "bg-green-50 text-green-700"
                        : connectionStatus.serveManager === "error"
                          ? "bg-red-50 text-red-700"
                          : "bg-yellow-50 text-yellow-700"
                    }
                  >
                    {connectionStatus.serveManager === "connected"
                      ? "Connected"
                      : connectionStatus.serveManager === "error"
                        ? "Error"
                        : "Pending"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Settings Tab */}
        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="mr-2 h-5 w-5" />
                General Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-logo">Company Logo</Label>
                <div className="space-y-4">
                  <Input
                    id="company-logo"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {companyLogo && (
                    <div className="flex items-center space-x-4">
                      <img
                        src={companyLogo}
                        alt="Logo preview"
                        className="h-12 w-auto max-w-[200px] object-contain border rounded"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCompanyLogo("");
                          setLogoFile(null);
                          // Reset file input
                          const fileInput = document.getElementById(
                            "company-logo",
                          ) as HTMLInputElement;
                          if (fileInput) fileInput.value = "";
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Upload an image file. Recommended size: 200x50px, max 5MB
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="support-email">Support Email</Label>
                <Input
                  id="support-email"
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Default Time Zone</Label>
                <Input
                  id="timezone"
                  value={defaultTimeZone}
                  onChange={(e) => setDefaultTimeZone(e.target.value)}
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Job Management</h4>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Auto-assign Jobs</Label>
                    <p className="text-sm text-slate-600">
                      Automatically assign new jobs to available servers
                    </p>
                  </div>
                  <Switch
                    checked={autoAssignJobs}
                    onCheckedChange={setAutoAssignJobs}
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button onClick={saveSystemSettings}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance Tab */}
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Globe className="mr-2 h-5 w-5" />
                Theme Customization
              </CardTitle>
              <CardDescription>
                Customize the look and feel of your admin interface
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Sidebar Colors */}
              <div className="space-y-4">
                <h4 className="font-medium">Sidebar Appearance</h4>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sidebar-color">
                      Sidebar Background Color
                    </Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="sidebar-color"
                        type="color"
                        value={sidebarColor}
                        onChange={(e) => setSidebarColor(e.target.value)}
                        className="w-20 h-10 rounded cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={sidebarColor}
                        onChange={(e) => setSidebarColor(e.target.value)}
                        placeholder="#0f172a"
                        className="flex-1 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="sidebar-text-color">
                      Sidebar Text Color
                    </Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="sidebar-text-color"
                        type="color"
                        value={sidebarTextColor}
                        onChange={(e) => setSidebarTextColor(e.target.value)}
                        className="w-20 h-10 rounded cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={sidebarTextColor}
                        onChange={(e) => setSidebarTextColor(e.target.value)}
                        placeholder="#ffffff"
                        className="flex-1 font-mono text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Brand Colors */}
              <div className="space-y-4">
                <h4 className="font-medium">Brand Colors</h4>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">Primary Color</Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="primary-color"
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="w-20 h-10 rounded cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        placeholder="#3b82f6"
                        className="flex-1 font-mono text-sm"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Used for buttons and primary actions
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="accent-color">Accent Color</Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="accent-color"
                        type="color"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="w-20 h-10 rounded cursor-pointer"
                      />
                      <Input
                        type="text"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        placeholder="#60a5fa"
                        className="flex-1 font-mono text-sm"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Used for highlights and secondary elements
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Preview */}
              <div className="space-y-4">
                <h4 className="font-medium">Preview</h4>
                <div className="border rounded-lg p-4 bg-slate-50">
                  <div
                    className="w-full h-24 rounded flex items-center px-4"
                    style={{
                      backgroundColor: sidebarColor,
                      color: sidebarTextColor,
                    }}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-8 h-8 rounded"
                        style={{ backgroundColor: accentColor }}
                      />
                      <span className="font-semibold">Sidebar Preview</span>
                    </div>
                  </div>
                  <div className="mt-4 flex space-x-2">
                    <div
                      className="px-4 py-2 rounded text-white text-sm font-medium"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Primary Button
                    </div>
                    <div
                      className="px-4 py-2 rounded text-white text-sm"
                      style={{ backgroundColor: accentColor }}
                    >
                      Accent Element
                    </div>
                  </div>
                </div>
              </div>

              <Button onClick={saveSystemSettings} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                Save Appearance Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="mr-2 h-5 w-5" />
                Notification Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-slate-600">
                      Send email notifications for important events
                    </p>
                  </div>
                  <Switch
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>SMS Notifications</Label>
                    <p className="text-sm text-slate-600">
                      Send SMS for urgent alerts
                    </p>
                  </div>
                  <Switch
                    checked={smsNotifications}
                    onCheckedChange={setSmsNotifications}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="email-template">Email Template</Label>
                <Textarea
                  id="email-template"
                  placeholder="Customize your email notification template..."
                  rows={4}
                />
              </div>

              <Button onClick={saveSystemSettings}>
                <Save className="h-4 w-4 mr-2" />
                Save Notification Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="mr-2 h-5 w-5" />
                Security Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="session-timeout">
                  Session Timeout (minutes)
                </Label>
                <Input id="session-timeout" type="number" defaultValue="60" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password-policy">Password Policy</Label>
                <Textarea
                  id="password-policy"
                  defaultValue="Minimum 8 characters, must include uppercase, lowercase, number, and special character"
                  rows={3}
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>API Rate Limiting</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rate-limit">Requests per minute</Label>
                    <Input id="rate-limit" type="number" defaultValue="100" />
                  </div>
                  <div>
                    <Label htmlFor="burst-limit">Burst limit</Label>
                    <Input id="burst-limit" type="number" defaultValue="200" />
                  </div>
                </div>
              </div>

              <Button onClick={saveSystemSettings}>
                <Save className="h-4 w-4 mr-2" />
                Save Security Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminSettings;
