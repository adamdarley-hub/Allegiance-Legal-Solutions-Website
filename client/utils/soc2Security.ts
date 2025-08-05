// SOC 2 Compliance Security Utilities
// Handles data sanitization, validation, audit logging, and access control

export interface AuditEvent {
  eventType: string;
  userId: string;
  userRole: string;
  timestamp: string;
  resource: string;
  action: string;
  clientIp?: string;
  userAgent?: string;
  details?: Record<string, any>;
}

export interface UserSession {
  userId: string;
  role: 'admin' | 'client' | 'server' | 'viewer';
  permissions: string[];
  sessionExpiry: number;
  lastActivity: number;
}

// Data sanitization to prevent XSS and injection attacks
export const sanitizeInput = (input: string): string => {
  if (!input || typeof input !== 'string') return '';
  
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
    .replace(/javascript:/gi, '') // Remove javascript: URLs
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .replace(/[<>'"]/g, (char) => { // Escape HTML characters
      const escapes: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;'
      };
      return escapes[char] || char;
    })
    .trim();
};

// Validate email format
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 320; // RFC 5321 limit
};

// Validate phone number (flexible format)
export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^[\+]?[1-9]?[\d\s\-\(\)\.]{7,15}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

// Validate ZIP code (US format)
export const validateZipCode = (zip: string): boolean => {
  const zipRegex = /^\d{5}(-\d{4})?$/;
  return zipRegex.test(zip);
};

// PII data masking for logs and display
export const maskPII = (data: string, type: 'email' | 'phone' | 'ssn' | 'address' = 'email'): string => {
  if (!data) return '';
  
  switch (type) {
    case 'email':
      const [local, domain] = data.split('@');
      if (!domain) return '***@***.***';
      return `${local.charAt(0)}***@${domain}`;
    
    case 'phone':
      const digits = data.replace(/\D/g, '');
      if (digits.length >= 10) {
        return `(***) ***-${digits.slice(-4)}`;
      }
      return '***-***-****';
    
    case 'address':
      const words = data.split(' ');
      if (words.length > 2) {
        return `${words[0]} *** ${words[words.length - 1]}`;
      }
      return '*** *** ***';
    
    default:
      return '***';
  }
};

// Role-based access control
export const hasPermission = (userRole: string, requiredPermission: string): boolean => {
  const permissions: Record<string, string[]> = {
    admin: ['read', 'write', 'delete', 'manage_users', 'view_pii', 'export_data', 'audit_logs'],
    client: ['read_own', 'write_own', 'view_jobs'],
    server: ['read_assigned', 'update_status', 'view_jobs'],
    viewer: ['read']
  };
  
  return permissions[userRole]?.includes(requiredPermission) || false;
};

// Audit logging function
export const logAuditEvent = async (event: Omit<AuditEvent, 'timestamp'>): Promise<void> => {
  const auditEvent: AuditEvent = {
    ...event,
    timestamp: new Date().toISOString(),
    clientIp: await getClientIP(),
    userAgent: navigator.userAgent
  };
  
  // Remove sensitive data from audit logs
  const sanitizedEvent = {
    ...auditEvent,
    details: auditEvent.details ? sanitizePIIFromObject(auditEvent.details) : undefined
  };
  
  try {
    // Skip audit logging if FullStory is detected to prevent fetch interference
    if (typeof window !== 'undefined' &&
        (window.FS ||
         document.querySelector('script[src*="fullstory"]') ||
         window.location.href.includes('fullstory.com') ||
         window.location.href.includes('edge.fullstory.com'))) {
      // Store in local storage as fallback when FullStory is detected
      const failedLogs = JSON.parse(localStorage.getItem('soc2_failed_audits') || '[]');
      failedLogs.push(sanitizedEvent);
      localStorage.setItem('soc2_failed_audits', JSON.stringify(failedLogs));
      return;
    }

    // Send to secure audit endpoint with timeout protection
    const fetchPromise = fetch('/api/audit/log', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Audit-Token': await getAuditToken()
      },
      body: JSON.stringify(sanitizedEvent)
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Audit logging timeout')), 5000);
    });

    await Promise.race([fetchPromise, timeoutPromise]);
  } catch (error) {
    // Silently handle errors to prevent blocking UI
    // Fallback: store in secure local storage for retry
    const failedLogs = JSON.parse(localStorage.getItem('soc2_failed_audits') || '[]');
    failedLogs.push(sanitizedEvent);
    localStorage.setItem('soc2_failed_audits', JSON.stringify(failedLogs));
  }
};

