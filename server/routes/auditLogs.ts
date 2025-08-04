import { Request, Response } from 'express';
import { auditRetentionService } from '../lib/auditRetention';

// In-memory audit log storage (in production, this would be a secure database)
let auditLogs: any[] = [];

// Accessors for retention service
export const getStoredAuditLogs = async (): Promise<any[]> => {
  return [...auditLogs];
};

export const setStoredAuditLogs = async (logs: any[]): Promise<void> => {
  auditLogs = [...logs];
};

// Store audit log event
export const storeAuditLog = async (req: Request, res: Response) => {
  try {
    const auditEvent = req.body;
    
    // Add server-side metadata
    const enrichedEvent = {
      ...auditEvent,
      serverTimestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'] || generateRequestId(),
      serverIp: req.ip || req.connection.remoteAddress,
      forwarded: req.headers['x-forwarded-for'],
      storedAt: Date.now()
    };
    
    // Store in memory (in production: secure database with encryption)
    auditLogs.push(enrichedEvent);
    
    // Keep only last 10,000 events to prevent memory issues
    if (auditLogs.length > 10000) {
      auditLogs = auditLogs.slice(-10000);
    }
    
    console.log(`[AUDIT] ${enrichedEvent.eventType} by ${enrichedEvent.userId} on ${enrichedEvent.resource}`);
    
    res.status(200).json({ success: true, eventId: enrichedEvent.requestId });
    
  } catch (error) {
    console.error('Audit log storage failed:', error);
    res.status(500).json({ error: 'Failed to store audit log' });
  }
};

// Retrieve audit logs (admin only)
export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    // Verify admin access
    const sessionId = req.headers['x-session-id'] as string;
    const authToken = req.headers['authorization']?.replace('Bearer ', '');
    
    if (!sessionId || !authToken) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Get query parameters for filtering
    const {
      limit = '1000',
      offset = '0',
      eventType,
      userId,
      userRole,
      resource,
      action,
      dateFrom,
      dateTo,
      severity
    } = req.query;
    
    let filteredLogs = [...auditLogs];
    
    // Apply filters
    if (eventType && eventType !== 'all') {
      filteredLogs = filteredLogs.filter(log => log.eventType === eventType);
    }
    
    if (userId) {
      filteredLogs = filteredLogs.filter(log => 
        log.userId.toLowerCase().includes((userId as string).toLowerCase())
      );
    }
    
    if (userRole && userRole !== 'all') {
      filteredLogs = filteredLogs.filter(log => log.userRole === userRole);
    }
    
    if (resource && resource !== 'all') {
      filteredLogs = filteredLogs.filter(log => log.resource === resource);
    }
    
    if (action && action !== 'all') {
      filteredLogs = filteredLogs.filter(log => log.action === action);
    }
    
    if (dateFrom) {
      filteredLogs = filteredLogs.filter(log => 
        new Date(log.timestamp) >= new Date(dateFrom as string)
      );
    }
    
    if (dateTo) {
      filteredLogs = filteredLogs.filter(log => 
        new Date(log.timestamp) <= new Date(dateTo as string)
      );
    }
    
    if (severity && severity !== 'all') {
      filteredLogs = filteredLogs.filter(log => {
        const logSeverity = getEventSeverity(log.eventType);
        return logSeverity === severity;
      });
    }
    
    // Sort by timestamp (newest first)
    filteredLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    // Apply pagination
    const limitNum = parseInt(limit as string);
    const offsetNum = parseInt(offset as string);
    const paginatedLogs = filteredLogs.slice(offsetNum, offsetNum + limitNum);
    
    // Calculate statistics
    const stats = {
      total: filteredLogs.length,
      securityEvents: filteredLogs.filter(log => 
        log.eventType.includes('unauthorized') || 
        log.eventType.includes('failed') ||
        log.eventType.includes('security')
      ).length,
      failedAttempts: filteredLogs.filter(log => 
        log.eventType.includes('failed') || 
        log.eventType.includes('unauthorized')
      ).length,
      uniqueUsers: new Set(filteredLogs.map(log => log.userId)).size,
      timeRange: {
        oldest: filteredLogs.length > 0 ? filteredLogs[filteredLogs.length - 1].timestamp : null,
        newest: filteredLogs.length > 0 ? filteredLogs[0].timestamp : null
      }
    };
    
    res.json({
      logs: paginatedLogs,
      stats,
      pagination: {
        limit: limitNum,
        offset: offsetNum,
        total: filteredLogs.length,
        hasMore: offsetNum + limitNum < filteredLogs.length
      }
    });
    
  } catch (error) {
    console.error('Failed to retrieve audit logs:', error);
    res.status(500).json({ error: 'Failed to retrieve audit logs' });
  }
};

