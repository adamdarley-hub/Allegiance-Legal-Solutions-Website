import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');
const SERVERS_FILE = path.join(DATA_DIR, 'servers.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to write data to file
const writeDataFile = async (filename: string, data: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(filename, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Failed to write ${filename}:`, error);
    throw error;
  }
};

// Check if data files exist
const checkDataExists = async () => {
  try {
    const [clientsExist, serversExist, jobsExist] = await Promise.all([
      fs.access(CLIENTS_FILE).then(() => true).catch(() => false),
      fs.access(SERVERS_FILE).then(() => true).catch(() => false),
      fs.access(JOBS_FILE).then(() => true).catch(() => false)
    ]);
    
    return { clientsExist, serversExist, jobsExist };
  } catch (error) {
    return { clientsExist: false, serversExist: false, jobsExist: false };
  }
};

// Create sample data
export const createSampleData: RequestHandler = async (req, res) => {
  try {
    // Check if data already exists
    const existing = await checkDataExists();
    
    if (existing.clientsExist && existing.serversExist && existing.jobsExist) {
      return res.json({
        success: true,
        message: 'Sample data already exists',
        existing
      });
    }

    // Sample clients
    const sampleClients = [
      {
        id: 'client_1',
        name: 'Smith & Associates Law Firm',
        contactName: 'John Smith',
        email: 'john@smithlaw.com',
        phone: '(555) 123-4567',
        address: '123 Legal Ave, Dallas, TX 75201',
        status: 'active',
        billingAddress: '123 Legal Ave, Dallas, TX 75201',
        paymentMethods: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        firstName: 'John',
        lastName: 'Smith',
        companyPhone: '(555) 123-4567',
        companyAddress: '123 Legal Ave',
        companyCity: 'Dallas',
        companyState: 'TX',
        companyZip: '75201'
      },
      {
        id: 'client_2',
        name: 'Johnson Legal Group',
        contactName: 'Sarah Johnson',
        email: 'sarah@johnsonlegal.com',
        phone: '(555) 987-6543',
        address: '456 Justice Blvd, Austin, TX 78701',
        status: 'active',
        billingAddress: '456 Justice Blvd, Austin, TX 78701',
        paymentMethods: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        firstName: 'Sarah',
        lastName: 'Johnson',
        companyPhone: '(555) 987-6543',
        companyAddress: '456 Justice Blvd',
        companyCity: 'Austin',
        companyState: 'TX',
        companyZip: '78701'
      },
      {
        id: 'client_3',
        name: 'Williams & Partners',
        contactName: 'Mike Williams',
        email: 'mike@williamspartners.com',
        phone: '(555) 456-7890',
        address: '789 Court St, Houston, TX 77002',
        status: 'active',
        billingAddress: '789 Court St, Houston, TX 77002',
        paymentMethods: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        firstName: 'Mike',
        lastName: 'Williams',
        companyPhone: '(555) 456-7890',
        companyAddress: '789 Court St',
        companyCity: 'Houston',
        companyState: 'TX',
        companyZip: '77002'
      }
    ];

    // Sample servers
    const sampleServers = [
      {
        id: 'server_1',
        name: 'Robert Martinez',
        email: 'robert@processservers.com',
        phone: '(555) 111-2222',
        status: 'active',
        location: 'Dallas County, TX',
        coverageAreas: ['Dallas County', 'Collin County'],
        skills: ['Standard Service', 'Rush Service', 'Skip Tracing'],
        rating: 4.9,
        completionRate: 95,
        activeJobs: 3,
        totalJobs: 124,
        earnings: 15800,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      },
      {
        id: 'server_2',
        name: 'Lisa Chen',
        email: 'lisa@texasserve.com',
        phone: '(555) 333-4444',
        status: 'active',
        location: 'Travis County, TX',
        coverageAreas: ['Travis County', 'Williamson County'],
        skills: ['Standard Service', 'Court Filing', 'Document Retrieval'],
        rating: 4.8,
        completionRate: 92,
        activeJobs: 2,
        totalJobs: 89,
        earnings: 12300,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      },
      {
        id: 'server_3',
        name: 'David Thompson',
        email: 'david@reliableprocess.com',
        phone: '(555) 555-6666',
        status: 'active',
        location: 'Harris County, TX',
        coverageAreas: ['Harris County', 'Fort Bend County'],
        skills: ['Standard Service', 'Rush Service', 'Difficult Service'],
        rating: 4.7,
        completionRate: 88,
        activeJobs: 4,
        totalJobs: 156,
        earnings: 18900,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      }
    ];

    // Sample jobs
    const sampleJobs = [
      {
        id: 'job_1',
        clientJobNumber: 'SMITH-2024-001',
        status: 'pending',
        priority: 'routine',
        serviceType: 'Summons & Complaint',
        recipient: {
          name: 'Thomas Anderson',
          address: '1234 Elm Street, Dallas, TX 75202',
          phone: '',
          email: ''
        },
        client: {
          id: 'client_1',
          name: 'Smith & Associates Law Firm',
          contactName: 'John Smith'
        },
        server: null,
        documents: [],
        attempts: [],
        invoices: [],
        courtCase: {
          plaintiff: 'ABC Corporation',
          defendant: 'Thomas Anderson'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        instructions: 'Standard service during business hours',
        amount: 75,
        attemptCount: 0,
        isArchived: false
      },
      {
        id: 'job_2',
        clientJobNumber: 'JOHNSON-2024-002',
        status: 'assigned',
        priority: 'rush',
        serviceType: 'Citation',
        recipient: {
          name: 'Jane Rodriguez',
          address: '5678 Oak Avenue, Austin, TX 78704',
          phone: '(555) 999-8888',
          email: ''
        },
        client: {
          id: 'client_2',
          name: 'Johnson Legal Group',
          contactName: 'Sarah Johnson'
        },
        server: {
          id: 'server_2',
          name: 'Lisa Chen'
        },
        documents: [],
        attempts: [],
        invoices: [],
        courtCase: {
          plaintiff: 'XYZ Inc',
          defendant: 'Jane Rodriguez'
        },
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        instructions: 'Rush service required - serve within 48 hours',
        amount: 125,
        attemptCount: 0,
        isArchived: false
      },
      {
        id: 'job_3',
        clientJobNumber: 'WILLIAMS-2024-003',
        status: 'served',
        priority: 'routine',
        serviceType: 'Subpoena',
        recipient: {
          name: 'Michael Davis',
          address: '9012 Pine Street, Houston, TX 77001',
          phone: '',
          email: ''
        },
        client: {
          id: 'client_3',
          name: 'Williams & Partners',
          contactName: 'Mike Williams'
        },
        server: {
          id: 'server_3',
          name: 'David Thompson'
        },
        documents: [],
        attempts: [
          {
            id: 'attempt_1',
            jobId: 'job_3',
            serverId: 'server_3',
            serverName: 'David Thompson',
            attemptedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'served',
            notes: 'Successfully served at home address. Recipient was cooperative.',
            location: {
              latitude: 29.7604,
              longitude: -95.3698
            }
          }
        ],
        invoices: [],
        courtCase: {
          plaintiff: 'State of Texas',
          defendant: 'Various'
        },
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        instructions: 'Standard service, witness subpoena for trial',
        amount: 65,
        attemptCount: 1,
        isArchived: false
      }
    ];

    // Write sample data to files
    await Promise.all([
      !existing.clientsExist ? writeDataFile(CLIENTS_FILE, sampleClients) : Promise.resolve(),
      !existing.serversExist ? writeDataFile(SERVERS_FILE, sampleServers) : Promise.resolve(),
      !existing.jobsExist ? writeDataFile(JOBS_FILE, sampleJobs) : Promise.resolve()
    ]);

    res.json({
      success: true,
      message: 'Sample data created successfully',
      created: {
        clients: !existing.clientsExist ? sampleClients.length : 0,
        servers: !existing.serversExist ? sampleServers.length : 0,
        jobs: !existing.jobsExist ? sampleJobs.length : 0
      }
    });

  } catch (error) {
    console.error('Failed to create sample data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create sample data'
    });
  }
};

// Get sample data status
export const getSampleDataStatus: RequestHandler = async (req, res) => {
  try {
    const existing = await checkDataExists();
    
    res.json({
      success: true,
      existing
    });
  } catch (error) {
    console.error('Failed to check sample data status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check sample data status'
    });
  }
};
