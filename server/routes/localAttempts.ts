import { Request, Response } from "express";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const ATTEMPTS_FILE = path.join(DATA_DIR, "attempts.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty attempts file if it doesn't exist
if (!fs.existsSync(ATTEMPTS_FILE)) {
  fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify([], null, 2));
}

interface AttemptAttachment {
  id: string;
  type: "photo" | "document" | "audio" | "video";
  name: string;
  url: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  uploadedBy: string;
}

interface AttemptAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  coordinates?: {
    lat: number;
    lng: number;
    accuracy?: number;
  };
  addressType: "primary" | "secondary" | "work" | "alternate" | "unknown";
}

interface ServiceAttempt {
  id: string;
  jobId: string;
  recipientId: string;
  workspaceId: string;

  // Attempt Details
  attemptNumber: number; // Sequence number for this job
  attemptDate: string; // ISO datetime
  serverIds: string[]; // Multiple servers can be involved

  // Service Information
  serviceMethod:
    | "personal"
    | "substitute"
    | "posted"
    | "certified_mail"
    | "publication"
    | "other";
  serviceAddress: AttemptAddress;
  serviceLocation: string; // Description of exact location

  // Outcome
  status:
    | "successful"
    | "unsuccessful"
    | "partial"
    | "refused"
    | "no_answer"
    | "unable_to_locate"
    | "pending";
  outcome: string; // Detailed outcome description
  servedTo?: string; // Person who received service (if different from recipient)
  servedToRelationship?: string; // Relationship to recipient

  // Details and Evidence
  notes: string;
  circumstances: string; // Detailed circumstances of service
  witnessName?: string;
  witnessContact?: string;

  // Technical Data
  gpsCoordinates?: {
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: string;
  };
  deviceInfo?: {
    deviceId: string;
    appVersion: string;
    platform: string;
  };

  // Attachments
  attachments: AttemptAttachment[];
  photos: AttemptAttachment[]; // Subset of attachments that are photos

  // Legal and Compliance
  affidavitRequired: boolean;
  affidavitGenerated?: boolean;
  affidavitId?: string;
  notarized?: boolean;
  notaryInfo?: {
    notaryName: string;
    notaryCommission: string;
    notaryExpiration: string;
    notaryDate: string;
  };

  // Billing and Time Tracking
  timeSpent: number; // Minutes
  mileage?: number;
  expenses?: number;
  billable: boolean;

  // Follow-up
  followUpRequired: boolean;
  followUpDate?: string;
  followUpNotes?: string;
  nextAttemptScheduled?: string;

  // Audit Fields
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  submittedAt?: string; // When attempt was finalized
  approvedAt?: string; // When attempt was approved by supervisor
  approvedBy?: string;

  // Metadata
  isActive: boolean;
  isFinal: boolean; // Cannot be edited once final
  priority: "low" | "normal" | "high" | "urgent";
  tags: string[];
}

// Get all attempts for a workspace
export const getLocalAttempts = (req: Request, res: Response) => {
  try {
    const {
      workspaceId,
      jobId,
      recipientId,
      serverId,
      status,
      isActive,
      limit = 50,
    } = req.query;

    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    let filteredAttempts = attempts;

    // Filter by workspace
    if (workspaceId) {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.workspaceId === workspaceId,
      );
    }

    // Filter by job
    if (jobId) {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.jobId === jobId,
      );
    }

    // Filter by recipient
    if (recipientId) {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.recipientId === recipientId,
      );
    }

    // Filter by server
    if (serverId) {
      filteredAttempts = filteredAttempts.filter((a: ServiceAttempt) =>
        a.serverIds.includes(serverId.toString()),
      );
    }

    // Filter by status
    if (status && status !== "all") {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.status === status,
      );
    }

    // Filter by active status (default to active only)
    if (isActive !== "false") {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.isActive,
      );
    }

    // Sort by attempt date (newest first)
    filteredAttempts.sort(
      (a: ServiceAttempt, b: ServiceAttempt) =>
        new Date(b.attemptDate).getTime() - new Date(a.attemptDate).getTime(),
    );

    // Limit results
    const limitedResults = filteredAttempts.slice(0, Number(limit));

    res.json({
      success: true,
      attempts: limitedResults,
      total: filteredAttempts.length,
    });
  } catch (error) {
    console.error("Error reading attempts:", error);
    res.status(500).json({ success: false, error: "Failed to load attempts" });
  }
};

