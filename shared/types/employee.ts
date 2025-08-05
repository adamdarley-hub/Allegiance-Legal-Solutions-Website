// Employee data structure for case managers and process servers

export interface EmployeePermissions {
  manageJobs: boolean;
  viewAllJobs: boolean;
  viewActivity: boolean;
  createAttempts: boolean;
  deleteAttempts: boolean;
  manageInvoices: boolean;
  manageAffidavits: boolean;
  manageEmployees: boolean;
  manageServerPay: boolean;
  [key: string]: boolean;
}

export interface EmployeeAddress {
  address: string;
  apartment?: string;
  city: string;
  state: string;
  zipCode: string;
  county?: string;
}

export interface ServerPayable {
  id: string;
  rate: number;
  label: string;
  isDefault: boolean;
}

export interface ProcessServerLicense {
  type?: string;
  state?: string;
  county?: string;
  licenseNumber?: string;
  expirationDate?: string;
  address?: string;
  phone?: string;
  email?: string;
  documentPath?: string; // Path to uploaded license photo
}

export interface DriversLicense {
  state?: string;
  dlNumber?: string;
  expirationDate?: string;
  documentPath?: string; // Path to uploaded license image
}

export interface VehicleInsurance {
  provider?: string;
  policyNumber?: string;
  expirationDate?: string;
  documentPath?: string; // Path to uploaded document
}

export interface BackgroundCheck {
  stateProvidedCheck: boolean;
  dateConducted?: string;
  documentPath?: string; // Path to uploaded document
}

export interface W9Form {
  dateOfBirth?: string;
  address?: EmployeeAddress;
  documentPath?: string; // Path to uploaded W-9
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string; // Formula: firstName + " " + lastName
  email: string; // Must be unique
  phone?: string;
  title?: string; // e.g., "Case Manager", "Process Server"
  dateOfBirth?: string;
  licenseNumber?: string;
  licenseExpiration?: string;
  timezone?: string;
  isDefaultServer?: boolean; // Set as default server on new jobs
  active: boolean; // Only active employees should be selectable
  role: 'Owner' | 'Admin' | 'Limited' | 'Contact' | 'Custom';
  permissions: EmployeePermissions;
  address?: EmployeeAddress;
  serverPayables: ServerPayable[];
  processServerLicense?: ProcessServerLicense;
  driversLicense?: DriversLicense;
  vehicleInsurance?: VehicleInsurance;
  backgroundCheck?: BackgroundCheck;
  w9Form?: W9Form;
  createdDate: string; // ISO date string
  createdBy: string; // Reference to user ID who created this employee
  updatedAt?: string; // ISO date string of last update
  workspaceId: string; // Reference to workspace this employee belongs to
}

export interface CreateEmployeeData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  title?: string;
  dateOfBirth?: string;
  timezone?: string;
  isDefaultServer?: boolean;
  role?: 'Owner' | 'Admin' | 'Limited' | 'Contact' | 'Custom';
  permissions?: Partial<EmployeePermissions>;
  address?: EmployeeAddress;
  serverPayables?: ServerPayable[];
  processServerLicense?: ProcessServerLicense;
  driversLicense?: DriversLicense;
  vehicleInsurance?: VehicleInsurance;
  backgroundCheck?: BackgroundCheck;
  w9Form?: W9Form;
  workspaceId: string;
}

// Helper function to generate full name
export const generateFullName = (firstName: string, lastName: string): string => {
  return `${firstName.trim()} ${lastName.trim()}`.trim();
};

// Default permissions for each role
export const getDefaultPermissions = (role: Employee['role']): EmployeePermissions => {
  const basePermissions: EmployeePermissions = {
    manageJobs: false,
    viewAllJobs: false,
    viewActivity: false,
    createAttempts: false,
    deleteAttempts: false,
    manageInvoices: false,
    manageAffidavits: false,
    manageEmployees: false,
    manageServerPay: false,
  };

  switch (role) {
    case 'Owner':
      return Object.keys(basePermissions).reduce((perms, key) => {
        perms[key] = true;
        return perms;
      }, {} as EmployeePermissions);

    case 'Admin':
      return {
        ...basePermissions,
        manageJobs: true,
        viewAllJobs: true,
        viewActivity: true,
        createAttempts: true,
        deleteAttempts: true,
        manageInvoices: true,
        manageAffidavits: true,
        manageEmployees: true,
      };

    case 'Limited':
      return {
        ...basePermissions,
        viewAllJobs: true,
        viewActivity: true,
        createAttempts: true,
        manageAffidavits: true,
      };

    case 'Contact':
      return {
        ...basePermissions,
        viewActivity: true,
      };

    case 'Custom':
    default:
      return basePermissions;
  }
};

// Helper function to create new employee
export const createEmployee = (data: CreateEmployeeData, createdBy: string): Employee => {
  const id = `emp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const now = new Date().toISOString();
  const role = data.role || 'Limited';

  return {
    id,
    firstName: data.firstName,
    lastName: data.lastName,
    fullName: generateFullName(data.firstName, data.lastName),
    email: data.email,
    phone: data.phone,
    title: data.title,
    dateOfBirth: data.dateOfBirth,
    timezone: data.timezone,
    isDefaultServer: data.isDefaultServer || false,
    active: true, // Default to active
    role,
    permissions: data.permissions || getDefaultPermissions(role),
    address: data.address,
    serverPayables: data.serverPayables || [],
    processServerLicense: data.processServerLicense,
    driversLicense: data.driversLicense,
    vehicleInsurance: data.vehicleInsurance,
    backgroundCheck: data.backgroundCheck,
    w9Form: data.w9Form,
    createdDate: now,
    createdBy,
    updatedAt: now,
    workspaceId: data.workspaceId
  };
};
