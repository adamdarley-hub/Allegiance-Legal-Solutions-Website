// Enhanced Role System with Granular Permissions
// Supports: Super Admin, Client Admin, Staff, Server, Client Contact

export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  CLIENT_ADMIN = 'client_admin', 
  STAFF = 'staff',
  SERVER = 'server',
  CLIENT_CONTACT = 'client_contact'
}

export enum Permission {
  // System Administration
  MANAGE_SYSTEM = 'manage_system',
  MANAGE_WORKSPACES = 'manage_workspaces',
  MANAGE_BILLING = 'manage_billing',
  VIEW_ALL_WORKSPACES = 'view_all_workspaces',
  
  // User Management
  MANAGE_USERS = 'manage_users',
  INVITE_USERS = 'invite_users',
  DEACTIVATE_USERS = 'deactivate_users',
  VIEW_USER_AUDIT = 'view_user_audit',
  
  // Job Management
  CREATE_JOBS = 'create_jobs',
  EDIT_JOBS = 'edit_jobs',
  DELETE_JOBS = 'delete_jobs',
  VIEW_ALL_JOBS = 'view_all_jobs',
  VIEW_ASSIGNED_JOBS = 'view_assigned_jobs',
  ASSIGN_JOBS = 'assign_jobs',
  CHANGE_JOB_STATUS = 'change_job_status',
  CHANGE_DUE_DATE = 'change_due_date',
  BULK_ACTIONS = 'bulk_actions',
  EXPORT_JOBS = 'export_jobs',
  
  // Client Management
  MANAGE_CLIENTS = 'manage_clients',
  VIEW_CLIENT_DETAILS = 'view_client_details',
  VIEW_CLIENT_PII = 'view_client_pii',
  EXPORT_CLIENT_DATA = 'export_client_data',
  
  // Server Management
  MANAGE_SERVERS = 'manage_servers',
  VIEW_SERVER_PERFORMANCE = 'view_server_performance',
  BLACKLIST_SERVERS = 'blacklist_servers',
  SET_PREFERRED_SERVERS = 'set_preferred_servers',
  
  // Document Management
  UPLOAD_DOCUMENTS = 'upload_documents',
  DELETE_DOCUMENTS = 'delete_documents',
  VIEW_DOCUMENTS = 'view_documents',
  DOWNLOAD_DOCUMENTS = 'download_documents',
  
  // Attempt Management
  CREATE_ATTEMPTS = 'create_attempts',
  EDIT_ATTEMPTS = 'edit_attempts',
  VIEW_ATTEMPTS = 'view_attempts',
  
  // Affidavit Management
  CREATE_AFFIDAVITS = 'create_affidavits',
  EDIT_AFFIDAVITS = 'edit_affidavits',
  SIGN_AFFIDAVITS = 'sign_affidavits',
  VIEW_SIGNED_AFFIDAVITS = 'view_signed_affidavits',
  EDIT_SIGNED_AFFIDAVITS = 'edit_signed_affidavits',
  
  // Invoice Management
  CREATE_INVOICES = 'create_invoices',
  EDIT_INVOICES = 'edit_invoices',
  VIEW_INVOICES = 'view_invoices',
  PROCESS_PAYMENTS = 'process_payments',
  
  // Template Management
  MANAGE_TEMPLATES = 'manage_templates',
  CREATE_TEMPLATES = 'create_templates',
  EDIT_TEMPLATES = 'edit_templates',
  
  // Settings & Configuration
  MANAGE_WORKSPACE_SETTINGS = 'manage_workspace_settings',
  MANAGE_BRANDING = 'manage_branding',
  MANAGE_SLA_SETTINGS = 'manage_sla_settings',
  MANAGE_EMAIL_TEMPLATES = 'manage_email_templates',
  
  // Reporting & Analytics
  VIEW_ANALYTICS = 'view_analytics',
  VIEW_REPORTS = 'view_reports',
  EXPORT_REPORTS = 'export_reports',
  VIEW_AUDIT_LOGS = 'view_audit_logs',
  
