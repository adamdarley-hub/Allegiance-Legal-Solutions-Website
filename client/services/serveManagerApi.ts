// ServeManager API Integration Layer
// This service handles all interactions with the ServeManager API

interface ApiConfig {
  baseUrl: string;
  apiKey: string;
  timeout: number;
}

interface Job {
  id: string;
  clientJobNumber: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'served' | 'not_served' | 'completed' | 'archived';
  priority: 'routine' | 'rush';
  serviceType: string;
  recipient: {
    name: string;
    address: string;
    phone?: string;
    email?: string;
  };
  client: {
    id: string;
    name: string;
    contactName: string;
  };
  server?: {
    id: string;
    name: string;
  };
  documents: Document[];
  isArchived?: boolean;
  attempts: ServiceAttempt[];
  invoices: Invoice[];
  createdAt: string;
  updatedAt: string;
  dueDate: string;
  instructions?: string;
  amount: number;
  attemptCount: number;
  courtCase?: {
    plaintiff: string;
    defendant?: string;
  };
}

interface ServiceAttempt {
  id: string;
  jobId: string;
  serverId: string;
  serverName: string;
  attemptedAt: string;
  status: 'attempted' | 'served' | 'not_served';
  notes: string;
  location?: {
    latitude: number;
    longitude: number;
  };
}

interface Document {
  id: string;
  jobId: string;
  name: string;
  type: string;
  url: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

interface Invoice {
  id: string;
  jobId: string;
  clientId: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  amount: number;
  lineItems: InvoiceLineItem[];
  dueDate: string;
  createdAt: string;
  paidAt?: string;
  stripeInvoiceId?: string;
}

interface InvoiceLineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface Client {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone?: string;
  address: string;
  status: 'active' | 'inactive' | 'suspended';
  billingAddress?: string;
  paymentMethods: string[];
  createdAt: string;
  updatedAt: string;
}

interface Server {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive' | 'busy';
  location: string;
  coverageAreas: string[];
  skills: string[];
  rating: number;
  completionRate: number;
  activeJobs: number;
  totalJobs: number;
  earnings: number;
  createdAt: string;
  lastActiveAt: string;
}

class ServeManagerAPI {
  private config: ApiConfig;

  constructor(config: ApiConfig) {
    this.config = config;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`,
      'X-API-Version': '2024-01',
    };

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(url, {
        ...config,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`ServeManager API Error:`, error);
      throw error;
    }
  }

  // Job Management
  async getJobs(params?: {
    clientId?: string;
    status?: string;
    serverId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ jobs: Job[]; total: number; page: number }> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    return this.request<{ jobs: Job[]; total: number; page: number }>(
      `/jobs?${searchParams.toString()}`
    );
  }

  async getJob(jobId: string): Promise<Job> {
    return this.request<Job>(`/jobs/${jobId}`);
  }

  async createJob(jobData: Partial<Job>): Promise<Job> {
    return this.request<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
  }

  async updateJob(jobId: string, updates: Partial<Job>): Promise<Job> {
    return this.request<Job>(`/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async assignJob(jobId: string, serverId: string): Promise<Job> {
    return this.request<Job>(`/jobs/${jobId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ serverId }),
    });
  }

  // Service Attempts
  async addServiceAttempt(attemptData: Partial<ServiceAttempt>): Promise<ServiceAttempt> {
    return this.request<ServiceAttempt>('/attempts', {
      method: 'POST',
      body: JSON.stringify(attemptData),
    });
  }

  async getServiceAttempts(jobId: string): Promise<ServiceAttempt[]> {
    return this.request<ServiceAttempt[]>(`/jobs/${jobId}/attempts`);
  }

  // Client Management
  async getClients(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ clients: Client[]; total: number; page: number }> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    return this.request<{ clients: Client[]; total: number; page: number }>(
      `/clients?${searchParams.toString()}`
    );
  }

  async getClient(clientId: string): Promise<Client> {
    return this.request<Client>(`/clients/${clientId}`);
  }

  async createClient(clientData: Partial<Client>): Promise<Client> {
    return this.request<Client>('/clients', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });
  }

  async updateClient(clientId: string, updates: Partial<Client>): Promise<Client> {
    return this.request<Client>(`/clients/${clientId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  // Server Management
  async getServers(params?: {
    status?: string;
    location?: string;
    page?: number;
    limit?: number;
  }): Promise<{ servers: Server[]; total: number; page: number }> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    return this.request<{ servers: Server[]; total: number; page: number }>(
      `/servers?${searchParams.toString()}`
    );
  }

  async getServer(serverId: string): Promise<Server> {
    return this.request<Server>(`/servers/${serverId}`);
  }

  async createServer(serverData: Partial<Server>): Promise<Server> {
    return this.request<Server>('/servers', {
      method: 'POST',
      body: JSON.stringify(serverData),
    });
  }

  async updateServer(serverId: string, updates: Partial<Server>): Promise<Server> {
    return this.request<Server>(`/servers/${serverId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  // Document Management
  async uploadDocument(jobId: string, file: File): Promise<Document> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('jobId', jobId);

    return this.request<Document>('/documents', {
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type for FormData
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
    });
  }

  async getDocuments(jobId: string): Promise<Document[]> {
    return this.request<Document[]>(`/jobs/${jobId}/documents`);
  }

  async deleteDocument(documentId: string): Promise<void> {
    return this.request<void>(`/documents/${documentId}`, {
      method: 'DELETE',
    });
  }

  // Invoice Management
  async getInvoices(params?: {
    clientId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ invoices: Invoice[]; total: number; page: number }> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    return this.request<{ invoices: Invoice[]; total: number; page: number }>(
      `/invoices?${searchParams.toString()}`
    );
  }

  async getInvoice(invoiceId: string): Promise<Invoice> {
    return this.request<Invoice>(`/invoices/${invoiceId}`);
  }

  async createInvoice(invoiceData: Partial<Invoice>): Promise<Invoice> {
    return this.request<Invoice>('/invoices', {
      method: 'POST',
      body: JSON.stringify(invoiceData),
    });
  }

  async sendInvoice(invoiceId: string): Promise<Invoice> {
    return this.request<Invoice>(`/invoices/${invoiceId}/send`, {
      method: 'POST',
    });
  }

  // Analytics & Reporting
  async getAnalytics(params?: {
    startDate?: string;
    endDate?: string;
    clientId?: string;
    serverId?: string;
  }): Promise<{
    revenue: number;
    jobs: number;
    completionRate: number;
    avgCompletionTime: number;
    clientSatisfaction: number;
  }> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    return this.request<{
      revenue: number;
      jobs: number;
      completionRate: number;
      avgCompletionTime: number;
      clientSatisfaction: number;
    }>(`/analytics?${searchParams.toString()}`);
  }

  // Health Check
  async healthCheck(): Promise<{ status: string; version: string; timestamp: string }> {
    return this.request<{ status: string; version: string; timestamp: string }>('/health');
  }
}

// Create API instance with default configuration
const createServeManagerAPI = (apiKey?: string, baseUrl?: string): ServeManagerAPI => {
  const config: ApiConfig = {
    baseUrl: baseUrl || 'https://www.servemanager.com/api',
    apiKey: apiKey || '',
    timeout: 30000, // 30 seconds
  };

  return new ServeManagerAPI(config);
};

export default ServeManagerAPI;
export { createServeManagerAPI };
export type {
  Job,
  ServiceAttempt,
  Document,
  Invoice,
  InvoiceLineItem,
  Client,
  Server,
  ApiConfig
};