// Remove PII from objects for logging
const sanitizePIIFromObject = (obj: Record<string, any>): Record<string, any> => {
  const sensitiveFields = ['email', 'phone', 'ssn', 'address', 'notes', 'password'];
  const sanitized = { ...obj };
  
  Object.keys(sanitized).forEach(key => {
    if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
      sanitized[key] = '***REDACTED***';
    }
  });
  
  return sanitized;
};

// Session management
export const validateSession = (): UserSession | null => {
  // First check if main auth is still valid
  const authToken = localStorage.getItem('authToken');
  const userId = localStorage.getItem('userId');
  const userRole = localStorage.getItem('userRole');
  const clientEmail = localStorage.getItem('clientEmail');

  if (!authToken || !userId || !userRole) {
    return null; // No main auth, don't clear anything
  }

  const sessionData = sessionStorage.getItem('soc2_session');
  if (!sessionData) {
    // SOC2 session missing but main auth exists - recreate SOC2 session
    const newSession: UserSession = {
      userId: clientEmail || userId,
      role: userRole as 'admin' | 'client' | 'server' | 'viewer',
      permissions: [],
      sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
      lastActivity: Date.now()
    };
    sessionStorage.setItem('soc2_session', JSON.stringify(newSession));
    return newSession;
  }

  try {
    const session: UserSession = JSON.parse(sessionData);
    const now = Date.now();

    // Check session expiry - recreate if expired but main auth exists
    if (now > session.sessionExpiry) {
      const newSession: UserSession = {
        userId: clientEmail || userId,
        role: userRole as 'admin' | 'client' | 'server' | 'viewer',
        permissions: session.permissions || [],
        sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
        lastActivity: Date.now()
      };
      sessionStorage.setItem('soc2_session', JSON.stringify(newSession));
      return newSession;
    }

    // Check activity timeout (2 hours instead of 30 minutes)
    if (now - session.lastActivity > 2 * 60 * 60 * 1000) {
      const newSession: UserSession = {
        userId: clientEmail || userId,
        role: userRole as 'admin' | 'client' | 'server' | 'viewer',
        permissions: session.permissions || [],
        sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
        lastActivity: Date.now()
      };
      sessionStorage.setItem('soc2_session', JSON.stringify(newSession));
      return newSession;
    }

    // Update last activity
    session.lastActivity = now;
    sessionStorage.setItem('soc2_session', JSON.stringify(session));

    return session;
  } catch {
    // Parse error - recreate session if main auth exists
    const newSession: UserSession = {
      userId: clientEmail || userId,
      role: userRole as 'admin' | 'client' | 'server' | 'viewer',
      permissions: [],
      sessionExpiry: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
      lastActivity: Date.now()
    };
    sessionStorage.setItem('soc2_session', JSON.stringify(newSession));
    return newSession;
  }
};

export const clearSession = (): void => {
  sessionStorage.removeItem('soc2_session');
  sessionStorage.removeItem('soc2_cache');

  // Clear any sensitive form data
  const forms = document.querySelectorAll('form');
  forms.forEach(form => form.reset());
};