  // Mobile & Route Management
  USE_MOBILE_APP = 'use_mobile_app',
  VIEW_ROUTES = 'view_routes',
  MANAGE_ROUTES = 'manage_routes',
  
  // Hive & Server Pool
  ACCESS_HIVE = 'access_hive',
  MANAGE_HIVE_ASSIGNMENTS = 'manage_hive_assignments',
  VIEW_HIVE_PERFORMANCE = 'view_hive_performance'
}

export interface RoleDefinition {
  name: string;
  description: string;
  permissions: Permission[];
  isSystemRole: boolean;
  canBeAssigned: boolean;
  workspaceLevel: boolean;
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  [UserRole.SUPER_ADMIN]: {
    name: 'Super Admin',
    description: 'Full system access across all workspaces',
    permissions: Object.values(Permission),
    isSystemRole: true,
    canBeAssigned: false,
    workspaceLevel: false
  },
  
  [UserRole.CLIENT_ADMIN]: {
    name: 'Client Admin',
    description: 'Full workspace administration for client organization',
    permissions: [
      Permission.MANAGE_USERS,
      Permission.INVITE_USERS,
      Permission.VIEW_USER_AUDIT,
      Permission.CREATE_JOBS,
      Permission.EDIT_JOBS,
      Permission.DELETE_JOBS,
      Permission.VIEW_ALL_JOBS,
      Permission.ASSIGN_JOBS,
      Permission.CHANGE_JOB_STATUS,
      Permission.CHANGE_DUE_DATE,
      Permission.BULK_ACTIONS,
      Permission.EXPORT_JOBS,
      Permission.MANAGE_CLIENTS,
      Permission.VIEW_CLIENT_DETAILS,
      Permission.VIEW_CLIENT_PII,
      Permission.EXPORT_CLIENT_DATA,
      Permission.MANAGE_SERVERS,
      Permission.VIEW_SERVER_PERFORMANCE,
      Permission.BLACKLIST_SERVERS,
      Permission.SET_PREFERRED_SERVERS,
      Permission.UPLOAD_DOCUMENTS,
      Permission.DELETE_DOCUMENTS,
      Permission.VIEW_DOCUMENTS,
      Permission.DOWNLOAD_DOCUMENTS,
      Permission.CREATE_ATTEMPTS,
      Permission.EDIT_ATTEMPTS,
      Permission.VIEW_ATTEMPTS,
      Permission.CREATE_AFFIDAVITS,
      Permission.EDIT_AFFIDAVITS,
      Permission.VIEW_SIGNED_AFFIDAVITS,
      Permission.CREATE_INVOICES,
      Permission.EDIT_INVOICES,
      Permission.VIEW_INVOICES,
      Permission.PROCESS_PAYMENTS,
      Permission.MANAGE_TEMPLATES,
      Permission.CREATE_TEMPLATES,
      Permission.EDIT_TEMPLATES,
      Permission.MANAGE_WORKSPACE_SETTINGS,
      Permission.MANAGE_BRANDING,
      Permission.MANAGE_SLA_SETTINGS,
      Permission.MANAGE_EMAIL_TEMPLATES,
      Permission.VIEW_ANALYTICS,
      Permission.VIEW_REPORTS,
      Permission.EXPORT_REPORTS,
      Permission.VIEW_AUDIT_LOGS,
      Permission.VIEW_ROUTES,
      Permission.MANAGE_ROUTES,
      Permission.ACCESS_HIVE,
      Permission.MANAGE_HIVE_ASSIGNMENTS,
      Permission.VIEW_HIVE_PERFORMANCE
    ],
    isSystemRole: false,
    canBeAssigned: true,
    workspaceLevel: true
  },
  
