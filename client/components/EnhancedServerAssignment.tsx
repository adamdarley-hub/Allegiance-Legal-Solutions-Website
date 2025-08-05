import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  UserCog, 
  CheckCircle, 
  AlertTriangle, 
  MapPin, 
  DollarSign, 
  Star, 
  Clock, 
  Search,
  Zap,
  Mail,
  Phone,
  Target,
  Activity,
  Users,
  Calendar,
  RotateCcw,
  Send,
  Eye,
  AlertCircle,
  Filter,
  Settings,
  History
} from 'lucide-react';
import { toast } from 'sonner';

interface ServerAssignmentProps {
  job: any;
  onUpdate: () => void;
  mode?: 'sidebar' | 'full' | 'dialog';
}

interface ServerMatch {
  server: any;
  zipMatch: boolean;
  countyMatch: boolean;
  tagMatch: string[];
  workloadScore: number;
  availabilityScore: number;
  totalScore: number;
  estimatedPrice: number;
  rushPrice: number;
  distance?: number;
}

interface AssignmentHistory {
  id: string;
  jobId: string;
  previousServerId?: string;
  previousServerName?: string;
  newServerId: string;
  newServerName: string;
  assignedBy: string;
  assignedByName: string;
  reason: string;
  notes?: string;
  timestamp: string;
  notificationSent: boolean;
}

