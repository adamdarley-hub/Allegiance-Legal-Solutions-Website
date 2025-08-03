import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { UserCog, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface ServerAssignmentProps {
  job: any;
  onUpdate: () => void;
}

const ServerAssignment = ({ job, onUpdate }: ServerAssignmentProps) => {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedServerId, setSelectedServerId] = useState(job?.server?.id || '');
  const [instructions, setInstructions] = useState(job?.instructions || '');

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
          status: 'assigned',
          updatedAt: new Date().toISOString()
        })
      });

      if (response.ok) {
        toast.success('Server assigned successfully!');
        onUpdate();
      } else {
        throw new Error('Failed to assign server');
      }
    } catch (error) {
      console.error('Server assignment failed:', error);
      toast.error('Failed to assign server');
    } finally {
      setAssigning(false);
    }
  };

  const currentServer = job?.server;

  return (
    <div className="space-y-4">
      {currentServer ? (
        <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-600 mr-3" />
            <div>
              <p className="font-medium text-green-900">
                Assigned to {currentServer.name}
              </p>
              <p className="text-sm text-green-700">
                {currentServer.email} • {currentServer.phone}
              </p>
              {currentServer.serviceAreas && (
                <p className="text-xs text-green-600">
                  Service Areas: {currentServer.serviceAreas}
                </p>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedServerId('');
              setInstructions('');
            }}
          >
            Reassign
          </Button>
        </div>
      ) : (
        <div className="flex items-center p-4 bg-orange-50 border border-orange-200 rounded-lg">
          <AlertCircle className="h-5 w-5 text-orange-600 mr-3" />
          <div>
            <p className="font-medium text-orange-900">No server assigned</p>
            <p className="text-sm text-orange-700">
              This job needs to be assigned to a process server
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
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
                      <div className="text-xs text-slate-500">
                        {server.serviceAreas || 'General Area'}
                      </div>
                    </div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="priority">Priority</Label>
          <Select value={job?.priority || 'standard'} disabled>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="rush">Rush (+$50)</SelectItem>
              <SelectItem value="urgent">Urgent (+$100)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="instructions">Instructions for Server</Label>
        <Textarea
          id="instructions"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Special instructions, best times to serve, gate codes, etc..."
          rows={3}
        />
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleAssign}
          disabled={assigning || !selectedServerId}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {assigning ? 'Assigning...' : currentServer ? 'Update Assignment' : 'Assign Server'}
        </Button>
      </div>
    </div>
  );
};

export default ServerAssignment;
