import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  company: string;
  role: 'admin' | 'client';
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
        const localPart = email.split('@')[0];
        return localPart
          .split(/[._-]/)
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      };

      const email = isAdmin ? 'admin@servemanager.com' : (clientEmail || 'demo@lawfirm.com');

      const userData = {
        id: isAdmin ? 'admin-1' : `client-${email.replace(/[^a-z0-9]/gi, '')}`,
        email,
        name: isAdmin ? 'Admin User' : getNameFromEmail(email),
        company: isAdmin ? 'ServeManager System' : getCompanyFromEmail(email),
        role: userRole,
        permissions: isAdmin ? [
          'manage_users', 'manage_settings', 'view_all_jobs', 'manage_api_keys',
          'view_analytics', 'manage_servers', 'manage_billing'
        ] : [
          'view_own_jobs', 'view_invoices', 'make_payments', 'upload_documents'
        ]
      };

      console.log('Setting user data:', userData);
      setUser(userData);
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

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

        return companyName + ' Law Firm';
      };

      // For client login, extract name from email
      const getNameFromEmail = (email: string) => {
        const localPart = email.split('@')[0];
        return localPart
          .split(/[._-]/)
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      };

      const mockUser = {
        id: isAdmin ? 'admin-1' : `client-${email.replace(/[^a-z0-9]/gi, '')}`,
        email,
        name: isAdmin ? 'Admin User' : getNameFromEmail(email),
        company: isAdmin ? 'ServeManager System' : getCompanyFromEmail(email),
        role: isAdmin ? 'admin' as const : 'client' as const,
        permissions: isAdmin ? [
          'manage_users', 'manage_settings', 'view_all_jobs', 'manage_api_keys',
          'view_analytics', 'manage_servers', 'manage_billing'
        ] : [
          'view_own_jobs', 'view_invoices', 'make_payments', 'upload_documents'
        ]
      };

      // Store token, user info, and client email for filtering
      localStorage.setItem('authToken', 'mock-jwt-token');
      localStorage.setItem('userRole', mockUser.role);
      localStorage.setItem('clientEmail', email);
      setUser(mockUser);
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('clientEmail');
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