// Get single attempt
export const getLocalAttempt = (req: Request, res: Response) => {
  try {
    const { attemptId } = req.params;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const attempt = attempts.find((a: ServiceAttempt) => a.id === attemptId);

    if (!attempt) {
      return res
        .status(404)
        .json({ success: false, error: "Attempt not found" });
    }

    res.json({ success: true, attempt });
  } catch (error) {
    console.error("Error reading attempt:", error);
    res.status(500).json({ success: false, error: "Failed to load attempt" });
  }
};

// Create new attempt
export const createLocalAttempt = (req: Request, res: Response) => {
  try {
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    // Calculate attempt number for this job
    const jobAttempts = attempts.filter(
      (a: ServiceAttempt) => a.jobId === req.body.jobId && a.isActive,
    );
    const attemptNumber = jobAttempts.length + 1;

    const newAttempt: ServiceAttempt = {
      id: `attempt_${Date.now()}`,
      workspaceId:
        req.body.workspaceId || localStorage.getItem("workspaceId") || "",
      attemptNumber,
      ...req.body,
      attachments: [],
      photos: [],
      timeSpent: req.body.timeSpent || 0,
      billable: req.body.billable !== false, // Default to true
      followUpRequired: req.body.followUpRequired || false,
      affidavitRequired: req.body.affidavitRequired !== false, // Default to true
      isActive: true,
      isFinal: false,
      priority: req.body.priority || "normal",
      tags: req.body.tags || [],
      createdAt: new Date().toISOString(),
      createdBy: req.body.createdBy || "",
      updatedAt: new Date().toISOString(),
      updatedBy: req.body.createdBy || "",
    };

    attempts.push(newAttempt);
    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(attempts, null, 2));

    res.json({ success: true, attempt: newAttempt });
  } catch (error) {
    console.error("Error creating attempt:", error);
    res.status(500).json({ success: false, error: "Failed to create attempt" });
  }
};

// Update attempt
export const updateLocalAttempt = (req: Request, res: Response) => {
  try {
    const { attemptId } = req.params;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const index = attempts.findIndex((a: ServiceAttempt) => a.id === attemptId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Attempt not found" });
    }

    // Check if attempt is final (cannot be edited)
    if (attempts[index].isFinal) {
      return res.status(400).json({
        success: false,
        error: "Cannot edit finalized attempt",
      });
    }

    // Update attempt
    attempts[index] = {
      ...attempts[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
      id: attemptId, // Ensure ID doesn't change
    };

    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(attempts, null, 2));

    res.json({ success: true, attempt: attempts[index] });
  } catch (error) {
    console.error("Error updating attempt:", error);
    res.status(500).json({ success: false, error: "Failed to update attempt" });
  }
};

// Delete attempt (soft delete)
export const deleteLocalAttempt = (req: Request, res: Response) => {
  try {
    const { attemptId } = req.params;
    const { hard = false } = req.query;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const index = attempts.findIndex((a: ServiceAttempt) => a.id === attemptId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Attempt not found" });
    }

    if (hard === "true") {
      // Hard delete - remove from array
      attempts.splice(index, 1);
    } else {
      // Soft delete - mark as inactive
      attempts[index].isActive = false;
      attempts[index].updatedAt = new Date().toISOString();
    }

    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(attempts, null, 2));

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting attempt:", error);
    res.status(500).json({ success: false, error: "Failed to delete attempt" });
  }
};

// Add attachment to attempt
export const addAttemptAttachment = (req: Request, res: Response) => {
  try {
    const { attemptId } = req.params;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const index = attempts.findIndex((a: ServiceAttempt) => a.id === attemptId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Attempt not found" });
    }

    const newAttachment: AttemptAttachment = {
      id: `att_${Date.now()}`,
      ...req.body,
      uploadedAt: new Date().toISOString(),
    };

    attempts[index].attachments.push(newAttachment);

    // If it's a photo, also add to photos array
    if (newAttachment.type === "photo") {
      attempts[index].photos.push(newAttachment);
    }

    attempts[index].updatedAt = new Date().toISOString();

    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(attempts, null, 2));

    res.json({ success: true, attachment: newAttachment });
  } catch (error) {
    console.error("Error adding attachment:", error);
    res.status(500).json({ success: false, error: "Failed to add attachment" });
  }
};

