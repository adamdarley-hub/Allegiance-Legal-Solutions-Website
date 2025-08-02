import React from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { CheckCircle, Database, AlertTriangle, ArrowRight } from 'lucide-react';
import { useApi } from '@/contexts/ApiContext';
import { Link } from 'react-router-dom';

const MigrationStatusBanner: React.FC = () => {
  const { isLocalMode, migrationCompleted, isConnected, connectionError } = useApi();

  // If migration is completed, show success banner
  if (migrationCompleted && isLocalMode) {
    return (
      <Alert className="border-green-200 bg-green-50 mb-6">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800">
          <div className="flex items-center justify-between">
            <div>
              <strong>Migration Complete!</strong> Your system is now running on local data. 
              All ServeManager data has been successfully migrated.
              <Badge variant="outline" className="ml-2 text-green-700 border-green-300">
                Local Mode
              </Badge>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin/settings">
                Review Settings
              </Link>
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // If not connected to ServeManager and no migration, show migration prompt
  if (!isConnected && !migrationCompleted) {
    return (
      <Alert className="border-blue-200 bg-blue-50 mb-6">
        <Database className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <div className="flex items-center justify-between">
            <div>
              <strong>Ready to Migrate?</strong> Import your data from ServeManager one final time, 
              then operate independently with all data stored locally.
              {connectionError && (
                <div className="text-sm text-blue-600 mt-1">
                  Current issue: {connectionError}
                </div>
              )}
            </div>
            <Button size="sm" asChild>
              <Link to="/admin/settings?tab=migration" className="flex items-center gap-2">
                Start Migration
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // If connected to ServeManager but not migrated, show optional migration
  if (isConnected && !migrationCompleted) {
    return (
      <Alert className="border-amber-200 bg-amber-50 mb-6">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800">
          <div className="flex items-center justify-between">
            <div>
              <strong>ServeManager Connected</strong> - You're currently using live data. 
              Consider migrating to local storage for independence from ServeManager.
              <Badge variant="outline" className="ml-2 text-amber-700 border-amber-300">
                Live Mode
              </Badge>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin/settings?tab=migration" className="flex items-center gap-2">
                Migrate Data
                <Database className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Don't show banner if everything is working normally
  return null;
};

export default MigrationStatusBanner;
