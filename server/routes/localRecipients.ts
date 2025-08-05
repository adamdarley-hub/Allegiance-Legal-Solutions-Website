import { Request, Response } from "express";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const RECIPIENTS_FILE = path.join(DATA_DIR, "recipients.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize empty recipients file if it doesn't exist
if (!fs.existsSync(RECIPIENTS_FILE)) {
  fs.writeFileSync(RECIPIENTS_FILE, JSON.stringify([], null, 2));
}

interface RecipientAddress {
  id: string;
  type: "primary" | "secondary" | "work" | "alternate";
  label: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  country: string;
  isValidated: boolean;
  isPrimary: boolean;
  deliveryInstructions?: string;
  accessCodes?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface RecipientContact {
  id: string;
  type: "email" | "phone" | "fax";
  value: string;
  label: string;
  isPrimary: boolean;
  isVerified: boolean;
  createdAt: string;
}

interface Recipient {
  id: string;
  workspaceId: string;
  type: "individual" | "organization" | "entity" | "government";

  // Individual fields
  firstName?: string;
  lastName?: string;
  middleName?: string;
  suffix?: string;
  preferredName?: string;
  dateOfBirth?: string;
  socialSecurityNumber?: string;
  gender?: "male" | "female" | "other" | "prefer_not_to_say";

  // Organization fields
  organizationName?: string;
  organizationType?:
    | "corporation"
    | "llc"
    | "partnership"
    | "nonprofit"
    | "government"
    | "other";
  registeredAgent?: string;
  ein?: string;
  businessLicense?: string;

  // Common fields
  displayName: string;
  aliases: string[];
  description?: string;

  // Contact information
  contacts: RecipientContact[];
  addresses: RecipientAddress[];

  // Service preferences
  servicePreference:
    | "personal"
    | "substitute"
    | "posted"
    | "certified_mail"
    | "any";
  serviceRestrictions: string[];
  timeRestrictions: {
    preferredDays: string[];
    preferredTimes: string;
    avoidDays: string[];
    avoidTimes: string;
  };
  locationPreferences: {
    preferHome: boolean;
    preferWork: boolean;
    avoidPublic: boolean;
    specialInstructions: string;
  };

  // Legal and service metadata
  relationship:
    | "defendant"
    | "plaintiff"
    | "witness"
    | "registered_agent"
    | "guardian"
    | "other";
  relationshipDetails?: string;
  isMinor: boolean;
  requiresGuardian: boolean;
  guardianInfo?: {
    name: string;
    relationship: string;
    contact: string;
  };

  // Special handling
  requiresSpecialHandling: boolean;
  specialHandlingNotes?: string;
  isHighRisk: boolean;
  riskFactors: string[];
  securityConcerns?: string;

  // Historical data
  previousAttempts: number;
  lastServiceDate?: string;
  serviceSuccess: boolean;
  serviceHistory: Array<{
    jobId: string;
    date: string;
    outcome: string;
    notes: string;
  }>;

  // Tags and categorization
  tags: string[];
  category: string;
  priority: "low" | "normal" | "high" | "urgent";

  // Status and metadata
  isActive: boolean;
  isVerified: boolean;
  verificationDate?: string;
  verificationMethod?: string;

  // Audit fields
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  lastAccessedAt?: string;

  // Privacy and compliance
  consentToContact: boolean;
  consentDate?: string;
  privacyFlags: string[];
  doNotContact: boolean;
  doNotContactReason?: string;
}

// Get all recipients for a workspace
export const getLocalRecipients = (req: Request, res: Response) => {
  try {
    const { workspaceId, type, relationship, isActive, includeInactive } =
      req.query;

    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    let filteredRecipients = recipients;

    // Filter by workspace
    if (workspaceId) {
      filteredRecipients = filteredRecipients.filter(
        (r: Recipient) => r.workspaceId === workspaceId,
      );
    }

    // Filter by type
    if (type && type !== "all") {
      filteredRecipients = filteredRecipients.filter(
        (r: Recipient) => r.type === type,
      );
    }

    // Filter by relationship
    if (relationship && relationship !== "all") {
      filteredRecipients = filteredRecipients.filter(
        (r: Recipient) => r.relationship === relationship,
      );
    }

    // Filter by active status (default to active only)
    if (!includeInactive && isActive !== "false") {
      filteredRecipients = filteredRecipients.filter(
        (r: Recipient) => r.isActive,
      );
    }

    res.json({ success: true, recipients: filteredRecipients });
  } catch (error) {
    console.error("Error reading recipients:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to load recipients" });
  }
};

// Get single recipient
export const getLocalRecipient = (req: Request, res: Response) => {
  try {
    const { recipientId } = req.params;
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    const recipient = recipients.find((r: Recipient) => r.id === recipientId);

    if (!recipient) {
      return res
        .status(404)
        .json({ success: false, error: "Recipient not found" });
    }

    res.json({ success: true, recipient });
  } catch (error) {
    console.error("Error reading recipient:", error);
    res.status(500).json({ success: false, error: "Failed to load recipient" });
  }
};

// Create new recipient
export const createLocalRecipient = (req: Request, res: Response) => {
  try {
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    const newRecipient: Recipient = {
      id: `recipient_${Date.now()}`,
      workspaceId:
        req.body.workspaceId || localStorage.getItem("workspaceId") || "",
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      previousAttempts: 0,
      serviceSuccess: false,
      serviceHistory: [],
    };

    // Generate display name if not provided
    if (!newRecipient.displayName) {
      if (newRecipient.type === "individual") {
        const parts = [newRecipient.firstName, newRecipient.lastName].filter(
          Boolean,
        );
        newRecipient.displayName = parts.join(" ") || "Unnamed Individual";
      } else {
        newRecipient.displayName =
          newRecipient.organizationName || "Unnamed Organization";
      }
    }

    recipients.push(newRecipient);
    fs.writeFileSync(RECIPIENTS_FILE, JSON.stringify(recipients, null, 2));

    res.json({ success: true, recipient: newRecipient });
  } catch (error) {
    console.error("Error creating recipient:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to create recipient" });
  }
};

