import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import ServeManagerAPI, {
  createServeManagerAPI,
  Job,
  Client,
  Server,
  Invoice,
} from "../services/serveManagerApi";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";

interface Court {
  id: string;
  courtName: string;
  address: string;
  cityStateZip: string;
  county: string;
  createdAt: string;
  updatedAt: string;
}

interface ApiContextType {
  api: ServeManagerAPI | null;
  isConnected: boolean;
  connectionError: string | null;
  isLocalMode: boolean;
  migrationCompleted: boolean;

  // Data state
  jobs: Job[];
  clients: Client[];
  servers: Server[];
  invoices: Invoice[];
  courts: Court[];

  // Loading states
  loadingJobs: boolean;
  loadingClients: boolean;
  loadingServers: boolean;
  loadingInvoices: boolean;
  loadingCourts: boolean;

  // Actions
  refreshJobs: () => Promise<void>;
  refreshClients: () => Promise<void>;
  refreshServers: () => Promise<void>;
  refreshInvoices: () => Promise<void>;
  refreshCourts: () => Promise<void>;

  // API management
  connectApi: (apiKey: string, baseUrl?: string) => Promise<boolean>;
  disconnectApi: () => void;
  testConnection: () => Promise<boolean>;
  checkMigrationStatus: () => Promise<void>;
}

const ApiContext = createContext<ApiContextType | undefined>(undefined);

export const useApi = () => {
  const context = useContext(ApiContext);
  if (context === undefined) {
    throw new Error("useApi must be used within an ApiProvider");
  }
  return context;
};

interface ApiProviderProps {
  children: ReactNode;
}