// Secure form submission
export const secureSubmit = async (
  endpoint: string, 
  data: Record<string, any>, 
  eventType: string
): Promise<any> => {
  const session = validateSession();
  if (!session) {
    throw new Error('Session expired. Please log in again.');
  }
  
  // Sanitize input data
  const sanitizedData = Object.keys(data).reduce((acc, key) => {
    if (typeof data[key] === 'string') {
      acc[key] = sanitizeInput(data[key]);
    } else {
      acc[key] = data[key];
    }
    return acc;
  }, {} as Record<string, any>);
  
  // Log the submission attempt
  await logAuditEvent({
    eventType,
    userId: session.userId,
    userRole: session.role,
    resource: endpoint,
    action: 'submit',
    details: { dataKeys: Object.keys(sanitizedData) }
  });
  
  try {
    // Check for FullStory interference
    if (typeof window !== 'undefined' &&
        (window.FS ||
         document.querySelector('script[src*="fullstory"]') ||
         window.location.href.includes('fullstory.com') ||
         window.location.href.includes('edge.fullstory.com'))) {
      throw new Error('FullStory detected - cannot perform secure submission');
    }

    // Use Promise.race with timeout to handle FullStory interference
    const fetchPromise = fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await getSecureToken()}`,
        'X-Session-ID': session.userId,
        'X-Request-ID': generateRequestId()
      },
      body: JSON.stringify(sanitizedData)
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Secure submission timeout')), 10000);
    });

    const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    
    // Log successful submission
    await logAuditEvent({
      eventType: `${eventType}_success`,
      userId: session.userId,
      userRole: session.role,
      resource: endpoint,
      action: 'submit_success'
    });
    
    return result;
    
  } catch (error) {
    // Log failed submission
    await logAuditEvent({
      eventType: `${eventType}_failed`,
      userId: session.userId,
      userRole: session.role,
      resource: endpoint,
      action: 'submit_failed',
      details: { error: (error as Error).message }
    });
    
    throw error;
  }
};

// Utility functions
const getClientIP = async (): Promise<string> => {
  // Skip IP lookup if FullStory is detected to prevent fetch interference
  if (typeof window !== 'undefined' &&
      (window.FS ||
       document.querySelector('script[src*="fullstory"]') ||
       window.location.href.includes('fullstory.com') ||
       window.location.href.includes('edge.fullstory.com'))) {
    return 'fullstory-detected';
  }

  try {
    // Use Promise.race with timeout to handle FullStory interference
    const fetchPromise = fetch('/api/client-ip');
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout')), 3000);
    });

    const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

    if (response.ok) {
      const data = await response.json();
      return data.ip || 'unknown';
    } else {
      return 'unknown';
    }
  } catch {
    return 'unknown';
  }
};

const getAuditToken = async (): Promise<string> => {
  // In production, this would be a secure JWT token
  return 'audit-token-placeholder';
};

const getSecureToken = async (): Promise<string> => {
  // In production, this would be a secure JWT token
  return sessionStorage.getItem('auth_token') || '';
};

const generateRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Input validation rules
export const validationRules = {
  required: (value: any) => value !== null && value !== undefined && value !== '',
  email: (value: string) => validateEmail(value),
  phone: (value: string) => validatePhone(value),
  zipCode: (value: string) => validateZipCode(value),
  maxLength: (max: number) => (value: string) => value.length <= max,
  minLength: (min: number) => (value: string) => value.length >= min,
  noScript: (value: string) => !/<script/i.test(value)
};

// Form field validation
export const validateField = (
  value: any, 
  rules: Array<(val: any) => boolean>, 
  fieldName: string
): { isValid: boolean; error?: string } => {
  for (const rule of rules) {
    if (!rule(value)) {
      return {
        isValid: false,
        error: getValidationError(rule.name, fieldName)
      };
    }
  }
  return { isValid: true };
};

const getValidationError = (ruleName: string, fieldName: string): string => {
  const errors: Record<string, string> = {
    required: `${fieldName} is required`,
    email: 'Please enter a valid email address',
    phone: 'Please enter a valid phone number',
    zipCode: 'Please enter a valid ZIP code',
    maxLength: `${fieldName} is too long`,
    minLength: `${fieldName} is too short`,
    noScript: `${fieldName} contains invalid characters`
  };
  
  return errors[ruleName] || `${fieldName} is invalid`;
};
