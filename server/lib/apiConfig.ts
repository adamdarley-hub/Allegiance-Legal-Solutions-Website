// Shared API configuration storage
// In production, this should be replaced with encrypted database storage

interface ApiConfig {
  serveManagerApiKey: string;
  serveManagerBaseUrl: string;
  stripeSecretKey: string;
  stripePublishableKey: string;
  radarSecretKey: string;
  radarPublishableKey: string;
}

// In-memory storage for API keys (in production, use encrypted database)
const apiConfig: ApiConfig = {
  serveManagerApiKey: "",
  serveManagerBaseUrl: "https://www.servemanager.com/api",
  stripeSecretKey: "",
  stripePublishableKey: "",
  radarSecretKey: "",
  radarPublishableKey: "",
};

// Getter functions
export const getApiConfig = (): ApiConfig => apiConfig;

export const getServeManagerApiKey = (): string => apiConfig.serveManagerApiKey;
export const getServeManagerBaseUrl = (): string => apiConfig.serveManagerBaseUrl;
export const getStripeSecretKey = (): string => apiConfig.stripeSecretKey;
export const getStripePublishableKey = (): string => apiConfig.stripePublishableKey;
export const getRadarSecretKey = (): string => {
  // Fallback to environment variable if not set in config
  return apiConfig.radarSecretKey || process.env.RADAR_SECRET_KEY || '';
};
export const getRadarPublishableKey = (): string => {
  // Fallback to environment variable if not set in config
  return apiConfig.radarPublishableKey || process.env.RADAR_PUBLISHABLE_KEY || '';
};

// Setter functions
export const updateApiConfig = (updates: Partial<ApiConfig>): void => {
  Object.assign(apiConfig, updates);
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
};

export const setRadarPublishableKey = (key: string): void => {
  apiConfig.radarPublishableKey = key;
};

// Helper functions for API availability checks
export const hasServeManagerKey = (): boolean => !!apiConfig.serveManagerApiKey;
export const hasStripeSecretKey = (): boolean => !!apiConfig.stripeSecretKey;
export const hasStripePublishableKey = (): boolean => !!apiConfig.stripePublishableKey;
export const hasRadarSecretKey = (): boolean => !!(apiConfig.radarSecretKey || process.env.RADAR_SECRET_KEY);
export const hasRadarPublishableKey = (): boolean => !!(apiConfig.radarPublishableKey || process.env.RADAR_PUBLISHABLE_KEY);

// Export the config interface for type safety
export type { ApiConfig };