  [UserRole.STAFF]: {
    name: 'Staff',
    description: 'Standard workspace staff member',
    permissions: [
      Permission.CREATE_JOBS,
      Permission.EDIT_JOBS,
      Permission.VIEW_ALL_JOBS,
      Permission.ASSIGN_JOBS,
      Permission.CHANGE_JOB_STATUS,
      Permission.EXPORT_JOBS,
      Permission.VIEW_CLIENT_DETAILS,
      Permission.VIEW_SERVER_PERFORMANCE,
      Permission.UPLOAD_DOCUMENTS,
      Permission.VIEW_DOCUMENTS,
      Permission.DOWNLOAD_DOCUMENTS,
      Permission.CREATE_ATTEMPTS,
      Permission.EDIT_ATTEMPTS,
      Permission.VIEW_ATTEMPTS,
      Permission.CREATE_AFFIDAVITS,
      Permission.EDIT_AFFIDAVITS,
      Permission.VIEW_SIGNED_AFFIDAVITS,
      Permission.CREATE_INVOICES,
      Permission.VIEW_INVOICES,
      Permission.VIEW_ANALYTICS,
      Permission.VIEW_REPORTS,
      Permission.VIEW_ROUTES,
      Permission.ACCESS_HIVE
    ],
    isSystemRole: false,
    canBeAssigned: true,
    workspaceLevel: true
  },
  
  [UserRole.SERVER]: {
    name: 'Process Server',
    description: 'Process server with mobile app access',
    permissions: [
      Permission.VIEW_ASSIGNED_JOBS,
      Permission.CHANGE_JOB_STATUS,
      Permission.VIEW_DOCUMENTS,
      Permission.DOWNLOAD_DOCUMENTS,
      Permission.CREATE_ATTEMPTS,
      Permission.EDIT_ATTEMPTS,
      Permission.VIEW_ATTEMPTS,
      Permission.SIGN_AFFIDAVITS,
      Permission.USE_MOBILE_APP,
      Permission.VIEW_ROUTES,
      Permission.ACCESS_HIVE
    ],
    isSystemRole: false,
    canBeAssigned: true,
    workspaceLevel: false
  },
  
  [UserRole.CLIENT_CONTACT]: {
    name: 'Client Contact',
    description: 'Limited access client portal user',
    permissions: [
      Permission.VIEW_ASSIGNED_JOBS,
      Permission.VIEW_DOCUMENTS,
      Permission.DOWNLOAD_DOCUMENTS,
      Permission.VIEW_ATTEMPTS,
      Permission.VIEW_SIGNED_AFFIDAVITS,
      Permission.VIEW_INVOICES
    ],
    isSystemRole: false,
    canBeAssigned: true,
    workspaceLevel: true
  }
};

export interface UserPermissions {
  userId: string;
  role: UserRole;
  permissions: Permission[];
  workspaceId?: string;
  customPermissions?: Permission[]; // Additional permissions beyond role
  restrictedPermissions?: Permission[]; // Removed permissions from role
}

export interface FieldVisibilityRule {
  field: string;
  requiredPermissions: Permission[];
  roles: UserRole[];
  condition?: (user: any, entity: any) => boolean;
}

export interface ActionRule {
  action: string;
  requiredPermissions: Permission[];
  roles: UserRole[];
  condition?: (user: any, entity: any, context: any) => boolean;
}

// Permission Checker Class
export class PermissionChecker {
  static hasPermission(userPermissions: UserPermissions, permission: Permission): boolean {
    // Check if user has the permission directly
    if (userPermissions.permissions.includes(permission)) {
      return true;
    }
    
    // Check custom permissions
    if (userPermissions.customPermissions?.includes(permission)) {
      return true;
    }
    
    // Check if permission is restricted
    if (userPermissions.restrictedPermissions?.includes(permission)) {
      return false;
    }
    
    return false;
  }
  
  static hasAnyPermission(userPermissions: UserPermissions, permissions: Permission[]): boolean {
    return permissions.some(permission => this.hasPermission(userPermissions, permission));
  }
  
