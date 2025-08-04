import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";
import { auditDataAccess, auditDataModification, auditSecurityEvent } from "../lib/auditLogger";
import { clientAuditManager, extractUserFromRequest } from "../lib/auditMiddleware";

// Data storage path
const DATA_DIR = path.join(process.cwd(), 'data');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read clients from file
const readClients = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(CLIENTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Helper function to write clients to file
const writeClients = async (clients: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(CLIENTS_FILE, JSON.stringify(clients, null, 2));
  } catch (error) {
    console.error('Failed to write clients file:', error);
    throw error;
  }
};

// Get all clients (filtered by workspace if applicable)
export const getLocalClients: RequestHandler = async (req, res) => {
  try {
    // Audit data access
    await auditDataAccess(req, '/api/clients', 'list', {
      workspaceId: req.query.workspaceId,
      filterApplied: !!req.query.workspaceId
    });

    const { workspaceId } = req.query;
    let clients = await readClients();

    // Filter by workspace if specified
    if (workspaceId && workspaceId !== 'null') {
      clients = clients.filter((client: any) => client.workspaceId === workspaceId);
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
      error: 'Failed to get clients'
    });
  }
};

// Create new client
export const createLocalClient: RequestHandler = async (req, res) => {
  try {
    const clientData = req.body;
    const user = extractUserFromRequest(req);
    console.log('Client creation request data:', JSON.stringify(clientData, null, 2));

    // Audit client creation attempt
    await auditDataModification(req, '/api/clients', 'create', {
      clientName: clientData.name,
      clientEmail: clientData.email,
      workspaceId: clientData.workspaceId
    });

    // Validate required fields
    const missingFields = [];
    if (!clientData.name || !clientData.name.trim()) {
      missingFields.push('name');
    }
    if (!clientData.email || !clientData.email.trim()) {
      missingFields.push('email');
    }
    if (!clientData.contactName || !clientData.contactName.trim()) {
      missingFields.push('contactName');
    }

    if (missingFields.length > 0) {
      console.error('Client creation validation failed. Missing fields:', missingFields);
      console.error('Received data:', {
        name: clientData.name,
        email: clientData.email,
        contactName: clientData.contactName
      });
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')} are required`
      });
    }

    const clients = await readClients();
    
    // Check if email already exists
    const existingClient = clients.find((client: any) => 
      client.email.toLowerCase() === clientData.email.toLowerCase()
    );
    
    if (existingClient) {
      return res.status(400).json({
        success: false,
        error: 'A client with this email already exists'
      });
    }

    // Create new client with audit metadata
    const newClientData = {
      id: clientData.id || `client_${Date.now()}`,
      workspaceId: clientData.workspaceId || null,
      name: clientData.name,
      contactName: clientData.contactName,
      email: clientData.email.toLowerCase(),
      phone: clientData.phone || '',
      address: clientData.address || '',
      status: clientData.status || 'active',
      billingAddress: clientData.billingAddress || clientData.address || '',
      paymentMethods: clientData.paymentMethods || [],
      // Store additional form data
      firstName: clientData.firstName || '',
      lastName: clientData.lastName || '',
      companyPhone: clientData.companyPhone || '',
      companyAddress: clientData.companyAddress || '',
      companyCity: clientData.companyCity || '',
      companyState: clientData.companyState || '',
      companyZip: clientData.companyZip || ''
    };

    const auditedClient = await clientAuditManager.create(newClientData, user);

    clients.push(auditedClient);
    await writeClients(clients);

    // Audit successful client creation
    await auditDataModification(req, '/api/clients', 'create_success', {
      clientId: auditedClient.id,
      clientName: auditedClient.name,
      clientEmail: auditedClient.email
    });

    res.json({
      success: true,
      client: auditedClient,
      message: 'Client created successfully'
    });

  } catch (error) {
    console.error('Failed to create client:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create client'
    });
  }
};

// Update client
export const updateLocalClient: RequestHandler = async (req, res) => {
  try {
    const { clientId } = req.params;
    const updates = req.body;
    
    const clients = await readClients();
    const clientIndex = clients.findIndex((client: any) => client.id === clientId);
    
    if (clientIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Client not found'
      });
    }

    // Update client while preserving ID and createdAt
    const updatedClient = {
      ...clients[clientIndex],
      ...updates,
      id: clients[clientIndex].id, // Preserve original ID
      createdAt: clients[clientIndex].createdAt, // Preserve creation date
      updatedAt: new Date().toISOString()
    };

    clients[clientIndex] = updatedClient;
    await writeClients(clients);

    res.json({
      success: true,
      client: updatedClient,
      message: 'Client updated successfully'
    });

  } catch (error) {
    console.error('Failed to update client:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update client'
    });
  }
};

// Delete client
export const deleteLocalClient: RequestHandler = async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const clients = await readClients();
    const clientIndex = clients.findIndex((client: any) => client.id === clientId);
    
    if (clientIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Client not found'
      });
    }

    const deletedClient = clients[clientIndex];
    clients.splice(clientIndex, 1);
    await writeClients(clients);

    res.json({
      success: true,
      message: 'Client deleted successfully',
      client: deletedClient
    });

  } catch (error) {
    console.error('Failed to delete client:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete client'
    });
  }
};

// Get single client
export const getLocalClient: RequestHandler = async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const clients = await readClients();
    const client = clients.find((client: any) => client.id === clientId);
    
    if (!client) {
      return res.status(404).json({
        success: false,
        error: 'Client not found'
      });
    }

    res.json({
      success: true,
      client
    });

  } catch (error) {
    console.error('Failed to get client:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get client'
    });
  }
};