export const ApiProvider: React.FC<ApiProviderProps> = ({ children }) => {
  const { user } = useAuth();

  // API instance
  const [api, setApi] = useState<ServeManagerAPI | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
  const [migrationCompleted, setMigrationCompleted] = useState(false);

  // Data state
  const [jobs, setJobs] = useState<Job[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);

  // Loading states
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [loadingClients, setLoadingClients] = useState(false);
  const [loadingServers, setLoadingServers] = useState(false);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [loadingCourts, setLoadingCourts] = useState(false);

  // Check for stored API configuration and migration status on load
  useEffect(() => {
    const initializeConnection = async () => {
      // Helper function to check migration with retries
      const checkMigrationWithRetries = async (maxRetries = 3, delay = 1000): Promise<boolean> => {
        for (let i = 0; i < maxRetries; i++) {
          try {
            // Create a timeout promise
            const timeoutPromise = new Promise((_, reject) => {
              setTimeout(() => reject(new Error('Request timeout')), 3000);
            });

            // Race between fetch and timeout
            const fetchPromise = fetch('/api/migration/completed');
            const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

            if (!response.ok) {
              throw new Error(`Migration check failed: ${response.status}`);
            }

            const migrationData = await response.json();
            return migrationData.success && migrationData.completed;
          } catch (error) {
            console.warn(`Migration check attempt ${i + 1}/${maxRetries} failed:`, error);

            if (i === maxRetries - 1) {
              // Last attempt failed, but don't throw - just return false
              console.warn('All migration check attempts failed, defaulting to local mode');
              return false;
            }

            // Wait before retry
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
        return false;
      };

      try {
        // Check migration status with retries
        const migrationCompleted = await checkMigrationWithRetries();

        if (migrationCompleted) {
          setMigrationCompleted(true);
          setIsLocalMode(true);
          setIsConnected(true);
          setConnectionError(null);
          console.log('Migration completed - using local data mode');
          return;
        }

        // If no migration completed, default to local mode for independent operation
        console.log('No migration found - using local data mode by default');
        setIsLocalMode(true);
        setIsConnected(true);
        setConnectionError(null);

        // Still try to connect to ServeManager if API key exists (for optional sync)
        const storedApiKey = localStorage.getItem("servemanager_api_key");
        const storedBaseUrl = localStorage.getItem("servemanager_base_url");

        if (storedApiKey) {
          try {
            await connectApi(storedApiKey, storedBaseUrl || undefined);
          } catch (error) {
            // Ignore ServeManager connection errors when in local mode
            console.log('ServeManager connection failed, continuing with local mode');
          }
        }
      } catch (error) {
        console.error("Error during initial connection setup:", error);
        // Set local mode as fallback - this ensures the app doesn't break
        setIsLocalMode(true);
        setIsConnected(true);
        setConnectionError(null);
        console.log('Falling back to local mode due to initialization error');
      }
    };

    // Add a small delay before initializing to ensure the server is ready
    const timer = setTimeout(() => {
      initializeConnection();
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Auto-refresh data when user or connection changes
  useEffect(() => {
    const autoRefreshData = async () => {
      // Wrap everything in a defensive try-catch to prevent any errors from breaking the app
      try {
        if (user && !connectionError) {
          // Only try to refresh if we don't have a known connection error
          if (user.role === "admin") {
            // Admin can see all data - use allSettled to prevent one failure from stopping others
            const results = await Promise.allSettled([
              refreshJobs(),
              refreshClients(true), // silent mode for auto-refresh
              refreshServers(true), // silent mode for auto-refresh
              refreshInvoices(true), // silent mode for auto-refresh
              refreshCourts(true), // silent mode for auto-refresh
            ]);

            // Log any failures silently for debugging
            results.forEach((result, index) => {
              if (result.status === "rejected") {
                const apis = ["jobs", "clients", "servers", "invoices", "courts"];
                console.debug(
                  `Auto-refresh failed for ${apis[index]}:`,
                  result.reason?.message || result.reason,
                );
              }
            });
          } else {
            // Client can only see their own data
            const results = await Promise.allSettled([
              refreshJobs(),
              refreshInvoices(true), // silent mode for auto-refresh
            ]);

            // Log any failures silently for debugging
            results.forEach((result, index) => {
              if (result.status === "rejected") {
                const apis = ["jobs", "invoices"];
                console.debug(
                  `Auto-refresh failed for ${apis[index]}:`,
                  result.reason?.message || result.reason,
                );
              }
            });
          }
        }
      } catch (error) {
        // Ultimate fallback - catch any unexpected errors and log them silently
        console.debug(
          "Auto-refresh encountered an error:",
          error instanceof Error ? error.message : error,
        );
        // Never throw - protect the app from breaking
      }
    };

    // Also wrap the autoRefreshData call to be extra safe
    try {
      autoRefreshData();
    } catch (error) {
      console.debug(
        "Error calling autoRefreshData:",
        error instanceof Error ? error.message : error,
      );
    }
  }, [user]);

  const connectApi = async (
    apiKey: string,
    baseUrl?: string,
  ): Promise<boolean> => {
    try {
      setConnectionError(null);

      // Test the connection through our backend
      const response = await fetch("/api/servemanager/test-connection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          apiKey,
          baseUrl: baseUrl || "https://www.servemanager.com/api",
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Connection test failed");
      }

      // If connection is successful, save the config
      await fetch("/api/servemanager/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serveManagerApiKey: apiKey,
          serveManagerBaseUrl: baseUrl || "https://www.servemanager.com/api",
        }),
      });

      const apiInstance = createServeManagerAPI(apiKey, baseUrl);
      setApi(apiInstance);
      setIsConnected(true);

      // Store credentials
      localStorage.setItem("servemanager_api_key", apiKey);
      if (baseUrl) {
        localStorage.setItem("servemanager_base_url", baseUrl);
      }

      return true;
    } catch (error) {
      setConnectionError(
        error instanceof Error
          ? error.message
          : "Failed to connect to ServeManager API",
      );
      setIsConnected(false);
      return false;
    }
  };

  const disconnectApi = () => {
    setApi(null);
    setIsConnected(false);
    setConnectionError(null);

    // Clear stored credentials
    localStorage.removeItem("servemanager_api_key");
    localStorage.removeItem("servemanager_base_url");

    // Clear data
    setJobs([]);
    setClients([]);
    setServers([]);
    setInvoices([]);
    setCourts([]);
  };

  const testConnection = async (): Promise<boolean> => {
    try {
      const response = await fetch("/api/servemanager/config");
      if (!response.ok) {
        throw new Error(`Config check failed: ${response.status}`);
      }
      const configData = await response.json();

      if (!configData.success || !configData.config.hasServeManagerKey) {
        setConnectionError("ServeManager API key not configured");
        return false;
      }

      const testResponse = await fetch("/api/servemanager/test-connection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          apiKey: "configured", // Backend will use stored key
          baseUrl: configData.config.serveManagerBaseUrl,
        }),
      });

      if (!testResponse.ok) {
        throw new Error(`Connection test failed: ${testResponse.status}`);
      }
      const data = await testResponse.json();

      if (data.success) {
        setConnectionError(null);
        setIsConnected(true);
        return true;
      } else {
        throw new Error(data.error || "Connection test failed");
      }
    } catch (error) {
      setConnectionError(
        error instanceof Error ? error.message : "Connection test failed",
      );
      setIsConnected(false);
      return false;
    }
  };

  const checkMigrationStatus = async (): Promise<void> => {
    try {
      const response = await fetch('/api/migration/completed');
      const data = await response.json();

      if (data.success && data.completed) {
        setMigrationCompleted(true);
        setIsLocalMode(true);
        setIsConnected(true);
        setConnectionError(null);
      }
    } catch (error) {
      console.error('Failed to check migration status:', error);
      // Don't throw - just continue with normal mode
    }
  };

  const refreshJobs = async (): Promise<void> => {
    setLoadingJobs(true);
    try {
      const params = new URLSearchParams();
      if (user?.role === "client") {
        console.log(
          `Client filtering: sending email ${user.email} for user role ${user.role}`,
        );
        params.append("clientEmail", user.email);
      }

      // Use local data if migration is completed, otherwise use ServeManager API
      const apiEndpoint = isLocalMode
        ? `/api/jobs?${params.toString()}`
        : `/api/servemanager/jobs?${params.toString()}&fetchAll=true`;

      console.log(`Fetching jobs from: ${apiEndpoint}`);

      // Use Promise.race for timeout instead of AbortController to avoid conflicts
      const fetchPromise = fetch(apiEndpoint);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Request timeout")), 30000);
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = "Failed to fetch jobs";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;

          // If it's an API configuration error, show a more helpful message
          if (
            response.status === 400 &&
            errorMessage.includes("API key not configured")
          ) {
            errorMessage =
              "ServeManager API key not configured. Please configure your API key in Admin Settings to load jobs.";
            // Set connection state to reflect this
            setIsConnected(false);
            setConnectionError(errorMessage);
            // Set empty jobs array and return instead of throwing
            setJobs([]);
            return;
          }
        } catch (jsonError) {
          // If we can't parse error response, use default message
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (data && (data.jobs || data.success)) {
        const jobsArray = data.jobs || [];
        setJobs(jobsArray);
        // If we successfully got jobs, update connection status
        if (!isConnected) {
          setIsConnected(true);
          setConnectionError(null);
        }
        console.log(`Successfully loaded ${jobsArray.length} jobs`);
      } else {
        console.warn("Unexpected response structure:", data);
        setJobs([]);
        // Don't throw error for unexpected structure, just set empty array
      }
    } catch (error) {
      // Handle different types of errors appropriately
      let errorMessage = "Failed to load jobs";
      let shouldShowToast = false;

      if (error instanceof Error) {
        if (error.message === "Request timeout") {
          errorMessage =
            "Request timed out. Please check your network connection.";
          console.warn("Jobs request timed out");
        } else if (error.message.includes("Failed to fetch")) {
          errorMessage =
            "Unable to connect to server. Please check your internet connection.";
          console.warn("Network error while fetching jobs:", error.message);
        } else {
          errorMessage = error.message;
          console.error("Failed to refresh jobs:", error);
          shouldShowToast = true;
        }
      } else {
        console.error("Unknown error refreshing jobs:", error);
        shouldShowToast = true;
      }

      setJobs([]);

      // Update connection state based on error type
      if (errorMessage.includes("API key not configured")) {
        setIsConnected(false);
        setConnectionError(errorMessage);
      } else if (
        errorMessage.includes("connect") ||
        errorMessage.includes("fetch") ||
        errorMessage.includes("timeout")
      ) {
        setIsConnected(false);
        setConnectionError(
          "Unable to connect to ServeManager API. Please check your network connection and API configuration.",
        );
      } else if (shouldShowToast) {
        // Only show toast for unexpected errors
        toast.error(errorMessage);
      }
    } finally {
      setLoadingJobs(false);
    }
  };

  const refreshClients = async (silent: boolean = false): Promise<void> => {
    if (user?.role !== "admin") return;

    setLoadingClients(true);
    try {
      // First check if API is configured
      const configResponse = await fetch("/api/servemanager/config");
      if (!configResponse.ok) {
        throw new Error(`Config check failed: ${configResponse.status}`);
      }
      const configData = await configResponse.json();

      if (!configData.success || !configData.config.hasServeManagerKey) {
        console.warn(
          "ServeManager API key not configured - skipping client refresh",
        );
        setClients([]);
        return;
      }

      // Use local data if migration is completed, otherwise use ServeManager API
      const apiEndpoint = isLocalMode
        ? "/api/clients"
        : "/api/servemanager/clients";

      // Use Promise.race for timeout instead of AbortController
      const fetchPromise = fetch(apiEndpoint);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Request timeout")), 20000);
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        let errorMessage = "Failed to fetch clients";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;

          // If it's an API configuration error, set connection state appropriately
          if (
            response.status === 400 &&
            errorMessage.includes("API key not configured")
          ) {
            setIsConnected(false);
            setConnectionError(errorMessage);
          }
        } catch (jsonError) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (data.clients) {
        setClients(data.clients);
      } else {
        throw new Error(data.error || "No clients data received");
      }
    } catch (error) {
      // Handle different error types appropriately
      let errorMessage = "Failed to load clients";
      let shouldShowToast = !silent;

      if (error instanceof Error) {
        if (error.message === "Request timeout") {
          console.warn("Clients request timed out");
          errorMessage = "Request timed out";
          shouldShowToast = false; // Don't show toast for timeouts during auto-refresh
        } else if (error.message.includes("Failed to fetch")) {
          console.warn("Network error while fetching clients:", error.message);
          errorMessage = "Network connection failed";
          shouldShowToast = false; // Don't show toast for network errors during auto-refresh
        } else {
          console.error("Failed to refresh clients:", error);
          errorMessage = error.message;
        }
      } else {
        console.error("Unknown error refreshing clients:", error);
      }

      setClients([]);

      // Only show error toasts if not in silent mode and for appropriate errors
      if (shouldShowToast) {
        if (errorMessage.includes("API key not configured")) {
          toast.error(
            "ServeManager API not configured. Please configure your API key in Admin Settings.",
          );
        } else if (
          !errorMessage.includes("fetch") &&
          !errorMessage.includes("timeout") &&
          !errorMessage.includes("Network")
        ) {
          toast.error(
            "Failed to load clients. Please check your ServeManager API configuration.",
          );
        }
      }
    } finally {
      setLoadingClients(false);
    }
  };

  const refreshServers = async (silent: boolean = false): Promise<void> => {
    if (user?.role !== "admin") return;

    setLoadingServers(true);
    try {
      // First check if API is configured
      const configResponse = await fetch("/api/servemanager/config");
      if (!configResponse.ok) {
        throw new Error(`Config check failed: ${configResponse.status}`);
      }
      const configData = await configResponse.json();

      if (!configData.success || !configData.config.hasServeManagerKey) {
        console.warn(
          "ServeManager API key not configured - skipping server refresh",
        );
        setServers([]);
        return;
      }

      // Use local data if migration is completed, otherwise use ServeManager API
      const apiEndpoint = isLocalMode
        ? "/api/servers"
        : "/api/servemanager/servers";

      // Use Promise.race for timeout instead of AbortController
      const fetchPromise = fetch(apiEndpoint);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Request timeout")), 20000);
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        let errorMessage = "Failed to fetch servers";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;

          // If it's an API configuration error, set connection state appropriately
          if (
            response.status === 400 &&
            errorMessage.includes("API key not configured")
          ) {
            setIsConnected(false);
            setConnectionError(errorMessage);
          }
        } catch (jsonError) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (data.servers) {
        setServers(data.servers);
      } else {
        throw new Error(data.error || "No servers data received");
      }
    } catch (error) {
      // Handle different error types appropriately
      let shouldShowToast = !silent;

      if (error instanceof Error) {
        if (error.message === "Request timeout") {
          console.warn("Servers request timed out");
          shouldShowToast = false;
        } else if (error.message.includes("Failed to fetch")) {
          console.warn("Network error while fetching servers:", error.message);
          shouldShowToast = false;
        } else {
          console.error("Failed to refresh servers:", error);
        }
      } else {
        console.error("Unknown error refreshing servers:", error);
      }

      setServers([]);

      if (shouldShowToast) {
        toast.error(
          "Failed to load servers. Please check your ServeManager API configuration.",
        );
      }
    } finally {
      setLoadingServers(false);
    }
  };

  const refreshInvoices = async (silent: boolean = false): Promise<void> => {
    setLoadingInvoices(true);
    try {
      // First check if API key is configured
      const configResponse = await fetch("/api/servemanager/config");
      if (!configResponse.ok) {
        throw new Error(`Config check failed: ${configResponse.status}`);
      }
      const configData = await configResponse.json();

      if (!configData.success || !configData.config.hasServeManagerKey) {
        console.warn(
          "ServeManager API key not configured - skipping invoice refresh",
        );
        setInvoices([]);
        return;
      }

      const params = new URLSearchParams();
      if (user?.role === "client") {
        params.append("clientEmail", user.email);
      }

      // Use local data if migration is completed, otherwise use ServeManager API
      const apiEndpoint = isLocalMode
        ? `/api/invoices?${params.toString()}`
        : `/api/servemanager/invoices?${params.toString()}`;

      // Use Promise.race for timeout instead of AbortController
      const fetchPromise = fetch(apiEndpoint);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Request timeout")), 20000);
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        let errorMessage = "Failed to fetch invoices";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;

          // If it's an API configuration error, set connection state appropriately
          if (
            response.status === 400 &&
            errorMessage.includes("API key not configured")
          ) {
            setIsConnected(false);
            setConnectionError(errorMessage);
            setInvoices([]);
            return;
          }
        } catch (jsonError) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (data && (data.invoices || data.success)) {
        const invoicesArray = data.invoices || [];
        setInvoices(invoicesArray);
        console.log(`Successfully loaded ${invoicesArray.length} invoices`);
      } else {
        console.warn("Unexpected invoice response structure:", data);
        // Set empty array instead of throwing error
        setInvoices([]);
      }
    } catch (error) {
      // Handle different error types appropriately
      let errorMessage = "Failed to load invoices";
      let shouldShowToast = !silent;

      if (error instanceof Error) {
        if (error.message === "Request timeout") {
          console.warn("Invoices request timed out");
          shouldShowToast = false;
        } else if (error.message.includes("Failed to fetch")) {
          console.warn("Network error while fetching invoices:", error.message);
          shouldShowToast = false;
        } else {
          console.error("Failed to refresh invoices:", error);
          errorMessage = error.message;
        }
      } else {
        console.error("Unknown error refreshing invoices:", error);
      }

      setInvoices([]);

      // Show appropriate error message only if not silenced and for appropriate errors
      if (errorMessage.includes("API key not configured")) {
        setIsConnected(false);
        setConnectionError(errorMessage);
        // Don't show toast error if it's just API config issue - UI will show the alert
      } else if (shouldShowToast) {
        toast.error(
          "Failed to load invoices. Please check your ServeManager API configuration.",
        );
      }
    } finally {
      setLoadingInvoices(false);
    }
  };

  const refreshCourts = async (silent: boolean = false): Promise<void> => {
    if (user?.role !== "admin") return;

    setLoadingCourts(true);
    try {
      // Use local data for courts (no ServeManager equivalent)
      const apiEndpoint = "/api/courts";

      const response = await fetch(apiEndpoint);

      if (!response.ok) {
        let errorMessage = "Failed to fetch courts";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (jsonError) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      if (data.courts) {
        setCourts(data.courts);
      } else {
        throw new Error(data.error || "No courts data received");
      }
    } catch (error) {
      let shouldShowToast = !silent;

      if (error instanceof Error) {
        if (error.message === "Request timeout") {
          console.warn("Courts request timed out");
          shouldShowToast = false;
        } else if (error.message.includes("Failed to fetch")) {
          console.warn("Network error while fetching courts:", error.message);
          shouldShowToast = false;
        } else {
          console.error("Failed to refresh courts:", error);
        }
      } else {
        console.error("Unknown error refreshing courts:", error);
      }

      setCourts([]);

      if (shouldShowToast) {
        toast.error("Failed to load courts.");
      }
    } finally {
      setLoadingCourts(false);
    }
  };

  const value = {
    api,
    isConnected,
    connectionError,
    isLocalMode,
    migrationCompleted,

    jobs,
    clients,
    servers,
    invoices,
    courts,

    loadingJobs,
    loadingClients,
    loadingServers,
    loadingInvoices,
    loadingCourts,

    refreshJobs,
    refreshClients,
    refreshServers,
    refreshInvoices,
    refreshCourts,

    connectApi,
    disconnectApi,
    testConnection,
    checkMigrationStatus,
  };

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
};

