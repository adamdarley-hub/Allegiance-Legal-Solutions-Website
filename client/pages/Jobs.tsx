import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../components/ui/table';
import {
  Search,
  Filter,
  Eye,
  ArrowUpDown,
  Calendar,
  User,
  MapPin,
  Briefcase,
  RefreshCw,
  AlertCircle,
  Settings,
  Plus
} from 'lucide-react';
import { useApi } from '../contexts/ApiContext';
import { useAuth } from '../contexts/AuthContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { useDataViewAudit } from '../hooks/useNavigationAudit';

const statusOptions = ['all', 'pending', 'in_progress', 'assigned', 'served', 'completed', 'not_served'];
const priorityOptions = ['all', 'rush', 'routine'];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'served':
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'in_progress':
    case 'assigned':
      return 'bg-blue-100 text-blue-800';
    case 'not_served':
      return 'bg-red-100 text-red-800';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'rush':
      return 'bg-red-100 text-red-800';
    case 'routine':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const formatStatus = (status: string) => {
  return status.split('_').map(word =>
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

const formatPriority = (priority: string) => {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
};

const Jobs = () => {
  const navigate = useNavigate();
  const { logDataView, logDataExport } = useDataViewAudit();
  const location = useLocation();

  // Detect if we're in workspace context
  const isWorkspace = location.pathname.startsWith('/workspace');

  // Auto-refresh data when this page loads
  useAutoRefresh();
  const { user } = useAuth();
  const { jobs: apiJobs, loadingJobs: apiLoadingJobs, refreshJobs, isConnected, connectionError } = useApi();

  // Local state for workspace jobs
  const [workspaceJobs, setWorkspaceJobs] = useState<any[]>([]);
  const [loadingWorkspaceJobs, setLoadingWorkspaceJobs] = useState(false);

  // Use workspace jobs if in workspace context, otherwise use API jobs
  const jobs = isWorkspace ? workspaceJobs : apiJobs;
  const loadingJobs = isWorkspace ? loadingWorkspaceJobs : apiLoadingJobs;

  // Load workspace jobs directly from local API
  const loadWorkspaceJobs = async () => {
    if (!isWorkspace) return;

    setLoadingWorkspaceJobs(true);
    try {
      const response = await fetch('/api/jobs');
      if (response.ok) {
        const data = await response.json();
        setWorkspaceJobs(data.jobs || []);
      } else {
        console.error('Failed to load workspace jobs:', response.status);
        setWorkspaceJobs([]);
      }
    } catch (error) {
      console.error('Failed to load workspace jobs:', error);
      setWorkspaceJobs([]);
    } finally {
      setLoadingWorkspaceJobs(false);
    }
  };

  // Load workspace jobs on mount and when switching to workspace
  useEffect(() => {
    if (isWorkspace) {
      loadWorkspaceJobs();
      // Log workspace jobs data access
      logDataView('jobs', undefined, {
        context: 'workspace',
        workspaceId: localStorage.getItem('workspaceId')
      });
    } else {
      // Log regular jobs data access
      logDataView('jobs', undefined, {
        context: 'api',
        filters: { status: statusFilter, priority: priorityFilter }
      });
    }
  }, [isWorkspace]);

  // Override refresh function for workspace
  const handleRefresh = () => {
    if (isWorkspace) {
      loadWorkspaceJobs();
    } else {
      refreshJobs();
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortField, setSortField] = useState('dueDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Filter and sort jobs
  const filteredJobs = jobs
    .filter(job => {
      const matchesSearch =
        job.recipient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (job.courtCase?.plaintiff && job.courtCase.plaintiff.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (job.courtCase?.defendant && job.courtCase.defendant.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || job.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    })
    .sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (sortField === 'recipient') {
        aValue = a.recipient.name;
        bValue = b.recipient.name;
      } else if (sortField === 'dueDate') {
        aValue = a.dueDate ? new Date(a.dueDate) : new Date(0);
        bValue = b.dueDate ? new Date(b.dueDate) : new Date(0);
      } else {
        aValue = (a as any)[sortField];
        bValue = (b as any)[sortField];
      }

      if (sortDirection === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleJobClick = (jobId: string) => {
    const route = isWorkspace ? `/workspace/jobs/${jobId}` : `/jobs/${jobId}`;
    navigate(route);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.role === 'admin' ? 'All Service Jobs' : 'My Service Jobs'}
          </h1>
          <p className="text-slate-600">
            {user?.role === 'admin' ? 'Manage all process service requests' : 'Track your process service requests'}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={() => navigate(isWorkspace ? '/workspace/jobs/new' : '/jobs/new')} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            New Service Request
          </Button>
          <Button variant="outline" onClick={handleRefresh} disabled={loadingJobs}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingJobs ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Connection Status Alert */}
      {!isConnected && connectionError && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-amber-800">API Configuration Required</h3>
                <p className="text-sm text-amber-700 mt-1">
                  {connectionError}
                </p>
                {user?.role === 'admin' && (
                  <Link to="/admin/settings" className="inline-block mt-2">
                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white">
                      <Settings className="h-4 w-4 mr-2" />
                      Configure API Settings
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="mr-2 h-5 w-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(status => (
                  <SelectItem key={status} value={status}>
                    {status === 'all' ? 'All Statuses' : formatStatus(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                {priorityOptions.map(priority => (
                  <SelectItem key={priority} value={priority}>
                    {priority === 'all' ? 'All Priorities' : formatPriority(priority)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setPriorityFilter('all');
              }}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Jobs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Jobs ({filteredJobs.length})</CardTitle>
          <CardDescription>
            Click on any job to view detailed information
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingJobs ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-5 w-5 animate-spin mr-2" />
              <span className="text-sm text-slate-600">Loading jobs...</span>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => handleSort('recipient')}
                      >
                        <div className="flex items-center">
                          <User className="mr-2 h-4 w-4" />
                          Recipient
                        </div>
                      </TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Case Caption</TableHead>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => handleSort('dueDate')}
                      >
                        <div className="flex items-center">
                          <Calendar className="mr-2 h-4 w-4" />
                          Due Date
                        </div>
                      </TableHead>
                      <TableHead>Attempts</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredJobs.map((job) => (
                      <TableRow
                        key={job.id}
                        className="hover:bg-slate-50 cursor-pointer"
                        onClick={() => handleJobClick(job.id)}
                      >
                        <TableCell>
                          <div>
                            <p className="font-medium">{job.recipient.name}</p>
                            <div className="flex items-center text-xs text-slate-500">
                              <MapPin className="mr-1 h-3 w-3" />
                              {job.recipient.address.split(',')[0]}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(job.status)}>
                            {formatStatus(job.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getPriorityColor(job.priority)}>
                            {formatPriority(job.priority)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {job.courtCase ? (
                            <>
                              {job.courtCase.plaintiff}
                              {job.courtCase.defendant ? ` vs ${job.courtCase.defendant}` : ''}
                            </>
                          ) : (
                            <span className="text-slate-400">No case info</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {job.dueDate ? new Date(job.dueDate).toLocaleDateString() : 'No due date'}
                            {job.dueDate && new Date(job.dueDate) < new Date() && !['served', 'completed'].includes(job.status) && (
                              <div className="text-red-600 text-xs">Overdue</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">{job.attemptCount}</span>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJobClick(job.id);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {filteredJobs.length === 0 && !loadingJobs && (
                <div className="text-center py-8 text-slate-500">
                  {jobs.length === 0 ? (
                    <>
                      <Briefcase className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                      <p>No jobs found</p>
                      <p className="text-xs text-slate-400">Jobs will appear here when loaded from ServeManager</p>
                    </>
                  ) : (
                    <>
                      <Search className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                      <p>No jobs found matching your criteria</p>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Jobs;
