import { RequestHandler } from "express";
import { promises as fs } from "fs";
import path from "path";
import {
  jobAuditManager,
  extractUserFromRequest,
  applyAuditToEntity,
} from "../lib/auditMiddleware";
import { ENTITY_TYPES } from "../../shared/types/audit";

// Data storage paths
const DATA_DIR = path.join(process.cwd(), "data");
const JOBS_FILE = path.join(DATA_DIR, "jobs.json");

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error("Failed to create data directory:", error);
  }
};

// Helper function to read jobs from file
const readJobs = async () => {
  try {
    await ensureDataDir();
    const data = await fs.readFile(JOBS_FILE, "utf-8");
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
    console.error("Failed to write jobs file:", error);
    throw error;
  }
};

// Get all jobs
export const getLocalJobs: RequestHandler = async (req, res) => {
  try {
    const jobs = await readJobs();
    const { clientEmail, workspaceId } = req.query;

    let filteredJobs = jobs;

    // Filter by workspaceId first (only return jobs that belong to this workspace)
    if (workspaceId) {
      filteredJobs = jobs.filter((job: any) => job.workspaceId === workspaceId);
    }

    // Filter by client email if provided (for client users)
    if (clientEmail) {
      filteredJobs = filteredJobs.filter(
        (job: any) =>
          job.client &&
          job.client.email &&
          job.client.email.toLowerCase() ===
            (clientEmail as string).toLowerCase(),
      );
    }

    res.json({
      success: true,
      jobs: filteredJobs,
      total: filteredJobs.length,
      source: "local",
    });
  } catch (error) {
    console.error("Failed to get local jobs:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get jobs",
    });
  }
};

// Create new job
export const createLocalJob: RequestHandler = async (req, res) => {
  try {
    const jobData = req.body;
    const user = extractUserFromRequest(req);

    // Debug logging
    console.log("Job creation request body:", JSON.stringify(jobData, null, 2));
    console.log("Recipient data:", jobData.recipient);

    // Validate required fields - support both simple and complex job data
    const recipientName = jobData.recipient?.name || jobData.partyToServe;
    const recipientAddress = jobData.recipient?.address || jobData.address;

    console.log("Validation check:", {
      recipientName,
      recipientAddress,
      hasRecipientName: !!recipientName,
      hasRecipientAddress: !!recipientAddress,
    });

    if (!recipientName || !recipientAddress) {
      console.log("Validation failed - missing required fields");
      return res.status(400).json({
        success: false,
        error:
          "Missing required fields: recipient name and address are required",
      });
    }

    const jobs = await readJobs();

    // Extract workspaceId from request (query param or body)
    const workspaceId = req.query.workspaceId || jobData.workspaceId || localStorage?.getItem?.('workspaceId');

    // Create new job with generated ID and defaults
    // Support both admin form data and simple client form data
    const newJob = {
      id: jobData.id || `job_${Date.now()}`,
      clientJobNumber:
        jobData.clientJobNumber || jobData.clientJobNo || `JOB-${Date.now()}`,
      status: jobData.status || "pending",
      priority: jobData.priority || "routine",
      serviceType: jobData.serviceType || jobData.type || "Service",
      workspaceId: workspaceId,kspaceId,workspaceId,paceId,kspaceId,
      recipient: {
        name: recipientName,
        address: recipientAddress,
        phone: jobData.recipient?.phone || jobData.recipient?.phoneNumber || "",
        email:
          jobData.recipient?.email || jobData.recipient?.emailAddress || "",
        description:
          jobData.recipient?.description ||
          jobData.recipient?.otherDetails ||
          "",
      },
      client: {
        id: jobData.clientId || jobData.client?.id || "unknown",
        name: jobData.client?.name || jobData.companyName || "Unknown Client",
        email: jobData.client?.email || jobData.email || "",
        contactName:
          jobData.client?.contactName ||
          (jobData.firstName && jobData.lastName
            ? `${jobData.firstName} ${jobData.lastName}`
            : "Unknown Contact"),
      },
      server: jobData.server
        ? {
            id: jobData.serverId || jobData.server.id || null,
            name: jobData.server.name || null,
          }
        : null,
      documents: jobData.documents || [],
      attempts: jobData.attempts || [],
      invoices: jobData.invoices || [],
      courtCase: {
        caseNumber: jobData.caseNumber || jobData.courtCase?.caseNumber || "",
        plaintiff: jobData.plaintiff || jobData.courtCase?.plaintiff || "",
        defendant: jobData.defendant || jobData.courtCase?.defendant || "",
        dateFiled: jobData.courtCase?.dateFiled || "",
        courtDate: jobData.courtCase?.courtDate || "",
      },
      courtLocation: {
        courtName: jobData.courtLocation?.courtName || "",
        address: jobData.courtLocation?.address || "",
        cityStateZip: jobData.courtLocation?.cityStateZip || "",
        county: jobData.courtLocation?.county || "",
      },
      serviceAddresses: jobData.serviceAddresses || [
        {
          locationLabel: "",
          address: recipientAddress,
          cityStateZip: "",
          county: "",
          isPrimary: true,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      dueDate:
        jobData.dueDate ||
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      instructions: jobData.instructions || jobData.serviceInstructions || "",
      amount: jobData.amount || 95.0,
      attemptCount: jobData.attemptCount || 0,
      isArchived: jobData.isArchived || false,
    };

    // Apply audit metadata to the job
    const auditedJob = await jobAuditManager.create(newJob, user);

    jobs.push(auditedJob);
    await writeJobs(jobs);

    res.json({
      success: true,
      job: auditedJob,
      message: "Job created successfully",
    });
  } catch (error) {
    console.error("Failed to create job:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create job",
    });
  }
};

// Update job
export const updateLocalJob: RequestHandler = async (req, res) => {
  try {
    const { jobId } = req.params;
    const updates = req.body;
    const user = extractUserFromRequest(req);

    const jobs = await readJobs();
    const jobIndex = jobs.findIndex((job: any) => job.id === jobId);

    if (jobIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Job not found",
      });
    }

    // Update job with audit metadata
    const existingJob = jobs[jobIndex];
    const updatedJob = await jobAuditManager.update(existingJob, updates, user);

    jobs[jobIndex] = updatedJob;
    await writeJobs(jobs);

    res.json({
      success: true,
      job: updatedJob,
      message: "Job updated successfully",
    });
  } catch (error) {
    console.error("Failed to update job:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update job",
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
        error: "Job not found",
      });
    }

    const deletedJob = jobs[jobIndex];
    jobs.splice(jobIndex, 1);
    await writeJobs(jobs);

    res.json({
      success: true,
      message: "Job deleted successfully",
      job: deletedJob,
    });
  } catch (error) {
    console.error("Failed to delete job:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete job",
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
        error: "Job not found",
      });
    }

    res.json({
      success: true,
      job,
    });
  } catch (error) {
    console.error("Failed to get job:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get job",
    });
  }
};
