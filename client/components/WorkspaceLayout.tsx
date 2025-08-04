import { useState, useEffect, useMemo, memo } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { autoCleanupDemoData } from "../utils/clearDemoData";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  UserCog,
  Settings,
  BarChart3,
  LogOut,
  Building,
  Bell,
  Globe,
  DollarSign,
  Activity,
  PlusCircle,
  FileText,
  Building2,
  Scale,
  FolderOpen,
  Package,
  Key,
  Webhook,
  Mail,
  Zap
} from "lucide-react";
import { cn } from "../lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const navigation = [
  { name: "Dashboard", href: "/workspace/dashboard", icon: LayoutDashboard },
  { name: "Jobs", href: "/workspace/jobs", icon: Briefcase },
  { name: "Create Job", href: "/workspace/jobs/new", icon: PlusCircle },
  { name: "Clients", href: "/workspace/clients", icon: Users },
  { name: "Process Servers", href: "/workspace/servers", icon: UserCog },
  { name: "Courts", href: "/workspace/courts", icon: Building2 },
  { name: "Products", href: "/workspace/products", icon: Package },
  { name: "Templates", href: "/workspace/templates", icon: Mail },
  { name: "API Keys", href: "/workspace/api-keys", icon: Key },
  { name: "Webhooks", href: "/workspace/webhooks", icon: Webhook },
  { name: "Payables", href: "/workspace/payables", icon: DollarSign },
  { name: "Analytics", href: "/workspace/analytics", icon: BarChart3 },
  { name: "Invoices", href: "/workspace/invoices", icon: FileText },
  { name: "My Account", href: "/workspace/settings", icon: Settings },
];

