import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Database, Loader, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const SampleDataBanner: React.FC = () => {
  const [showBanner, setShowBanner] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isCreated, setIsCreated] = useState(false);

  useEffect(() => {
    checkSampleDataStatus();
  }, []);

  const checkSampleDataStatus = async () => {
    try {
      const response = await fetch('/api/sample-data/status');
      const data = await response.json();
      
      if (data.success) {
        const hasAnyData = data.existing.clientsExist || data.existing.serversExist || data.existing.jobsExist;
        setShowBanner(!hasAnyData);
        setIsCreated(hasAnyData);
      }
    } catch (error) {
      console.error('Failed to check sample data status:', error);
    }
  };

  const createSampleData = async () => {
    setIsCreating(true);
    
    try {
      const response = await fetch('/api/sample-data/create', {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast.success('Sample data created successfully!');
        setShowBanner(false);
        setIsCreated(true);
        
        // Refresh the page to load the new data
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        throw new Error(data.error || 'Failed to create sample data');
      }
    } catch (error) {
      console.error('Failed to create sample data:', error);
      toast.error('Failed to create sample data');
    } finally {
      setIsCreating(false);
    }
  };

  if (!showBanner) {
    return null;
  }

  return (
    <Alert className="border-blue-200 bg-blue-50 mb-6">
      <Database className="h-4 w-4 text-blue-600" />
      <AlertDescription className="text-blue-800">
        <div className="flex items-center justify-between">
          <div>
            <strong>Welcome to your local system!</strong> It looks like you're starting fresh. 
            Would you like to create some sample data to get started?
          </div>
          <Button 
            size="sm" 
            onClick={createSampleData}
            disabled={isCreating}
            className="flex items-center gap-2"
          >
            {isCreating ? (
              <>
                <Loader className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                Create Sample Data
              </>
            )}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default SampleDataBanner;
