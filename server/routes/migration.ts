import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Types for our local data storage
interface LocalJob {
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
  documents: LocalDocument[];
  attempts: LocalAttempt[];
  invoices: LocalInvoice[];
  courtCase?: {
    plaintiff: string;
    defendant?: string;
  };
  createdAt: string;
  updatedAt: string;
  dueDate: string;
  instructions?: string;
  amount: number;
  attemptCount: number;
  isArchived?: boolean;
}

interface LocalDocument {
  id: string;
  jobId: string;
  name: string;
  type: string;
  url: string;
  localPath?: string;
  size: number;
  uploadedAt: string;
  uploadedBy: string;
}

interface LocalAttempt {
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

interface LocalInvoice {
  id: string;
  jobId: string;
  clientId: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  amount: number;
  lineItems: {
    description: string;
    quantity: number;
    rate: number;
    amount: number;
  }[];
  dueDate: string;
  createdAt: string;
  paidAt?: string;
  stripeInvoiceId?: string;
}

interface LocalClient {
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

interface LocalServer {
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

interface MigrationStatus {
  isRunning: boolean;
  currentStep: number;
  totalSteps: number;
  progress: number;
  details: string;
  error?: string;
  completed: boolean;
  count?: number;
  startedAt?: string;
  completedAt?: string;
}

// In-memory migration status (in production, use Redis or database)
let migrationStatus: MigrationStatus = {
  isRunning: false,
  currentStep: 0,
  totalSteps: 5,
  progress: 0,
  details: '',
  completed: false
};

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const DOCUMENTS_DIR = path.join(process.cwd(), 'documents');

// Ensure directories exist
const ensureDirectories = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.mkdir(DOCUMENTS_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create directories:', error);
  }
};

// Helper function to save data to JSON files
const saveToFile = async (filename: string, data: any) => {
  const filePath = path.join(DATA_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2));
};

// Helper function to load data from JSON files
const loadFromFile = async (filename: string) => {
  try {
    const filePath = path.join(DATA_DIR, filename);
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return null;
  }
};

// Helper function to make ServeManager API requests
const serveManagerRequest = async (endpoint: string, apiKey: string, baseUrl: string, options: RequestInit = {}) => {
  const url = `${baseUrl}${endpoint}`;
  const credentials = Buffer.from(`${apiKey}:`).toString('base64');

  const defaultHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Basic ${credentials}`,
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
};

// Download document from URL and save locally
const downloadDocument = async (document: any, jobId: string): Promise<LocalDocument> => {
  try {
    const documentId = document.id || `doc_${Date.now()}`;
    const extension = path.extname(document.name || document.url) || '.pdf';
    const filename = `${jobId}_${documentId}${extension}`;
    const localPath = path.join(DOCUMENTS_DIR, filename);

    if (document.url && document.url.startsWith('http')) {
      const response = await fetch(document.url);
      if (response.ok) {
        const buffer = await response.arrayBuffer();
        await fs.writeFile(localPath, Buffer.from(buffer));
      }
    }

    return {
      id: documentId,
      jobId,
      name: document.name || 'Document',
      type: document.type || 'pdf',
      url: document.url || '',
      localPath: filename,
      size: document.size || 0,
      uploadedAt: document.uploadedAt || new Date().toISOString(),
      uploadedBy: document.uploadedBy || 'migration'
    };
  } catch (error) {
    console.error('Failed to download document:', error);
    // Return document info without local file
    return {
      id: document.id || `doc_${Date.now()}`,
      jobId,
      name: document.name || 'Document',
      type: document.type || 'pdf',
      url: document.url || '',
      size: document.size || 0,
      uploadedAt: document.uploadedAt || new Date().toISOString(),
      uploadedBy: document.uploadedBy || 'migration'
    };
  }
};

// Start migration process
export const startMigration: RequestHandler = async (req, res) => {
  try {
    const { apiKey, baseUrl } = req.body;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: 'API key is required'
      });
    }

    if (migrationStatus.isRunning) {
      return res.status(400).json({
        success: false,
        error: 'Migration is already running'
      });
    }

    // Initialize migration status
    migrationStatus = {
      isRunning: true,
      currentStep: 1,
      totalSteps: 5,
      progress: 0,
      details: 'Starting migration...',
      completed: false,
      startedAt: new Date().toISOString()
    };

    // Start migration process asynchronously
    runMigration(apiKey, baseUrl).catch(error => {
      console.error('Migration failed:', error);
      migrationStatus.error = error.message;
      migrationStatus.isRunning = false;
    });

    res.json({
      success: true,
      message: 'Migration started successfully'
    });

  } catch (error) {
    console.error('Failed to start migration:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to start migration'
    });
  }
};

// Main migration function
const runMigration = async (apiKey: string, baseUrl: string) => {
  await ensureDirectories();

  try {
    // Step 1: Fetch Jobs
    migrationStatus.currentStep = 1;
    migrationStatus.details = 'Fetching jobs from ServeManager...';
    migrationStatus.progress = 10;

    const jobsData = await serveManagerRequest('/jobs?per_page=100', apiKey, baseUrl);
    let allJobs: any[] = [];
    let page = 1;
    let hasMore = true;

    // Fetch all pages of jobs
    while (hasMore && page <= 100) {
      const pageData = await serveManagerRequest(`/jobs?per_page=100&page=${page}`, apiKey, baseUrl);
      const pageJobs = pageData.data || [];
      allJobs.push(...pageJobs);
      
      hasMore = pageJobs.length === 100;
      page++;
      
      migrationStatus.progress = Math.min(30, 10 + (page * 2));
      migrationStatus.count = allJobs.length;
    }

    // Step 2: Fetch Clients, Servers, Invoices
    migrationStatus.currentStep = 2;
    migrationStatus.details = 'Fetching clients, servers, and invoices...';
    migrationStatus.progress = 35;

    const [clientsData, serversData, invoicesData] = await Promise.all([
      serveManagerRequest('/companies', apiKey, baseUrl).catch(() => ({ data: [] })),
      serveManagerRequest('/employees', apiKey, baseUrl).catch(() => ({ data: [] })),
      serveManagerRequest('/invoices', apiKey, baseUrl).catch(() => ({ data: [] }))
    ]);

    const clients = clientsData.data || [];
    const servers = serversData.data || [];
    const invoices = invoicesData.data || [];

    migrationStatus.progress = 50;

    // Step 3: Transform and migrate documents
    migrationStatus.currentStep = 3;
    migrationStatus.details = 'Processing documents...';
    migrationStatus.progress = 55;

    const localJobs: LocalJob[] = [];
    const localDocuments: LocalDocument[] = [];
    const localAttempts: LocalAttempt[] = [];

    let processedJobs = 0;
    for (const job of allJobs) {
      // Transform job data
      const localJob: LocalJob = {
        id: job.id.toString(),
        clientJobNumber: job.client_job_number || job.servemanager_job_number || job.id.toString(),
        status: transformStatus(job.service_status || job.job_status || 'pending'),
        priority: job.rush ? 'rush' : 'routine',
        serviceType: job.job_type_id ? 'Service' : 'Service',
        recipient: {
          name: job.recipient?.name || 'Unknown',
          address: job.addresses?.[0] 
            ? `${job.addresses[0].address1 || ''} ${job.addresses[0].city || ''} ${job.addresses[0].state || ''} ${job.addresses[0].postal_code || ''}`.trim()
            : 'Address not available',
          phone: job.recipient?.phone,
          email: job.recipient?.email
        },
        client: {
          id: job.client_company?.id || 'unknown',
          name: job.client_company?.name || 'Unknown Client',
          contactName: job.client_contact?.name || 'Unknown Contact'
        },
        server: job.employee_process_server ? {
          id: job.employee_process_server.id,
          name: `${job.employee_process_server.first_name || ''} ${job.employee_process_server.last_name || ''}`.trim()
        } : undefined,
        documents: [],
        attempts: [],
        invoices: [],
        courtCase: job.court_case ? {
          plaintiff: job.court_case.plaintiff,
          defendant: job.court_case.defendant
        } : undefined,
        createdAt: job.created_at || new Date().toISOString(),
        updatedAt: job.updated_at || new Date().toISOString(),
        dueDate: job.due_date || new Date().toISOString(),
        instructions: job.service_instructions,
        amount: parseFloat(job.invoice?.total || '0'),
        attemptCount: job.attempt_count || 0,
        isArchived: !!job.archived_at
      };

      // Process documents
      if (job.documents_to_be_served) {
        for (const doc of job.documents_to_be_served) {
          const localDoc = await downloadDocument(doc, localJob.id);
          localDocuments.push(localDoc);
          localJob.documents.push(localDoc);
        }
      }

      // Process attempts
      if (job.attempts) {
        for (const attempt of job.attempts) {
          const localAttempt: LocalAttempt = {
            id: attempt.id.toString(),
            jobId: localJob.id,
            serverId: attempt.serverId || attempt.server_id || '',
            serverName: attempt.serverName || attempt.server_name || '',
            attemptedAt: attempt.attemptedAt || attempt.attempted_at || new Date().toISOString(),
            status: attempt.status || 'attempted',
            notes: attempt.notes || '',
            location: attempt.location
          };
          localAttempts.push(localAttempt);
          localJob.attempts.push(localAttempt);
        }
      }

      localJobs.push(localJob);
      
      processedJobs++;
      migrationStatus.progress = 55 + Math.floor((processedJobs / allJobs.length) * 25);
      migrationStatus.count = processedJobs;
    }

    // Step 4: Transform clients, servers, invoices
    migrationStatus.currentStep = 4;
    migrationStatus.details = 'Processing clients, servers, and invoices...';
    migrationStatus.progress = 80;

    const localClients: LocalClient[] = clients.map((client: any) => ({
      id: client.id.toString(),
      name: client.name || 'Unknown Client',
      contactName: client.contacts?.[0] ? `${client.contacts[0].first_name || ''} ${client.contacts[0].last_name || ''}`.trim() : 'No Contact',
      email: client.contacts?.[0]?.email || '',
      phone: client.contacts?.[0]?.phone || '',
      address: client.addresses?.[0] ? `${client.addresses[0].address1 || ''} ${client.addresses[0].city || ''} ${client.addresses[0].state || ''} ${client.addresses[0].postal_code || ''}`.trim() : '',
      status: 'active',
      billingAddress: client.addresses?.[0] ? `${client.addresses[0].address1 || ''} ${client.addresses[0].city || ''} ${client.addresses[0].state || ''} ${client.addresses[0].postal_code || ''}`.trim() : '',
      paymentMethods: [],
      createdAt: client.created_at || new Date().toISOString(),
      updatedAt: client.updated_at || new Date().toISOString()
    }));

    const localServers: LocalServer[] = servers.map((server: any) => ({
      id: server.id.toString(),
      name: server.name || `${server.first_name || ''} ${server.last_name || ''}`.trim() || 'Unknown',
      email: server.email || '',
      phone: server.phone || '',
      status: server.active ? 'active' : 'inactive',
      location: server.territory || 'Unassigned',
      coverageAreas: server.territory ? [server.territory] : [],
      skills: server.specialties || [],
      rating: 4.5,
      completionRate: 90,
      activeJobs: 0,
      totalJobs: 0,
      earnings: 0,
      createdAt: server.created_at || new Date().toISOString(),
      lastActiveAt: server.updated_at || new Date().toISOString()
    }));

    const localInvoices: LocalInvoice[] = invoices.map((invoice: any) => ({
      id: invoice.id.toString(),
      jobId: invoice.job_id?.toString() || '',
      clientId: invoice.client_id?.toString() || '',
      status: invoice.status?.toLowerCase() || 'draft',
      amount: parseFloat(invoice.amount || invoice.total || '0'),
      lineItems: invoice.line_items || [],
      dueDate: invoice.due_date || new Date().toISOString(),
      createdAt: invoice.created_at || new Date().toISOString(),
      paidAt: invoice.paid_at,
      stripeInvoiceId: invoice.stripe_invoice_id
    }));

    // Step 5: Save all data
    migrationStatus.currentStep = 5;
    migrationStatus.details = 'Saving migrated data...';
    migrationStatus.progress = 90;

    await Promise.all([
      saveToFile('jobs.json', localJobs),
      saveToFile('clients.json', localClients),
      saveToFile('servers.json', localServers),
      saveToFile('invoices.json', localInvoices),
      saveToFile('documents.json', localDocuments),
      saveToFile('attempts.json', localAttempts)
    ]);

    // Mark migration as completed
    migrationStatus.completed = true;
    migrationStatus.isRunning = false;
    migrationStatus.progress = 100;
    migrationStatus.details = 'Migration completed successfully!';
    migrationStatus.completedAt = new Date().toISOString();

    // Save migration metadata
    const migrationData = {
      migratedAt: new Date().toISOString(),
      source: 'servemanager',
      counts: {
        jobs: localJobs.length,
        clients: localClients.length,
        servers: localServers.length,
        invoices: localInvoices.length,
        documents: localDocuments.length,
        attempts: localAttempts.length
      }
    };
    await saveToFile('migration.json', migrationData);

    console.log('Migration completed successfully!');

  } catch (error) {
    console.error('Migration failed:', error);
    migrationStatus.error = error instanceof Error ? error.message : 'Unknown error';
    migrationStatus.isRunning = false;
    throw error;
  }
};

// Helper function to transform ServeManager status to our system
const transformStatus = (status: string): LocalJob['status'] => {
  if (!status) return 'pending';
  
  const statusLower = status.toLowerCase().replace(/\s+/g, '_');
  
  const statusMapping: { [key: string]: LocalJob['status'] } = {
    'served': 'served',
    'attempted': 'in_progress',
    'to_be_billed': 'completed',
    'client_hold': 'pending',
    'assigned': 'assigned',
    'in_progress': 'in_progress',
    'not_served': 'not_served',
    'pending': 'pending',
    'completed': 'completed',
    'archived': 'archived'
  };

  return statusMapping[statusLower] || 'pending';
};

// Get migration status
export const getMigrationStatus: RequestHandler = async (req, res) => {
  try {
    res.json({
      success: true,
      ...migrationStatus
    });
  } catch (error) {
    console.error('Failed to get migration status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get migration status'
    });
  }
};

// Check if migration has been completed
export const checkMigrationCompleted: RequestHandler = async (req, res) => {
  try {
    const migrationData = await loadFromFile('migration.json');
    
    res.json({
      success: true,
      completed: !!migrationData,
      migrationData
    });
  } catch (error) {
    console.error('Failed to check migration status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check migration status'
    });
  }
};

// Get local data (jobs, clients, servers, invoices)
export const getLocalJobs: RequestHandler = async (req, res) => {
  try {
    const jobs = await loadFromFile('jobs.json');
    if (!jobs) {
      return res.status(404).json({
        success: false,
        error: 'No migrated jobs found'
      });
    }

    // Filter by client email if provided (for client users)
    const { clientEmail } = req.query;
    let filteredJobs = jobs;
    
    if (clientEmail) {
      filteredJobs = jobs.filter((job: LocalJob) => 
        job.client.contactName && 
        job.client.contactName.toLowerCase().includes(clientEmail.toString().toLowerCase())
      );
    }

    res.json({
      success: true,
      jobs: filteredJobs,
      total: filteredJobs.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local jobs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get local jobs'
    });
  }
};

export const getLocalClients: RequestHandler = async (req, res) => {
  try {
    const clients = await loadFromFile('clients.json');
    if (!clients) {
      return res.status(404).json({
        success: false,
        error: 'No migrated clients found'
      });
    }

    res.json({
      success: true,
      clients,
      total: clients.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local clients:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get local clients'
    });
  }
};

export const getLocalServers: RequestHandler = async (req, res) => {
  try {
    const servers = await loadFromFile('servers.json');
    if (!servers) {
      return res.status(404).json({
        success: false,
        error: 'No migrated servers found'
      });
    }

    res.json({
      success: true,
      servers,
      total: servers.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local servers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get local servers'
    });
  }
};

export const getLocalInvoices: RequestHandler = async (req, res) => {
  try {
    const invoices = await loadFromFile('invoices.json');
    if (!invoices) {
      return res.status(404).json({
        success: false,
        error: 'No migrated invoices found'
      });
    }

    // Filter by client email if provided
    const { clientEmail } = req.query;
    let filteredInvoices = invoices;
    
    if (clientEmail) {
      // Would need to cross-reference with jobs or clients to filter properly
      // For now, return all invoices
      filteredInvoices = invoices;
    }

    res.json({
      success: true,
      invoices: filteredInvoices,
      total: filteredInvoices.length,
      source: 'local'
    });
  } catch (error) {
    console.error('Failed to get local invoices:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get local invoices'
    });
  }
};

// Serve local documents
export const serveLocalDocument: RequestHandler = async (req, res) => {
  try {
    const { documentId } = req.params;
    const documents = await loadFromFile('documents.json');
    
    if (!documents) {
      return res.status(404).json({
        success: false,
        error: 'No documents found'
      });
    }

    const document = documents.find((doc: LocalDocument) => doc.id === documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    if (document.localPath) {
      const filePath = path.join(DOCUMENTS_DIR, document.localPath);
      try {
        const fileData = await fs.readFile(filePath);
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${document.name}"`);
        res.send(fileData);
        return;
      } catch (fileError) {
        console.error('Failed to read local file:', fileError);
      }
    }

    // Fallback to original URL if local file not available
    if (document.url) {
      return res.redirect(document.url);
    }

    res.status(404).json({
      success: false,
      error: 'Document file not available'
    });
    
  } catch (error) {
    console.error('Failed to serve document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve document'
    });
  }
};
