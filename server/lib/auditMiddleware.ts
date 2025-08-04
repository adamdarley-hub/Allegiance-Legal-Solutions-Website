import { Request, Response, NextFunction } from 'express';
import { AuditMetadata, AuditUser, AuditOperation, AUDIT_ACTIONS, EntityType } from '../../shared/types/audit';

// Extract user information from request for audit purposes
export const extractUserFromRequest = (req: Request): AuditUser => {
  // In production, this would decode JWT tokens or session data
  const sessionId = req.headers['x-session-id'] as string;
  const authToken = req.headers['authorization']?.replace('Bearer ', '');
  
  // Try to get user info from headers or session
  const userId = sessionId || req.headers['x-user-id'] as string || 'system';
  const userName = req.headers['x-user-name'] as string || 'Unknown User';
  const userEmail = req.headers['x-user-email'] as string || 'unknown@system.local';
  const userRole = req.headers['x-user-role'] as string || 'client';
  
  return {
    id: userId,
    name: userName,
    email: userEmail,
    role: userRole
  };
};

// Create audit metadata for new entities
export const createAuditMetadata = (user: AuditUser): AuditMetadata => {
  const now = new Date().toISOString();
  
  return {
    createdBy: user,
    createdAt: now,
    updatedBy: user,
    updatedAt: now,
    version: 1,
    auditTrailId: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  };
};

// Update audit metadata for entity modifications
export const updateAuditMetadata = (existingAudit: AuditMetadata, user: AuditUser): AuditMetadata => {
  const now = new Date().toISOString();
  
  return {
    ...existingAudit,
    updatedBy: user,
    updatedAt: now,
    version: (existingAudit.version || 1) + 1
  };
};

// Mark entity as soft deleted
export const deleteAuditMetadata = (existingAudit: AuditMetadata, user: AuditUser): AuditMetadata => {
  const now = new Date().toISOString();
  
  return {
    ...existingAudit,
    updatedBy: user,
    updatedAt: now,
    deletedBy: user,
    deletedAt: now,
    isDeleted: true,
    version: (existingAudit.version || 1) + 1
  };
};

// Restore soft deleted entity
export const restoreAuditMetadata = (existingAudit: AuditMetadata, user: AuditUser): AuditMetadata => {
  const now = new Date().toISOString();
  
  return {
    ...existingAudit,
    updatedBy: user,
    updatedAt: now,
    deletedBy: undefined,
    deletedAt: undefined,
    isDeleted: false,
    version: (existingAudit.version || 1) + 1
  };
};

// Middleware to automatically add audit metadata to request body
export const auditCreateMiddleware = (entityType: EntityType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = extractUserFromRequest(req);
      const auditMetadata = createAuditMetadata(user);
      
      // Add audit metadata to request body
      req.body.audit = auditMetadata;
      
      // Store audit info for logging
      req.auditInfo = {
        action: AUDIT_ACTIONS.CREATE,
        entityType,
        user,
        timestamp: auditMetadata.createdAt
      };
      
      next();
    } catch (error) {
      console.error('Audit create middleware error:', error);
      next(error);
    }
  };
};

// Middleware to automatically update audit metadata for modifications
export const auditUpdateMiddleware = (entityType: EntityType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = extractUserFromRequest(req);
      
      // We'll need to get the existing entity from the database
      // For now, we'll add the user info to the request for the route handler to use
      req.auditUser = user;
      req.auditInfo = {
        action: AUDIT_ACTIONS.UPDATE,
        entityType,
        user,
        timestamp: new Date().toISOString()
      };
      
      next();
    } catch (error) {
      console.error('Audit update middleware error:', error);
      next(error);
    }
  };
};

// Middleware to handle soft deletion
export const auditDeleteMiddleware = (entityType: EntityType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = extractUserFromRequest(req);
      
      req.auditUser = user;
      req.auditInfo = {
        action: AUDIT_ACTIONS.DELETE,
        entityType,
        user,
        timestamp: new Date().toISOString()
      };
      
      next();
    } catch (error) {
      console.error('Audit delete middleware error:', error);
      next(error);
    }
  };
};

// Middleware to log data access for read operations
export const auditViewMiddleware = (entityType: EntityType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = extractUserFromRequest(req);
      
      req.auditInfo = {
        action: AUDIT_ACTIONS.VIEW,
        entityType,
        user,
        timestamp: new Date().toISOString()
      };
      
      next();
    } catch (error) {
      console.error('Audit view middleware error:', error);
      next(error);
    }
  };
};

// Helper function to apply audit metadata to any entity
export const applyAuditToEntity = (entity: any, action: 'create' | 'update' | 'delete' | 'restore', user: AuditUser): any => {
  switch (action) {
    case 'create':
      return {
        ...entity,
        audit: createAuditMetadata(user)
      };
      
    case 'update':
      return {
        ...entity,
        audit: updateAuditMetadata(entity.audit || {}, user)
      };
      
    case 'delete':
      return {
        ...entity,
        audit: deleteAuditMetadata(entity.audit || {}, user)
      };
      
    case 'restore':
      return {
        ...entity,
        audit: restoreAuditMetadata(entity.audit || {}, user)
      };
      
    default:
      return entity;
  }
};

