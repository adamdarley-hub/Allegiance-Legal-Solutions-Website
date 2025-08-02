import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useApi } from '../contexts/ApiContext';

export const useAutoRefresh = () => {
  const location = useLocation();
  const previousPathnameRef = useRef<string | null>(null);
  const { refreshJobs, refreshClients, refreshServers, refreshInvoices } = useApi();

  useEffect(() => {
    // Only refresh when actually navigating to a different page
    if (previousPathnameRef.current === null) {
      // First load - set the ref but don't refresh
      previousPathnameRef.current = location.pathname;
      return;
    }

    if (previousPathnameRef.current === location.pathname) {
      // Same page - don't refresh
      return;
    }

    // Auto-refresh data when navigating to different pages
    const refreshData = async () => {
      const pathname = location.pathname;

      console.log(`Auto-refreshing data for navigation to: ${pathname} (from: ${previousPathnameRef.current})`);

      try {
        // Refresh relevant data based on the current page
        if (pathname.includes('/jobs') || pathname === '/') {
          await refreshJobs();
        }

        if (pathname.includes('/clients') || pathname.includes('/admin/clients')) {
          await refreshClients();
        }

        if (pathname.includes('/servers') || pathname.includes('/admin/servers')) {
          await refreshServers();
        }

        if (pathname.includes('/invoices') || pathname.includes('/admin/invoices')) {
          await refreshInvoices();
        }

        // For admin dashboard, refresh everything
        if (pathname.includes('/admin') && !pathname.includes('/admin/settings')) {
          await Promise.all([
            refreshJobs(),
            refreshClients(),
            refreshServers(),
            refreshInvoices()
          ]);
        }
      } catch (error) {
        console.error('Auto-refresh failed:', error);
        // Silently fail - don't show errors to user for auto-refresh
      }
    };

    // Update the previous pathname
    previousPathnameRef.current = location.pathname;

    // Small delay to allow page to load first
    const timer = setTimeout(refreshData, 500);

    return () => clearTimeout(timer);
  }, [location.pathname, refreshJobs, refreshClients, refreshServers, refreshInvoices]);
};
