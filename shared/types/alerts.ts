// Smart Alerts and SLA Management System
// Handles affidavit overdue, failed attempts, suspicious activity, anomaly detection

export enum AlertType {
  SLA_RISK = 'sla_risk',
  AFFIDAVIT_OVERDUE = 'affidavit_overdue',
  MULTIPLE_FAILED_ATTEMPTS = 'multiple_failed_attempts',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
  DEADLINE_MISSED = 'deadline_missed',
  SERVER_PERFORMANCE = 'server_performance',
  PAYMENT_OVERDUE = 'payment_overdue',
  SYSTEM_ANOMALY = 'system_anomaly',
  UPGRADE_PROMPT = 'upgrade_prompt'
}

export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum AlertStatus {
  ACTIVE = 'active',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed'
}

export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  workspaceId: string;
  userId?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  dismissedAt?: string;
  dismissedBy?: string;
  expiresAt?: string;
  actionRequired: boolean;
  actionUrl?: string;
  tags: string[];
}

export interface SLAConfiguration {
  workspaceId: string;
  jobSLA: {
    standardTurnaround: number; // hours
    rushTurnaround: number; // hours
    warningThreshold: number; // percentage of time remaining
    criticalThreshold: number; // percentage of time remaining
  };
  affidavitSLA: {
    standardCompletion: number; // hours after service
    overdueThreshold: number; // hours
  };
  attemptSLA: {
    maxAttempts: number;
    attemptsBeforeWarning: number;
    suspiciousPatternThreshold: number; // failed attempts in time window
  };
  paymentSLA: {
    standardTerms: number; // days
    overdueThreshold: number; // days
    reminderSchedule: number[]; // days before due date
  };
}

export interface AlertRule {
  id: string;
  workspaceId: string;
  type: AlertType;
  name: string;
  description: string;
  enabled: boolean;
  conditions: AlertCondition[];
  actions: AlertAction[];
  cooldownPeriod: number; // minutes before same alert can trigger again
  priority: number; // for ordering evaluation
}

export interface AlertCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'not_contains' | 'in' | 'not_in';
  value: any;
  timeframe?: number; // minutes for time-based conditions
}

export interface AlertAction {
  type: 'email' | 'sms' | 'webhook' | 'dashboard' | 'push';
  enabled: boolean;
  recipients: string[];
  template?: string;
  url?: string;
  delay?: number; // minutes
}

export interface AnomalyDetection {
  workspaceId: string;
  entityType: string;
  metric: string;
  baseline: number;
  threshold: number; // percentage deviation
  sensitivity: 'low' | 'medium' | 'high';
  enabled: boolean;
  lastChecked: string;
}

export class AlertManager {
  static evaluateJobSLA(job: any, slaConfig: SLAConfiguration): Alert[] {
    const alerts: Alert[] = [];
    const now = new Date();
    const dueDate = new Date(job.dueDate);
    const hoursRemaining = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    const sla = job.priority === 'rush' ? slaConfig.jobSLA.rushTurnaround : slaConfig.jobSLA.standardTurnaround;
    const timeElapsed = sla - hoursRemaining;
    const percentageUsed = (timeElapsed / sla) * 100;
    
    if (hoursRemaining <= 0) {
      alerts.push({
        id: `sla_missed_${job.id}`,
        type: AlertType.DEADLINE_MISSED,
        severity: AlertSeverity.CRITICAL,
        status: AlertStatus.ACTIVE,
        title: 'Deadline Missed',
        message: `Job ${job.clientJobNumber} has missed its deadline`,
        entityType: 'job',
        entityId: job.id,
        workspaceId: job.workspaceId,
        metadata: {
          hoursOverdue: Math.abs(hoursRemaining),
          originalDueDate: job.dueDate,
          priority: job.priority
        },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        actionRequired: true,
        actionUrl: `/jobs/${job.id}`,
        tags: ['sla', 'overdue', job.priority]
      });
    } else if (percentageUsed >= slaConfig.jobSLA.criticalThreshold) {
      alerts.push({
        id: `sla_critical_${job.id}`,
        type: AlertType.SLA_RISK,
        severity: AlertSeverity.HIGH,
        status: AlertStatus.ACTIVE,
        title: 'Critical SLA Risk',
        message: `Job ${job.clientJobNumber} is at critical risk of missing deadline`,
        entityType: 'job',
        entityId: job.id,
        workspaceId: job.workspaceId,
        metadata: {
          hoursRemaining,
          percentageUsed,
          dueDate: job.dueDate,
          priority: job.priority
        },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        actionRequired: true,
        actionUrl: `/jobs/${job.id}`,
        tags: ['sla', 'critical', job.priority]
      });
    } else if (percentageUsed >= slaConfig.jobSLA.warningThreshold) {
      alerts.push({
        id: `sla_warning_${job.id}`,
        type: AlertType.SLA_RISK,
        severity: AlertSeverity.MEDIUM,
        status: AlertStatus.ACTIVE,
        title: 'SLA Warning',
        message: `Job ${job.clientJobNumber} is approaching deadline`,
        entityType: 'job',
        entityId: job.id,
        workspaceId: job.workspaceId,
        metadata: {
          hoursRemaining,
          percentageUsed,
          dueDate: job.dueDate,
          priority: job.priority
        },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        actionRequired: false,
        actionUrl: `/jobs/${job.id}`,
        tags: ['sla', 'warning', job.priority]
      });
    }
    
    return alerts;
  }

