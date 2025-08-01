import { RequestHandler } from "express";

// In-memory storage for API keys (in production, use encrypted database)
const apiConfig = {
  serveManagerApiKey: '',
  serveManagerBaseUrl: 'https://api.servemanager.com/v1',
  stripeSecretKey: '',
  stripePublishableKey: ''
};

// Helper function to make ServeManager API requests
async function serveManagerRequest(endpoint: string, options: RequestInit = {}) {
  if (!apiConfig.serveManagerApiKey) {
    throw new Error('ServeManager API key not configured');
  }

  const url = `${apiConfig.serveManagerBaseUrl}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiConfig.serveManagerApiKey}`,
    'X-API-Version': '2024-01',
  };

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  const response = await fetch(url, config);
  
  if (!response.ok) {
    throw new Error(`ServeManager API Error: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

// Test ServeManager API connection
export const testServeManagerConnection: RequestHandler = async (req, res) => {
  try {
    const { apiKey, baseUrl } = req.body;

    if (!apiKey) {
      return res.status(400).json({ success: false, error: 'API key is required' });
    }

    // Try different endpoints to test the API
    const testUrl = `${baseUrl || apiConfig.serveManagerBaseUrl}/health`;

    // Set a timeout for the fetch request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      // Don't try to read the body if the response failed
      return res.json({
        success: false,
        error: `API returned ${response.status}: ${response.statusText}`
      });
    }

    // Only read the body if the response is ok
    let data;
    try {
      data = await response.json();
    } catch (jsonError) {
      // If the response is not JSON, that's still a successful connection
      data = { status: 'ok' };
    }

    res.json({
      success: true,
      message: 'Connection successful',
      data: data
    });
  } catch (error) {
    console.error('ServeManager API test failed:', error);

    let errorMessage = 'Connection test failed';

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        errorMessage = 'Connection timeout - please check your API endpoint';
      } else if (error.message.includes('fetch')) {
        errorMessage = 'Network error - unable to reach ServeManager API';
      } else {
        errorMessage = error.message;
      }
    }

    res.json({
      success: false,
      error: errorMessage
    });
  }
};

// Save API configuration
export const saveApiConfig: RequestHandler = async (req, res) => {
  try {
    const { 
      serveManagerApiKey, 
      serveManagerBaseUrl, 
      stripeSecretKey, 
      stripePublishableKey 
    } = req.body;

    // Update in-memory config (in production, save to encrypted database)
    if (serveManagerApiKey) apiConfig.serveManagerApiKey = serveManagerApiKey;
    if (serveManagerBaseUrl) apiConfig.serveManagerBaseUrl = serveManagerBaseUrl;
    if (stripeSecretKey) apiConfig.stripeSecretKey = stripeSecretKey;
    if (stripePublishableKey) apiConfig.stripePublishableKey = stripePublishableKey;

    res.json({ 
      success: true, 
      message: 'API configuration saved successfully' 
    });
  } catch (error) {
    console.error('Failed to save API config:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to save API configuration' 
    });
  }
};

// Get API configuration (without sensitive keys)
export const getApiConfig: RequestHandler = async (req, res) => {
  try {
    res.json({
      success: true,
      config: {
        serveManagerBaseUrl: apiConfig.serveManagerBaseUrl,
        hasServeManagerKey: !!apiConfig.serveManagerApiKey,
        hasStripeSecretKey: !!apiConfig.stripeSecretKey,
        hasStripePublishableKey: !!apiConfig.stripePublishableKey,
        stripePublishableKey: apiConfig.stripePublishableKey // Safe to return
      }
    });
  } catch (error) {
    console.error('Failed to get API config:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get API configuration' 
    });
  }
};

// Get jobs from ServeManager
export const getJobs: RequestHandler = async (req, res) => {
  try {
    const { clientId, status, page = 1, limit = 50 } = req.query;
    
    const params = new URLSearchParams();
    if (clientId) params.append('client_id', clientId as string);
    if (status) params.append('status', status as string);
    params.append('page', page as string);
    params.append('limit', limit as string);

    const data = await serveManagerRequest(`/jobs?${params.toString()}`);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch jobs:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch jobs' 
    });
  }
};

// Get specific job
export const getJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    const data = await serveManagerRequest(`/jobs/${jobId}`);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch job:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch job' 
    });
  }
};

// Get clients from ServeManager
export const getClients: RequestHandler = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    
    const params = new URLSearchParams();
    if (status) params.append('status', status as string);
    params.append('page', page as string);
    params.append('limit', limit as string);

    const data = await serveManagerRequest(`/clients?${params.toString()}`);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch clients:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch clients' 
    });
  }
};

// Get servers from ServeManager
export const getServers: RequestHandler = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    
    const params = new URLSearchParams();
    if (status) params.append('status', status as string);
    params.append('page', page as string);
    params.append('limit', limit as string);

    const data = await serveManagerRequest(`/servers?${params.toString()}`);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch servers:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch servers' 
    });
  }
};

// Get invoices from ServeManager
export const getInvoices: RequestHandler = async (req, res) => {
  try {
    const { clientId, status, page = 1, limit = 50 } = req.query;
    
    const params = new URLSearchParams();
    if (clientId) params.append('client_id', clientId as string);
    if (status) params.append('status', status as string);
    params.append('page', page as string);
    params.append('limit', limit as string);

    const data = await serveManagerRequest(`/invoices?${params.toString()}`);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch invoices:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch invoices' 
    });
  }
};

// Create new job
export const createJob: RequestHandler = async (req, res) => {
  try {
    const jobData = req.body;
    const data = await serveManagerRequest('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
    res.json(data);
  } catch (error) {
    console.error('Failed to create job:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create job' 
    });
  }
};

// Update job
export const updateJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    const updates = req.body;
    
    const data = await serveManagerRequest(`/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    res.json(data);
  } catch (error) {
    console.error('Failed to update job:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update job' 
    });
  }
};

// Get analytics
export const getAnalytics: RequestHandler = async (req, res) => {
  try {
    const { startDate, endDate, clientId, serverId } = req.query;
    
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate as string);
    if (endDate) params.append('end_date', endDate as string);
    if (clientId) params.append('client_id', clientId as string);
    if (serverId) params.append('server_id', serverId as string);

    const data = await serveManagerRequest(`/analytics?${params.toString()}`);
    res.json(data);
  } catch (error) {
    console.error('Failed to fetch analytics:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch analytics' 
    });
  }
};
