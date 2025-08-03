export interface ServiceArea {
  countyName: string;
  state: string;
  zipCodes: string[];
  routinePrice: number;  // Standard service price
  rushPrice: number;     // Rush service price
  isActive: boolean;     // Whether this coverage area is active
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
  
  // Enhanced service areas
  serviceAreas: ServiceArea[];
  defaultRoutinePrice: number;  // Default pricing for new counties
  defaultRushPrice: number;     // Default rush pricing for new counties
  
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

export interface County {
  name: string;
  state: string;
  zipCodes: string[];
}

// Common Texas counties for the dropdown
export const TEXAS_COUNTIES: County[] = [
  { name: "Travis County", state: "TX", zipCodes: ["78660", "78726", "78727", "78728", "78750", "78753", "78754", "78758", "78759"] },
  { name: "Williamson County", state: "TX", zipCodes: ["78613", "78628", "78633", "78641", "78642", "78664", "78665", "78681", "78717", "78729"] },
  { name: "Smith County", state: "TX", zipCodes: ["75701", "75702", "75703", "75704", "75705", "75706", "75707", "75708", "75709", "75711", "75750", "75757", "75762", "75771", "75789", "75791", "75792"] },
  { name: "Gregg County", state: "TX", zipCodes: ["75601", "75602", "75603", "75604", "75605", "75641", "75647", "75662", "75693"] },
  { name: "Rusk County", state: "TX", zipCodes: ["75684"] },
  { name: "Van Zandt County", state: "TX", zipCodes: ["75790"] },
  { name: "Wood County", state: "TX", zipCodes: ["75773"] },
  { name: "Harris County", state: "TX", zipCodes: ["77001", "77002", "77003", "77004", "77005", "77006", "77007", "77008", "77009", "77010"] },
  { name: "Dallas County", state: "TX", zipCodes: ["75201", "75202", "75203", "75204", "75205", "75206", "75207", "75208", "75209", "75210"] },
  { name: "Tarrant County", state: "TX", zipCodes: ["76101", "76102", "76103", "76104", "76105", "76106", "76107", "76108", "76109", "76110"] },
  { name: "Bexar County", state: "TX", zipCodes: ["78201", "78202", "78203", "78204", "78205", "78206", "78207", "78208", "78209", "78210"] },
  { name: "Collin County", state: "TX", zipCodes: ["75001", "75002", "75003", "75006", "75007", "75009", "75010", "75013", "75014", "75015"] }
];

export const DEFAULT_ROUTINE_PRICE = 85.00;
export const DEFAULT_RUSH_PRICE = 120.00;
