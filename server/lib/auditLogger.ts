import { Request, Response } from 'express';
import { storeAuditLog } from '../routes/auditLogs';

interface AuditContext {
  eventType: string;
  userId?: string;
  userRole?: string;
  resource: string;
  action: string;
  details?: Record<string, any>;
  severity?: 'high' | 'medium' | 'low';
}

// Extract user info from request headers or session
const extractUserInfo = (req: Request): { userId: string; userRole: string } => {
  // In a real application, this would decode JWT tokens or session data
  const sessionId = req.headers['x-session-id'] as string;
  const authToken = req.headers['authorization']?.replace('Bearer ', '');
  
  // For demo purposes, return default values
  // In production, decode the actual user session
  return {
    userId: sessionId || req.ip || 'anonymous',
    userRole: 'client' // This should be extracted from actual session
  };
};

// Server-side audit logging function
export const logServerAudit = async (req: Request, context: Omit<AuditContext, 'userId' | 'userRole'> & Partial<Pick<AuditContext, 'userId' | 'userRole'>>) => {
  try {
    const userInfo = extractUserInfo(req);
    
    const auditEvent = {
      eventType: context.eventType,
      userId: context.userId || userInfo.userId,
      userRole: context.userRole || userInfo.userRole,
      timestamp: new Date().toISOString(),
      resource: context.resource,
      action: context.action,
      clientIp: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || '',
      details: {
        ...context.details,
        method: req.method,
        url: req.url,
        params: req.params,
        query: req.query,
        requestId: req.headers['x-request-id'] || generateRequestId()
      }
    };

    // Mock the request object for storeAuditLog
    const mockReq = {
      body: auditEvent,
      headers: req.headers,
      ip: req.ip
    } as Request;

    const mockRes = {
      status: (code: number) => ({ json: (data: any) => null }),
      json: (data: any) => null
    } as Response;

    await storeAuditLog(mockReq, mockRes);
    
  } catch (error) {
    console.error('Server audit logging failed:', error);
  }
};

// Audit middleware for automatic endpoint logging
export const auditMiddleware = (eventType: string, action: string) => {
  return (req: Request, res: Response, next: Function) => {
    // Log the request
    logServerAudit(req, {
      eventType,
      resource: req.path,
      action,
      details: {
        requestStart: Date.now()
      }
    });

    // Intercept response to log completion
    const originalSend = res.send;
    res.send = function(data) {
      const statusCode = res.statusCode;
      const isSuccess = statusCode >= 200 && statusCode < 300;
      
      logServerAudit(req, {
        eventType: isSuccess ? `${eventType}_success` : `${eventType}_failed`,
        resource: req.path,
        action: `${action}_${isSuccess ? 'success' : 'failed'}`,
        details: {
          statusCode,
          responseTime: Date.now() - parseInt(req.headers['x-request-start'] as string || '0'),
          success: isSuccess
        }
      });

      return originalSend.call(this, data);
    };

    next();
  };
};

// Specific audit functions for common actions
export const auditDataAccess = (req: Request, resource: string, action: string, details?: Record<string, any>) => {
  return logServerAudit(req, {
    eventType: 'data_access',
    resource,
    action,
    details,
    severity: 'medium'
  });
};

export const auditDataModification = (req: Request, resource: string, action: string, details?: Record<string, any>) => {
  return logServerAudit(req, {
    eventType: 'data_modification',
    resource,
    action,
    details,
    severity: 'high'
  });
};

export const auditAdminAction = (req: Request, resource: string, action: string, details?: Record<string, any>) => {
  return logServerAudit(req, {
    eventType: 'admin_action',
    resource,
    action,
    details,
    severity: 'high'
  });
};

export const auditAuthEvent = (req: Request, eventType: string, action: string, details?: Record<string, any>) => {
  return logServerAudit(req, {
    eventType,
    resource: '/auth',
    action,
    details,
    severity: 'high'
  });
};

export const auditExportAction = (req: Request, resource: string, details?: Record<string, any>) => {
  return logServerAudit(req, {
    eventType: 'data_export',
    resource,
    action: 'export',
    details,
    severity: 'high'
  });
};

export const auditSecurityEvent = (req: Request, eventType: string, details?: Record<string, any>) => {
  return logServerAudit(req, {
    eventType,
    resource: req.path,
    action: 'security_check',
    details,
    severity: 'high'
  });
};

// Helper function to generate request IDs
const generateRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Audit configuration
export const auditConfig = {
  retentionDays: {
    high: 365, // High severity logs kept for 1 year
    medium: 90, // Medium severity logs kept for 3 months
    low: 30 // Low severity logs kept for 1 month
  },
  enabledEvents: {
    dataAccess: true,
    dataModification: true,
    adminActions: true,
    authEvents: true,
    exportActions: true,
    securityEvents: true,
    apiCalls: true
  }
};
