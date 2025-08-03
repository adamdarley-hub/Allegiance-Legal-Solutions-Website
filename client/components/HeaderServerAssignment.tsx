import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { UserCog, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface HeaderServerAssignmentProps {
  job: any;
  onUpdate: () => void;
}

const HeaderServerAssignment = ({ job, onUpdate }: HeaderServerAssignmentProps) => {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedServerId, setSelectedServerId] = useState(job?.server?.id || '');
  const [instructions, setInstructions] = useState(job?.instructions || '');
  const [showDialog, setShowDialog] = useState(false);

  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/servers');
      if (response.ok) {
        const data = await response.json();
        setServers(data.servers || []);
      }
    } catch (error) {
      console.error('Failed to load servers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedServerId) {
      toast.error('Please select a process server');
      return;
    }

    setAssigning(true);
    try {
      const selectedServer = servers.find(s => s.id === selectedServerId);
      
      const response = await fetch(`/api/jobs/${job.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...job,
          server: selectedServer,
          instructions: instructions,
          status: job.status === 'pending' ? 'assigned' : job.status,
          updatedAt: new Date().toISOString()
        })
      });

      if (response.ok) {
        toast.success(`Job assigned to ${selectedServer?.name}`);
        setShowDialog(false);
        onUpdate();
      } else {
        throw new Error('Failed to assign server');
      }
    } catch (error) {
      console.error('Assignment failed:', error);
      toast.error('Failed to assign server');
    } finally {
      setAssigning(false);
    }
  };

  const currentServer = job?.server;
  const isAssigned = currentServer && currentServer.id;

  return (
    <Dialog open={showDialog} onOpenChange={setShowDialog}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserCog className="h-4 w-4 mr-2" />
          {isAssigned ? 'Reassign Server' : 'Assign Server'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isAssigned ? 'Reassign Process Server' : 'Assign Process Server'}
          </DialogTitle>
          <DialogDescription>
            {isAssigned 
              ? `Currently assigned to ${currentServer.name}. Select a new server.`
              : 'Select a process server to handle this job.'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isAssigned && (
            <div className="flex items-center p-3 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
              <div>
                <p className="font-medium text-green-900">Currently Assigned</p>
                <p className="text-sm text-green-700">{currentServer.name}</p>
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="server">Process Server *</Label>
            <Select
              value={selectedServerId}
              onValueChange={setSelectedServerId}
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder={loading ? "Loading servers..." : "Select server"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Auto-Assign Best Available</SelectItem>
                {servers.map(server => (
                  <SelectItem key={server.id} value={server.id}>
                    <div className="flex items-center">
                      <UserCog className="h-4 w-4 mr-2" />
                      <div>
                        <div className="font-medium">{server.name}</div>
                        <div className="text-xs text-gray-500">{server.email}</div>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="instructions">Instructions for Server</Label>
            <Textarea
              id="instructions"
              placeholder="Special instructions, best times to serve, gate codes, etc..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDialog(false)}
              disabled={assigning}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssign}
              disabled={assigning || !selectedServerId}
            >
              {assigning ? 'Assigning...' : isAssigned ? 'Reassign' : 'Assign'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HeaderServerAssignment;
