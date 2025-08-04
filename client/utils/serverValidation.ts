type ServerWorkStatus = 'preferred' | 'neutral' | 'blacklisted';

interface Server {
  id: string;
  name: string;
  workStatus: ServerWorkStatus;
  workStatusReason?: string;
}

// Validation for job assignment
export const validateServerForJobAssignment = (server: Server): { 
  isValid: boolean; 
  message?: string; 
  severity?: 'error' | 'warning' | 'info';
} => {
  if (server.workStatus === 'blacklisted') {
    return {
      isValid: false,
      message: `${server.name} is blacklisted and cannot be assigned to new jobs.${server.workStatusReason ? ` Reason: ${server.workStatusReason}` : ''}`,
      severity: 'error'
    };
  }

  if (server.workStatus === 'preferred') {
    return {
      isValid: true,
      message: `${server.name} is a preferred server for this region.`,
      severity: 'info'
    };
  }

  return { isValid: true };
};

// Filter servers for job assignment (excludes blacklisted)
export const getAvailableServersForAssignment = (servers: Server[]): Server[] => {
  return servers.filter(server => server.workStatus !== 'blacklisted');
};

// Sort servers by preference for auto-assignment
export const sortServersByPreference = (servers: Server[]): Server[] => {
  return [...servers].sort((a, b) => {
    // Preferred servers first
    if (a.workStatus === 'preferred' && b.workStatus !== 'preferred') return -1;
    if (b.workStatus === 'preferred' && a.workStatus !== 'preferred') return 1;
    
    // Neutral servers second
    if (a.workStatus === 'neutral' && b.workStatus === 'blacklisted') return -1;
    if (b.workStatus === 'neutral' && a.workStatus === 'blacklisted') return 1;
    
    // Blacklisted servers last (though they should be filtered out)
    return 0;
  });
};

// Get servers with warnings for display
export const getServersWithWarnings = (servers: Server[]): Array<Server & { warning?: string }> => {
  return servers.map(server => {
    const validation = validateServerForJobAssignment(server);
    return {
      ...server,
      warning: validation.severity === 'error' ? validation.message : undefined
    };
  });
};

// Count servers by status
export const getServerStatusCounts = (servers: Server[]) => {
  return {
    preferred: servers.filter(s => s.workStatus === 'preferred').length,
    neutral: servers.filter(s => s.workStatus === 'neutral').length,
    blacklisted: servers.filter(s => s.workStatus === 'blacklisted').length,
    total: servers.length
  };
};
