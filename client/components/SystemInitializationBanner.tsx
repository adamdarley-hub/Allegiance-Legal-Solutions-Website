import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Rocket, 
  CheckCircle, 
  RefreshCw,
  Building,
  Crown,
  Users,
  Activity,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface SystemStatus {
  dataDirectory: boolean;
  subscriptionPlans: number;
  workspaces: number;
  users: number;
  hiveJobs: number;
}

const SystemInitializationBanner = () => {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    checkSystemStatus();
  }, []);

  const checkSystemStatus = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/system/status');
      const result = await response.json();
      
      if (result.success) {
        setStatus(result.status);
        // Consider system initialized if we have subscription plans and workspaces
        setInitialized(result.status.subscriptionPlans > 0 && result.status.workspaces > 0);
      }
    } catch (error) {
      console.error('Failed to check system status:', error);
    } finally {
      setLoading(false);
    }
  };

  const initializeSystem = async () => {
    setInitializing(true);
    try {
      const response = await fetch('/api/system/initialize', {
        method: 'POST'
      });
      
      const result = await response.json();
      
      if (result.success) {
        toast.success('System initialized successfully!');
        setInitialized(true);
        checkSystemStatus();
      } else {
        throw new Error(result.error || 'Failed to initialize system');
      }
    } catch (error) {
      console.error('Failed to initialize system:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to initialize system');
    } finally {
      setInitializing(false);
    }
  };

  if (loading) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center">
            <RefreshCw className="h-5 w-5 animate-spin mr-3 text-blue-600" />
            <span className="text-blue-800">Checking system status...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (initialized && status) {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-3 text-green-600" />
              <div>
                <p className="font-medium text-green-800">Multi-Tenant SaaS Platform Ready</p>
                <p className="text-sm text-green-700">
                  {status.workspaces} workspace{status.workspaces !== 1 ? 's' : ''}, {status.users} user{status.users !== 1 ? 's' : ''}, {status.subscriptionPlans} plan{status.subscriptionPlans !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={checkSystemStatus}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-orange-800">
          <Rocket className="h-5 w-5 mr-2" />
          Initialize Multi-Tenant SaaS Platform
        </CardTitle>
        <CardDescription className="text-orange-700">
          Set up your process service management platform with workspaces, subscription plans, and The Hive system.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Status */}
        <div>
          <h4 className="font-medium text-orange-800 mb-2">Current System Status:</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2">
              <Crown className="h-4 w-4 text-orange-600" />
              <span className="text-sm text-orange-700">Plans: {status?.subscriptionPlans || 0}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Building className="h-4 w-4 text-orange-600" />
              <span className="text-sm text-orange-700">Workspaces: {status?.workspaces || 0}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-orange-600" />
              <span className="text-sm text-orange-700">Users: {status?.users || 0}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Activity className="h-4 w-4 text-orange-600" />
              <span className="text-sm text-orange-700">Hive Jobs: {status?.hiveJobs || 0}</span>
            </div>
          </div>
        </div>

        {/* What will be created */}
        <div>
          <h4 className="font-medium text-orange-800 mb-2">Initialization will create:</h4>
          <ul className="space-y-1 text-sm text-orange-700">
            <li className="flex items-center">
              <CheckCircle className="h-3 w-3 mr-2 text-orange-600" />
              4 subscription plans (Starter, Professional, Enterprise, Unlimited)
            </li>
            <li className="flex items-center">
              <CheckCircle className="h-3 w-3 mr-2 text-orange-600" />
              Demo workspace: "Demo Process Services LLC"
            </li>
            <li className="flex items-center">
              <CheckCircle className="h-3 w-3 mr-2 text-orange-600" />
              Demo workspace owner and process server accounts
            </li>
            <li className="flex items-center">
              <CheckCircle className="h-3 w-3 mr-2 text-orange-600" />
              Complete multi-tenant architecture ready for customers
            </li>
          </ul>
        </div>

        {/* Demo credentials info */}
        <div className="p-3 bg-orange-100 rounded-lg border border-orange-200">
          <h5 className="font-medium text-orange-800 mb-1">Demo Login Credentials:</h5>
          <div className="text-sm text-orange-700 space-y-1">
            <p><strong>Workspace Owner:</strong> admin@processservices.com / demo123</p>
            <p><strong>Process Server:</strong> server1@processservices.com / server123</p>
          </div>
        </div>

        {/* Initialize button */}
        <div className="flex justify-between items-center pt-2">
          <div className="flex items-center text-sm text-orange-600">
            <AlertCircle className="h-4 w-4 mr-2" />
            This will set up the complete SaaS platform structure
          </div>
          <Button 
            onClick={initializeSystem} 
            disabled={initializing}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            {initializing ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Initializing...
              </>
            ) : (
              <>
                <Rocket className="h-4 w-4 mr-2" />
                Initialize System
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SystemInitializationBanner;
