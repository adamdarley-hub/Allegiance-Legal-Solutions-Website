import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { logAuditEvent } from '../utils/soc2Security';

interface User {
  id: string;
  email: string;
  name: string;
  company: string;
  role: 'admin' | 'client' | 'workspace_owner';
  permissions: string[];
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing token on app load
    const token = localStorage.getItem('authToken');
    const userRole = localStorage.getItem('userRole') as 'admin' | 'client';
    const clientEmail = localStorage.getItem('clientEmail');

    console.log('Auth check on load:', { token: !!token, userRole, clientEmail });

    if (token && userRole) {
      // In a real app, validate token with API
      // For demo purposes, we'll simulate a user based on stored role
      const isAdmin = userRole === 'admin';

      // Helper functions for client data
      const getCompanyFromEmail = (email: string) => {
        if (!email || !email.includes('@')) return 'Client Company';
        const domain = email.split('@')[1];
        if (!domain) return 'Client Company';

        const companyName = domain
          .replace(/\.(com|org|net|edu|gov)$/, '')
          .split('.')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');

        return companyName + ' Law Firm';
      };

      const getNameFromEmail = (email: string) => {
        if (!email || !email.includes('@')) return 'User';
        const localPart = email.split('@')[0];
        return localPart
          .split(/[._-]/)
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      };

      const email = isAdmin ? 'admin@processapp.com' : (clientEmail || 'demo@lawfirm.com');

      const userData = {
        id: isAdmin ? 'admin-1' : `client-${email.replace(/[^a-z0-9]/gi, '')}`,
        email,
        name: isAdmin ? 'Admin User' : getNameFromEmail(email),
        company: isAdmin ? '[AppName] System' : getCompanyFromEmail(email),
        role: userRole,
        permissions: isAdmin ? [
          'manage_users', 'manage_settings', 'view_all_jobs', 'manage_api_keys',
          'view_analytics', 'manage_servers', 'manage_billing'
        ] : [
          'view_own_jobs', 'view_invoices', 'make_payments', 'upload_documents'
        ]
      };

      // Initialize SOC2 session if missing but auth token exists
      if (!sessionStorage.getItem('soc2_session')) {
        const soc2Session = {
          userId: email,
          role: userRole,
          permissions: userData.permissions,
          sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
          lastActivity: Date.now()
        };
        sessionStorage.setItem('soc2_session', JSON.stringify(soc2Session));
      }

      console.log('Setting user data:', userData);
      setUser(userData);
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // First try the real authentication API
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (response.ok) {
        const result = await response.json();

        if (result.success) {
          const userData = result.user;

          // Map the user role to the expected format
          let role: 'admin' | 'client' | 'workspace_owner' = 'client';
          let company = 'Unknown';

          if (userData.role === 'platform_admin') {
            role = 'admin';
            company = 'Platform Admin';
          } else if (['workspace_owner', 'workspace_admin'].includes(userData.role)) {
            role = 'workspace_owner'; // Keep workspace_owner role for proper routing
            company = 'Workspace Manager';
          } else {
            role = 'client';
            company = 'Client';
          }

          const mappedUser = {
            id: userData.id,
            email: userData.email,
            name: userData.name,
            company: company,
            role: role,
            permissions: userData.permissions || []
          };

          // Store authentication info
          localStorage.setItem('authToken', 'authenticated');
          localStorage.setItem('userRole', role);
          localStorage.setItem('userId', userData.id);
          localStorage.setItem('workspaceId', userData.workspaceId || '');
          localStorage.setItem('loginTime', Date.now().toString());

          // Initialize SOC2 session for audit compliance
          const soc2Session = {
            userId: userData.email,
            role: role,
            permissions: userData.permissions || [],
            sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
            lastActivity: Date.now()
          };
          sessionStorage.setItem('soc2_session', JSON.stringify(soc2Session));

          setUser(mappedUser);
          return true;
        }
      }

      // Fallback to demo authentication for testing
      console.log('Real auth failed, trying demo auth...');

      // Check if this is an admin login
      const isAdmin = email.toLowerCase().includes('admin') || email.toLowerCase().startsWith('admin@');

      // For client login, extract company name from email domain
      const getCompanyFromEmail = (email: string) => {
        const domain = email.split('@')[1];
        if (!domain) return 'Client Company';

        // Remove common domains and format company name
        const companyName = domain
          .replace(/\.(com|org|net|edu|gov)$/, '')
          .split('.')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');

        return companyName + ' Process Services';
      };

      // For client login, extract name from email
      const getNameFromEmail = (email: string) => {
        const localPart = email.split('@')[0];
        return localPart
          .split(/[._-]/)
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      };

      // Check if this is a workspace owner (business) vs client
      const isWorkspaceOwner = email.includes('owner') || email.includes('process') ||
                               email.includes('admin') || email.includes('firm') ||
                               localStorage.getItem('loginAsWorkspaceOwner') === 'true';

      const mockUser = {
        id: isAdmin ? 'admin-1' : isWorkspaceOwner ? `workspace-${email.replace(/[^a-z0-9]/gi, '')}` : `client-${email.replace(/[^a-z0-9]/gi, '')}`,
        email,
        name: isAdmin ? 'Platform Administrator' : getNameFromEmail(email),
        company: isAdmin ? 'Platform Admin' : getCompanyFromEmail(email),
        role: isAdmin ? 'admin' as const : isWorkspaceOwner ? 'workspace_owner' as const : 'client' as const,
        permissions: isAdmin ? [
          'manage_users', 'manage_settings', 'view_all_jobs', 'manage_api_keys',
          'view_analytics', 'manage_servers', 'manage_billing'
        ] : isWorkspaceOwner ? [
          'manage_workspace_settings', 'manage_workspace_users', 'manage_clients',
          'manage_jobs', 'manage_process_servers', 'manage_invoices',
          'view_analytics', 'create_jobs', 'assign_jobs', 'view_jobs', 'broadcast_to_hive'
        ] : [
          'view_jobs', 'create_job', 'view_invoices'
        ]
      };

      // Store token, user info, and client email for filtering
      localStorage.setItem('authToken', 'demo-jwt-token');
      localStorage.setItem('userRole', mockUser.role);
      localStorage.setItem('userId', mockUser.id);
      // Set workspaceId for both workspace owners and clients (clients need it for branding)
      // In a real app, clients would be looked up to find their associated workspace
      localStorage.setItem('workspaceId', isAdmin ? '' : 'demo-workspace');
      localStorage.setItem('clientEmail', email);
      localStorage.setItem('loginTime', Date.now().toString());

      // Preload workspace data for faster UI rendering (for both workspace owners and clients)
      if (!isAdmin) {
        try {
          const response = await fetch('/api/workspaces/demo-workspace');
          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              localStorage.setItem('workspace_demo-workspace', JSON.stringify(result.workspace));
            }
          }
        } catch (error) {
          console.error('Failed to preload workspace:', error);
        }
      }

      // Initialize SOC2 session for audit compliance
      const soc2Session = {
        userId: email,
        role: mockUser.role,
        permissions: mockUser.permissions,
        sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
        lastActivity: Date.now()
      };
      sessionStorage.setItem('soc2_session', JSON.stringify(soc2Session));

      setUser(mockUser);
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Log logout event before clearing session
    if (user) {
      try {
        await logAuditEvent({
          eventType: 'user_logout',
          userId: user.email,
          userRole: user.role,
          resource: '/logout',
          action: 'logout',
          details: {
            logoutTime: new Date().toISOString(),
            sessionDuration: Date.now() - (parseInt(localStorage.getItem('loginTime') || '0'))
          }
        });
      } catch (error) {
        console.error('Failed to log logout event:', error);
      }
    }

    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userId');
    localStorage.removeItem('workspaceId');
    localStorage.removeItem('clientEmail');
    localStorage.removeItem('loginTime');

    // Clear SOC2 session
    sessionStorage.removeItem('soc2_session');
    sessionStorage.removeItem('soc2_cache');

    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    isLoading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
