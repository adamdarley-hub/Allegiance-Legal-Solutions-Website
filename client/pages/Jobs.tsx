import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Progress } from '../components/ui/progress';
import { Checkbox } from '../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuCheckboxItem } from '../components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { Calendar } from '../components/ui/calendar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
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
  Edit,
  Trash2,
  Plus,
  Download,
  Upload,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  MapPin,
  Briefcase,
  RefreshCw,
  Settings,
  ChevronDown,
  MoreHorizontal,
  CalendarIcon,
  Target,
  Zap,
  Flag,
  ArrowUpDown,
  BookOpen,
  Send
} from 'lucide-react';
import { useApi } from '../contexts/ApiContext';
import { useAuth } from '../contexts/AuthContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { useDataViewAudit } from '../hooks/useNavigationAudit';
import { toast } from 'sonner';
import { format, isToday, isTomorrow, isPast, parseISO } from 'date-fns';
import { AlertManager, DEFAULT_SLA_CONFIG, AlertType } from '../../shared/types/alerts';
import { UserRole, Permission, PermissionChecker } from '../../shared/types/roles';

interface JobFilter {
  search: string;
  status: string[];
  priority: string[];
  dateRange: {
    from: Date | null;
    to: Date | null;
  };
  assignedTo: string[];
  client: string[];
  slaRisk: boolean;
  tags: string[];
}

interface BulkAction {
  type: 'assign' | 'status' | 'priority' | 'delete' | 'export' | 'tag';
  label: string;
  icon: React.ComponentType<any>;
  permission: Permission;
  dangerous?: boolean;
}

