import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs';
import {
  Activity,
  Search,
  Filter,
  MoreHorizontal,
  MapPin,
  Clock,
  DollarSign,
  Users,
  Eye,
  CheckCircle,
  XCircle,
  RefreshCw,
  Zap,
  Briefcase,
  Target,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';

interface HiveJob {
  id: string;
  originalJobId: string;
  workspaceId: string;
  workspaceName: string;
  title: string;
  serviceType: string;
  serviceAddress: string;
  city: string;
  state: string;
  zipCode: string;
  recipientName: string;
  maxBidAmount: number;
  suggestedBidAmount: number;
  dueDate: string;
  status: string;
  bidsCount: number;
  assignedServerId: string | null;
  isUrgent: boolean;
  broadcastAt: string;
  expiresAt: string;
}

interface HiveBid {
  id: string;
  hiveJobId: string;
  serverId: string;
  serverName: string;
  bidAmount: number;
  message: string;
  serverRating: number;
  status: string;
  createdAt: string;
}

const AdminHive = () => {
  const [hiveJobs, setHiveJobs] = useState<HiveJob[]>([]);
  const [hiveBids, setHiveBids] = useState<HiveBid[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('jobs');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [urgentOnly, setUrgentOnly] = useState(false);

  // Load data on mount
  useEffect(() => {
    loadHiveData();
  }, []);

  const loadHiveData = async () => {
    try {
      setLoading(true);
      
      // Load Hive jobs
      const jobsResponse = await fetch('/api/hive/jobs');
      const jobsResult = await jobsResponse.json();
      
      if (jobsResult.success) {
        setHiveJobs(jobsResult.jobs);
        
        // Load all bids for these jobs
        const allBids: HiveBid[] = [];
        for (const job of jobsResult.jobs) {
          try {
            const bidsResponse = await fetch(`/api/hive/jobs/${job.id}/bids`);
            const bidsResult = await bidsResponse.json();
            if (bidsResult.success) {
              allBids.push(...bidsResult.bids);
            }
          } catch (error) {
            console.error(`Failed to load bids for job ${job.id}:`, error);
          }
        }
        setHiveBids(allBids);
      } else {
        toast.error('Failed to load Hive jobs');
      }
    } catch (error) {
      console.error('Failed to load Hive data:', error);
      toast.error('Failed to load Hive data');
    } finally {
      setLoading(false);
    }
  };

  // Filter jobs
  const filteredJobs = useMemo(() => {
    return hiveJobs.filter(job => {
      const matchesSearch = !searchTerm || 
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.workspaceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.recipientName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
      const matchesCity = cityFilter === 'all' || job.city === cityFilter;
      const matchesUrgent = !urgentOnly || job.isUrgent;
      
      return matchesSearch && matchesStatus && matchesCity && matchesUrgent;
    });
  }, [hiveJobs, searchTerm, statusFilter, cityFilter, urgentOnly]);

  // Calculate statistics
  const stats = useMemo(() => {
    const availableJobs = hiveJobs.filter(j => j.status === 'available').length;
    const assignedJobs = hiveJobs.filter(j => j.status === 'assigned').length;
    const completedJobs = hiveJobs.filter(j => j.status === 'completed').length;
    const totalBids = hiveBids.length;
    const avgBidsPerJob = hiveJobs.length > 0 ? Math.round(totalBids / hiveJobs.length) : 0;
    const avgBidAmount = hiveBids.length > 0 ? hiveBids.reduce((sum, b) => sum + b.bidAmount, 0) / hiveBids.length : 0;
    
    // Get unique cities for filter
    const cities = [...new Set(hiveJobs.map(j => j.city))].filter(Boolean);
    
    return {
      total: hiveJobs.length,
      available: availableJobs,
      assigned: assignedJobs,
      completed: completedJobs,
      totalBids,
      avgBidsPerJob,
      avgBidAmount,
      cities
    };
  }, [hiveJobs, hiveBids]);

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'bidding': return 'bg-blue-100 text-blue-800';
      case 'assigned': return 'bg-purple-100 text-purple-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getBidStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'withdrawn': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">The Hive Management</h1>
          <p className="text-slate-600">Monitor and manage the job broadcast system</p>
        </div>
        <Button onClick={loadHiveData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Jobs</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Briefcase className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Available</p>
                <p className="text-2xl font-bold text-green-600">{stats.available}</p>
              </div>
              <Target className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Assigned</p>
                <p className="text-2xl font-bold text-purple-600">{stats.assigned}</p>
              </div>
              <Users className="h-8 w-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Completed</p>
                <p className="text-2xl font-bold text-blue-600">{stats.completed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Bids</p>
                <p className="text-2xl font-bold text-orange-600">{stats.totalBids}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Bid</p>
                <p className="text-2xl font-bold text-emerald-600">${stats.avgBidAmount.toFixed(0)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-emerald-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="jobs">Hive Jobs ({stats.total})</TabsTrigger>
          <TabsTrigger value="bids">All Bids ({stats.totalBids})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        {/* Jobs Tab */}
        <TabsContent value="jobs" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search jobs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="assigned">Assigned</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="All Cities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cities</SelectItem>
                    {stats.cities.map(city => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  variant={urgentOnly ? "default" : "outline"}
                  onClick={() => setUrgentOnly(!urgentOnly)}
                >
                  <Zap className="h-4 w-4 mr-2" />
                  Urgent Only
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Jobs Table */}
          <Card>
            <CardHeader>
              <CardTitle>Hive Jobs</CardTitle>
              <CardDescription>
                All jobs broadcast to The Hive system
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                  <span>Loading Hive jobs...</span>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Workspace</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Max Bid</TableHead>
                        <TableHead>Bids</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredJobs.map((job) => (
                        <TableRow key={job.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{job.title}</p>
                              <p className="text-sm text-slate-500">{job.serviceType}</p>
                              {job.isUrgent && (
                                <Badge className="mt-1 bg-red-100 text-red-800">
                                  <Zap className="h-3 w-3 mr-1" />
                                  Urgent
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{job.workspaceName}</p>
                              <p className="text-sm text-slate-500">Job #{job.originalJobId}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-start">
                              <MapPin className="h-4 w-4 mr-1 text-slate-400 mt-0.5" />
                              <div>
                                <p className="text-sm">{job.city}, {job.state}</p>
                                <p className="text-xs text-slate-500">{job.zipCode}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">${job.maxBidAmount}</p>
                              <p className="text-sm text-slate-500">Suggested: ${job.suggestedBidAmount}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">{job.bidsCount}</span>
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(job.status)}>
                              {job.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-1 text-slate-400" />
                              <span className="text-sm">{new Date(job.dueDate).toLocaleDateString()}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Users className="mr-2 h-4 w-4" />
                                  View Bids ({job.bidsCount})
                                </DropdownMenuItem>
                                {job.status === 'available' && (
                                  <DropdownMenuItem className="text-red-600">
                                    <XCircle className="mr-2 h-4 w-4" />
                                    Cancel Job
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  
                  {filteredJobs.length === 0 && (
                    <div className="text-center py-8">
                      <Activity className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-slate-900 mb-2">No Hive jobs found</h3>
                      <p className="text-slate-500">
                        {searchTerm || statusFilter !== 'all' || cityFilter !== 'all' || urgentOnly
                          ? 'No jobs match your current filters.'
                          : 'No jobs have been broadcast to The Hive yet.'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bids Tab */}
        <TabsContent value="bids" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Hive Bids</CardTitle>
              <CardDescription>
                All bids placed on Hive jobs by process servers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Server</TableHead>
                      <TableHead>Job</TableHead>
                      <TableHead>Bid Amount</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Bid Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hiveBids.map((bid) => {
                      const job = hiveJobs.find(j => j.id === bid.hiveJobId);
                      return (
                        <TableRow key={bid.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{bid.serverName}</p>
                              <p className="text-sm text-slate-500">ID: {bid.serverId}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{job?.title || 'Unknown Job'}</p>
                              <p className="text-sm text-slate-500">{job?.workspaceName}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">${bid.bidAmount}</span>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm max-w-xs truncate">{bid.message}</p>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <span className="text-sm font-medium">{bid.serverRating}</span>
                              <span className="text-yellow-400 ml-1">★</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getBidStatusColor(bid.status)}>
                              {bid.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{new Date(bid.createdAt).toLocaleDateString()}</span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                
                {hiveBids.length === 0 && (
                  <div className="text-center py-8">
                    <TrendingUp className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-900 mb-2">No bids found</h3>
                    <p className="text-slate-500">No bids have been placed on Hive jobs yet.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Job Performance</CardTitle>
                <CardDescription>Breakdown of job statuses and performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Available Jobs</span>
                    <span className="font-medium">{stats.available}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Assigned Jobs</span>
                    <span className="font-medium">{stats.assigned}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Completed Jobs</span>
                    <span className="font-medium">{stats.completed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Average Bids per Job</span>
                    <span className="font-medium">{stats.avgBidsPerJob}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bidding Analytics</CardTitle>
                <CardDescription>Insights into bidding patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span>Total Bids</span>
                    <span className="font-medium">{stats.totalBids}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Average Bid Amount</span>
                    <span className="font-medium">${stats.avgBidAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Active Cities</span>
                    <span className="font-medium">{stats.cities.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminHive;