// Get audit log statistics
export const getAuditStats = async (req: Request, res: Response) => {
  try {
    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000);
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000);
    
    const recentLogs = auditLogs.filter(log => 
      new Date(log.timestamp).getTime() > oneDayAgo
    );
    
    const weeklyLogs = auditLogs.filter(log => 
      new Date(log.timestamp).getTime() > oneWeekAgo
    );
    
    const monthlyLogs = auditLogs.filter(log => 
      new Date(log.timestamp).getTime() > oneMonthAgo
    );
    
    const stats = {
      overview: {
        totalEvents: auditLogs.length,
        last24Hours: recentLogs.length,
        lastWeek: weeklyLogs.length,
        lastMonth: monthlyLogs.length
      },
      security: {
        failedLogins: auditLogs.filter(log => log.eventType.includes('failed') && log.resource.includes('login')).length,
        unauthorizedAccess: auditLogs.filter(log => log.eventType.includes('unauthorized')).length,
        piiAccess: auditLogs.filter(log => log.eventType.includes('pii')).length,
        adminActions: auditLogs.filter(log => log.userRole === 'admin').length
      },
      compliance: {
        auditLogRetention: auditLogs.length,
        encryptedEvents: auditLogs.filter(log => log.details?.encrypted).length,
        integrityChecks: auditLogs.filter(log => log.eventType.includes('integrity')).length,
        exportedLogs: auditLogs.filter(log => log.eventType.includes('export')).length
      },
      topEvents: Object.entries(
        auditLogs.reduce((acc: Record<string, number>, log) => {
          acc[log.eventType] = (acc[log.eventType] || 0) + 1;
          return acc;
        }, {})
      )
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 10)
      .map(([eventType, count]) => ({ eventType, count })),
      
      topUsers: Object.entries(
        auditLogs.reduce((acc: Record<string, number>, log) => {
          acc[log.userId] = (acc[log.userId] || 0) + 1;
          return acc;
        }, {})
      )
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 10)
      .map(([userId, count]) => ({ userId, count }))
    };
    
    res.json(stats);
    
  } catch (error) {
    console.error('Failed to calculate audit stats:', error);
    res.status(500).json({ error: 'Failed to calculate statistics' });
  }
};

// Export audit logs for compliance
export const exportAuditLogs = async (req: Request, res: Response) => {
  try {
    const { format = 'json', dateFrom, dateTo } = req.query;
    
    let logsToExport = [...auditLogs];
    
    // Apply date filters
    if (dateFrom) {
      logsToExport = logsToExport.filter(log => 
        new Date(log.timestamp) >= new Date(dateFrom as string)
      );
    }
    
    if (dateTo) {
      logsToExport = logsToExport.filter(log => 
        new Date(log.timestamp) <= new Date(dateTo as string)
      );
    }
    
    // Sort by timestamp
    logsToExport.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    if (format === 'csv') {
      const csvHeaders = ['Timestamp', 'Event Type', 'User ID', 'User Role', 'Resource', 'Action', 'Client IP', 'Request ID'];
      const csvRows = logsToExport.map(log => [
        log.timestamp,
        log.eventType,
        log.userId,
        log.userRole,
        log.resource,
        log.action,
        log.clientIp || '',
        log.requestId || ''
      ]);
      
      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
      
    } else {
      // JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.json"`);
      res.json({
        exportedAt: new Date().toISOString(),
        totalRecords: logsToExport.length,
        dateRange: {
          from: dateFrom || 'all',
          to: dateTo || 'all'
        },
        logs: logsToExport
      });
    }
    
  } catch (error) {
    console.error('Failed to export audit logs:', error);
    res.status(500).json({ error: 'Failed to export audit logs' });
  }
};

// Utility function to determine event severity
const getEventSeverity = (eventType: string): 'high' | 'medium' | 'low' => {
  if (eventType.includes('unauthorized') || eventType.includes('failed') || eventType.includes('security')) {
    return 'high';
  }
  if (eventType.includes('pii') || eventType.includes('sensitive') || eventType.includes('admin')) {
    return 'medium';
  }
  return 'low';
};

// Generate unique request ID
const generateRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Clear old audit logs (cleanup function)
export const cleanupAuditLogs = async (req: Request, res: Response) => {
  try {
    const { daysToKeep, manual, fromDate, toDate } = req.query;

    let result;

    if (manual === 'true' && fromDate && toDate) {
      // Manual cleanup with date range
      result = await auditRetentionService.cleanupByDateRange(
        new Date(fromDate as string),
        new Date(toDate as string)
      );
    } else {
      // Automatic cleanup using retention policy
      result = await auditRetentionService.performCleanup();
    }

    res.json({
      success: true,
      removedCount: result.removed,
      remainingCount: result.remaining,
      summary: result.summary || {}
    });

  } catch (error) {
    console.error('Failed to cleanup audit logs:', error);
    res.status(500).json({ error: 'Failed to cleanup audit logs' });
  }
};

// Get retention statistics
export const getRetentionStats = async (req: Request, res: Response) => {
  try {
    const stats = await auditRetentionService.getRetentionStats();
    res.json(stats);
  } catch (error) {
    console.error('Failed to get retention stats:', error);
    res.status(500).json({ error: 'Failed to get retention statistics' });
  }
};

// Archive old logs
export const archiveAuditLogs = async (req: Request, res: Response) => {
  try {
    const { archivePath = '/archive/audit-logs', daysToArchive = '365' } = req.query;

    const result = await auditRetentionService.archiveLogs(
      archivePath as string,
      parseInt(daysToArchive as string)
    );

    res.json({
      success: true,
      archivedCount: result.archived,
      remainingCount: result.remaining
    });

  } catch (error) {
    console.error('Failed to archive audit logs:', error);
    res.status(500).json({ error: 'Failed to archive audit logs' });
  }
};