const statusOptions = [
  { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-blue-100 text-blue-800' },
  { value: 'assigned', label: 'Assigned', color: 'bg-purple-100 text-purple-800' },
  { value: 'served', label: 'Served', color: 'bg-green-100 text-green-800' },
  { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
  { value: 'not_served', label: 'Not Served', color: 'bg-red-100 text-red-800' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-gray-100 text-gray-800' }
];

const priorityOptions = [
  { value: 'routine', label: 'Routine', color: 'bg-blue-100 text-blue-800' },
  { value: 'rush', label: 'Rush', color: 'bg-orange-100 text-orange-800' },
  { value: 'emergency', label: 'Emergency', color: 'bg-red-100 text-red-800' }
];

const Jobs = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { jobs: apiJobs, loadingJobs: apiLoadingJobs, refreshJobs } = useApi();
  const { logDataView, logDataExport } = useDataViewAudit();

  // Determine if we're in workspace context
  const isWorkspace = location.pathname.startsWith('/workspace');
  
  const [localJobs, setLocalJobs] = useState([]);
  const [loadingLocalJobs, setLoadingLocalJobs] = useState(false);
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [bulkActionDialogOpen, setBulkActionDialogOpen] = useState(false);
  const [selectedBulkAction, setSelectedBulkAction] = useState<BulkAction | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [savedViews, setSavedViews] = useState<any[]>([]);
  const [currentView, setCurrentView] = useState('all');

  // Filters state
  const [filters, setFilters] = useState<JobFilter>({
    search: searchParams.get('search') || '',
    status: searchParams.getAll('status') || [],
    priority: searchParams.getAll('priority') || [],
    dateRange: {
      from: searchParams.get('dateFrom') ? new Date(searchParams.get('dateFrom')!) : null,
      to: searchParams.get('dateTo') ? new Date(searchParams.get('dateTo')!) : null
    },
    assignedTo: searchParams.getAll('assignedTo') || [],
    client: searchParams.getAll('client') || [],
    slaRisk: searchParams.get('slaRisk') === 'true',
    tags: searchParams.getAll('tags') || []
  });

  // Use workspace jobs if in workspace context, otherwise use API jobs
  const jobs = isWorkspace ? localJobs : apiJobs;
  const loadingJobs = isWorkspace ? loadingLocalJobs : apiLoadingJobs;

  // Mock permissions based on user role
  const userPermissions = useMemo(() => ({
    userId: user?.id || '',
    role: (user?.role as UserRole) || UserRole.CLIENT_CONTACT,
    permissions: user?.role === 'admin' 
      ? Object.values(Permission)
      : user?.role === 'client' 
        ? [Permission.VIEW_ALL_JOBS, Permission.CREATE_JOBS, Permission.EDIT_JOBS, Permission.BULK_ACTIONS, Permission.EXPORT_JOBS]
        : [Permission.VIEW_ASSIGNED_JOBS],
    workspaceId: 'current'
  }), [user]);

  const canCreateJobs = PermissionChecker.hasPermission(userPermissions, Permission.CREATE_JOBS);
  const canEditJobs = PermissionChecker.hasPermission(userPermissions, Permission.EDIT_JOBS);
  const canDeleteJobs = PermissionChecker.hasPermission(userPermissions, Permission.DELETE_JOBS);
  const canBulkActions = PermissionChecker.hasPermission(userPermissions, Permission.BULK_ACTIONS);
  const canExportJobs = PermissionChecker.hasPermission(userPermissions, Permission.EXPORT_JOBS);
  const canAssignJobs = PermissionChecker.hasPermission(userPermissions, Permission.ASSIGN_JOBS);

  // Auto-refresh functionality
  useAutoRefresh(() => {
    if (isWorkspace) {
      loadWorkspaceJobs();
    } else {
      refreshJobs();
    }
  }, 30000); // Refresh every 30 seconds

  useEffect(() => {
    if (isWorkspace) {
      loadWorkspaceJobs();
    } else {
      logDataView('jobs', undefined, { 
        context: 'api',
        filters: filters
      });
    }
  }, [isWorkspace]);

  useEffect(() => {
    // Update URL params when filters change
    const newParams = new URLSearchParams();
    if (filters.search) newParams.set('search', filters.search);
    filters.status.forEach(s => newParams.append('status', s));
    filters.priority.forEach(p => newParams.append('priority', p));
    if (filters.dateRange.from) newParams.set('dateFrom', filters.dateRange.from.toISOString());
    if (filters.dateRange.to) newParams.set('dateTo', filters.dateRange.to.toISOString());
    filters.assignedTo.forEach(a => newParams.append('assignedTo', a));
    filters.client.forEach(c => newParams.append('client', c));
    if (filters.slaRisk) newParams.set('slaRisk', 'true');
    filters.tags.forEach(t => newParams.append('tags', t));
    
    setSearchParams(newParams);
  }, [filters, setSearchParams]);

  const loadWorkspaceJobs = async () => {
    setLoadingLocalJobs(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/jobs?workspaceId=${workspaceId}`);
      const data = await response.json();
      setLocalJobs(data.jobs || []);
      
      logDataView('jobs', undefined, { 
        context: 'workspace',
        workspaceId,
        count: data.jobs?.length || 0
      });
    } catch (error) {
      console.error('Failed to load workspace jobs:', error);
      toast.error('Failed to load jobs');
    } finally {
      setLoadingLocalJobs(false);
    }
  };

  // Calculate SLA status for each job and filter for client users
  const jobsWithSLA = useMemo(() => {
    // Filter jobs for client users - they should only see their own jobs
    let filteredJobs = jobs;
    if (user?.role === 'client') {
      filteredJobs = jobs.filter(job =>
        job.client?.email === user.email ||
        job.client?.name === user.company ||
        job.clientEmail === user.email
      );
    }

    return filteredJobs.map(job => {
      const alerts = AlertManager.evaluateJobSLA(job, DEFAULT_SLA_CONFIG);
      const slaAlert = alerts.find(a => a.type === AlertType.SLA_RISK || a.type === AlertType.DEADLINE_MISSED);

      return {
        ...job,
        slaStatus: slaAlert ? {
          type: slaAlert.type,
          severity: slaAlert.severity,
          hoursRemaining: slaAlert.metadata?.hoursRemaining || 0,
          percentageUsed: slaAlert.metadata?.percentageUsed || 0
        } : null
      };
    });
  }, [jobs, user]);

  // Filter jobs based on current filters
  const filteredJobs = useMemo(() => {
    let filtered = jobsWithSLA;

    // Text search
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(job => 
        job.clientJobNumber?.toLowerCase().includes(searchLower) ||
        job.recipient?.name?.toLowerCase().includes(searchLower) ||
        job.client?.name?.toLowerCase().includes(searchLower) ||
        job.serviceType?.toLowerCase().includes(searchLower)
      );
    }

    // Status filter
    if (filters.status.length > 0) {
      filtered = filtered.filter(job => filters.status.includes(job.status));
    }

    // Priority filter
    if (filters.priority.length > 0) {
      filtered = filtered.filter(job => filters.priority.includes(job.priority));
    }

    // Date range filter
    if (filters.dateRange.from || filters.dateRange.to) {
      filtered = filtered.filter(job => {
        const jobDate = new Date(job.dueDate || job.createdAt);
        if (filters.dateRange.from && jobDate < filters.dateRange.from) return false;
        if (filters.dateRange.to && jobDate > filters.dateRange.to) return false;
        return true;
      });
    }

    // SLA Risk filter
    if (filters.slaRisk) {
      filtered = filtered.filter(job => job.slaStatus);
    }

    return filtered;
  }, [jobsWithSLA, filters]);

  const getSLABadge = (job: any) => {
    if (!job.slaStatus) return null;

    const { type, severity, hoursRemaining, percentageUsed } = job.slaStatus;
    
    if (type === AlertType.DEADLINE_MISSED) {
      return <Badge className="bg-red-100 text-red-800">Overdue</Badge>;
    }
    
    if (severity === 'high') {
      return <Badge className="bg-orange-100 text-orange-800">Critical Risk</Badge>;
    }
    
    if (severity === 'medium') {
      return <Badge className="bg-yellow-100 text-yellow-800">At Risk</Badge>;
    }
    
    return null;
  };

  const getSLAProgress = (job: any) => {
    if (!job.slaStatus) return 100;
    return Math.min(job.slaStatus.percentageUsed || 0, 100);
  };

  const bulkActions: BulkAction[] = [
    {
      type: 'assign',
      label: 'Assign to Server',
      icon: Users,
      permission: Permission.ASSIGN_JOBS
    },
    {
      type: 'status',
      label: 'Change Status',
      icon: Flag,
      permission: Permission.CHANGE_JOB_STATUS
    },
    {
      type: 'priority',
      label: 'Change Priority',
      icon: Target,
      permission: Permission.EDIT_JOBS
    },
    {
      type: 'tag',
      label: 'Add Tags',
      icon: BookOpen,
      permission: Permission.EDIT_JOBS
    },
    {
      type: 'export',
      label: 'Export Selected',
      icon: Download,
      permission: Permission.EXPORT_JOBS
    },
    {
      type: 'delete',
      label: 'Delete Jobs',
      icon: Trash2,
      permission: Permission.DELETE_JOBS,
      dangerous: true
    }
  ];

  const availableBulkActions = bulkActions.filter(action => 
    PermissionChecker.hasPermission(userPermissions, action.permission)
  );

  const handleJobSelect = (jobId: string, selected: boolean) => {
    if (selected) {
      setSelectedJobs(prev => [...prev, jobId]);
    } else {
      setSelectedJobs(prev => prev.filter(id => id !== jobId));
    }
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedJobs(filteredJobs.map(job => job.id));
    } else {
      setSelectedJobs([]);
    }
  };

  const handleBulkAction = (action: BulkAction) => {
    setSelectedBulkAction(action);
    setBulkActionDialogOpen(true);
  };

  const executeBulkAction = async () => {
    if (!selectedBulkAction || selectedJobs.length === 0) return;

    try {
      switch (selectedBulkAction.type) {
        case 'export':
          await logDataExport('jobs', 'csv', { 
            selectedJobs: selectedJobs.length,
            filters 
          });
          // Implement export logic
          toast.success(`Exported ${selectedJobs.length} jobs`);
          break;
        
        case 'delete':
          // Implement delete logic
          toast.success(`Deleted ${selectedJobs.length} jobs`);
          setSelectedJobs([]);
          break;
        
        default:
          toast.success(`Applied ${selectedBulkAction.label} to ${selectedJobs.length} jobs`);
      }
      
      setBulkActionDialogOpen(false);
      setSelectedBulkAction(null);
    } catch (error) {
      toast.error(`Failed to ${selectedBulkAction.label.toLowerCase()}`);
    }
  };

  const saveCurrentView = () => {
    const viewName = prompt('Enter view name:');
    if (viewName) {
      const newView = {
        id: Date.now().toString(),
        name: viewName,
        filters,
        viewMode
      };
      setSavedViews(prev => [...prev, newView]);
      toast.success(`View "${viewName}" saved`);
    }
  };

  const loadSavedView = (view: any) => {
    setFilters(view.filters);
    setViewMode(view.viewMode);
    setCurrentView(view.id);
    toast.success(`Loaded view "${view.name}"`);
  };

  const getJobStatusColor = (status: string) => {
    const option = statusOptions.find(opt => opt.value === status);
    return option?.color || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const option = priorityOptions.find(opt => opt.value === priority);
    return option?.color || 'bg-blue-100 text-blue-800';
  };

  const formatDate = (dateString: string) => {
    const date = parseISO(dateString);
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    if (isPast(date)) return format(date, 'MMM dd (overdue)');
    return format(date, 'MMM dd');
  };

  if (loadingJobs) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-8 bg-gray-200 rounded w-32 animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded w-48 animate-pulse"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded w-24 animate-pulse"></div>
        </div>
        <div className="space-y-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
          <p className="text-muted-foreground">
            {filteredJobs.length} of {jobs.length} jobs
            {selectedJobs.length > 0 && ` • ${selectedJobs.length} selected`}
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Saved Views */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Eye className="h-4 w-4 mr-2" />
                Views
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setCurrentView('all')}>
                All Jobs
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilters({...filters, slaRisk: true})}>
                SLA Risks
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {savedViews.map(view => (
                <DropdownMenuItem key={view.id} onClick={() => loadSavedView(view)}>
                  {view.name}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={saveCurrentView}>
                Save Current View
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* View Mode Toggle */}
          <Button
            variant={viewMode === 'table' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('table')}
          >
            Table
          </Button>
          <Button
            variant={viewMode === 'cards' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('cards')}
          >
            Cards
          </Button>

          {/* Bulk Actions */}
          {canBulkActions && selectedJobs.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm">
                  <Zap className="h-4 w-4 mr-2" />
                  Bulk Actions ({selectedJobs.length})
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {availableBulkActions.map(action => (
                  <DropdownMenuItem 
                    key={action.type}
                    onClick={() => handleBulkAction(action)}
                    className={action.dangerous ? 'text-red-600' : ''}
                  >
                    <action.icon className="h-4 w-4 mr-2" />
                    {action.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>

          {canCreateJobs && (
            <Button size="sm" onClick={() => navigate(isWorkspace ? '/workspace/jobs/new' : '/jobs/new')}>
              <Plus className="h-4 w-4 mr-2" />
              New Job
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {/* Search */}
            <div className="lg:col-span-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Job number, client, recipient..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="pl-8"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <Label>Status</Label>
              <Select 
                value={filters.status[0] || 'all'} 
                onValueChange={(value) => 
                  setFilters({...filters, status: value === 'all' ? [] : [value]})
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {statusOptions.map(status => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Priority Filter */}
            <div>
              <Label>Priority</Label>
              <Select 
                value={filters.priority[0] || 'all'} 
                onValueChange={(value) => 
                  setFilters({...filters, priority: value === 'all' ? [] : [value]})
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  {priorityOptions.map(priority => (
                    <SelectItem key={priority.value} value={priority.value}>
                      {priority.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* SLA Risk Toggle */}
            <div className="flex items-center space-x-2 pt-6">
              <Checkbox
                id="slaRisk"
                checked={filters.slaRisk}
                onCheckedChange={(checked) => 
                  setFilters({...filters, slaRisk: checked as boolean})
                }
              />
              <Label htmlFor="slaRisk" className="text-sm">
                SLA Risk Only
              </Label>
            </div>

            {/* Clear Filters */}
            <div className="flex items-end">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setFilters({
                  search: '',
                  status: [],
                  priority: [],
                  dateRange: { from: null, to: null },
                  assignedTo: [],
                  client: [],
                  slaRisk: false,
                  tags: []
                })}
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Jobs List */}
      {viewMode === 'table' ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedJobs.length === filteredJobs.length && filteredJobs.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Job #</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>SLA</TableHead>
                  <TableHead>Server</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobs.map((job) => (
                  <TableRow
                    key={job.id}
                    className="hover:bg-muted/50 cursor-pointer"
                    onClick={(e) => {
                      // Don't navigate if checkbox was clicked
                      if ((e.target as HTMLElement).closest('[data-checkbox]')) {
                        return;
                      }
                      navigate(`${isWorkspace ? '/workspace' : ''}/jobs/${job.id}`);
                    }}
                  >
                    <TableCell data-checkbox onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedJobs.includes(job.id)}
                        onCheckedChange={(checked) => handleJobSelect(job.id, checked as boolean)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-sm font-medium text-blue-600">
                        {job.clientJobNumber || job.id}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{job.client?.name}</div>
                      <div className="text-sm text-muted-foreground">{job.client?.contactName}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{job.recipient?.name}</div>
                      <div className="text-sm text-muted-foreground flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        {job.recipient?.address?.split(',')[0]}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getJobStatusColor(job.status)}>
                        {statusOptions.find(s => s.value === job.status)?.label || job.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getPriorityColor(job.priority)}>
                        {priorityOptions.find(p => p.value === job.priority)?.label || job.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {job.dueDate ? formatDate(job.dueDate) : 'No due date'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {getSLABadge(job)}
                        {job.slaStatus && (
                          <Progress 
                            value={getSLAProgress(job)} 
                            className="h-1 w-16"
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {job.server?.name ? (
                        <div className="text-sm">
                          <div className="font-medium">{job.server.name}</div>
                        </div>
                      ) : (
                        <Badge variant="outline">Unassigned</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem asChild>
                            <Link to={`${isWorkspace ? '/workspace' : ''}/jobs/${job.id}`}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          {canEditJobs && (
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Job
                            </DropdownMenuItem>
                          )}
                          {canAssignJobs && (
                            <DropdownMenuItem>
                              <Users className="h-4 w-4 mr-2" />
                              Assign Server
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          {canDeleteJobs && (
                            <DropdownMenuItem className="text-red-600">
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.map((job) => (
            <Card key={job.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={selectedJobs.includes(job.id)}
                      onCheckedChange={(checked) => handleJobSelect(job.id, checked as boolean)}
                    />
                    <Link 
                      to={`${isWorkspace ? '/workspace' : ''}/jobs/${job.id}`}
                      className="font-mono text-sm hover:underline"
                    >
                      {job.clientJobNumber || job.id}
                    </Link>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem asChild>
                        <Link to={`${isWorkspace ? '/workspace' : ''}/jobs/${job.id}`}>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-lg">{job.recipient?.name}</CardTitle>
                  <CardDescription className="flex items-center">
                    <MapPin className="h-3 w-3 mr-1" />
                    {job.recipient?.address}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge className={getJobStatusColor(job.status)}>
                    {statusOptions.find(s => s.value === job.status)?.label || job.status}
                  </Badge>
                  <Badge className={getPriorityColor(job.priority)}>
                    {priorityOptions.find(p => p.value === job.priority)?.label || job.priority}
                  </Badge>
                </div>
                
                {getSLABadge(job) && (
                  <div className="space-y-1">
                    {getSLABadge(job)}
                    <Progress value={getSLAProgress(job)} className="h-2" />
                  </div>
                )}
                
                <div className="text-sm text-muted-foreground">
                  <div>Client: {job.client?.name}</div>
                  <div>Due: {job.dueDate ? formatDate(job.dueDate) : 'No due date'}</div>
                  {job.server?.name && <div>Server: {job.server.name}</div>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredJobs.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No jobs found</h3>
            <p className="text-muted-foreground mb-4">
              {filters.search || filters.status.length > 0 || filters.priority.length > 0 || filters.slaRisk
                ? 'Try adjusting your filters or search terms.'
                : 'Create your first job to get started.'
              }
            </p>
            {canCreateJobs && (
              <Button onClick={() => navigate(isWorkspace ? '/workspace/jobs/new' : '/jobs/new')}>
                <Plus className="h-4 w-4 mr-2" />
                Create Job
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Bulk Action Dialog */}
      <Dialog open={bulkActionDialogOpen} onOpenChange={setBulkActionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedBulkAction?.label} - {selectedJobs.length} jobs
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>
              Are you sure you want to {selectedBulkAction?.label.toLowerCase()} {selectedJobs.length} selected jobs?
            </p>
            {selectedBulkAction?.dangerous && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  This action cannot be undone. The selected jobs will be permanently deleted.
                </AlertDescription>
              </Alert>
            )}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setBulkActionDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                variant={selectedBulkAction?.dangerous ? "destructive" : "default"}
                onClick={executeBulkAction}
              >
                {selectedBulkAction?.label}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Jobs;