// Mock data fallbacks
const getMockJobs = (): Job[] => [
  {
    id: "SRV-2024-001",
    clientJobNumber: "LAW-456",
    status: "in_progress",
    priority: "high",
    serviceType: "Summons & Complaint",
    recipient: {
      name: "John Doe",
      address: "123 Main St, Anytown, ST 12345",
    },
    client: {
      id: "client-1",
      name: "Smith & Associates",
      contactName: "John Smith",
    },
    server: {
      id: "server-1",
      name: "Mike Johnson",
    },
    documents: [],
    attempts: [],
    invoices: [],
    createdAt: "2024-01-05T00:00:00Z",
    updatedAt: "2024-01-08T00:00:00Z",
    dueDate: "2024-01-15T00:00:00Z",
    amount: 125.0,
  },
];

const getMockClients = (): Client[] => [
  {
    id: "client-1",
    name: "Smith & Associates",
    contactName: "John Smith",
    email: "john@smithlaw.com",
    phone: "(555) 123-4567",
    address: "123 Legal Ave, Law City, LC 12345",
    status: "active",
    paymentMethods: ["card"],
    createdAt: "2023-06-15T00:00:00Z",
    updatedAt: "2024-01-08T00:00:00Z",
  },
];

const getMockServers = (): Server[] => [
  {
    id: "server-1",
    name: "Mike Johnson",
    email: "mike@servemanager.com",
    phone: "(555) 987-6543",
    status: "active",
    location: "Downtown District",
    coverageAreas: ["Downtown", "Midtown"],
    skills: ["Standard Service", "Rush Service"],
    rating: 4.9,
    completionRate: 94,
    activeJobs: 8,
    totalJobs: 245,
    earnings: 18450.0,
    createdAt: "2023-03-15T00:00:00Z",
    lastActiveAt: "2024-01-10T15:30:00Z",
  },
];

const getMockInvoices = (): Invoice[] => [
  {
    id: "INV-2024-001",
    jobId: "SRV-2024-001",
    clientId: "client-1",
    status: "sent",
    amount: 125.0,
    lineItems: [
      {
        description: "Standard Service Fee",
        quantity: 1,
        rate: 75.0,
        amount: 75.0,
      },
      { description: "Mileage", quantity: 25, rate: 2.0, amount: 50.0 },
    ],
    dueDate: "2024-01-20T00:00:00Z",
    createdAt: "2024-01-05T00:00:00Z",
  },
];
