import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { UserCog, CheckCircle, MapPin, DollarSign, AlertTriangle, Star, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { ZipServiceArea } from '../../shared/types/server';

interface SmartServerAssignmentProps {
  job: any;
  onUpdate: () => void;
}

interface ServerMatch {
  server: any;
  coverageMatch: boolean;
  zipMatch: boolean;
  countyMatch: boolean;
  distance?: number;
  price?: number;
  rushPrice?: number;
  score: number;
}

const SmartServerAssignment = ({ job, onUpdate }: SmartServerAssignmentProps) => {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedServerId, setSelectedServerId] = useState(job?.server?.id || '');
  const [instructions, setInstructions] = useState(job?.instructions || '');
  const [showDialog, setShowDialog] = useState(false);
  const [serverMatches, setServerMatches] = useState<ServerMatch[]>([]);
  const [isRushService, setIsRushService] = useState(job?.priority === 'urgent' || false);

  useEffect(() => {
    loadServers();
  }, []);

  useEffect(() => {
    if (servers.length > 0 && job) {
      analyzeServerMatches();
    }
  }, [servers, job, isRushService]);

  const loadServers = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/servers?workspaceId=${workspaceId}`);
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

  const extractZipFromJob = (job: any): string | null => {
    // Try to extract ZIP code from job address
    const address = job?.serviceAddress || job?.address || '';
    const zipMatch = address.match(/\b\d{5}(-\d{4})?\b/);
    return zipMatch ? zipMatch[0].substring(0, 5) : null;
  };

  const analyzeServerMatches = () => {
    if (!job) return;

    const jobZip = extractZipFromJob(job);
    const jobCounty = job?.county || '';

    const matches: ServerMatch[] = servers
      .filter(server => server.status === 'active')
      .map(server => {
        let score = 0;
        let coverageMatch = false;
        let zipMatch = false;
        let countyMatch = false;
        let price = 0;
        let rushPrice = 0;

        // Check if server has ZIP-based service areas
        if (server.zipServiceAreas && Array.isArray(server.zipServiceAreas)) {
          for (const area of server.zipServiceAreas as ZipServiceArea[]) {
            if (!area.isActive) continue;

            // Check ZIP code match
            if (jobZip && area.zipCode === jobZip) {
              zipMatch = true;
              score += 100; // Highest priority for exact ZIP match
              price = area.routinePrice;
              rushPrice = area.rushPrice;
              break;
            }

            // Check county match
            if (jobCounty && area.county && area.county.toLowerCase().includes(jobCounty.toLowerCase())) {
              countyMatch = true;
              score += 50; // Medium priority for county match
              if (!price) {
                price = area.routinePrice;
                rushPrice = area.rushPrice;
              }
            }
          }

          coverageMatch = zipMatch || countyMatch;
        } else {
          // Fallback to legacy text-based service areas
          const serviceAreasText = server.serviceAreasText || server.serviceAreas || '';
          if (serviceAreasText) {
            if (jobZip && serviceAreasText.includes(jobZip)) {
              zipMatch = true;
              score += 80;
            }
            if (jobCounty && serviceAreasText.toLowerCase().includes(jobCounty.toLowerCase())) {
              countyMatch = true;
              score += 40;
            }
            coverageMatch = zipMatch || countyMatch;
          }
        }

        // Boost score based on server quality metrics
        if (server.rating > 4.5) score += 20;
        else if (server.rating > 4.0) score += 10;
        else if (server.rating > 3.0) score += 5;

        // Boost for experience
        if (server.completedJobs > 100) score += 15;
        else if (server.completedJobs > 50) score += 10;
        else if (server.completedJobs > 10) score += 5;

        // Small penalty for no coverage (but still allow selection)
        if (!coverageMatch) score -= 30;

        return {
          server,
          coverageMatch,
          zipMatch,
          countyMatch,
          price: price || server.defaultRoutinePrice || 0,
          rushPrice: rushPrice || server.defaultRushPrice || 0,
          score: Math.max(0, score)
        };
      })
      .sort((a, b) => b.score - a.score);

    setServerMatches(matches);

    // Auto-select the best match if none is selected
    if (!selectedServerId && matches.length > 0 && matches[0].coverageMatch) {
      setSelectedServerId(matches[0].server.id);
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
      const selectedMatch = serverMatches.find(m => m.server.id === selectedServerId);
      
      const response = await fetch(`/api/jobs/${job.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...job,
          server: selectedServer,
          instructions: instructions,
          estimatedCost: isRushService ? selectedMatch?.rushPrice : selectedMatch?.price,
          serviceType: isRushService ? 'rush' : 'routine',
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
  const jobZip = extractZipFromJob(job);
  const bestMatch = serverMatches[0];

  return (
    <Dialog open={showDialog} onOpenChange={setShowDialog}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserCog className="h-4 w-4 mr-2" />
          {isAssigned ? 'Reassign Server' : 'Smart Assign'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isAssigned ? 'Reassign Process Server' : 'Smart Server Assignment'}
          </DialogTitle>
          <DialogDescription>
            {jobZip 
              ? `Finding best servers for ZIP code ${jobZip}`
              : 'Select a process server based on coverage and performance'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Service Type Toggle */}
          <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
            <Label htmlFor="rushService">Service Type:</Label>
            <div className="flex items-center space-x-2">
              <Button
                variant={!isRushService ? "default" : "outline"}
                size="sm"
                onClick={() => setIsRushService(false)}
              >
                <Clock className="h-4 w-4 mr-1" />
                Routine
              </Button>
              <Button
                variant={isRushService ? "default" : "outline"}
                size="sm"
                onClick={() => setIsRushService(true)}
              >
                <AlertTriangle className="h-4 w-4 mr-1" />
                Rush
              </Button>
            </div>
          </div>

          {/* Best Match Recommendation */}
          {bestMatch && bestMatch.coverageMatch && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-green-900">Recommended Server</p>
                    <p className="text-sm text-green-700">{bestMatch.server.name}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm">{bestMatch.server.rating?.toFixed(1) || 'N/A'}</span>
                    </div>
                    <p className="text-sm font-medium text-green-900">
                      ${isRushService ? bestMatch.rushPrice : bestMatch.price}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Current Assignment */}
          {isAssigned && (
            <div className="flex items-center p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-blue-600 mr-3" />
              <div>
                <p className="font-medium text-blue-900">Currently Assigned</p>
                <p className="text-sm text-blue-700">{currentServer.name}</p>
              </div>
            </div>
          )}

          {/* Server Selection */}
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
                {serverMatches.map(match => {
                  const server = match.server;
                  const displayPrice = isRushService ? match.rushPrice : match.price;
                  
                  return (
                    <SelectItem key={server.id} value={server.id}>
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center">
                          <UserCog className="h-4 w-4 mr-2" />
                          <div>
                            <div className="font-medium flex items-center">
                              {server.name}
                              {match.zipMatch && <Badge className="ml-2 text-xs" variant="default">ZIP Match</Badge>}
                              {match.countyMatch && !match.zipMatch && <Badge className="ml-2 text-xs" variant="secondary">County</Badge>}
                              {!match.coverageMatch && <Badge className="ml-2 text-xs" variant="outline">No Coverage</Badge>}
                            </div>
                            <div className="text-xs text-gray-500 flex items-center space-x-2">
                              <span>{server.email}</span>
                              {server.rating > 0 && (
                                <span className="flex items-center">
                                  <Star className="h-3 w-3 text-yellow-500" />
                                  {server.rating.toFixed(1)}
                                </span>
                              )}
                              {displayPrice > 0 && (
                                <span className="flex items-center">
                                  <DollarSign className="h-3 w-3" />
                                  {displayPrice}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Selected Server Details */}
          {selectedServerId && (
            <Card className="bg-gray-50">
              <CardContent className="pt-4">
                {(() => {
                  const selectedMatch = serverMatches.find(m => m.server.id === selectedServerId);
                  if (!selectedMatch) return null;
                  
                  const server = selectedMatch.server;
                  const displayPrice = isRushService ? selectedMatch.rushPrice : selectedMatch.price;
                  
                  return (
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium">{server.name}</h4>
                          <p className="text-sm text-gray-600">{server.email}</p>
                        </div>
                        <div className="text-right">
                          {displayPrice > 0 && (
                            <p className="font-medium text-lg">
                              ${displayPrice.toFixed(2)}
                            </p>
                          )}
                          <p className="text-xs text-gray-500">
                            {isRushService ? 'Rush Service' : 'Routine Service'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm">
                        {server.rating > 0 && (
                          <div className="flex items-center">
                            <Star className="h-4 w-4 text-yellow-500 mr-1" />
                            <span>{server.rating.toFixed(1)} rating</span>
                          </div>
                        )}
                        <span>{server.completedJobs || 0} jobs completed</span>
                      </div>
                      
                      {selectedMatch.coverageMatch && (
                        <div className="flex items-center text-sm text-green-700">
                          <MapPin className="h-4 w-4 mr-1" />
                          {selectedMatch.zipMatch ? 'ZIP code coverage' : 'County coverage'}
                        </div>
                      )}
                      
                      {!selectedMatch.coverageMatch && (
                        <div className="flex items-center text-sm text-orange-700">
                          <AlertTriangle className="h-4 w-4 mr-1" />
                          Outside normal coverage area
                        </div>
                      )}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {/* Instructions */}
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
              {assigning ? 'Assigning...' : isAssigned ? 'Reassign' : 'Assign Server'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SmartServerAssignment;
