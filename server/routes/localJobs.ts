import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), 'data');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
};

// Helper function to read jobs from file
const readJobs = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(JOBS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet, return empty array
    return [];
  }
};

// Helper function to write jobs to file
const writeJobs = async (jobs: any[]) => {
  try {
    await ensureDataDir();
    await fs.writeFile(JOBS_FILE, JSON.stringify(jobs, null, 2));
  } catch (error) {
    console.error('Failed to write jobs file:', error);
    throw error;
  }
};

// Get all jobs
export const getLocalJobs: RequestHandler = async (req, res) => {
  try {
    const jobs = await readJobs();
    const { clientEmail } = req.query;
    
    let filteredJobs = jobs;
    
    // Filter by client email if provided (for client users)
    if (clientEmail) {
      filteredJobs = jobs.filter((job: any) => 
        job.client.email && 
        job.client.email.toLowerCase() === (clientEmail as string).toLowerCase()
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
      error: 'Failed to get jobs'
    });
  }
};

// Create new job
export const createLocalJob: RequestHandler = async (req, res) => {
  try {
    const jobData = req.body;
    
    // Validate required fields
    if (!jobData.recipient?.name || !jobData.recipient?.address) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: recipient name and address are required'
      });
    }

    const jobs = await readJobs();
    
    // Create new job with generated ID and defaults
    const newJob = {
      id: jobData.id || `job_${Date.now()}`,
      clientJobNumber: jobData.clientJobNumber || `JOB-${Date.now()}`,
      status: jobData.status || 'pending',
      priority: jobData.priority || 'routine',
      serviceType: jobData.serviceType || 'Service',
      recipient: {
        name: jobData.recipient.name,
        address: jobData.recipient.address,
        phone: jobData.recipient.phone || '',
        email: jobData.recipient.email || ''
      },
      client: {
        id: jobData.client?.id || 'unknown',
        name: jobData.client?.name || 'Unknown Client',
        contactName: jobData.client?.contactName || 'Unknown Contact'
      },
      server: jobData.server || null,
      documents: jobData.documents || [],
      attempts: jobData.attempts || [],
      invoices: jobData.invoices || [],
      courtCase: jobData.courtCase || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      dueDate: jobData.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      instructions: jobData.instructions || '',
      amount: jobData.amount || 0,
      attemptCount: jobData.attemptCount || 0,
      isArchived: jobData.isArchived || false
    };

    jobs.push(newJob);
    await writeJobs(jobs);

    res.json({
      success: true,
      job: newJob,
      message: 'Job created successfully'
    });

  } catch (error) {
    console.error('Failed to create job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create job'
    });
  }
};

// Update job
export const updateLocalJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    const updates = req.body;
    
    const jobs = await readJobs();
    const jobIndex = jobs.findIndex((job: any) => job.id === jobId);
    
    if (jobIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    // Update job while preserving ID and createdAt
    const updatedJob = {
      ...jobs[jobIndex],
      ...updates,
      id: jobs[jobIndex].id, // Preserve original ID
      createdAt: jobs[jobIndex].createdAt, // Preserve creation date
      updatedAt: new Date().toISOString()
    };

    jobs[jobIndex] = updatedJob;
    await writeJobs(jobs);

    res.json({
      success: true,
      job: updatedJob,
      message: 'Job updated successfully'
    });

  } catch (error) {
    console.error('Failed to update job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update job'
    });
  }
};

// Delete job
export const deleteLocalJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const jobs = await readJobs();
    const jobIndex = jobs.findIndex((job: any) => job.id === jobId);
    
    if (jobIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    const deletedJob = jobs[jobIndex];
    jobs.splice(jobIndex, 1);
    await writeJobs(jobs);

    res.json({
      success: true,
      message: 'Job deleted successfully',
      job: deletedJob
    });

  } catch (error) {
    console.error('Failed to delete job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete job'
    });
  }
};

// Get single job
export const getLocalJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const jobs = await readJobs();
    const job = jobs.find((job: any) => job.id === jobId);
    
    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    res.json({
      success: true,
      job
    });

  } catch (error) {
    console.error('Failed to get job:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get job'
    });
  }
};