  static evaluateAffidavitOverdue(job: any, slaConfig: SLAConfiguration): Alert[] {
    const alerts: Alert[] = [];
    
    if (job.status === 'served' && !job.affidavit?.signedAt) {
      const servedDate = new Date(job.servedAt || job.updatedAt);
      const now = new Date();
      const hoursElapsed = (now.getTime() - servedDate.getTime()) / (1000 * 60 * 60);
      
      if (hoursElapsed > slaConfig.affidavitSLA.overdueThreshold) {
        alerts.push({
          id: `affidavit_overdue_${job.id}`,
          type: AlertType.AFFIDAVIT_OVERDUE,
          severity: AlertSeverity.HIGH,
          status: AlertStatus.ACTIVE,
          title: 'Affidavit Overdue',
          message: `Affidavit for job ${job.clientJobNumber} is overdue`,
          entityType: 'job',
          entityId: job.id,
          workspaceId: job.workspaceId,
          metadata: {
            hoursOverdue: hoursElapsed - slaConfig.affidavitSLA.overdueThreshold,
            servedDate: job.servedAt,
            serverId: job.serverId
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          actionRequired: true,
          actionUrl: `/jobs/${job.id}?tab=affidavit`,
          tags: ['affidavit', 'overdue']
        });
      }
    }
    
    return alerts;
  }

  static evaluateFailedAttempts(job: any, slaConfig: SLAConfiguration): Alert[] {
    const alerts: Alert[] = [];
    const failedAttempts = job.attempts?.filter((a: any) => a.outcome === 'not_served') || [];
    
    if (failedAttempts.length >= slaConfig.attemptSLA.attemptsBeforeWarning) {
      alerts.push({
        id: `failed_attempts_${job.id}`,
        type: AlertType.MULTIPLE_FAILED_ATTEMPTS,
        severity: failedAttempts.length >= slaConfig.attemptSLA.maxAttempts ? AlertSeverity.CRITICAL : AlertSeverity.HIGH,
        status: AlertStatus.ACTIVE,
        title: 'Multiple Failed Attempts',
        message: `Job ${job.clientJobNumber} has ${failedAttempts.length} failed attempts`,
        entityType: 'job',
        entityId: job.id,
        workspaceId: job.workspaceId,
        metadata: {
          failedAttemptCount: failedAttempts.length,
          maxAttempts: slaConfig.attemptSLA.maxAttempts,
          lastAttemptDate: failedAttempts[failedAttempts.length - 1]?.attemptDate,
          serverId: job.serverId
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        actionRequired: true,
        actionUrl: `/jobs/${job.id}?tab=attempts`,
        tags: ['attempts', 'failed', 'service-issues']
      });
    }
    
    return alerts;
  }

  static evaluateSuspiciousActivity(activities: any[]): Alert[] {
    const alerts: Alert[] = [];
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    // Group activities by IP address
    const ipGroups = activities
      .filter(a => new Date(a.timestamp) > last24Hours)
      .reduce((groups, activity) => {
        const ip = activity.clientIp || 'unknown';
        if (!groups[ip]) groups[ip] = [];
        groups[ip].push(activity);
        return groups;
      }, {} as Record<string, any[]>);
    
    // Check for suspicious patterns
    Object.entries(ipGroups).forEach(([ip, ipActivities]) => {
      const failedLogins = ipActivities.filter(a => a.eventType === 'login_failed');
      const uniqueUsers = new Set(ipActivities.map(a => a.userId)).size;
      
      // Multiple failed logins from same IP
      if (failedLogins.length >= 5) {
        alerts.push({
          id: `suspicious_ip_${ip.replace(/\./g, '_')}`,
          type: AlertType.SUSPICIOUS_ACTIVITY,
          severity: AlertSeverity.HIGH,
          status: AlertStatus.ACTIVE,
          title: 'Suspicious Login Activity',
          message: `Multiple failed login attempts from IP ${ip}`,
          entityType: 'security',
          entityId: ip,
          workspaceId: 'system',
          metadata: {
            ipAddress: ip,
            failedAttempts: failedLogins.length,
            timeframe: '24 hours',
            userIds: ipActivities.map(a => a.userId)
          },
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          actionRequired: true,
          tags: ['security', 'failed-login', 'suspicious-ip']
        });
      }
      
      // Multiple users from same IP (potential account sharing)
      if (uniqueUsers > 10) {
        alerts.push({
          id: `account_sharing_${ip.replace(/\./g, '_')}`,
          type: AlertType.SUSPICIOUS_ACTIVITY,
          severity: AlertSeverity.MEDIUM,
          status: AlertStatus.ACTIVE,
          title: 'Potential Account Sharing',
          message: `${uniqueUsers} different users accessing from IP ${ip}`,
          entityType: 'security',
          entityId: ip,
          workspaceId: 'system',
          metadata: {
            ipAddress: ip,
            uniqueUsers,
            timeframe: '24 hours'
          },
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
          actionRequired: false,
          tags: ['security', 'account-sharing']
        });
      }
    });
    
    return alerts;
  }

  static evaluateServerPerformance(server: any, jobs: any[]): Alert[] {
    const alerts: Alert[] = [];
    const serverJobs = jobs.filter(j => j.serverId === server.id);
    const recentJobs = serverJobs.filter(j => {
      const jobDate = new Date(j.createdAt);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return jobDate > thirtyDaysAgo;
    });
    
    if (recentJobs.length > 0) {
      const successRate = recentJobs.filter(j => j.status === 'served').length / recentJobs.length;
      const averageAttempts = recentJobs.reduce((sum, j) => sum + (j.attempts?.length || 0), 0) / recentJobs.length;
      
      // Low success rate
      if (successRate < 0.7 && recentJobs.length >= 10) {
        alerts.push({
          id: `server_performance_${server.id}`,
          type: AlertType.SERVER_PERFORMANCE,
          severity: AlertSeverity.MEDIUM,
          status: AlertStatus.ACTIVE,
          title: 'Low Server Performance',
          message: `Server ${server.name} has ${Math.round(successRate * 100)}% success rate`,
          entityType: 'server',
          entityId: server.id,
          workspaceId: server.workspaceId,
          metadata: {
            successRate,
            averageAttempts,
            totalJobs: recentJobs.length,
            timeframe: '30 days'
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          actionRequired: false,
          actionUrl: `/servers/${server.id}`,
          tags: ['server', 'performance', 'low-success-rate']
        });
      }
      
      // High performing server - upgrade prompt
      if (successRate > 0.95 && averageAttempts < 1.5 && recentJobs.length >= 20) {
        alerts.push({
          id: `upgrade_prompt_${server.id}`,
          type: AlertType.UPGRADE_PROMPT,
          severity: AlertSeverity.LOW,
          status: AlertStatus.ACTIVE,
          title: 'High-Performing Server',
          message: `Server ${server.name} qualifies for premium tier`,
          entityType: 'server',
          entityId: server.id,
          workspaceId: server.workspaceId,
          metadata: {
            successRate,
            averageAttempts,
            totalJobs: recentJobs.length,
            qualificationCriteria: 'success_rate_and_efficiency'
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          actionRequired: false,
          actionUrl: `/servers/${server.id}/upgrade`,
          tags: ['server', 'upgrade', 'high-performance']
        });
      }
    }
    
    return alerts;
  }
}

export const DEFAULT_SLA_CONFIG: SLAConfiguration = {
  workspaceId: 'default',
  jobSLA: {
    standardTurnaround: 72, // 3 days
    rushTurnaround: 24, // 1 day
    warningThreshold: 75, // 75% of time used
    criticalThreshold: 90 // 90% of time used
  },
  affidavitSLA: {
    standardCompletion: 48, // 2 days after service
    overdueThreshold: 72 // 3 days
  },
  attemptSLA: {
    maxAttempts: 3,
    attemptsBeforeWarning: 2,
    suspiciousPatternThreshold: 5
  },
  paymentSLA: {
    standardTerms: 30, // Net 30
    overdueThreshold: 35, // 5 days past due
    reminderSchedule: [7, 3, 1] // 7, 3, 1 days before due
  }
};

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'sla_risk_warning',
    workspaceId: 'default',
    type: AlertType.SLA_RISK,
    name: 'SLA Risk Warning',
    description: 'Alert when jobs are at risk of missing deadlines',
    enabled: true,
    conditions: [
      { field: 'percentageUsed', operator: 'greater_than', value: 75 }
    ],
    actions: [
      { type: 'dashboard', enabled: true, recipients: [] },
      { type: 'email', enabled: true, recipients: ['admin@workspace.com'] }
    ],
    cooldownPeriod: 60,
    priority: 1
  },
  {
    id: 'affidavit_overdue',
    workspaceId: 'default',
    type: AlertType.AFFIDAVIT_OVERDUE,
    name: 'Affidavit Overdue',
    description: 'Alert when affidavits are overdue',
    enabled: true,
    conditions: [
      { field: 'hoursOverdue', operator: 'greater_than', value: 0 }
    ],
    actions: [
      { type: 'dashboard', enabled: true, recipients: [] },
      { type: 'email', enabled: true, recipients: ['admin@workspace.com'] }
    ],
    cooldownPeriod: 240, // 4 hours
    priority: 2
  }
];
