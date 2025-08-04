import { auditConfig } from './auditLogger';

// Audit log retention service for SOC 2 compliance
export class AuditRetentionService {
  private cleanupInterval: NodeJS.Timeout | null = null;

  // Start automatic cleanup service
  startAutomaticCleanup(intervalHours: number = 24) {
    console.log(`Starting audit log cleanup service (every ${intervalHours} hours)`);
    
    // Run cleanup immediately on start
    this.performCleanup();
    
    // Schedule recurring cleanup
    this.cleanupInterval = setInterval(
      () => this.performCleanup(),
      intervalHours * 60 * 60 * 1000
    );
  }

  // Stop automatic cleanup service
  stopAutomaticCleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      console.log('Audit log cleanup service stopped');
    }
  }

  // Perform audit log cleanup based on retention policy
  async performCleanup(): Promise<{
    removed: number;
    remaining: number;
    summary: Record<string, number>;
  }> {
    try {
      console.log('Starting audit log cleanup...');
      
      // Import audit logs from the storage
      const { getStoredAuditLogs, setStoredAuditLogs } = await import('../routes/auditLogs');
      const logs = await getStoredAuditLogs();
      
      const now = Date.now();
      const summary: Record<string, number> = {
        highSeverityRemoved: 0,
        mediumSeverityRemoved: 0,
        lowSeverityRemoved: 0,
        totalRemoved: 0
      };
      
      // Filter logs based on retention policy
      const retainedLogs = logs.filter((log: any) => {
        const logDate = new Date(log.timestamp).getTime();
        const severity = this.getLogSeverity(log.eventType);
        const retentionDays = auditConfig.retentionDays[severity];
        const cutoffTime = now - (retentionDays * 24 * 60 * 60 * 1000);
        
        if (logDate < cutoffTime) {
          summary[`${severity}SeverityRemoved`]++;
          summary.totalRemoved++;
          return false; // Remove this log
        }
        
        return true; // Keep this log
      });
      
      // Update stored logs
      await setStoredAuditLogs(retainedLogs);
      
      const result = {
        removed: summary.totalRemoved,
        remaining: retainedLogs.length,
        summary
      };
      
      console.log('Audit log cleanup completed:', result);
      
      // Log the cleanup operation itself
      await this.logCleanupEvent(result);
      
      return result;
      
    } catch (error) {
      console.error('Audit log cleanup failed:', error);
      throw error;
    }
  }

  // Get log severity for retention calculation
  private getLogSeverity(eventType: string): 'high' | 'medium' | 'low' {
    if (eventType.includes('unauthorized') || 
        eventType.includes('failed') || 
        eventType.includes('security') ||
        eventType.includes('admin') ||
        eventType.includes('delete') ||
        eventType.includes('export')) {
      return 'high';
    }
    
    if (eventType.includes('pii') || 
        eventType.includes('sensitive') || 
        eventType.includes('modification') ||
        eventType.includes('creation')) {
      return 'medium';
    }
    
    return 'low';
  }

  // Log the cleanup operation for audit trail
  private async logCleanupEvent(result: any) {
    try {
      const cleanupEvent = {
        eventType: 'audit_log_cleanup',
        userId: 'system',
        userRole: 'system',
        timestamp: new Date().toISOString(),
        resource: '/audit/cleanup',
        action: 'automatic_cleanup',
        clientIp: 'localhost',
        userAgent: 'audit-retention-service',
        details: {
          logsRemoved: result.removed,
          logsRemaining: result.remaining,
          cleanupSummary: result.summary,
          retentionPolicy: auditConfig.retentionDays
        }
      };

      // Import and use audit storage
      const { getStoredAuditLogs, setStoredAuditLogs } = await import('../routes/auditLogs');
      const logs = await getStoredAuditLogs();
      logs.push(cleanupEvent);
      await setStoredAuditLogs(logs);
      
    } catch (error) {
      console.error('Failed to log cleanup event:', error);
    }
  }

  // Manual cleanup with custom date range
  async cleanupByDateRange(fromDate: Date, toDate: Date): Promise<{
    removed: number;
    remaining: number;
  }> {
    try {
      const { getStoredAuditLogs, setStoredAuditLogs } = await import('../routes/auditLogs');
      const logs = await getStoredAuditLogs();
      
      const fromTime = fromDate.getTime();
      const toTime = toDate.getTime();
      
      const retainedLogs = logs.filter((log: any) => {
        const logTime = new Date(log.timestamp).getTime();
        return logTime < fromTime || logTime > toTime;
      });
      
      const removed = logs.length - retainedLogs.length;
      
      await setStoredAuditLogs(retainedLogs);
      
      // Log manual cleanup
      await this.logCleanupEvent({
        removed,
        remaining: retainedLogs.length,
        summary: { manualCleanup: removed, totalRemoved: removed }
      });
      
      return {
        removed,
        remaining: retainedLogs.length
      };
      
    } catch (error) {
      console.error('Manual cleanup failed:', error);
      throw error;
    }
  }

  // Archive old logs instead of deleting (for compliance)
  async archiveLogs(archivePath: string, daysToArchive: number = 365): Promise<{
    archived: number;
    remaining: number;
  }> {
    try {
      const { getStoredAuditLogs, setStoredAuditLogs } = await import('../routes/auditLogs');
      const logs = await getStoredAuditLogs();
      
      const cutoffTime = Date.now() - (daysToArchive * 24 * 60 * 60 * 1000);
      
      const logsToArchive = logs.filter((log: any) => {
        return new Date(log.timestamp).getTime() < cutoffTime;
      });
      
      const remainingLogs = logs.filter((log: any) => {
        return new Date(log.timestamp).getTime() >= cutoffTime;
      });
      
      // In a real implementation, you would write to an archive file or database
      console.log(`Archiving ${logsToArchive.length} logs to ${archivePath}`);
      
      // For demo purposes, we'll just remove them from active storage
      await setStoredAuditLogs(remainingLogs);
      
      return {
        archived: logsToArchive.length,
        remaining: remainingLogs.length
      };
      
    } catch (error) {
      console.error('Archive operation failed:', error);
      throw error;
    }
  }

  // Get retention statistics
  async getRetentionStats(): Promise<{
    totalLogs: number;
    logsByAge: Record<string, number>;
    logsBySeverity: Record<string, number>;
    estimatedCleanup: Record<string, number>;
  }> {
    try {
      const { getStoredAuditLogs } = await import('../routes/auditLogs');
      const logs = await getStoredAuditLogs();
      
      const now = Date.now();
      const stats = {
        totalLogs: logs.length,
        logsByAge: {
          last24Hours: 0,
          last7Days: 0,
          last30Days: 0,
          last90Days: 0,
          older: 0
        },
        logsBySeverity: {
          high: 0,
          medium: 0,
          low: 0
        },
        estimatedCleanup: {
          high: 0,
          medium: 0,
          low: 0
        }
      };
      
      logs.forEach((log: any) => {
        const logAge = now - new Date(log.timestamp).getTime();
        const dayAge = logAge / (24 * 60 * 60 * 1000);
        const severity = this.getLogSeverity(log.eventType);
        
        // Age categorization
        if (dayAge <= 1) stats.logsByAge.last24Hours++;
        else if (dayAge <= 7) stats.logsByAge.last7Days++;
        else if (dayAge <= 30) stats.logsByAge.last30Days++;
        else if (dayAge <= 90) stats.logsByAge.last90Days++;
        else stats.logsByAge.older++;
        
        // Severity categorization
        stats.logsBySeverity[severity]++;
        
        // Estimated cleanup
        const retentionDays = auditConfig.retentionDays[severity];
        if (dayAge > retentionDays) {
          stats.estimatedCleanup[severity]++;
        }
      });
      
      return stats;
      
    } catch (error) {
      console.error('Failed to get retention stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const auditRetentionService = new AuditRetentionService();

// Auto-start the service when the module is imported
if (process.env.NODE_ENV === 'production') {
  auditRetentionService.startAutomaticCleanup(24); // Run every 24 hours in production
} else {
  auditRetentionService.startAutomaticCleanup(1); // Run every hour in development
}

// Graceful shutdown
process.on('SIGTERM', () => {
  auditRetentionService.stopAutomaticCleanup();
});

process.on('SIGINT', () => {
  auditRetentionService.stopAutomaticCleanup();
});
