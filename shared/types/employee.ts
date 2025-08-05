// Employee data structure for case managers and process servers

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string; // Formula: firstName + " " + lastName
  email: string; // Must be unique
  phone?: string;
  title?: string; // e.g., "Case Manager", "Process Server"
  active: boolean; // Only active employees should be selectable
  createdDate: string; // ISO date string
  createdBy: string; // Reference to user ID who created this employee
  permissions?: string[]; // Optional system permissions
  credentials?: string[]; // e.g., "Certified Texas Process Server", "Notary Public"
  driversLicense?: string; // License number or description
  insurance?: string; // File path or reference to insurance document
  backgroundCheck?: string; // File path or reference to background check document
  backgroundCheckDate?: string; // ISO date string of last background screening
  licenseExpiration?: string; // ISO date string for license expiration
  updatedAt?: string; // ISO date string of last update
  workspaceId: string; // Reference to workspace this employee belongs to
}

export interface CreateEmployeeData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  title?: string;
  permissions?: string[];
  credentials?: string[];
  driversLicense?: string;
  backgroundCheckDate?: string;
  licenseExpiration?: string;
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
