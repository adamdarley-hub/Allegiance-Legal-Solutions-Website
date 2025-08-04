// Universal Audit Metadata Types for SOC 2 Compliance
// These interfaces should be implemented by ALL entities across the platform

export interface AuditUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuditMetadata {
  // Creation audit
  createdBy: AuditUser;
  createdAt: string; // ISO 8601 timestamp
  
  // Modification audit  
  updatedBy: AuditUser;
  updatedAt: string; // ISO 8601 timestamp
  
  // Soft deletion audit (optional)
  deletedBy?: AuditUser;
  deletedAt?: string; // ISO 8601 timestamp
  isDeleted?: boolean;
  
  // Additional audit context
  version?: number; // For optimistic locking
  auditTrailId?: string; // Link to detailed audit trail
}

// Base interface that all entities should extend
export interface AuditableEntity {
  id: string;
  audit: AuditMetadata;
}

// Specific entity interfaces with audit metadata
export interface AuditableClient extends AuditableEntity {
  workspaceId: string;
  name: string;
  contactName: string;
  email: string;
  phone?: string;
  address?: string;
  status: 'active' | 'inactive' | 'suspended';
  billingAddress?: string;
  paymentMethods?: any[];
  // ... other client fields
}

export interface AuditableJob extends AuditableEntity {
  workspaceId?: string;
  clientId: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'assigned' | 'served' | 'completed' | 'not_served';
  priority: 'rush' | 'routine';
  dueDate?: string;
  assignedServerId?: string;
  serviceDetails?: any;
  // ... other job fields
}

export interface AuditableInvoice extends AuditableEntity {
  workspaceId?: string;
  clientId: string;
  jobId?: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  dueDate?: string;
  paidDate?: string;
  items: any[];
  // ... other invoice fields
}

export interface AuditableDocument extends AuditableEntity {
  workspaceId?: string;
  jobId?: string;
  name: string;
  title?: string;
  type: string;
  size?: number;
  mimeType?: string;
  downloadUrl?: string;
  pageCount?: number;
  // ... other document fields
}

export interface AuditableCourt extends AuditableEntity {
  workspaceId?: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  type: string;
  jurisdiction?: string;
  // ... other court fields
}

export interface AuditableUser extends AuditableEntity {
  email: string;
  name: string;
  role: string;
  workspaceId?: string;
  status: 'active' | 'inactive' | 'suspended';
  isVerified: boolean;
  permissions: string[];
  lastLoginAt?: string;
  // ... other user fields
}

export interface AuditableServer extends AuditableEntity {
  workspaceId?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  serviceAreas: string[];
  status: 'active' | 'inactive';
  rating?: number;
  // ... other server fields
}

export interface AuditablePayment extends AuditableEntity {
  workspaceId?: string;
  invoiceId: string;
  amount: number;
  currency: string;
  method: 'card' | 'bank_transfer' | 'check' | 'cash';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  transactionId?: string;
  processedAt?: string;
  // ... other payment fields
}

export interface AuditableAttempt extends AuditableEntity {
  workspaceId?: string;
  jobId: string;
  serverId: string;
  attemptDate: string;
  outcome: 'served' | 'not_served' | 'refused' | 'no_answer';
  notes?: string;
  location?: string;
  witnessName?: string;
  // ... other attempt fields
}

export interface AuditableAffidavit extends AuditableEntity {
  workspaceId?: string;
  jobId: string;
  attemptId?: string;
  serverId: string;
  affidavitDate: string;
  serviceDate: string;
  serviceType: string;
  recipientName: string;
  serviceLocation: string;
  notarized: boolean;
  documentUrl?: string;
  // ... other affidavit fields
}

// Utility types for audit operations
export interface AuditOperation {
  action: 'create' | 'update' | 'delete' | 'restore';
  entityType: string;
  entityId: string;
  userId: string;
  timestamp: string;
  changes?: Record<string, { from: any; to: any }>;
  metadata?: Record<string, any>;
}

export interface AuditTrail {
  entityType: string;
  entityId: string;
  operations: AuditOperation[];
  totalOperations: number;
  firstOperation: string;
  lastOperation: string;
}

// Helper types for UI components
export interface AuditDisplayProps {
  audit: AuditMetadata;
  entityType: string;
  entityId: string;
  showFullTrail?: boolean;
  adminView?: boolean;
}

export interface AuditSummary {
  createdBy: string;
  createdAt: string;
  lastUpdatedBy: string;
  lastUpdatedAt: string;
  isDeleted: boolean;
  deletedBy?: string;
  deletedAt?: string;
  totalModifications: number;
}

// Constants for audit metadata
export const AUDIT_ACTIONS = {
  CREATE: 'create',
  UPDATE: 'update', 
  DELETE: 'delete',
  RESTORE: 'restore',
  VIEW: 'view',
  EXPORT: 'export'
} as const;

export const ENTITY_TYPES = {
  CLIENT: 'client',
  JOB: 'job',
  INVOICE: 'invoice',
  DOCUMENT: 'document',
  COURT: 'court',
  USER: 'user',
  SERVER: 'server',
  PAYMENT: 'payment',
  ATTEMPT: 'attempt',
  AFFIDAVIT: 'affidavit'
} as const;

export type AuditAction = typeof AUDIT_ACTIONS[keyof typeof AUDIT_ACTIONS];
export type EntityType = typeof ENTITY_TYPES[keyof typeof ENTITY_TYPES];