// Update recipient
export const updateLocalRecipient = (req: Request, res: Response) => {
  try {
    const { recipientId } = req.params;
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    const index = recipients.findIndex((r: Recipient) => r.id === recipientId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Recipient not found" });
    }

    // Update recipient
    recipients[index] = {
      ...recipients[index],
      ...req.body,
      updatedAt: new Date().toISOString(),
      id: recipientId, // Ensure ID doesn't change
    };

    // Update display name if needed
    const updated = recipients[index];
    if (updated.type === "individual") {
      const parts = [updated.firstName, updated.lastName].filter(Boolean);
      updated.displayName = parts.join(" ") || updated.displayName;
    } else {
      updated.displayName = updated.organizationName || updated.displayName;
    }

    fs.writeFileSync(RECIPIENTS_FILE, JSON.stringify(recipients, null, 2));

    res.json({ success: true, recipient: recipients[index] });
  } catch (error) {
    console.error("Error updating recipient:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to update recipient" });
  }
};

// Delete recipient
export const deleteLocalRecipient = (req: Request, res: Response) => {
  try {
    const { recipientId } = req.params;
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    const filteredRecipients = recipients.filter(
      (r: Recipient) => r.id !== recipientId,
    );

    if (filteredRecipients.length === recipients.length) {
      return res
        .status(404)
        .json({ success: false, error: "Recipient not found" });
    }

    fs.writeFileSync(
      RECIPIENTS_FILE,
      JSON.stringify(filteredRecipients, null, 2),
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting recipient:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to delete recipient" });
  }
};

// Add address to recipient
export const addRecipientAddress = (req: Request, res: Response) => {
  try {
    const { recipientId } = req.params;
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    const index = recipients.findIndex((r: Recipient) => r.id === recipientId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Recipient not found" });
    }

    const newAddress: RecipientAddress = {
      id: `addr_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    recipients[index].addresses.push(newAddress);
    recipients[index].updatedAt = new Date().toISOString();

    fs.writeFileSync(RECIPIENTS_FILE, JSON.stringify(recipients, null, 2));

    res.json({ success: true, address: newAddress });
  } catch (error) {
    console.error("Error adding address:", error);
    res.status(500).json({ success: false, error: "Failed to add address" });
  }
};

// Add contact to recipient
export const addRecipientContact = (req: Request, res: Response) => {
  try {
    const { recipientId } = req.params;
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    const index = recipients.findIndex((r: Recipient) => r.id === recipientId);

    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, error: "Recipient not found" });
    }

    const newContact: RecipientContact = {
      id: `contact_${Date.now()}`,
      ...req.body,
      createdAt: new Date().toISOString(),
    };

    recipients[index].contacts.push(newContact);
    recipients[index].updatedAt = new Date().toISOString();

    fs.writeFileSync(RECIPIENTS_FILE, JSON.stringify(recipients, null, 2));

    res.json({ success: true, contact: newContact });
  } catch (error) {
    console.error("Error adding contact:", error);
    res.status(500).json({ success: false, error: "Failed to add contact" });
  }
};

// Search recipients
export const searchLocalRecipients = (req: Request, res: Response) => {
  try {
    const { workspaceId, query, limit = 10 } = req.query;
    const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_FILE, "utf8"));

    let filteredRecipients = recipients;

    // Filter by workspace
    if (workspaceId) {
      filteredRecipients = filteredRecipients.filter(
        (r: Recipient) => r.workspaceId === workspaceId && r.isActive,
      );
    }

    // Search by query
    if (query) {
      const searchTerm = query.toString().toLowerCase();
      filteredRecipients = filteredRecipients.filter(
        (r: Recipient) =>
          r.displayName.toLowerCase().includes(searchTerm) ||
          r.firstName?.toLowerCase().includes(searchTerm) ||
          r.lastName?.toLowerCase().includes(searchTerm) ||
          r.organizationName?.toLowerCase().includes(searchTerm) ||
          r.aliases.some((alias) => alias.toLowerCase().includes(searchTerm)),
      );
    }

    // Limit results
    const limitedResults = filteredRecipients.slice(0, Number(limit));

    res.json({ success: true, recipients: limitedResults });
  } catch (error) {
    console.error("Error searching recipients:", error);
    res
      .status(500)
      .json({ success: false, error: "Failed to search recipients" });
  }
};
