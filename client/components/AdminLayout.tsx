import { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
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
  Shield,
  Bell,
  Globe,
  DollarSign,
  Building,
  Crown,
  Activity,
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
  { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Workspaces", href: "/admin/workspaces", icon: Building },
  { name: "Users", href: "/admin/users", icon: Shield },
  { name: "Subscription Plans", href: "/admin/subscription-plans", icon: Crown },
  { name: "The Hive", href: "/admin/hive", icon: Activity },
  { name: "All Jobs", href: "/admin/jobs", icon: Briefcase },
  { name: "Attorney Clients", href: "/admin/clients", icon: Users },
  { name: "Process Servers", href: "/admin/servers", icon: UserCog },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { name: "Pricing", href: "/admin/pricing", icon: DollarSign },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Company settings - in a real app, this would come from a context or API
  const [companySettings, setCompanySettings] = useState({
    name: "ServeManager",
    logo: "",
  });

  // Theme settings
  const [themeSettings, setThemeSettings] = useState({
    sidebarColor: "#0f172a",
    sidebarTextColor: "#ffffff",
    primaryColor: "#3b82f6",
    accentColor: "#60a5fa",
  });

  // Load company and theme settings from localStorage or API
  useEffect(() => {
    const savedSettings = localStorage.getItem("companySettings");
    if (savedSettings) {
      setCompanySettings(JSON.parse(savedSettings));
    }

    const savedTheme = localStorage.getItem("themeSettings");
    if (savedTheme) {
      setThemeSettings(JSON.parse(savedTheme));
    }

    // Listen for settings updates
    const handleSettingsUpdate = (event: CustomEvent) => {
      setCompanySettings(event.detail);
    };

    const handleThemeUpdate = (event: CustomEvent) => {
      setThemeSettings(event.detail);
    };

    window.addEventListener(
      "companySettingsUpdated",
      handleSettingsUpdate as EventListener,
    );
    window.addEventListener(
      "themeSettingsUpdated",
      handleThemeUpdate as EventListener,
    );

    return () => {
      window.removeEventListener(
        "companySettingsUpdated",
        handleSettingsUpdate as EventListener,
      );
      window.removeEventListener(
        "themeSettingsUpdated",
        handleThemeUpdate as EventListener,
      );
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar */}
      <div
        className="fixed inset-y-0 left-0 z-50 w-64 shadow-lg"
        style={{ backgroundColor: themeSettings.sidebarColor }}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div
            className="flex h-20 items-center px-3 border-b"
            style={{
              borderBottomColor: `${themeSettings.sidebarTextColor}20`, // 20% opacity
              color: themeSettings.sidebarTextColor,
            }}
          >
            {companySettings.logo ? (
              <img
                src={companySettings.logo}
                alt={`${companySettings.name} logo`}
                className="h-18 w-full object-contain"
                onError={(e) => {
                  // Fallback to default icon if logo fails to load
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <Shield
                className="h-8 w-8"
                style={{ color: themeSettings.accentColor }}
              />
            )}
            {!companySettings.logo && (
              <span
                className="ml-2 text-xl font-bold"
                style={{ color: themeSettings.sidebarTextColor }}
              >
                {companySettings.name}
              </span>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;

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
                      : `${themeSettings.sidebarTextColor}CC`, // 80% opacity
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = `${themeSettings.sidebarTextColor}10`; // 10% opacity
                      e.currentTarget.style.color =
                        themeSettings.sidebarTextColor;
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

          {/* Client Portal Link */}
          <div
            className="border-t p-4"
            style={{ borderTopColor: `${themeSettings.sidebarTextColor}20` }}
          >
            <Button
              variant="outline"
              className="w-full"
              style={{
                borderColor: `${themeSettings.sidebarTextColor}40`,
                color: `${themeSettings.sidebarTextColor}CC`,
                backgroundColor: "transparent",
              }}
              asChild
            >
              <Link to="/dashboard">
                <Globe className="h-4 w-4 mr-2" />
                View Client Portal
              </Link>
            </Button>
          </div>

          {/* User profile */}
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
                        .join("") || "A"}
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
                      Administrator
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Admin Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/admin/settings" className="flex items-center">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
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
              Admin {location.pathname.split("/")[2] || "Dashboard"}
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
};

export default AdminLayout;