// Cache workspace info to prevent re-loading on every navigation
let cachedWorkspaceInfo: any = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const WorkspaceLayout = memo(() => {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Initialize with cached data or localStorage fallback to prevent flashing
  const [workspaceInfo, setWorkspaceInfo] = useState<any>(() => {
    // Try to get from cache first
    if (cachedWorkspaceInfo && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
      return cachedWorkspaceInfo;
    }

    // Fallback to localStorage for immediate color loading
    const workspaceId = localStorage.getItem('workspaceId');
    if (workspaceId) {
      try {
        const cached = localStorage.getItem(`workspace_${workspaceId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          return parsed;
        }
      } catch (error) {
        console.error('Failed to parse cached workspace:', error);
      }
    }

    // Return default values to prevent flashing
    return {
      sidebarColor: "#0f172a",
      primaryColor: "#3b82f6",
      secondaryColor: "#60a5fa",
      fontFamily: "Inter"
    };
  });

  // Load workspace information with caching
  useEffect(() => {
    // Auto-cleanup demo data when workspace layout loads
    autoCleanupDemoData();

    const loadWorkspaceInfo = async () => {
      const workspaceId = localStorage.getItem('workspaceId');
      if (!workspaceId) return;

      // Check cache first
      if (cachedWorkspaceInfo && (Date.now() - cacheTimestamp) < CACHE_DURATION) {
        setWorkspaceInfo(cachedWorkspaceInfo);
        return;
      }

      try {
        const response = await fetch(`/api/workspaces/${workspaceId}`);
        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            const workspace = result.workspace;

            // Update cache
            cachedWorkspaceInfo = workspace;
            cacheTimestamp = Date.now();

            // Cache in localStorage for next page load
            localStorage.setItem(`workspace_${workspaceId}`, JSON.stringify(workspace));

            setWorkspaceInfo(workspace);
          }
        }
      } catch (error) {
        console.error('Failed to load workspace info:', error);
      }
    };

    loadWorkspaceInfo();
  }, []);

  // Memoize theme settings to prevent unnecessary re-renders
  const themeSettings = useMemo(() => ({
    sidebarColor: workspaceInfo?.sidebarColor || "#0f172a",
    sidebarTextColor: "#ffffff",
    primaryColor: workspaceInfo?.primaryColor || "#3b82f6",
    accentColor: workspaceInfo?.secondaryColor || "#60a5fa",
    fontFamily: workspaceInfo?.fontFamily || "Inter",
  }), [workspaceInfo?.sidebarColor, workspaceInfo?.primaryColor, workspaceInfo?.secondaryColor, workspaceInfo?.fontFamily]);

  // Apply theme variables for workspace branding
  useEffect(() => {
    // Only apply workspace-specific styling, don't override global fonts

    // Apply CSS variables for theming
    if (workspaceInfo?.primaryColor) {
      document.documentElement.style.setProperty('--primary-color', workspaceInfo.primaryColor);
    }
    if (workspaceInfo?.secondaryColor) {
      document.documentElement.style.setProperty('--secondary-color', workspaceInfo.secondaryColor);
    }

    // No cleanup needed since we removed custom CSS support
  }, [workspaceInfo]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar */}
      <div
        className="fixed inset-y-0 left-0 z-50 w-64 shadow-lg"
        style={{ backgroundColor: themeSettings.sidebarColor }}
      >
        <div className="flex h-full flex-col">
          {/* Workspace Header */}
          <div
            className="flex h-20 items-center px-3 border-b"
            style={{
              borderBottomColor: `${themeSettings.sidebarTextColor}20`,
              color: themeSettings.sidebarTextColor,
            }}
          >
            {workspaceInfo?.logoUrl ? (
              <div className="w-full h-16 flex items-center justify-center">
                <img
                  src={workspaceInfo.logoUrl}
                  alt={`${workspaceInfo.firmName} logo`}
                  className="max-h-full max-w-full object-contain"
                  style={{ height: 'auto', width: 'auto' }}
                />
              </div>
            ) : (
              <div className="flex items-center">
                <Building
                  className="h-8 w-8 mr-2"
                  style={{ color: themeSettings.accentColor }}
                />
                <div>
                  <span
                    className="text-lg font-bold block"
                    style={{ color: themeSettings.sidebarTextColor }}
                  >
                    {workspaceInfo?.firmName || 'Your Workspace'}
                  </span>
                  <span className="text-xs text-slate-300">
                    Workspace Management
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigation.map((item) => {
              // For courts, consider both /workspace/courts and /workspace/cases as active
              const isActive = item.name === "Courts"
                ? (location.pathname === item.href || location.pathname === "/workspace/cases")
                : location.pathname === item.href;

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className="flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors"
                  style={{
                    backgroundColor: isActive
                      ? themeSettings.primaryColor
                      : "transparent",
                    color: isActive
                      ? "#ffffff"
                      : `${themeSettings.sidebarTextColor}CC`,
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = `${themeSettings.sidebarTextColor}10`;
                      e.currentTarget.style.color = themeSettings.sidebarTextColor;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.color = `${themeSettings.sidebarTextColor}CC`;
                    }
                  }}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Subscription Status */}
          {workspaceInfo && (
            <div
              className="border-t p-4"
              style={{ borderTopColor: `${themeSettings.sidebarTextColor}20` }}
            >
              <div className="text-xs text-slate-300 mb-2">Subscription</div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white">
                  {workspaceInfo.subscriptionStatus === 'trial' ? 'Free Trial' : 'Active'}
                </span>
                <span className={`text-xs px-2 py-1 rounded ${
                  workspaceInfo.subscriptionStatus === 'trial' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-green-500 text-white'
                }`}>
                  {workspaceInfo.subscriptionStatus}
                </span>
              </div>
              {workspaceInfo.subscriptionStatus === 'trial' && workspaceInfo.subscriptionEndDate && (
                <div className="text-xs text-slate-300 mt-1">
                  Expires: {new Date(workspaceInfo.subscriptionEndDate).toLocaleDateString()}
                </div>
              )}
            </div>
          )}

          {/* User Profile */}
          <div
            className="border-t p-4"
            style={{ borderTopColor: `${themeSettings.sidebarTextColor}20` }}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-start px-3 py-2 h-auto"
                  style={{
                    color: `${themeSettings.sidebarTextColor}CC`,
                    backgroundColor: "transparent",
                  }}
                >
                  <Avatar className="h-8 w-8 mr-3">
                    <AvatarFallback
                      style={{
                        backgroundColor: themeSettings.primaryColor,
                        color: "#ffffff",
                      }}
                    >
                      {user?.name
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("") || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left">
                    <div
                      className="text-sm font-medium"
                      style={{ color: themeSettings.sidebarTextColor }}
                    >
                      {user?.name}
                    </div>
                    <div
                      className="text-xs"
                      style={{ color: `${themeSettings.sidebarTextColor}80` }}
                    >
                      Workspace Owner
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Workspace Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/workspace/settings" className="flex items-center">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/workspace/billing" className="flex items-center">
                    <DollarSign className="mr-2 h-4 w-4" />
                    Billing
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="pl-64">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <h1 className="text-lg font-semibold text-slate-900 capitalize">
              {workspaceInfo?.firmName || 'Workspace'} - {location.pathname.split("/")[2] || "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="text-sm text-slate-600">
              {new Date().toLocaleDateString()}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
});

WorkspaceLayout.displayName = 'WorkspaceLayout';

export default WorkspaceLayout;
