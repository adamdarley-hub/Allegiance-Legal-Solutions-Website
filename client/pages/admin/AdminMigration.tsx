import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, CheckCircle, Download, Database, Upload, FileText } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface MigrationStats {
  jobs: number;
  clients: number;
  servers: number;
  invoices: number;
  documents: number;
  attempts: number;
}

interface MigrationStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  progress: number;
  details?: string;
  count?: number;
}

const AdminMigration: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('https://www.servemanager.com/api');
  const [isValidating, setIsValidating] = useState(false);
  const [isValidated, setIsValidated] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationCompleted, setMigrationCompleted] = useState(false);
  const [migrationStats, setMigrationStats] = useState<MigrationStats | null>(null);
  const [currentStep, setCurrentStep] = useState(0);

  const [migrationSteps, setMigrationSteps] = useState<MigrationStep[]>([
    {
      id: 'validate',
      title: 'Validate API Connection',
      description: 'Testing connection to ServeManager API',
      status: 'pending',
      progress: 0
    },
    {
      id: 'fetch-data',
      title: 'Fetch Data from ServeManager',
      description: 'Downloading all jobs, clients, servers, and invoices',
      status: 'pending',
      progress: 0
    },
    {
      id: 'migrate-documents',
      title: 'Migrate Documents',
      description: 'Downloading and storing document files',
      status: 'pending',
      progress: 0
    },
    {
      id: 'create-local-db',
      title: 'Create Local Database',
      description: 'Setting up local data storage',
      status: 'pending',
      progress: 0
    },
    {
      id: 'finalize',
      title: 'Finalize Migration',
      description: 'Switching to local data mode',
      status: 'pending',
      progress: 0
    }
  ]);

  const updateStepStatus = (stepId: string, status: MigrationStep['status'], progress: number = 0, details?: string, count?: number) => {
    setMigrationSteps(prev => prev.map(step => 
      step.id === stepId 
        ? { ...step, status, progress, details, count }
        : step
    ));
  };

  const validateApiKey = async () => {
    if (!apiKey.trim()) {
      toast.error('Please enter your ServeManager API key');
      return;
    }

    setIsValidating(true);
    updateStepStatus('validate', 'running', 20);

    try {
      // Test API connection
      const response = await fetch('/api/servemanager/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, baseUrl })
      });

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to validate API key');
      }

      updateStepStatus('validate', 'completed', 100, 'API connection successful');
      setIsValidated(true);
      toast.success('API key validated successfully!');

      // Get data counts for preview
      await fetchDataCounts();

    } catch (error) {
      updateStepStatus('validate', 'error', 0, error instanceof Error ? error.message : 'Validation failed');
      toast.error('Failed to validate API key');
    } finally {
      setIsValidating(false);
    }
  };

  const fetchDataCounts = async () => {
    try {
      // Temporarily save API config for counting
      await fetch('/api/servemanager/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serveManagerApiKey: apiKey,
          serveManagerBaseUrl: baseUrl
        })
      });

      // Get counts from each endpoint - using allSettled to prevent single failures from breaking everything
      const [jobsRes, clientsRes, serversRes, invoicesRes] = await Promise.allSettled([
        fetch('/api/servemanager/jobs?fetchAll=true').then(r => r.ok ? r.json() : { jobs: [] }),
        fetch('/api/servemanager/clients').then(r => r.ok ? r.json() : { clients: [] }),
        fetch('/api/servemanager/servers').then(r => r.ok ? r.json() : { servers: [] }),
        fetch('/api/servemanager/invoices').then(r => r.ok ? r.json() : { invoices: [] })
      ]);

      const stats: MigrationStats = {
        jobs: (jobsRes.status === 'fulfilled' ? jobsRes.value.jobs?.length : 0) || 0,
        clients: (clientsRes.status === 'fulfilled' ? clientsRes.value.clients?.length : 0) || 0,
        servers: (serversRes.status === 'fulfilled' ? serversRes.value.servers?.length : 0) || 0,
        invoices: (invoicesRes.status === 'fulfilled' ? invoicesRes.value.invoices?.length : 0) || 0,
        documents: 0, // Will be calculated during migration
        attempts: 0   // Will be calculated during migration
      };

      setMigrationStats(stats);
      
    } catch (error) {
      console.error('Failed to fetch data counts:', error);
      toast.error('Failed to fetch data preview');
    }
  };

  const startMigration = async () => {
    if (!isValidated) {
      toast.error('Please validate your API key first');
      return;
    }

    setIsMigrating(true);
    setCurrentStep(1);

    try {
      // Step 1: Fetch all data from ServeManager
      updateStepStatus('fetch-data', 'running', 10);
      
      const migrationResponse = await fetch('/api/migration/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, baseUrl })
      });

      if (!migrationResponse.ok) {
        throw new Error('Failed to start migration');
      }

      // Poll for migration progress
      await pollMigrationProgress();

    } catch (error) {
      toast.error('Migration failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
      setIsMigrating(false);
    }
  };

  const pollMigrationProgress = async () => {
    const pollInterval = setInterval(async () => {
      try {
        const statusResponse = await fetch('/api/migration/status');
        const status = await statusResponse.json();

        if (status.currentStep) {
          setCurrentStep(status.currentStep);
          
          // Update step statuses based on progress
          migrationSteps.forEach((step, index) => {
            if (index < status.currentStep - 1) {
              updateStepStatus(step.id, 'completed', 100);
            } else if (index === status.currentStep - 1) {
              updateStepStatus(step.id, 'running', status.progress || 0, status.details, status.count);
            }
          });

          if (status.completed) {
            clearInterval(pollInterval);
            setMigrationCompleted(true);
            setIsMigrating(false);
            
            // Update all steps as completed
            migrationSteps.forEach(step => {
              updateStepStatus(step.id, 'completed', 100);
            });

            toast.success('Migration completed successfully!');
          }

          if (status.error) {
            clearInterval(pollInterval);
            throw new Error(status.error);
          }
        }
      } catch (error) {
        clearInterval(pollInterval);
        setIsMigrating(false);
        toast.error('Migration monitoring failed');
      }
    }, 1000);
  };

  const getStatusIcon = (status: MigrationStep['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'running':
        return <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <div className="w-5 h-5 border-2 border-gray-300 rounded-full" />;
    }
  };

  const getStatusColor = (status: MigrationStep['status']) => {
    switch (status) {
      case 'completed': return 'text-green-700';
      case 'running': return 'text-blue-700';
      case 'error': return 'text-red-700';
      default: return 'text-gray-500';
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">ServeManager Data Migration</h1>
        <p className="text-gray-600">
          Import your data from ServeManager for the last time. After migration, all data will be stored locally.
        </p>
      </div>

      {!migrationCompleted ? (
        <div className="space-y-6">
          {/* API Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                ServeManager API Configuration
              </CardTitle>
              <CardDescription>
                Enter your ServeManager API credentials to begin the migration process.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="apiKey">API Key</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder="Your ServeManager API key"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    disabled={isValidated || isMigrating}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="baseUrl">API Base URL</Label>
                  <Input
                    id="baseUrl"
                    placeholder="https://www.servemanager.com/api"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    disabled={isValidated || isMigrating}
                  />
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={validateApiKey}
                  disabled={isValidating || isValidated || isMigrating}
                  className="flex items-center gap-2"
                >
                  {isValidating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Validating...
                    </>
                  ) : isValidated ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Validated
                    </>
                  ) : (
                    'Validate API Key'
                  )}
                </Button>

                {isValidated && !isMigrating && (
                  <Button 
                    onClick={startMigration}
                    className="flex items-center gap-2"
                    variant="default"
                  >
                    <Upload className="w-4 h-4" />
                    Start Migration
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Data Preview */}
          {migrationStats && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Data Preview
                </CardTitle>
                <CardDescription>
                  Here's what will be migrated from your ServeManager account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{migrationStats.jobs}</div>
                    <div className="text-sm text-gray-600">Jobs</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{migrationStats.clients}</div>
                    <div className="text-sm text-gray-600">Clients</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{migrationStats.servers}</div>
                    <div className="text-sm text-gray-600">Servers</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">{migrationStats.invoices}</div>
                    <div className="text-sm text-gray-600">Invoices</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">~</div>
                    <div className="text-sm text-gray-600">Documents</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-indigo-600">~</div>
                    <div className="text-sm text-gray-600">Attempts</div>
                  </div>
                </div>
                
                <Alert className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Document and attempt counts will be calculated during migration as they depend on job details.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}

          {/* Migration Progress */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="w-5 h-5" />
                Migration Progress
              </CardTitle>
              <CardDescription>
                Track the progress of your data migration from ServeManager.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {migrationSteps.map((step, index) => (
                  <div key={step.id} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="flex items-center gap-3 flex-1">
                      {getStatusIcon(step.status)}
                      <div className="flex-1">
                        <div className={`font-medium ${getStatusColor(step.status)}`}>
                          {step.title}
                          {step.count !== undefined && (
                            <Badge variant="outline" className="ml-2">
                              {step.count} items
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-gray-600">{step.description}</div>
                        {step.details && (
                          <div className="text-xs text-gray-500 mt-1">{step.details}</div>
                        )}
                      </div>
                    </div>
                    
                    {step.status === 'running' && (
                      <div className="w-24">
                        <Progress value={step.progress} className="h-2" />
                        <div className="text-xs text-gray-500 text-center mt-1">
                          {step.progress}%
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Migration Complete */
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="w-6 h-6" />
              Migration Completed Successfully!
            </CardTitle>
            <CardDescription>
              Your ServeManager data has been successfully migrated to local storage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Migration Complete:</strong> Your system is now running on local data. 
                  You can safely remove your ServeManager API key from the settings.
                </AlertDescription>
              </Alert>

              {migrationStats && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">{migrationStats.jobs}</div>
                    <div className="text-sm text-gray-600">Jobs Migrated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">{migrationStats.clients}</div>
                    <div className="text-sm text-gray-600">Clients Migrated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-purple-600">{migrationStats.servers}</div>
                    <div className="text-sm text-gray-600">Servers Migrated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-orange-600">{migrationStats.invoices}</div>
                    <div className="text-sm text-gray-600">Invoices Migrated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-red-600">{migrationStats.documents}</div>
                    <div className="text-sm text-gray-600">Documents Migrated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-indigo-600">{migrationStats.attempts}</div>
                    <div className="text-sm text-gray-600">Attempts Migrated</div>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button onClick={() => window.location.href = '/admin/dashboard'}>
                  Go to Dashboard
                </Button>
                <Button variant="outline" onClick={() => window.location.href = '/admin/settings'}>
                  Review Settings
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdminMigration;
