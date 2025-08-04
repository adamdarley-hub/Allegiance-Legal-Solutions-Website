/**
 * One-time Demo Data Cleanup Script
 * This utility clears all persisted demo data from localStorage
 * Call this function once to eliminate the "5 Total Clients" issue
 */

import { clearDemoDataCache } from './workspaceCache';

export const performDemoDataCleanup = (): void => {
  try {
    console.log('🧹 Starting demo data cleanup...');
    
    // Clear all workspace cache
    clearDemoDataCache();
    
    // Clear specific keys that might contain demo data
    const demoDataKeys = [
      'workspace_clients',
      'workspace_jobs', 
      'workspace_servers',
      'workspace_cases',
      'workspace_dashboard',
      'demo_clients',
      'demo_data',
      'sample_clients',
      'initial_clients',
      'fallback_clients',
      'test_clients',
      'mock_clients',
      'placeholder_clients',
      'default_clients'
    ];
    
    demoDataKeys.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
        console.log(`✅ Removed demo data key: ${key}`);
      }
    });
    
    // Clear workspace metadata that might reference demo data
    const metadataKeys = [
      'cachedWorkspaceId',
      'lastWorkspaceId', 
      'workspace_metadata',
      'workspace_initialization',
      'demo_initialized',
      'sample_data_loaded'
    ];
    
    metadataKeys.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
        console.log(`✅ Cleared metadata key: ${key}`);
      }
    });
    
    // Clear any session storage that might contain demo data
    if (typeof sessionStorage !== 'undefined') {
      const sessionKeys = [
        'workspace_clients',
        'demo_data',
        'sample_clients'
      ];
      
      sessionKeys.forEach(key => {
        if (sessionStorage.getItem(key)) {
          sessionStorage.removeItem(key);
          console.log(`✅ Cleared session key: ${key}`);
        }
      });
    }
    
    console.log('🎉 Demo data cleanup completed successfully!');
    console.log('🔄 Please refresh the page to see changes take effect.');
    
    // Mark cleanup as completed
    localStorage.setItem('demo_cleanup_completed', new Date().toISOString());
    
  } catch (error) {
    console.error('❌ Demo data cleanup failed:', error);
  }
};

/**
 * Check if demo data cleanup has been performed
 */
export const isDemoDataCleanupCompleted = (): boolean => {
  return !!localStorage.getItem('demo_cleanup_completed');
};

/**
 * Auto-run cleanup on first load if not already completed
 */
export const autoCleanupDemoData = (): void => {
  if (!isDemoDataCleanupCompleted()) {
    console.log('🔍 Demo data detected - running automatic cleanup...');
    performDemoDataCleanup();
  }
};

// Export for manual execution
export default {
  performDemoDataCleanup,
  isDemoDataCleanupCompleted,
  autoCleanupDemoData
};
