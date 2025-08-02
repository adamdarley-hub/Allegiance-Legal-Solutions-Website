/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Migration API types
 */
export interface MigrationResponse {
  success: boolean;
  message?: string;
  error?: string;
}

export interface MigrationStatusResponse extends MigrationResponse {
  isRunning: boolean;
  currentStep: number;
  totalSteps: number;
  progress: number;
  details: string;
  completed: boolean;
  count?: number;
  startedAt?: string;
  completedAt?: string;
}

export interface MigrationDataResponse extends MigrationResponse {
  completed: boolean;
  migrationData?: {
    migratedAt: string;
    source: string;
    counts: {
      jobs: number;
      clients: number;
      servers: number;
      invoices: number;
      documents: number;
      attempts: number;
    };
  };
}
