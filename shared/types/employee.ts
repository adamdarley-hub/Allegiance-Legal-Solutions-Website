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

// Helper function to create new employee
export const createEmployee = (data: CreateEmployeeData, createdBy: string): Employee => {
  const id = `emp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const now = new Date().toISOString();
  
  return {
    id,
    firstName: data.firstName,
    lastName: data.lastName,
    fullName: generateFullName(data.firstName, data.lastName),
    email: data.email,
    phone: data.phone,
    title: data.title,
    active: true, // Default to active
    createdDate: now,
    createdBy,
    permissions: data.permissions || [],
    credentials: data.credentials || [],
    driversLicense: data.driversLicense,
    backgroundCheckDate: data.backgroundCheckDate,
    licenseExpiration: data.licenseExpiration,
    updatedAt: now,
    workspaceId: data.workspaceId
  };
};