const EnhancedServerAssignment: React.FC<ServerAssignmentProps> = ({
  job,
  onUpdate,
  mode = 'full'
}) => {
  const { user } = useAuth();

  // Detect FullStory interference once at component mount
  const [isFullStoryDetected] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !!(window.FS ||
             document.querySelector('script[src*="fullstory"]') ||
             window.location.href.includes('fullstory.com') ||
             window.location.href.includes('edge.fullstory.com'));
  });

  // State management
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedServerId, setSelectedServerId] = useState(job?.assignedServer?.id || job?.serverId || '');
  const [instructions, setInstructions] = useState(job?.serverInstructions || '');
  const [assignmentReason, setAssignmentReason] = useState('');
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [assignmentHistory, setAssignmentHistory] = useState<AssignmentHistory[]>([]);
  
  // Filters and preferences
  const [searchTerm, setSearchTerm] = useState('');
  const [filterByAvailability, setFilterByAvailability] = useState(true);
  const [filterByTags, setFilterByTags] = useState('');
  const [isRushService, setIsRushService] = useState(job?.priority === 'rush' || job?.priority === 'urgent');
  const [sortBy, setSortBy] = useState<'score' | 'price' | 'rating' | 'workload'>('score');

  // Auto-assignment preferences
  const [autoAssignmentCriteria, setAutoAssignmentCriteria] = useState({
    requireZipMatch: false,
    requireTagMatch: false,
    maxWorkload: 10,
    minRating: 3.0,
    preferredServers: true
  });

  useEffect(() => {
    try {
      loadServers().catch(() => {
        // Silently handle any remaining errors
        setServers([]);
        setLoading(false);
      });

      if (job?.id) {
        loadAssignmentHistory().catch(() => {
          // Silently handle history loading errors
        });
      }
    } catch (error) {
      // Additional safety net
      setServers([]);
      setLoading(false);
    }
  }, [job?.id]);

  const loadServers = async () => {
    setLoading(true);

    // Skip server loading entirely if we detect FullStory interference patterns
    if (typeof window !== 'undefined' &&
        (window.location.href.includes('fullstory.com') ||
         document.querySelector('script[src*="fullstory"]') ||
         window.FS)) {
      console.info('FullStory detected - skipping server fetch to prevent interference');
      setServers([]);
      setLoading(false);
      return;
    }

    try {
      const workspaceId = localStorage.getItem('workspaceId');

      // Construct URL with proper workspace filtering
      const url = workspaceId && workspaceId !== 'null' ?
        `/api/servers?workspaceId=${encodeURIComponent(workspaceId)}` :
        '/api/servers';

      // Create a promise that rejects after a shorter timeout
      const fetchPromise = new Promise(async (resolve, reject) => {
        try {
          const response = await fetch(url, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          });

          if (response.ok) {
            const data = await response.json();
            resolve(data);
          } else {
            reject(new Error(`HTTP ${response.status}: ${response.statusText}`));
          }
        } catch (err) {
          reject(err);
        }
      });

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), 5000);
      });

      // Race between fetch and timeout
      const data = await Promise.race([fetchPromise, timeoutPromise]);
      setServers((data as any).servers || []);

    } catch (error) {
      // Silently continue with empty servers - don't log errors to reduce noise
      setServers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadAssignmentHistory = async () => {
    // Skip if FullStory is detected
    if (typeof window !== 'undefined' &&
        (window.location.href.includes('fullstory.com') ||
         document.querySelector('script[src*="fullstory"]') ||
         window.FS)) {
      setAssignmentHistory([]);
      return;
    }

    try {
      const fetchPromise = fetch(`/api/jobs/${job.id}/assignment-history`);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Timeout')), 5000);
      });

      const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

      if (response.ok) {
        const data = await response.json();
        setAssignmentHistory(data.history || []);
      } else {
        setAssignmentHistory([]);
      }
    } catch (error) {
      // Silently continue with empty history
      setAssignmentHistory([]);
    }
  };

  // Extract job location details
  const getJobLocation = useMemo(() => {
    const recipient = job?.recipient || {};
    const address = recipient.address || job?.serviceAddress || '';
    const city = recipient.city || job?.city || '';
    const state = recipient.state || job?.state || '';
    const zipCode = recipient.zipCode || job?.zipCode || '';
    const county = recipient.county || job?.county || '';
    
    // Extract ZIP from address if not available separately
    const zipMatch = zipCode || address.match(/\b\d{5}(-\d{4})?\b/)?.[0]?.substring(0, 5);
    
    return {
      address,
      city,
      state,
      zipCode: zipMatch,
      county,
      fullAddress: `${address}, ${city}, ${state} ${zipCode}`.replace(/,\s*,/g, ',').trim()
    };
  }, [job]);

  // Calculate server matches and scores
  const serverMatches = useMemo(() => {
    if (!servers.length) return [];

    const jobLocation = getJobLocation;
    const jobTags = [
      job?.priority === 'rush' || job?.priority === 'urgent' ? 'rush-capable' : null,
      job?.serviceType === 'personal' ? 'personal-service' : null,
      job?.language ? `${job.language}-speaker` : null,
      job?.riskLevel === 'high_security' ? 'high-security' : null
    ].filter(Boolean);

    return servers
      .filter(server => {
        // Filter by status and workspace
        if (server.status !== 'active') return false;
        if (server.workStatus === 'blacklisted') return false;
        
        // Apply search filter
        if (searchTerm) {
          const searchLower = searchTerm.toLowerCase();
          const matches = [
            server.name?.toLowerCase(),
            server.email?.toLowerCase(), 
            server.city?.toLowerCase(),
            server.specializations?.toLowerCase()
          ].some(field => field?.includes(searchLower));
          if (!matches) return false;
        }

        // Apply availability filter
        if (filterByAvailability && server.currentJobs >= (server.maxJobs || 10)) {
          return false;
        }

        // Apply tag filter
        if (filterByTags) {
          const requiredTags = filterByTags.split(',').map(t => t.trim().toLowerCase());
          const serverTags = (server.tags || server.specializations || '').toLowerCase();
          if (!requiredTags.every(tag => serverTags.includes(tag))) {
            return false;
          }
        }

        return true;
      })
      .map(server => {
        let totalScore = 0;
        let zipMatch = false;
        let countyMatch = false;
        let tagMatch: string[] = [];
        let workloadScore = 0;
        let availabilityScore = 0;

        // ZIP Code matching (highest priority)
        if (jobLocation.zipCode && server.countyServiceAreas) {
          for (const area of server.countyServiceAreas) {
            if (area.zipCode === jobLocation.zipCode && area.isActive) {
              zipMatch = true;
              totalScore += 100;
              break;
            }
          }
        }

        // County matching (medium priority)
        if (!zipMatch && jobLocation.county && server.countyServiceAreas) {
          for (const area of server.countyServiceAreas) {
            if (area.county?.toLowerCase() === jobLocation.county.toLowerCase() && area.isActive) {
              countyMatch = true;
              totalScore += 60;
              break;
            }
          }
        }

        // Tag/specialization matching
        const serverTags = (server.tags || server.specializations || '').toLowerCase().split(',').map(t => t.trim());
        jobTags.forEach(jobTag => {
          if (jobTag && serverTags.some(tag => tag.includes(jobTag.toLowerCase()))) {
            tagMatch.push(jobTag);
            totalScore += 30;
          }
        });

        // Workload score (less workload = higher score)
        const currentJobs = server.currentJobs || 0;
        const maxJobs = server.maxJobs || 10;
        const workloadRatio = currentJobs / maxJobs;
        workloadScore = Math.max(0, (1 - workloadRatio) * 40);
        totalScore += workloadScore;

        // Availability score
        const lastActive = server.lastActiveAt ? new Date(server.lastActiveAt) : new Date(0);
        const daysSinceActive = (Date.now() - lastActive.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceActive <= 1) availabilityScore = 20;
        else if (daysSinceActive <= 7) availabilityScore = 10;
        else if (daysSinceActive <= 30) availabilityScore = 5;
        totalScore += availabilityScore;

        // Performance bonuses
        if (server.rating >= 4.5) totalScore += 25;
        else if (server.rating >= 4.0) totalScore += 15;
        else if (server.rating >= 3.5) totalScore += 10;

        if (server.completedJobs >= 100) totalScore += 20;
        else if (server.completedJobs >= 50) totalScore += 15;
        else if (server.completedJobs >= 20) totalScore += 10;

        // Preferred server bonus
        if (server.workStatus === 'preferred') totalScore += 50;

        // Calculate pricing
        let estimatedPrice = server.defaultRoutinePrice || 50;
        let rushPrice = server.defaultRushPrice || 75;

        if (zipMatch || countyMatch) {
          const area = server.countyServiceAreas?.find(a => 
            (zipMatch && a.zipCode === jobLocation.zipCode) ||
            (countyMatch && a.county?.toLowerCase() === jobLocation.county?.toLowerCase())
          );
          if (area) {
            estimatedPrice = area.routinePrice || estimatedPrice;
            rushPrice = area.rushPrice || rushPrice;
          }
        }

        return {
          server,
          zipMatch,
          countyMatch,
          tagMatch,
          workloadScore,
          availabilityScore,
          totalScore: Math.max(0, totalScore),
          estimatedPrice,
          rushPrice,
          distance: undefined // Could be calculated with coordinates
        };
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'price': 
            const priceA = isRushService ? a.rushPrice : a.estimatedPrice;
            const priceB = isRushService ? b.rushPrice : b.estimatedPrice;
            return priceA - priceB;
          case 'rating': 
            return (b.server.rating || 0) - (a.server.rating || 0);
          case 'workload': 
            return (a.server.currentJobs || 0) - (b.server.currentJobs || 0);
          case 'score':
          default:
            return b.totalScore - a.totalScore;
        }
      });
  }, [servers, getJobLocation, searchTerm, filterByAvailability, filterByTags, isRushService, sortBy]);

  const handleAutoAssign = () => {
    const eligibleServers = serverMatches.filter(match => {
      if (autoAssignmentCriteria.requireZipMatch && !match.zipMatch) return false;
      if (autoAssignmentCriteria.requireTagMatch && match.tagMatch.length === 0) return false;
      if ((match.server.currentJobs || 0) > autoAssignmentCriteria.maxWorkload) return false;
      if ((match.server.rating || 0) < autoAssignmentCriteria.minRating) return false;
      if (autoAssignmentCriteria.preferredServers && match.server.workStatus !== 'preferred') return false;
      return true;
    });

    if (eligibleServers.length === 0) {
      toast.error('No servers match the auto-assignment criteria');
      return;
    }

    const bestMatch = eligibleServers[0];
    setSelectedServerId(bestMatch.server.id);
    setAssignmentReason('Auto-assigned based on coverage and availability');
    toast.success(`Auto-assigned to ${bestMatch.server.name}`);
  };

  const handleAssignment = async () => {
    if (!selectedServerId) {
      toast.error('Please select a process server');
      return;
    }

    if (!assignmentReason.trim()) {
      toast.error('Please provide a reason for this assignment');
      return;
    }

    setAssigning(true);
    try {
      const selectedServer = servers.find(s => s.id === selectedServerId);
      const selectedMatch = serverMatches.find(m => m.server.id === selectedServerId);
      const currentServer = job?.assignedServer || job?.server;
      
      // Create assignment history entry
      const historyEntry: Partial<AssignmentHistory> = {
        jobId: job.id,
        previousServerId: currentServer?.id,
        previousServerName: currentServer?.name,
        newServerId: selectedServer.id,
        newServerName: selectedServer.name,
        assignedBy: user?.id,
        assignedByName: user?.name || user?.email,
        reason: assignmentReason,
        notes: assignmentNotes,
        timestamp: new Date().toISOString(),
        notificationSent: false
      };

      // Update job with assignment
      const response = await fetch(`/api/jobs/${job.id}/assign-server`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverId: selectedServer.id,
          serverData: selectedServer,
          instructions: instructions,
          estimatedCost: isRushService ? selectedMatch?.rushPrice : selectedMatch?.estimatedPrice,
          serviceType: isRushService ? 'rush' : 'routine',
          assignmentHistory: historyEntry
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Send notification to server
        if (selectedServer.email) {
          try {
            await fetch('/api/notifications/server-assignment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                serverId: selectedServer.id,
                serverEmail: selectedServer.email,
                jobId: job.id,
                jobNumber: job.jobNumber,
                serviceAddress: getJobLocation.fullAddress,
                instructions: instructions,
                priority: job.priority,
                assignedBy: user?.name || user?.email
              })
            });
          } catch (notificationError) {
            console.warn('Failed to send notification:', notificationError);
          }
        }

        toast.success(`Job assigned to ${selectedServer.name}`);
        setShowDialog(false);
        onUpdate();
        
        // Reset form
        setAssignmentReason('');
        setAssignmentNotes('');
        
        // Reload history
        loadAssignmentHistory();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to assign server');
      }
    } catch (error) {
      console.error('Assignment failed:', error);
      toast.error(error.message || 'Failed to assign server');
    } finally {
      setAssigning(false);
    }
  };

  const currentServer = job?.assignedServer || job?.server;
  const isAssigned = currentServer && currentServer.id;
  const bestMatch = serverMatches[0];
  const assignmentStatus = isAssigned ? 
    (job?.serverAccepted === true ? 'confirmed' : 
     job?.serverAccepted === false ? 'declined' : 'pending') : 'unassigned';

  // Sidebar mode - compact view
  if (mode === 'sidebar') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center">
            <UserCog className="h-4 w-4 mr-2" />
            Assigned Process Server
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isAssigned ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{currentServer.name}</span>
                <Badge variant={
                  assignmentStatus === 'confirmed' ? 'default' :
                  assignmentStatus === 'declined' ? 'destructive' :
                  assignmentStatus === 'pending' ? 'secondary' : 'outline'
                }>
                  {assignmentStatus.charAt(0).toUpperCase() + assignmentStatus.slice(1)}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex items-center">
                  <Mail className="h-3 w-3 mr-1" />
                  {currentServer.email}
                </div>
                <div className="flex items-center">
                  <Phone className="h-3 w-3 mr-1" />
                  {currentServer.phone}
                </div>
                {currentServer.rating > 0 && (
                  <div className="flex items-center">
                    <Star className="h-3 w-3 mr-1 text-yellow-500" />
                    {currentServer.rating.toFixed(1)} rating
                  </div>
                )}
              </div>
              <div className="flex gap-1">
                <Dialog open={showDialog} onOpenChange={setShowDialog}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-xs">
                      <RotateCcw className="h-3 w-3 mr-1" />
                      Reassign
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Reassign Process Server</DialogTitle>
                      <DialogDescription>
                        Select a new process server for job #{job.jobNumber}
                      </DialogDescription>
                    </DialogHeader>
                    {/* Full assignment interface will be rendered here */}
                    <EnhancedServerAssignment job={job} onUpdate={onUpdate} mode="full" />
                  </DialogContent>
                </Dialog>
                <Button variant="outline" size="sm" className="text-xs" onClick={() => setShowHistory(true)}>
                  <History className="h-3 w-3 mr-1" />
                  History
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center text-orange-600">
                <AlertTriangle className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">Unassigned</span>
              </div>
              <p className="text-xs text-muted-foreground">
                This job needs to be assigned to a process server
              </p>
              <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogTrigger asChild>
                  <Button size="sm" className="w-full">
                    <UserCog className="h-4 w-4 mr-2" />
                    Assign Server
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Assign Process Server</DialogTitle>
                    <DialogDescription>
                      Select a process server for job #{job.jobNumber}
                    </DialogDescription>
                  </DialogHeader>
                  {/* Full assignment interface will be rendered here */}
                  <EnhancedServerAssignment job={job} onUpdate={onUpdate} mode="full" />
                </DialogContent>
              </Dialog>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Full mode - complete assignment interface
  return (
    <div className="space-y-6">
      {/* Current Assignment Status */}
      {isAssigned ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                Currently Assigned
              </CardTitle>
              <Badge variant={
                assignmentStatus === 'confirmed' ? 'default' :
                assignmentStatus === 'declined' ? 'destructive' :
                assignmentStatus === 'pending' ? 'secondary' : 'outline'
              }>
                {assignmentStatus.charAt(0).toUpperCase() + assignmentStatus.slice(1)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium">{currentServer.name}</h4>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 mr-2" />
                    {currentServer.email}
                  </div>
                  <div className="flex items-center">
                    <Phone className="h-4 w-4 mr-2" />
                    {currentServer.phone}
                  </div>
                  {currentServer.rating > 0 && (
                    <div className="flex items-center">
                      <Star className="h-4 w-4 mr-2 text-yellow-500" />
                      {currentServer.rating.toFixed(1)} rating ({currentServer.completedJobs || 0} jobs)
                    </div>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold">
                  ${isRushService ? (currentServer.rushPrice || 75) : (currentServer.routinePrice || 50)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isRushService ? 'Rush Service' : 'Routine Service'}
                </p>
              </div>
            </div>
            {job?.serverInstructions && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700">{job.serverInstructions}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            This job has not been assigned to a process server yet.
          </AlertDescription>
        </Alert>
      )}

      {/* Job Location Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Service Location</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-2">
            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">{getJobLocation.fullAddress}</p>
              {getJobLocation.zipCode && (
                <p className="text-xs text-muted-foreground">ZIP: {getJobLocation.zipCode}</p>
              )}
              {getJobLocation.county && (
                <p className="text-xs text-muted-foreground">County: {getJobLocation.county}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assignment Interface */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Select Process Server</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleAutoAssign}>
                <Zap className="h-4 w-4 mr-2" />
                Auto-Assign
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="servers" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="servers">Select Server</TabsTrigger>
              <TabsTrigger value="filters">Filters & Sort</TabsTrigger>
              <TabsTrigger value="auto">Auto-Assignment</TabsTrigger>
            </TabsList>

            <TabsContent value="servers" className="space-y-4">
              {/* Service Type */}
              <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                <Label>Service Type:</Label>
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
              {bestMatch && bestMatch.totalScore > 0 && (
                <Card className="border-green-200 bg-green-50">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-green-900">
                          🎯 Recommended: {bestMatch.server.name}
                        </p>
                        <div className="flex items-center space-x-2 text-sm text-green-700">
                          {bestMatch.zipMatch && <Badge variant="outline" className="text-xs">ZIP Match</Badge>}
                          {bestMatch.countyMatch && <Badge variant="outline" className="text-xs">County Match</Badge>}
                          {bestMatch.tagMatch.length > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {bestMatch.tagMatch.length} Tag{bestMatch.tagMatch.length > 1 ? 's' : ''}
                            </Badge>
                          )}
                          <span>Score: {bestMatch.totalScore.toFixed(0)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-lg text-green-900">
                          ${isRushService ? bestMatch.rushPrice : bestMatch.estimatedPrice}
                        </p>
                        <div className="flex items-center">
                          <Star className="h-4 w-4 text-yellow-500 mr-1" />
                          <span className="text-sm">{bestMatch.server.rating?.toFixed(1) || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Server Selection */}
              <div className="space-y-4">
                <Label htmlFor="server">Choose Process Server</Label>
                <Select value={selectedServerId} onValueChange={setSelectedServerId}>
                  <SelectTrigger>
                    <SelectValue placeholder={loading ? "Loading servers..." : "Select a process server"} />
                  </SelectTrigger>
                  <SelectContent>
                    {serverMatches.map(match => {
                      const server = match.server;
                      const displayPrice = isRushService ? match.rushPrice : match.estimatedPrice;
                      
                      return (
                        <SelectItem key={server.id} value={server.id}>
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center">
                              <UserCog className="h-4 w-4 mr-2" />
                              <div>
                                <div className="font-medium flex items-center space-x-1">
                                  <span>{server.name}</span>
                                  {server.workStatus === 'preferred' && (
                                    <Badge className="text-xs" variant="secondary">Preferred</Badge>
                                  )}
                                  {match.zipMatch && (
                                    <Badge className="text-xs" variant="default">ZIP</Badge>
                                  )}
                                  {match.countyMatch && !match.zipMatch && (
                                    <Badge className="text-xs" variant="secondary">County</Badge>
                                  )}
                                </div>
                                <div className="text-xs text-gray-500 flex items-center space-x-2">
                                  <span>{server.city}, {server.state}</span>
                                  {server.rating > 0 && (
                                    <span className="flex items-center">
                                      <Star className="h-3 w-3 text-yellow-500 mr-1" />
                                      {server.rating.toFixed(1)}
                                    </span>
                                  )}
                                  <span>${displayPrice}</span>
                                  <span>{server.currentJobs || 0}/{server.maxJobs || 10} jobs</span>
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
                      const displayPrice = isRushService ? selectedMatch.rushPrice : selectedMatch.estimatedPrice;
                      
                      return (
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-medium">{server.name}</h4>
                              <p className="text-sm text-gray-600">{server.email}</p>
                              <p className="text-sm text-gray-600">{server.phone}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium text-lg">${displayPrice.toFixed(2)}</p>
                              <p className="text-xs text-gray-500">
                                {isRushService ? 'Rush Service' : 'Routine Service'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="space-y-1">
                              <div className="flex items-center">
                                <Star className="h-4 w-4 text-yellow-500 mr-1" />
                                <span>{server.rating?.toFixed(1) || 'No rating'} rating</span>
                              </div>
                              <div className="flex items-center">
                                <Target className="h-4 w-4 text-blue-500 mr-1" />
                                <span>{server.completedJobs || 0} jobs completed</span>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center">
                                <Activity className="h-4 w-4 text-green-500 mr-1" />
                                <span>{server.currentJobs || 0}/{server.maxJobs || 10} active jobs</span>
                              </div>
                              <div className="flex items-center">
                                <MapPin className="h-4 w-4 text-purple-500 mr-1" />
                                <span>{server.city}, {server.state}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap gap-1">
                            {selectedMatch.zipMatch && (
                              <Badge className="text-xs" variant="default">ZIP Code Match</Badge>
                            )}
                            {selectedMatch.countyMatch && (
                              <Badge className="text-xs" variant="secondary">County Match</Badge>
                            )}
                            {selectedMatch.tagMatch.map(tag => (
                              <Badge key={tag} className="text-xs" variant="outline">{tag}</Badge>
                            ))}
                            {server.workStatus === 'preferred' && (
                              <Badge className="text-xs" variant="secondary">Preferred Server</Badge>
                            )}
                          </div>
                          
                          {server.specializations && (
                            <div className="text-xs text-gray-600">
                              <strong>Specializations:</strong> {server.specializations}
                            </div>
                          )}
                          
                          <div className="text-xs text-gray-500">
                            Match Score: {selectedMatch.totalScore.toFixed(0)}/200
                          </div>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="filters" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="search">Search Servers</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      id="search"
                      placeholder="Name, email, city, specializations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="tags">Filter by Tags</Label>
                  <Input
                    id="tags"
                    placeholder="rush-capable, spanish-speaker, etc."
                    value={filterByTags}
                    onChange={(e) => setFilterByTags(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="sortBy">Sort By</Label>
                  <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="score">Match Score</SelectItem>
                      <SelectItem value="price">Price</SelectItem>
                      <SelectItem value="rating">Rating</SelectItem>
                      <SelectItem value="workload">Workload</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="availability"
                    checked={filterByAvailability}
                    onChange={(e) => setFilterByAvailability(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="availability">Only available servers</Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="auto" className="space-y-4">
              <div className="space-y-4">
                <h4 className="font-medium">Auto-Assignment Criteria</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="requireZip"
                      checked={autoAssignmentCriteria.requireZipMatch}
                      onChange={(e) => setAutoAssignmentCriteria(prev => ({
                        ...prev,
                        requireZipMatch: e.target.checked
                      }))}
                    />
                    <Label htmlFor="requireZip">Require ZIP code match</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="requireTags"
                      checked={autoAssignmentCriteria.requireTagMatch}
                      onChange={(e) => setAutoAssignmentCriteria(prev => ({
                        ...prev,
                        requireTagMatch: e.target.checked
                      }))}
                    />
                    <Label htmlFor="requireTags">Require tag/specialization match</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="preferredOnly"
                      checked={autoAssignmentCriteria.preferredServers}
                      onChange={(e) => setAutoAssignmentCriteria(prev => ({
                        ...prev,
                        preferredServers: e.target.checked
                      }))}
                    />
                    <Label htmlFor="preferredOnly">Prefer marked servers only</Label>
                  </div>
                  
                  <div>
                    <Label htmlFor="maxWorkload">Max workload (jobs)</Label>
                    <Input
                      id="maxWorkload"
                      type="number"
                      min="1"
                      max="20"
                      value={autoAssignmentCriteria.maxWorkload}
                      onChange={(e) => setAutoAssignmentCriteria(prev => ({
                        ...prev,
                        maxWorkload: parseInt(e.target.value) || 10
                      }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="minRating">Minimum rating</Label>
                    <Select 
                      value={autoAssignmentCriteria.minRating.toString()} 
                      onValueChange={(value) => setAutoAssignmentCriteria(prev => ({
                        ...prev,
                        minRating: parseFloat(value)
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No minimum</SelectItem>
                        <SelectItem value="3.0">3.0+</SelectItem>
                        <SelectItem value="3.5">3.5+</SelectItem>
                        <SelectItem value="4.0">4.0+</SelectItem>
                        <SelectItem value="4.5">4.5+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <Separator className="my-6" />

          {/* Assignment Details */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="reason">Assignment Reason *</Label>
              <Input
                id="reason"
                placeholder="Why is this server being assigned?"
                value={assignmentReason}
                onChange={(e) => setAssignmentReason(e.target.value)}
              />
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
            
            <div>
              <Label htmlFor="notes">Assignment Notes (Internal)</Label>
              <Textarea
                id="notes"
                placeholder="Internal notes about this assignment..."
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-4">
            <div className="flex gap-2">
              {assignmentHistory.length > 0 && (
                <Button variant="outline" onClick={() => setShowHistory(true)}>
                  <History className="h-4 w-4 mr-2" />
                  View History ({assignmentHistory.length})
                </Button>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowDialog(false)}
                disabled={assigning}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssignment}
                disabled={assigning || !selectedServerId || !assignmentReason.trim()}
              >
                {assigning ? (
                  <>
                    <Activity className="h-4 w-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    {isAssigned ? 'Reassign Server' : 'Assign Server'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assignment History Dialog */}
      <Dialog open={showHistory} onOpenChange={setShowHistory}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Assignment History</DialogTitle>
            <DialogDescription>
              All server assignments for job #{job.jobNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {assignmentHistory.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No assignment history yet</p>
            ) : (
              assignmentHistory.map((entry, index) => (
                <Card key={entry.id || index}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">
                          {entry.previousServerName ? 
                            `Reassigned from ${entry.previousServerName} to ${entry.newServerName}` :
                            `Assigned to ${entry.newServerName}`
                          }
                        </p>
                        <p className="text-sm text-muted-foreground">
                          By {entry.assignedByName} • {new Date(entry.timestamp).toLocaleString()}
                        </p>
                        <p className="text-sm mt-1">
                          <strong>Reason:</strong> {entry.reason}
                        </p>
                        {entry.notes && (
                          <p className="text-sm mt-1">
                            <strong>Notes:</strong> {entry.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center text-xs text-muted-foreground">
                        {entry.notificationSent ? (
                          <div className="flex items-center text-green-600">
                            <Send className="h-3 w-3 mr-1" />
                            Notified
                          </div>
                        ) : (
                          <div className="flex items-center text-orange-600">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Pending
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EnhancedServerAssignment;
