export interface ZipServiceArea {
  zipCode: string;
  city?: string;
  county?: string;
  state: string;
  routinePrice: number;  // Standard service price
  rushPrice: number;     // Rush service price
  isActive: boolean;     // Whether this ZIP coverage is active
}

export interface CountyServiceArea {
  county: string;
  state: string;
  routinePrice: number;  // Default county price
  rushPrice: number;     // Default county rush price
  zipCodes: CountyZipCode[];  // All ZIP codes in this county
  isActive: boolean;     // Whether this county coverage is active
}

export interface CountyZipCode {
  zipCode: string;
  city: string;
  isActive: boolean;     // Whether this specific ZIP is covered
  customRoutinePrice?: number;  // Optional custom price for this ZIP
  customRushPrice?: number;     // Optional custom rush price for this ZIP
}

export interface EnhancedServer {
  id: string;
  workspaceId: string;
  name: string;
  firstName: string;
  lastName: string;
  companyName?: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  hourlyRate?: number;

  // ZIP-based service areas (legacy)
  zipServiceAreas: ZipServiceArea[];

  // County-based service areas (new approach)
  countyServiceAreas?: CountyServiceArea[];

  defaultRoutinePrice: number;  // Default pricing for new counties/ZIP codes
  defaultRushPrice: number;     // Default rush pricing for new counties/ZIP codes

  // Legacy field for backward compatibility
  serviceAreasText?: string;    // Text description of service areas

  specializations?: string;
  certifications?: string;
  status: 'active' | 'inactive' | 'suspended';
  rating: number;
  completedJobs: number;
  totalEarnings: number;
  createdAt: string;
  updatedAt: string;
}

export interface ZipCodeInfo {
  zipCode: string;
  city: string;
  county: string;
  state: string;
}

// Common Texas ZIP codes for quick selection
export const TEXAS_ZIP_CODES: ZipCodeInfo[] = [
  // Austin/Travis County
  { zipCode: "78660", city: "Pflugerville", county: "Travis County", state: "TX" },
  { zipCode: "78726", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78727", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78728", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78750", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78753", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78754", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78758", city: "Austin", county: "Travis County", state: "TX" },
  { zipCode: "78759", city: "Austin", county: "Travis County", state: "TX" },

  // Williamson County
  { zipCode: "78613", city: "Cedar Park", county: "Williamson County", state: "TX" },
  { zipCode: "78628", city: "Georgetown", county: "Williamson County", state: "TX" },
  { zipCode: "78633", city: "Georgetown", county: "Williamson County", state: "TX" },
  { zipCode: "78641", city: "Leander", county: "Williamson County", state: "TX" },
  { zipCode: "78642", city: "Liberty Hill", county: "Williamson County", state: "TX" },
  { zipCode: "78664", city: "Round Rock", county: "Williamson County", state: "TX" },
  { zipCode: "78665", city: "Round Rock", county: "Williamson County", state: "TX" },
  { zipCode: "78681", city: "Round Rock", county: "Williamson County", state: "TX" },
  { zipCode: "78717", city: "Austin", county: "Williamson County", state: "TX" },
  { zipCode: "78729", city: "Austin", county: "Williamson County", state: "TX" },

  // East Texas
  { zipCode: "75701", city: "Tyler", county: "Smith County", state: "TX" },
  { zipCode: "75702", city: "Tyler", county: "Smith County", state: "TX" },
  { zipCode: "75703", city: "Tyler", county: "Smith County", state: "TX" },
  { zipCode: "75601", city: "Longview", county: "Gregg County", state: "TX" },
  { zipCode: "75602", city: "Longview", county: "Gregg County", state: "TX" },
  { zipCode: "75603", city: "Longview", county: "Gregg County", state: "TX" },

  // Major cities
  { zipCode: "77001", city: "Houston", county: "Harris County", state: "TX" },
  { zipCode: "77002", city: "Houston", county: "Harris County", state: "TX" },
  { zipCode: "77003", city: "Houston", county: "Harris County", state: "TX" },
  { zipCode: "75201", city: "Dallas", county: "Dallas County", state: "TX" },
  { zipCode: "75202", city: "Dallas", county: "Dallas County", state: "TX" },
  { zipCode: "75203", city: "Dallas", county: "Dallas County", state: "TX" },
  { zipCode: "78201", city: "San Antonio", county: "Bexar County", state: "TX" },
  { zipCode: "78202", city: "San Antonio", county: "Bexar County", state: "TX" },
  { zipCode: "78203", city: "San Antonio", county: "Bexar County", state: "TX" }
];

export const DEFAULT_ROUTINE_PRICE = 0;
export const DEFAULT_RUSH_PRICE = 0;

// Legacy ServiceArea interface for backward compatibility
export interface ServiceArea {
  countyName: string;
  state: string;
  zipCodes: string[];
  routinePrice: number;
  rushPrice: number;
  isActive: boolean;
}
