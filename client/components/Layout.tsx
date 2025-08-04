import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Avatar, AvatarFallback } from './ui/avatar';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  User,
  LogOut,
  Scale,
  Bell,
  ShoppingCart
} from 'lucide-react';
import { cn } from '../lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { useState, useEffect } from 'react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Jobs', href: '/jobs', icon: Briefcase },
  { name: 'Order Services', href: '/jobs/new', icon: ShoppingCart },
  { name: 'Invoices', href: '/invoices', icon: FileText },
  { name: 'Profile', href: '/profile', icon: User },
];

const Layout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWorkspace = async () => {
      try {
        const workspaceId = localStorage.getItem('workspaceId');
        console.log('Layout: Loading workspace with ID:', workspaceId);

        if (!workspaceId || workspaceId === '') {
          console.log('Layout: No workspaceId found, using defaults');
          setLoading(false);
          return;
        }

        // Check if workspace data is cached
        const cachedWorkspace = localStorage.getItem(`workspace_${workspaceId}`);
        if (cachedWorkspace) {
          console.log('Layout: Using cached workspace data');
          setWorkspace(JSON.parse(cachedWorkspace));
          setLoading(false);
          return;
        }

        // Fetch workspace data
        console.log('Layout: Fetching workspace data from API');
        const response = await fetch(`/api/workspaces/${workspaceId}`);
        console.log('Layout: API response status:', response.status);

        if (response.ok) {
          const result = await response.json();
          console.log('Layout: API response:', result);

          if (result.success) {
            setWorkspace(result.workspace);
            localStorage.setItem(`workspace_${workspaceId}`, JSON.stringify(result.workspace));
            console.log('Layout: Workspace loaded successfully:', result.workspace.firmName);
          }
        } else {
          console.error('Layout: API request failed with status:', response.status);
        }
      } catch (error) {
        console.error('Layout: Failed to load workspace:', error);
      } finally {
        setLoading(false);
      }
    };

    loadWorkspace();
  }, [user]);

  // Use workspace branding or fallback to defaults
  const logoUrl = workspace?.logoUrl || '';
  const primaryColor = workspace?.primaryColor || '#3b82f6';
  const sidebarColor = workspace?.sidebarColor || '#ffffff';
  const firmName = workspace?.firmName || 'Your Firm';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar */}
      <div
        className="fixed inset-y-0 left-0 z-50 w-64 shadow-lg"
        style={{ backgroundColor: sidebarColor }}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center px-6 border-b border-opacity-20" style={{ borderBottomColor: `${primaryColor}30` }}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${firmName} Logo`}
                className="h-8 w-auto object-contain max-w-[200px]"
              />
            ) : (
              <>
                <Scale className="h-8 w-8" style={{ color: primaryColor }} />
                <span
                  className="ml-2 text-xl font-bold"
                  style={{
                    color: sidebarColor === '#ffffff' || sidebarColor === '#fff' ? '#1f2937' : '#ffffff'
                  }}
                >
                  {firmName}
                </span>
              </>
            )}
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href ||
                (item.href === '/jobs' && location.pathname.startsWith('/jobs/'));

              const isLightSidebar = sidebarColor === '#ffffff' || sidebarColor === '#fff' || !sidebarColor;

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                    isActive ? 'font-semibold' : ''
                  )}
                  style={{
                    backgroundColor: isActive ? `${primaryColor}15` : 'transparent',
                    color: isActive
                      ? primaryColor
                      : isLightSidebar
                        ? '#64748b'
                        : '#e2e8f0'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = isLightSidebar ? '#f1f5f9' : `${primaryColor}10`;
                      e.currentTarget.style.color = isLightSidebar ? '#1e293b' : '#ffffff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = isLightSidebar ? '#64748b' : '#e2e8f0';
                    }
                  }}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User profile */}
          <div className="border-t border-opacity-20 p-4" style={{ borderTopColor: `${primaryColor}30` }}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-start px-3 py-2 h-auto hover:bg-transparent"
                  style={{
                    color: sidebarColor === '#ffffff' || sidebarColor === '#fff' ? '#1f2937' : '#ffffff'
                  }}
                >
                  <Avatar className="h-8 w-8 mr-3">
                    <AvatarFallback style={{ backgroundColor: `${primaryColor}20`, color: primaryColor }}>
                      {user?.name?.split(' ').filter(n => n.length > 0).map(n => n[0]).join('') || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left">
                    <div
                      className="text-sm font-medium"
                      style={{ color: sidebarColor === '#ffffff' || sidebarColor === '#fff' ? '#1f2937' : '#ffffff' }}
                    >
                      {user?.name || 'User'}
                    </div>
                    <div
                      className="text-xs opacity-70"
                      style={{ color: sidebarColor === '#ffffff' || sidebarColor === '#fff' ? '#64748b' : '#e2e8f0' }}
                    >
                      {user?.company || 'Company'}
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center">
                    <User className="mr-2 h-4 w-4" />
                    Profile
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
          <h1 className="text-lg font-semibold text-slate-900 capitalize">
            {location.pathname.split('/')[1] || 'Dashboard'}
          </h1>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm">
              <Bell className="h-5 w-5" />
            </Button>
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

export default Layout;
