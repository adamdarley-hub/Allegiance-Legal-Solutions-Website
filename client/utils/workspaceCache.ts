/**
 * Workspace Cache Management Utilities
 * Handles localStorage caching and clears demo data persistence
 */

export interface WorkspaceCacheKeys {
  clients: 'workspace_clients';
  jobs: 'workspace_jobs';
  servers: 'workspace_servers';
  cases: 'workspace_cases';
  invoices: 'workspace_invoices';
  dashboard: 'workspace_dashboard';
}

export const WORKSPACE_CACHE_KEYS: WorkspaceCacheKeys = {
  clients: 'workspace_clients',
  jobs: 'workspace_jobs',
  servers: 'workspace_servers',
  cases: 'workspace_cases',
  invoices: 'workspace_invoices',
  dashboard: 'workspace_dashboard'
};

/**
 * Clear all demo data from localStorage
 * Should be called when switching workspaces or on new workspace initialization
 */
export const clearDemoDataCache = (): void => {
  try {
    console.log('Clearing demo data cache...');
    
    // Clear all workspace-specific cache
    Object.values(WORKSPACE_CACHE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
    
    // Clear workspace metadata cache
    localStorage.removeItem('cachedWorkspaceId');
    localStorage.removeItem('lastWorkspaceId');
    localStorage.removeItem('workspace_metadata');
    
    // Clear any other potential demo data keys
    const demoKeys = [
      'demo_clients',
      'demo_jobs',
      'demo_servers',
      'sample_data',
      'initial_data',
      'workspace_sample_clients'
    ];
    
    demoKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.log('Demo data cache cleared successfully');
  } catch (error) {
    console.error('Failed to clear demo data cache:', error);
  }
};

/**
 * Clear cache for specific workspace when switching
 */
export const clearWorkspaceCache = (workspaceId?: string): void => {
  try {
    const currentWorkspaceId = workspaceId || localStorage.getItem('workspaceId');
    const lastWorkspaceId = localStorage.getItem('lastWorkspaceId');
    
    // If workspace has changed, clear all cached data
    if (lastWorkspaceId && lastWorkspaceId !== currentWorkspaceId) {
      console.log(`Clearing cache for workspace change: ${lastWorkspaceId} -> ${currentWorkspaceId}`);
      clearDemoDataCache();
    }
    
    // Update the last workspace ID
    if (currentWorkspaceId) {
      localStorage.setItem('lastWorkspaceId', currentWorkspaceId);
    }
  } catch (error) {
    console.error('Failed to clear workspace cache:', error);
  }
};

/**
 * Get cached data for current workspace with validation
 */
export const getWorkspaceCache = <T>(key: keyof WorkspaceCacheKeys): T[] | null => {
  try {
    const currentWorkspaceId = localStorage.getItem('workspaceId');
    const cachedWorkspaceId = localStorage.getItem('cachedWorkspaceId');
    
    // Only return cached data if it's for the current workspace
    if (currentWorkspaceId && cachedWorkspaceId === currentWorkspaceId) {
      const cachedData = localStorage.getItem(WORKSPACE_CACHE_KEYS[key]);
      if (cachedData) {
        return JSON.parse(cachedData);
      }
    } else if (cachedWorkspaceId && cachedWorkspaceId !== currentWorkspaceId) {
      // Clear stale cache
      localStorage.removeItem(WORKSPACE_CACHE_KEYS[key]);
      console.log(`Cleared stale cache for ${key}`);
    }
    
    return null;
  } catch (error) {
    console.error(`Failed to get workspace cache for ${key}:`, error);
    return null;
  }
};

/**
 * Set cached data for current workspace
 */
export const setWorkspaceCache = <T>(key: keyof WorkspaceCacheKeys, data: T[]): void => {
  try {
    const currentWorkspaceId = localStorage.getItem('workspaceId');
    
    if (currentWorkspaceId) {
      localStorage.setItem(WORKSPACE_CACHE_KEYS[key], JSON.stringify(data));
      localStorage.setItem('cachedWorkspaceId', currentWorkspaceId);
    }
  } catch (error) {
    console.error(`Failed to set workspace cache for ${key}:`, error);
  }
};

/**
 * Initialize workspace cache system
 * Call this when workspace is loaded or changed
 */
export const initializeWorkspaceCache = (workspaceId: string): void => {
  try {
    console.log(`Initializing workspace cache for: ${workspaceId}`);
    
    // Clear cache if workspace changed
    clearWorkspaceCache(workspaceId);
    
    // Set current workspace
    localStorage.setItem('workspaceId', workspaceId);
    localStorage.setItem('lastWorkspaceId', workspaceId);
    
    console.log('Workspace cache initialized successfully');
  } catch (error) {
    console.error('Failed to initialize workspace cache:', error);
  }
};

/**
 * Check if cached data exists and is valid for current workspace
 */
export const isCacheValid = (key: keyof WorkspaceCacheKeys): boolean => {
  try {
    const currentWorkspaceId = localStorage.getItem('workspaceId');
    const cachedWorkspaceId = localStorage.getItem('cachedWorkspaceId');
    const cachedData = localStorage.getItem(WORKSPACE_CACHE_KEYS[key]);
    
    return !!(currentWorkspaceId && cachedWorkspaceId === currentWorkspaceId && cachedData);
  } catch (error) {
    console.error(`Failed to check cache validity for ${key}:`, error);
    return false;
  }
};