// Utility function to compare entities and track changes
export const trackEntityChanges = (oldEntity: any, newEntity: any): Record<string, { from: any; to: any }> => {
  const changes: Record<string, { from: any; to: any }> = {};
  
  // Compare all fields (excluding audit metadata)
  const fieldsToCompare = Object.keys({ ...oldEntity, ...newEntity }).filter(key => key !== 'audit');
  
  fieldsToCompare.forEach(field => {
    const oldValue = oldEntity[field];
    const newValue = newEntity[field];
    
    // Deep comparison for objects, simple comparison for primitives
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes[field] = {
        from: oldValue,
        to: newValue
      };
    }
  });
  
  return changes;
};

// Store audit operation in audit trail
export const recordAuditOperation = async (operation: AuditOperation): Promise<void> => {
  try {
    // In production, this would store to a database or audit service
    console.log('Audit Operation:', operation);
    
    // For now, we'll use the existing audit logging system
    const { logAuditEvent } = await import('../routes/auditLogs');
    
    // Create a mock request for the audit system
    const mockReq = {
      body: {
        eventType: `entity_${operation.action}`,
        userId: operation.userId,
        userRole: 'user', // Would be extracted from operation.metadata
        timestamp: operation.timestamp,
        resource: `/${operation.entityType}/${operation.entityId}`,
        action: operation.action,
        details: {
          entityType: operation.entityType,
          entityId: operation.entityId,
          changes: operation.changes,
          metadata: operation.metadata
        }
      },
      headers: {},
      ip: 'localhost'
    };
    
    const mockRes = {
      status: () => ({ json: () => null }),
      json: () => null
    };
    
    await logAuditEvent(mockReq as any, mockRes as any);
    
  } catch (error) {
    console.error('Failed to record audit operation:', error);
  }
};

// Enhanced type definitions for Express request
declare global {
  namespace Express {
    interface Request {
      auditUser?: AuditUser;
      auditInfo?: {
        action: string;
        entityType: EntityType;
        user: AuditUser;
        timestamp: string;
      };
    }
  }
}

// Utility class for managing entity audit operations
export class EntityAuditManager {
  private entityType: EntityType;
  
  constructor(entityType: EntityType) {
    this.entityType = entityType;
  }
  
  // Create entity with audit metadata
  async create(entityData: any, user: AuditUser): Promise<any> {
    const auditedEntity = applyAuditToEntity(entityData, 'create', user);
    
    // Record the operation
    await recordAuditOperation({
      action: 'create',
      entityType: this.entityType,
      entityId: auditedEntity.id,
      userId: user.id,
      timestamp: auditedEntity.audit.createdAt,
      metadata: { userName: user.name, userEmail: user.email }
    });
    
    return auditedEntity;
  }
  
  // Update entity with audit metadata
  async update(existingEntity: any, updateData: any, user: AuditUser): Promise<any> {
    const changes = trackEntityChanges(existingEntity, { ...existingEntity, ...updateData });
    const auditedEntity = applyAuditToEntity({ ...existingEntity, ...updateData }, 'update', user);
    
    // Record the operation
    await recordAuditOperation({
      action: 'update',
      entityType: this.entityType,
      entityId: auditedEntity.id,
      userId: user.id,
      timestamp: auditedEntity.audit.updatedAt,
      changes,
      metadata: { userName: user.name, userEmail: user.email }
    });
    
    return auditedEntity;
  }
  
  // Soft delete entity
  async delete(existingEntity: any, user: AuditUser): Promise<any> {
    const auditedEntity = applyAuditToEntity(existingEntity, 'delete', user);
    
    // Record the operation
    await recordAuditOperation({
      action: 'delete',
      entityType: this.entityType,
      entityId: auditedEntity.id,
      userId: user.id,
      timestamp: auditedEntity.audit.deletedAt!,
      metadata: { userName: user.name, userEmail: user.email }
    });
    
    return auditedEntity;
  }
  
  // Restore soft deleted entity
  async restore(existingEntity: any, user: AuditUser): Promise<any> {
    const auditedEntity = applyAuditToEntity(existingEntity, 'restore', user);
    
    // Record the operation
    await recordAuditOperation({
      action: 'restore',
      entityType: this.entityType,
      entityId: auditedEntity.id,
      userId: user.id,
      timestamp: auditedEntity.audit.updatedAt,
      metadata: { userName: user.name, userEmail: user.email }
    });
    
    return auditedEntity;
  }
}

// Export convenience instances for common entities
export const clientAuditManager = new EntityAuditManager('client');
export const jobAuditManager = new EntityAuditManager('job');
export const invoiceAuditManager = new EntityAuditManager('invoice');
export const documentAuditManager = new EntityAuditManager('document');
export const courtAuditManager = new EntityAuditManager('court');
export const userAuditManager = new EntityAuditManager('user');
export const serverAuditManager = new EntityAuditManager('server');
export const paymentAuditManager = new EntityAuditManager('payment');
export const attemptAuditManager = new EntityAuditManager('attempt');
export const affidavitAuditManager = new EntityAuditManager('affidavit');
