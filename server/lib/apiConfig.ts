// Shared API configuration storage
// Now supports persistent file storage with environment variable fallback

import * as fs from 'fs';
import * as path from 'path';

interface ApiConfig {
  serveManagerApiKey: string;
  serveManagerBaseUrl: string;
  stripeSecretKey: string;
  stripePublishableKey: string;
  radarSecretKey: string;
  radarPublishableKey: string;
  lastUpdated?: string;
}

// Path to persistent API keys file
const API_KEYS_FILE = path.join(process.cwd(), 'data', 'apiKeys.json');

// Load API keys from persistent storage
const loadApiConfig = (): ApiConfig => {
  try {
    if (fs.existsSync(API_KEYS_FILE)) {
      const fileContent = fs.readFileSync(API_KEYS_FILE, 'utf8');
      const savedConfig = JSON.parse(fileContent);
      console.log('📁 Loaded API keys from persistent storage');
      return {
        serveManagerApiKey: savedConfig.serveManagerApiKey || "",
        serveManagerBaseUrl: savedConfig.serveManagerBaseUrl || "https://www.servemanager.com/api",
        stripeSecretKey: savedConfig.stripeSecretKey || "",
        stripePublishableKey: savedConfig.stripePublishableKey || "",
        radarSecretKey: savedConfig.radarSecretKey || "",
        radarPublishableKey: savedConfig.radarPublishableKey || "",
        lastUpdated: savedConfig.lastUpdated
      };
    }
  } catch (error) {
    console.warn('⚠️ Failed to load API keys from file, using defaults:', error);
  }

  return {
    serveManagerApiKey: "",
    serveManagerBaseUrl: "https://www.servemanager.com/api",
    stripeSecretKey: "",
    stripePublishableKey: "",
    radarSecretKey: "",
    radarPublishableKey: "",
  };
};

// Save API keys to persistent storage
const saveApiConfig = (config: ApiConfig): void => {
  try {
    const dataDir = path.dirname(API_KEYS_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const configToSave = {
      ...config,
      lastUpdated: new Date().toISOString()
    };

    fs.writeFileSync(API_KEYS_FILE, JSON.stringify(configToSave, null, 2));
    console.log('💾 API keys saved to persistent storage');
  } catch (error) {
    console.error('❌ Failed to save API keys to file:', error);
  }
};

// Load initial configuration from file
const apiConfig: ApiConfig = loadApiConfig();

// Getter functions
export const getApiConfig = (): ApiConfig => apiConfig;

export const getServeManagerApiKey = (): string => apiConfig.serveManagerApiKey;
export const getServeManagerBaseUrl = (): string => apiConfig.serveManagerBaseUrl;
export const getStripeSecretKey = (): string => apiConfig.stripeSecretKey;
export const getStripePublishableKey = (): string => apiConfig.stripePublishableKey;
export const getRadarSecretKey = (): string => {
  // Priority: 1) Environment variable 2) Persistent file 3) Empty string
  return process.env.RADAR_SECRET_KEY || apiConfig.radarSecretKey || '';
};

export const getRadarPublishableKey = (): string => {
  // Priority: 1) Environment variable 2) Persistent file 3) Empty string
  return process.env.RADAR_PUBLISHABLE_KEY || apiConfig.radarPublishableKey || '';
};

// Setter functions - now with persistence
export const updateApiConfig = (updates: Partial<ApiConfig>): void => {
  Object.assign(apiConfig, updates);
  saveApiConfig(apiConfig);
};

export const setServeManagerApiKey = (key: string): void => {
  apiConfig.serveManagerApiKey = key;
};

export const setServeManagerBaseUrl = (url: string): void => {
  apiConfig.serveManagerBaseUrl = url;
};

export const setStripeSecretKey = (key: string): void => {
  apiConfig.stripeSecretKey = key;
};

export const setStripePublishableKey = (key: string): void => {
  apiConfig.stripePublishableKey = key;
};

export const setRadarSecretKey = (key: string): void => {
  apiConfig.radarSecretKey = key;
  saveApiConfig(apiConfig);
};

export const setRadarPublishableKey = (key: string): void => {
  apiConfig.radarPublishableKey = key;
  saveApiConfig(apiConfig);
};

// Helper functions for API availability checks
export const hasServeManagerKey = (): boolean => !!apiConfig.serveManagerApiKey;
export const hasStripeSecretKey = (): boolean => !!apiConfig.stripeSecretKey;
export const hasStripePublishableKey = (): boolean => !!apiConfig.stripePublishableKey;
export const hasRadarSecretKey = (): boolean => !!(apiConfig.radarSecretKey || process.env.RADAR_SECRET_KEY);
export const hasRadarPublishableKey = (): boolean => !!(apiConfig.radarPublishableKey || process.env.RADAR_PUBLISHABLE_KEY);

// Export the config interface for type safety
export type { ApiConfig };