  static hasAllPermissions(userPermissions: UserPermissions, permissions: Permission[]): boolean {
    return permissions.every(permission => this.hasPermission(userPermissions, permission));
  }
  
  static canPerformAction(
    userPermissions: UserPermissions, 
    action: ActionRule, 
    entity?: any, 
    context?: any
  ): boolean {
    // Check role
    if (!action.roles.includes(userPermissions.role)) {
      return false;
    }
    
    // Check permissions
    if (!this.hasAllPermissions(userPermissions, action.requiredPermissions)) {
      return false;
    }
    
    // Check custom condition
    if (action.condition && !action.condition(userPermissions, entity, context)) {
      return false;
    }
    
    return true;
  }
  
  static isFieldVisible(
    userPermissions: UserPermissions,
    field: FieldVisibilityRule,
    entity?: any
  ): boolean {
    // Check role
    if (!field.roles.includes(userPermissions.role)) {
      return false;
    }
    
    // Check permissions
    if (!this.hasAllPermissions(userPermissions, field.requiredPermissions)) {
      return false;
    }
    
    // Check custom condition
    if (field.condition && !field.condition(userPermissions, entity)) {
      return false;
    }
    
    return true;
  }
  
  static filterVisibleFields(
    userPermissions: UserPermissions,
    fields: FieldVisibilityRule[],
    entity?: any
  ): string[] {
    return fields
      .filter(field => this.isFieldVisible(userPermissions, field, entity))
      .map(field => field.field);
  }
}

// Workspace-level permission management
export interface WorkspacePermissionConfig {
  workspaceId: string;
  defaultRole: UserRole;
  customRoles: Record<string, Partial<RoleDefinition>>;
  fieldVisibilityRules: FieldVisibilityRule[];
  actionRules: ActionRule[];
  inviteSettings: {
    allowedRoles: UserRole[];
    requireApproval: boolean;
    defaultPermissions: Permission[];
  };
}

// Field visibility configurations for different entities
export const ENTITY_FIELD_RULES = {
  job: [
    {
      field: 'client.pii',
      requiredPermissions: [Permission.VIEW_CLIENT_PII],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    },
    {
      field: 'dueDate',
      requiredPermissions: [Permission.CHANGE_DUE_DATE],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    },
    {
      field: 'billingInfo',
      requiredPermissions: [Permission.VIEW_INVOICES],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    }
  ],
  client: [
    {
      field: 'pii',
      requiredPermissions: [Permission.VIEW_CLIENT_PII],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    },
    {
      field: 'billingAddress',
      requiredPermissions: [Permission.VIEW_CLIENT_DETAILS],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    }
  ],
  server: [
    {
      field: 'performance',
      requiredPermissions: [Permission.VIEW_SERVER_PERFORMANCE],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    },
    {
      field: 'contact',
      requiredPermissions: [Permission.MANAGE_SERVERS],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN]
    }
  ]
} as const;

// Action rules for different operations
export const ENTITY_ACTION_RULES = {
  job: [
    {
      action: 'edit',
      requiredPermissions: [Permission.EDIT_JOBS],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    },
    {
      action: 'delete',
      requiredPermissions: [Permission.DELETE_JOBS],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN]
    },
    {
      action: 'assign',
      requiredPermissions: [Permission.ASSIGN_JOBS],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN, UserRole.STAFF]
    }
  ],
  affidavit: [
    {
      action: 'edit_signed',
      requiredPermissions: [Permission.EDIT_SIGNED_AFFIDAVITS],
      roles: [UserRole.SUPER_ADMIN, UserRole.CLIENT_ADMIN],
      condition: (user: any, affidavit: any) => {
        // Only allow editing signed affidavits within 24 hours
        const signedAt = new Date(affidavit.signedAt);
        const now = new Date();
        const hoursDiff = (now.getTime() - signedAt.getTime()) / (1000 * 60 * 60);
        return hoursDiff <= 24;
      }
    }
  ]
} as const;
