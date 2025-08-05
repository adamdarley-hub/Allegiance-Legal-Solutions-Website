export type AttemptOutcome = 
  | 'served'
  | 'no_answer'
  | 'refused'
  | 'bad_address'
  | 'not_home'
  | 'business_closed'
  | 'security_refused'
  | 'gated_no_access'
  | 'moved'
  | 'deceased'
  | 'substitute_served'
  | 'posted'
  | 'left_with_adult'
  | 'other';

export type AttemptType = 
  | 'personal'
  | 'substitute'
  | 'posting'
  | 'certified_mail'
  | 'publication'
  | 'other';

export type ContactRelationship = 
  | 'self'
  | 'spouse'
  | 'child'
  | 'parent'
  | 'sibling'
  | 'roommate'
  | 'employee'
  | 'receptionist'
  | 'neighbor'
  | 'security'
  | 'property_manager'
  | 'unknown'
  | 'other';

export interface AttemptLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  county?: string;
  capturedAt: string;
  method: 'gps' | 'radar' | 'manual';
}

export interface AttemptPhoto {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  caption?: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface AttemptContact {
  name?: string;
  relationship: ContactRelationship;
  relationshipOther?: string; // if relationship is 'other'
  description?: string;
  approximateAge?: number;
  genderPresentation?: 'male' | 'female' | 'nonbinary' | 'unknown';
}

export interface ServeAttempt {
  id: string;
  jobId: string;
  attemptNumber: number; // Sequential number for this job
  
  // Timestamp
  attemptedAt: string;
  
  // Location
  location: AttemptLocation;
  
  // Outcome
  outcome: AttemptOutcome;
  outcomeOther?: string; // if outcome is 'other'
  
  // Type of attempt
  attemptType: AttemptType;
  attemptTypeOther?: string; // if attemptType is 'other'
  
  // Contact information
  contact?: AttemptContact;
  
  // Media and notes
  photos: AttemptPhoto[];
  notes: string;
  voiceNotes?: {
    filename: string;
    url: string;
    duration: number; // in seconds
    transcription?: string;
  }[];
  
  // Metadata
  createdBy: string; // user ID
  createdByName: string; // user display name
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
  
  // Status tracking
  isSuccessful: boolean; // true if outcome indicates successful service
  requiresFollowUp: boolean;
  
  // Device/source info
  deviceInfo?: {
    userAgent?: string;
    platform?: string;
    isMobile: boolean;
    location?: string; // general location like "iPhone Safari" or "Desktop Chrome"
  };
  
  // Audit
  editHistory?: AttemptEditHistory[];
}

export interface AttemptEditHistory {
  editedAt: string;
  editedBy: string;
  editedByName: string;
  changes: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
  reason?: string;
}

export interface AttemptSummary {
  totalAttempts: number;
  successfulAttempts: number;
  lastAttemptAt?: string;
  lastOutcome?: AttemptOutcome;
  outcomes: Record<AttemptOutcome, number>;
  uniqueLocations: number;
  hasPhotos: boolean;
  requiresFollowUp: boolean;
}

export interface AttemptFilters {
  outcomes?: AttemptOutcome[];
  attemptTypes?: AttemptType[];
  dateRange?: {
    from?: string;
    to?: string;
  };
  hasPhotos?: boolean;
  isSuccessful?: boolean;
  requiresFollowUp?: boolean;
  createdBy?: string[];
}

// Helper functions for attempt outcomes
export const ATTEMPT_OUTCOME_LABELS: Record<AttemptOutcome, string> = {
  served: 'Successfully Served',
  no_answer: 'No Answer',
  refused: 'Refused Service',
  bad_address: 'Bad/Invalid Address',
  not_home: 'Not Home',
  business_closed: 'Business Closed',
  security_refused: 'Security Refused Entry',
  gated_no_access: 'Gated Community - No Access',
  moved: 'Moved/No Longer Resides',
  deceased: 'Deceased',
  substitute_served: 'Substitute Service',
  posted: 'Posted Service',
  left_with_adult: 'Left with Competent Adult',
  other: 'Other'
};

export const ATTEMPT_TYPE_LABELS: Record<AttemptType, string> = {
  personal: 'Personal Service',
  substitute: 'Substitute Service',
  posting: 'Posted Service',
  certified_mail: 'Certified Mail',
  publication: 'Service by Publication',
  other: 'Other'
};

export const CONTACT_RELATIONSHIP_LABELS: Record<ContactRelationship, string> = {
  self: 'The Individual (Self)',
  spouse: 'Spouse/Partner',
  child: 'Child',
  parent: 'Parent',
  sibling: 'Sibling',
  roommate: 'Roommate',
  employee: 'Employee',
  receptionist: 'Receptionist',
  neighbor: 'Neighbor',
  security: 'Security Personnel',
  property_manager: 'Property Manager',
  unknown: 'Unknown Person',
  other: 'Other'
};

// Helper functions
export const isSuccessfulOutcome = (outcome: AttemptOutcome): boolean => {
  return ['served', 'substitute_served', 'posted', 'left_with_adult'].includes(outcome);
};

export const requiresFollowUpOutcome = (outcome: AttemptOutcome): boolean => {
  return ['no_answer', 'not_home', 'business_closed', 'security_refused', 'gated_no_access'].includes(outcome);
};

export const getOutcomeBadgeColor = (outcome: AttemptOutcome): string => {
  if (isSuccessfulOutcome(outcome)) return 'bg-green-100 text-green-800 border-green-200';
  if (requiresFollowUpOutcome(outcome)) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  return 'bg-red-100 text-red-800 border-red-200';
};

export const getOutcomeIcon = (outcome: AttemptOutcome): string => {
  switch (outcome) {
    case 'served': return '✅';
    case 'substitute_served': return '👥';
    case 'posted': return '📋';
    case 'left_with_adult': return '👤';
    case 'no_answer': return '🔇';
    case 'refused': return '❌';
    case 'bad_address': return '📍';
    case 'not_home': return '🏠';
    case 'business_closed': return '🏢';
    case 'security_refused': return '🛡️';
    case 'gated_no_access': return '🚪';
    case 'moved': return '📦';
    case 'deceased': return '⚰️';
    case 'other': return '❓';
    default: return '📄';
  }
};
