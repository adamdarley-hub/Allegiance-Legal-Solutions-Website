// Job numbering utility functions

export interface JobNumberingConfig {
  prefix: string;
  startingNumber: number;
  currentNumber: number;
  numberLength: number;
  format: 'prefix-number' | 'number-prefix' | 'number-only';
  separator: string;
}

export const generateJobNumber = (config: JobNumberingConfig): string => {
  const paddedNumber = config.currentNumber.toString().padStart(config.numberLength, '0');
  const separator = config.separator === 'none' ? '' : config.separator;

  switch (config.format) {
    case 'prefix-number':
      return `${config.prefix}${separator}${paddedNumber}`;
    case 'number-prefix':
      return `${paddedNumber}${separator}${config.prefix}`;
    case 'number-only':
      return paddedNumber;
    default:
      return `${config.prefix}${separator}${paddedNumber}`;
  }
};

export const getNextJobNumber = async (workspaceId?: string): Promise<string> => {
  try {
    if (!workspaceId) {
      workspaceId = localStorage.getItem('workspaceId') || '';
    }

    // If no workspaceId (client user), use default settings
    if (!workspaceId) {
      const defaultConfig: JobNumberingConfig = {
        prefix: 'CLT',
        startingNumber: 1000,
        currentNumber: 1000 + Math.floor(Math.random() * 1000), // Random number for clients
        numberLength: 4,
        format: 'prefix-number',
        separator: '-'
      };
      return generateJobNumber(defaultConfig);
    }

    // Fetch workspace settings for workspace owners
    const response = await fetch(`/api/workspaces/${workspaceId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch workspace settings');
    }

    const result = await response.json();
    if (!result.success || !result.workspace) {
      throw new Error('Failed to get workspace data');
    }

    const workspace = result.workspace;
    
    // Validate workspace data
    if (!workspace || typeof workspace !== 'object') {
      console.warn('Invalid workspace data, using defaults');
      const defaultConfig: JobNumberingConfig = {
        prefix: 'PS',
        startingNumber: 1000,
        currentNumber: 1000,
        numberLength: 4,
        format: 'prefix-number',
        separator: '-'
      };
      return generateJobNumber(defaultConfig);
    }

    // Extract job numbering config with defaults
    const config: JobNumberingConfig = {
      prefix: workspace.jobNumberPrefix || 'PS',
      startingNumber: workspace.jobNumberStarting || 1000,
      currentNumber: workspace.jobNumberCurrent || workspace.jobNumberStarting || 1000,
      numberLength: workspace.jobNumberLength || 4,
      format: workspace.jobNumberFormat || 'prefix-number',
      separator: workspace.jobNumberSeparator || '-'
    };
    
    // Generate the job number
    const jobNumber = generateJobNumber(config);
    
    // Only update workspace job counter for workspace owners (clients don't have workspaceId)
    if (workspaceId) {
      // Increment current number for next job
      const updatedWorkspace = {
        ...workspace,
        jobNumberCurrent: config.currentNumber + 1
      };

      // Update workspace with new current number
      await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedWorkspace)
      });
    }
    
    return jobNumber;
    
  } catch (error) {
    console.error('Failed to generate job number:', error);
    // Fallback to date-based number that's more readable
    const now = new Date();
    const dateStr = now.getFullYear().toString().slice(-2) +
                    (now.getMonth() + 1).toString().padStart(2, '0') +
                    now.getDate().toString().padStart(2, '0');
    const timeStr = now.getHours().toString().padStart(2, '0') +
                    now.getMinutes().toString().padStart(2, '0');
    return `JOB-${dateStr}-${timeStr}`;
  }
};

export const validateJobNumberConfig = (config: Partial<JobNumberingConfig>): string[] => {
  const errors: string[] = [];
  
  if (config.prefix && config.prefix.length > 10) {
    errors.push('Prefix must be 10 characters or less');
  }
  
  if (config.prefix && !/^[A-Z0-9]+$/.test(config.prefix)) {
    errors.push('Prefix can only contain letters and numbers');
  }
  
  if (config.startingNumber && config.startingNumber < 1) {
    errors.push('Starting number must be greater than 0');
  }
  
  if (config.numberLength && (config.numberLength < 1 || config.numberLength > 10)) {
    errors.push('Number length must be between 1 and 10');
  }
  
  return errors;
};

export const previewJobNumber = (config: JobNumberingConfig, increment: number = 0): string => {
  const tempConfig = { ...config, currentNumber: config.currentNumber + increment };
  return generateJobNumber(tempConfig);
};
