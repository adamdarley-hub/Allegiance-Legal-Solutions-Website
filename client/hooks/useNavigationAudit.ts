import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { logAuditEvent, validateSession } from '../utils/soc2Security';

// Hook to audit navigation events throughout the application
export const useNavigationAudit = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const logPageAccess = async () => {
      try {
        const session = validateSession();
        if (!session) {
          // Don't log navigation for unauthenticated users on login page
          if (location.pathname === '/login') return;
          
          // Log unauthorized navigation attempt
          await logAuditEvent({
            eventType: 'unauthorized_navigation',
            userId: 'anonymous',
            userRole: 'anonymous',
            resource: location.pathname,
            action: 'page_access',
            details: {
              referrer: document.referrer,
              search: location.search,
              hash: location.hash
            }
          });
          return;
        }

        // Determine navigation severity based on path
        const getSeverity = (path: string): 'high' | 'medium' | 'low' => {
          if (path.startsWith('/admin')) return 'high';
          if (path.includes('/clients') || path.includes('/invoices') || path.includes('/jobs')) return 'medium';
          return 'low';
        };

        // Log successful page access
        await logAuditEvent({
          eventType: 'page_access',
          userId: session.userId,
          userRole: session.role,
          resource: location.pathname,
          action: 'navigate',
          details: {
            previousPage: document.referrer,
            search: location.search,
            hash: location.hash,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            severity: getSeverity(location.pathname)
          }
        });

        // Additional logging for sensitive areas
        if (location.pathname.startsWith('/admin')) {
          await logAuditEvent({
            eventType: 'admin_area_access',
            userId: session.userId,
            userRole: session.role,
            resource: location.pathname,
            action: 'admin_navigate',
            details: {
              adminSection: location.pathname.split('/')[2] || 'dashboard'
            }
          });
        }

        // Log PII access areas
        if (location.pathname.includes('/clients') || location.pathname.includes('/invoices')) {
          await logAuditEvent({
            eventType: 'pii_area_access',
            userId: session.userId,
            userRole: session.role,
            resource: location.pathname,
            action: 'pii_navigate',
            details: {
              piiType: location.pathname.includes('/clients') ? 'client_data' : 'financial_data'
            }
          });
        }

      } catch (error) {
        console.error('Navigation audit logging failed:', error);
      }
    };

    logPageAccess();
  }, [location.pathname, location.search, location.hash]);

  // Return a function to manually log navigation events
  const logManualNavigation = async (eventType: string, action: string, details?: Record<string, any>) => {
    try {
      const session = validateSession();
      if (!session) return;

      await logAuditEvent({
        eventType,
        userId: session.userId,
        userRole: session.role,
        resource: location.pathname,
        action,
        details: {
          ...details,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Manual navigation audit failed:', error);
    }
  };

  return { logManualNavigation };
};

// Hook for component-level audit logging
export const useComponentAudit = (componentName: string) => {
  const location = useLocation();

  const logComponentEvent = async (eventType: string, action: string, details?: Record<string, any>) => {
    try {
      const session = validateSession();
      if (!session) return;

      await logAuditEvent({
        eventType,
        userId: session.userId,
        userRole: session.role,
        resource: `${location.pathname}#${componentName}`,
        action,
        details: {
          component: componentName,
          ...details,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Component audit logging failed:', error);
    }
  };

  return { logComponentEvent };
};

// Hook for form audit logging
export const useFormAudit = (formName: string) => {
  const location = useLocation();

  const logFormEvent = async (eventType: string, action: string, details?: Record<string, any>) => {
    try {
      const session = validateSession();
      if (!session) return;

      await logAuditEvent({
        eventType,
        userId: session.userId,
        userRole: session.role,
        resource: `${location.pathname}#${formName}`,
        action,
        details: {
          formName,
          ...details,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Form audit logging failed:', error);
    }
  };

  return { logFormEvent };
};

// Hook for data view audit logging
export const useDataViewAudit = () => {
  const location = useLocation();

  const logDataView = async (dataType: string, recordId?: string, details?: Record<string, any>) => {
    try {
      const session = validateSession();
      if (!session) return;

      await logAuditEvent({
        eventType: 'data_view',
        userId: session.userId,
        userRole: session.role,
        resource: recordId ? `${location.pathname}/${recordId}` : location.pathname,
        action: 'view',
        details: {
          dataType,
          recordId,
          piiAccessed: ['client', 'invoice', 'payment'].includes(dataType),
          ...details,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Data view audit failed:', error);
    }
  };

  const logDataExport = async (dataType: string, format: string, filters?: Record<string, any>) => {
    try {
      const session = validateSession();
      if (!session) return;

      await logAuditEvent({
        eventType: 'data_export',
        userId: session.userId,
        userRole: session.role,
        resource: location.pathname,
        action: 'export',
        details: {
          dataType,
          format,
          filters,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Data export audit failed:', error);
    }
  };

  return { logDataView, logDataExport };
};