// Finalize attempt (make it immutable)
export const finalizeAttempt = (req: Request, res: Response) => {
  try {
    const { attemptId } = req.params;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const index = attempts.findIndex((a: ServiceAttempt) => a.id === attemptId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Attempt not found" });
    }

    attempts[index].isFinal = true;
    attempts[index].submittedAt = new Date().toISOString();
    attempts[index].updatedAt = new Date().toISOString();

    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(attempts, null, 2));

    res.json({ success: true, attempt: attempts[index] });
  } catch (error) {
    console.error("Error finalizing attempt:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to finalize attempt" });
  }
};

// Approve attempt
export const approveAttempt = (req: Request, res: Response) => {
  try {
    const { attemptId } = req.params;
    const { approvedBy } = req.body;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const index = attempts.findIndex((a: ServiceAttempt) => a.id === attemptId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Attempt not found" });
    }

    attempts[index].approvedAt = new Date().toISOString();
    attempts[index].approvedBy = approvedBy;
    attempts[index].updatedAt = new Date().toISOString();

    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(attempts, null, 2));

    res.json({ success: true, attempt: attempts[index] });
  } catch (error) {
    console.error("Error approving attempt:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to approve attempt" });
  }
};

// Get attempt statistics
export const getAttemptStats = (req: Request, res: Response) => {
  try {
    const { workspaceId, jobId, serverId, dateFrom, dateTo } = req.query;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    let filteredAttempts = attempts.filter((a: ServiceAttempt) => a.isActive);

    // Apply filters
    if (workspaceId) {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.workspaceId === workspaceId,
      );
    }

    if (jobId) {
      filteredAttempts = filteredAttempts.filter(
        (a: ServiceAttempt) => a.jobId === jobId,
      );
    }

    if (serverId) {
      filteredAttempts = filteredAttempts.filter((a: ServiceAttempt) =>
        a.serverIds.includes(serverId.toString()),
      );
    }

    if (dateFrom && dateTo) {
      filteredAttempts = filteredAttempts.filter((a: ServiceAttempt) => {
        const attemptDate = new Date(a.attemptDate);
        return (
          attemptDate >= new Date(dateFrom.toString()) &&
          attemptDate <= new Date(dateTo.toString())
        );
      });
    }

    // Calculate statistics
    const stats = {
      total: filteredAttempts.length,
      successful: filteredAttempts.filter((a) => a.status === "successful")
        .length,
      unsuccessful: filteredAttempts.filter((a) => a.status === "unsuccessful")
        .length,
      pending: filteredAttempts.filter((a) => a.status === "pending").length,
      averageTime:
        filteredAttempts.reduce((sum, a) => sum + a.timeSpent, 0) /
          filteredAttempts.length || 0,
      totalMileage: filteredAttempts.reduce(
        (sum, a) => sum + (a.mileage || 0),
        0,
      ),
      totalExpenses: filteredAttempts.reduce(
        (sum, a) => sum + (a.expenses || 0),
        0,
      ),
      byStatus: {} as Record<string, number>,
      byServiceMethod: {} as Record<string, number>,
    };

    // Group by status
    filteredAttempts.forEach((attempt) => {
      stats.byStatus[attempt.status] =
        (stats.byStatus[attempt.status] || 0) + 1;
      stats.byServiceMethod[attempt.serviceMethod] =
        (stats.byServiceMethod[attempt.serviceMethod] || 0) + 1;
    });

    res.json({ success: true, stats });
  } catch (error) {
    console.error("Error getting attempt stats:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to get attempt statistics" });
  }
};

// Get attempts for a specific job with recipients
export const getJobAttempts = (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const attempts = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, "utf8"));

    const jobAttempts = attempts
      .filter((a: ServiceAttempt) => a.jobId === jobId && a.isActive)
      .sort(
        (a: ServiceAttempt, b: ServiceAttempt) =>
          new Date(b.attemptDate).getTime() - new Date(a.attemptDate).getTime(),
      );

    // Group by recipient
    const attemptsByRecipient = jobAttempts.reduce(
      (acc, attempt) => {
        if (!acc[attempt.recipientId]) {
          acc[attempt.recipientId] = [];
        }
        acc[attempt.recipientId].push(attempt);
        return acc;
      },
      {} as Record<string, ServiceAttempt[]>,
    );

    res.json({
      success: true,
      attempts: jobAttempts,
      attemptsByRecipient,
      totalAttempts: jobAttempts.length,
    });
  } catch (error) {
    console.error("Error getting job attempts:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to get job attempts" });
  }
};
