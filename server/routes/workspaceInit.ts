import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');
const SERVERS_FILE = path.join(DATA_DIR, 'servers.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');
const COURTS_FILE = path.join(DATA_DIR, 'courts.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper functions for file operations
const readJsonFile = async (filePath: string) => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeJsonFile = async (filePath: string, data: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Failed to write ${filePath}:`, error);
    throw error;
  }
};

// Initialize workspace with sample data
export const initializeWorkspace: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    console.log(`Initializing workspace: ${workspaceId}`);

    // Load existing data
    const [clients, servers, jobs, courts] = await Promise.all([
      readJsonFile(CLIENTS_FILE),
      readJsonFile(SERVERS_FILE),
      readJsonFile(JOBS_FILE),
      readJsonFile(COURTS_FILE)
    ]);

    // Check if workspace already has data
    const existingClients = clients.filter((c: any) => c.workspaceId === workspaceId);
    const existingServers = servers.filter((s: any) => s.workspaceId === workspaceId);
    const existingJobs = jobs.filter((j: any) => j.workspaceId === workspaceId);

    if (existingClients.length > 0 || existingServers.length > 0 || existingJobs.length > 0) {
      return res.json({
        success: true,
        message: 'Workspace already initialized',
        stats: {
          clients: existingClients.length,
          servers: existingServers.length,
          jobs: existingJobs.length
        }
      });
    }

    // Create sample clients (attorneys/law firms)
    const sampleClients = [
      {
        id: `client_${workspaceId}_1`,
        workspaceId: workspaceId,
        name: "Smith & Associates Law Firm",
        contactName: "John Smith",
        email: "john@smithlaw.com",
        phone: "(555) 123-4567",
        address: "123 Main Street, Austin, TX 78701",
        billingAddress: "123 Main Street, Austin, TX 78701",
        status: "active",
        paymentMethods: ["credit_card"],
        firstName: "John",
        lastName: "Smith",
        companyPhone: "(555) 123-4567",
        companyAddress: "123 Main Street",
        companyCity: "Austin",
        companyState: "TX",
        companyZip: "78701",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: `client_${workspaceId}_2`,
        workspaceId: workspaceId,
        name: "Johnson Legal Group",
        contactName: "Sarah Johnson",
        email: "sarah@johnsonlegal.com",
        phone: "(555) 987-6543",
        address: "456 Oak Avenue, Austin, TX 78702",
        billingAddress: "456 Oak Avenue, Austin, TX 78702",
        status: "active",
        paymentMethods: ["invoice"],
        firstName: "Sarah",
        lastName: "Johnson",
        companyPhone: "(555) 987-6543",
        companyAddress: "456 Oak Avenue",
        companyCity: "Austin",
        companyState: "TX",
        companyZip: "78702",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: `client_${workspaceId}_3`,
        workspaceId: workspaceId,
        name: "Davis & Partners",
        contactName: "Michael Davis",
        email: "michael@davispartners.com",
        phone: "(555) 456-7890",
        address: "789 Elm Street, Austin, TX 78703",
        billingAddress: "789 Elm Street, Austin, TX 78703",
        status: "active",
        paymentMethods: ["credit_card", "ach"],
        firstName: "Michael",
        lastName: "Davis",
        companyPhone: "(555) 456-7890",
        companyAddress: "789 Elm Street",
        companyCity: "Austin",
        companyState: "TX",
        companyZip: "78703",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    // Create sample process servers
    const sampleServers = [
      {
        id: `server_${workspaceId}_1`,
        workspaceId: workspaceId,
        name: "Robert Wilson",
        email: "robert.wilson@example.com",
        phone: "(555) 111-2222",
        status: "active",
        location: "Austin, TX",
        coverageAreas: ["Austin", "Round Rock", "Cedar Park"],
        skills: ["Standard Service", "Rush Service", "Corporate Service"],
        rating: 4.8,
        completionRate: 95,
        activeJobs: 3,
        totalJobs: 187,
        earnings: 15600,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      },
      {
        id: `server_${workspaceId}_2`,
        workspaceId: workspaceId,
        name: "Lisa Rodriguez",
        email: "lisa.rodriguez@example.com",
        phone: "(555) 333-4444",
        status: "active",
        location: "Dallas, TX",
        coverageAreas: ["Dallas", "Plano", "Richardson"],
        skills: ["Standard Service", "Legal Documents", "Subpoenas"],
        rating: 4.9,
        completionRate: 98,
        activeJobs: 5,
        totalJobs: 203,
        earnings: 18750,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      },
      {
        id: `server_${workspaceId}_3`,
        workspaceId: workspaceId,
        name: "James Thompson",
        email: "james.thompson@example.com",
        phone: "(555) 555-6666",
        status: "active",
        location: "Houston, TX",
        coverageAreas: ["Houston", "Sugar Land", "The Woodlands"],
        skills: ["Standard Service", "Skip Trace", "Corporate Service"],
        rating: 4.7,
        completionRate: 92,
        activeJobs: 2,
        totalJobs: 156,
        earnings: 12890,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      }
    ];

    // Create sample jobs
    const sampleJobs = [
      {
        id: `job_${workspaceId}_1`,
        workspaceId: workspaceId,
        title: "Summons and Complaint Service",
        client: { id: `client_${workspaceId}_1`, name: "Smith & Associates Law Firm" },
        recipient: {
          name: "Jane Doe",
          address: "123 Sample Street, Austin, TX 78704",
          phone: "(555) 999-8888"
        },
        documentType: "summons_complaint",
        status: "completed",
        priority: "standard",
        amount: 125.00,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
        assignedServer: {
          id: `server_${workspaceId}_1`,
          name: "Robert Wilson"
        },
        attempts: [
          {
            id: "attempt_1",
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            result: "successful",
            notes: "Served personally at residence",
            serverId: `server_${workspaceId}_1`,
            serverName: "Robert Wilson"
          }
        ]
      },
      {
        id: `job_${workspaceId}_2`,
        workspaceId: workspaceId,
        title: "Subpoena Service",
        client: { id: `client_${workspaceId}_2`, name: "Johnson Legal Group" },
        recipient: {
          name: "Bob Smith",
          address: "456 Demo Avenue, Austin, TX 78705",
          phone: "(555) 777-6666"
        },
        documentType: "subpoena",
        status: "in_progress",
        priority: "urgent",
        amount: 85.00,
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
        assignedServer: {
          id: `server_${workspaceId}_2`,
          name: "Lisa Rodriguez"
        },
        attempts: [
          {
            id: "attempt_1",
            date: new Date().toISOString(),
            result: "no_answer",
            notes: "No answer at door, will retry",
            serverId: `server_${workspaceId}_2`,
            serverName: "Lisa Rodriguez"
          }
        ]
      },
      {
        id: `job_${workspaceId}_3`,
        workspaceId: workspaceId,
        title: "Notice Service",
        client: { id: `client_${workspaceId}_3`, name: "Davis & Partners" },
        recipient: {
          name: "Carol Johnson",
          address: "789 Test Boulevard, Austin, TX 78706",
          phone: "(555) 444-3333"
        },
        documentType: "notice",
        status: "pending",
        priority: "standard",
        amount: 95.00,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        attempts: []
      }
    ];

    // Create sample courts data
    const sampleCourts = [
      {
        id: `court_${workspaceId}_1`,
        workspaceId: workspaceId,
        name: "Travis County District Court",
        address: "1000 Guadalupe St, Austin, TX 78701",
        phone: "(512) 854-9302",
        jurisdiction: "Travis County",
        type: "district"
      },
      {
        id: `court_${workspaceId}_2`,
        workspaceId: workspaceId,
        name: "Austin Municipal Court",
        address: "700 E 8th St, Austin, TX 78701",
        phone: "(512) 974-4800",
        jurisdiction: "City of Austin",
        type: "municipal"
      }
    ];

    // Add to existing data
    const updatedClients = [...clients, ...sampleClients];
    const updatedServers = [...servers, ...sampleServers];
    const updatedJobs = [...jobs, ...sampleJobs];
    const updatedCourts = [...courts, ...sampleCourts];

    // Write updated data
    await Promise.all([
      writeJsonFile(CLIENTS_FILE, updatedClients),
      writeJsonFile(SERVERS_FILE, updatedServers),
      writeJsonFile(JOBS_FILE, updatedJobs),
      writeJsonFile(COURTS_FILE, updatedCourts)
    ]);

    console.log(`Workspace ${workspaceId} initialized with sample data`);

    res.json({
      success: true,
      message: 'Workspace initialized successfully',
      stats: {
        clients: sampleClients.length,
        servers: sampleServers.length,
        jobs: sampleJobs.length,
        courts: sampleCourts.length
      }
    });

  } catch (error) {
    console.error('Failed to initialize workspace:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize workspace'
    });
  }
};
