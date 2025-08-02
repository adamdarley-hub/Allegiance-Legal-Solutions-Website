import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../components/ui/table';
import {
  Search,
  Filter,
  Eye,
  Edit,
  Plus,
  Download,
  MoreHorizontal,
  Calendar,
  User,
  MapPin,
  Clock,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { useApi } from '../../contexts/ApiContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { toast } from 'sonner';

const statusOptions = ['All', 'in_progress', 'served', 'not_served', 'pending', 'assigned', 'completed'];
const priorityOptions = ['All', 'high', 'medium', 'low'];
const serviceTypeOptions = ['All', 'Summons & Complaint', 'Subpoena', 'Service', 'Notice'];

const AdminJobs = () => {
  const navigate = useNavigate();
  const { jobs, loadingJobs, refreshJobs, servers } = useApi();

  // Auto-refresh data when this page loads
  useAutoRefresh();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'active' | 'completed'>('active');

  // Filter and search jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      // First filter by view mode (active vs completed)
      const isCompleted = job.status === 'completed' || job.isArchived;
      const matchesViewMode = viewMode === 'active' ? !isCompleted : isCompleted;

      const matchesSearch = !searchTerm ||
        job.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.clientJobNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.recipient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.client.name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      const matchesPriority = priorityFilter === 'All' || job.priority === priorityFilter;
      const matchesServiceType = serviceTypeFilter === 'All' || job.serviceType === serviceTypeFilter;

      return matchesViewMode && matchesSearch && matchesStatus && matchesPriority && matchesServiceType;
    });
  }, [jobs, searchTerm, statusFilter, priorityFilter, serviceTypeFilter, viewMode]);

  // Calculate stats from real data
  const stats = useMemo(() => {
    const total = jobs.length;
    const activeJobs = jobs.filter(job => !(job.status === 'completed' || job.isArchived));
    const completedJobs = jobs.filter(job => job.status === 'completed' || job.isArchived);

    const inProgress = activeJobs.filter(job => job.status === 'in_progress' || job.status === 'assigned').length;
    const completed = completedJobs.length;
    const overdue = activeJobs.filter(job =>
      job.dueDate &&
      new Date(job.dueDate) < new Date() &&
      !['served', 'completed'].includes(job.status)
    ).length;

    return {
      total,
      active: activeJobs.length,
      inProgress,
      completed,
      overdue
    };
  }, [jobs]);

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
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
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

  const handleRefresh = async () => {
    const toastId = toast.loading('Refreshing jobs...');
    try {
      await refreshJobs();
      toast.dismiss(toastId);
      toast.success('Jobs refreshed successfully');
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Failed to refresh jobs');
    }
  };

  const handleJobClick = (jobId: string) => {
    navigate(`/admin/jobs/${jobId}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Management</h1>
          <p className="text-slate-600">
            {viewMode === 'active'
              ? `Showing ${filteredJobs.length} active jobs`
              : `Showing ${filteredJobs.length} completed jobs`}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 rounded-lg p-1">
            <Button
              variant={viewMode === 'active' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('active')}
              className="rounded-md"
            >
              Active ({stats.active})
            </Button>
            <Button
              variant={viewMode === 'completed' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('completed')}
              className="rounded-md"
            >
              Completed ({stats.completed})
            </Button>
          </div>

          <Button variant="outline" onClick={handleRefresh} disabled={loadingJobs}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingJobs ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={() => navigate('/admin/jobs/new')}>
            <Plus className="h-4 w-4 mr-2" />
            Create Job
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Jobs</p>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-xs text-slate-500">of {stats.total} total</p>
              </div>
              <Clock className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">In Progress</p>
                <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
              </div>
              <Clock className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
              </div>
              <Clock className="h-8 w-8 text-red-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="mr-2 h-5 w-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(status => (
                  <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                {priorityOptions.map(priority => (
                  <SelectItem key={priority} value={priority}>{priority}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Service Type" />
              </SelectTrigger>
              <SelectContent>
                {serviceTypeOptions.map(serviceType => (
                  <SelectItem key={serviceType} value={serviceType}>{serviceType}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('All');
                setPriorityFilter('All');
                setServiceTypeFilter('All');
              }}
            >
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Jobs Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Jobs</CardTitle>
          <CardDescription>
            Complete overview of all service jobs in the system
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingJobs ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span>Loading jobs...</span>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <AlertCircle className="h-8 w-8 text-slate-400 mb-2" />
              <h3 className="text-lg font-medium text-slate-900 mb-1">No jobs found</h3>
              <p className="text-sm text-slate-500 mb-4">
                {jobs.length === 0
                  ? 'No jobs have been loaded from ServeManager API yet.'
                  : 'No jobs match your current filters.'}
              </p>
              {jobs.length === 0 && (
                <Button onClick={handleRefresh}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Load Jobs
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job ID</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Server</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount</TableHead>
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
                      <TableCell className="font-medium">
                        <div>
                          <p>{job.id}</p>
                          <p className="text-xs text-slate-500">{job.clientJobNumber}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{job.client.name}</p>
                        <p className="text-xs text-slate-500">{job.serviceType}</p>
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
                        <div className="flex items-center">
                          <User className="mr-2 h-4 w-4 text-slate-400" />
                          {job.server?.name || 'Unassigned'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {job.dueDate ? (
                            <div>
                              <div className="flex items-center">
                                <Calendar className="mr-1 h-3 w-3" />
                                {new Date(job.dueDate).toLocaleDateString()}
                              </div>
                              {new Date(job.dueDate) < new Date() && !['served', 'completed'].includes(job.status) && (
                                <div className="text-red-600 text-xs">Overdue</div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">No due date</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">${job.amount.toFixed(2)}</span>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleJobClick(job.id)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Job
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <User className="mr-2 h-4 w-4" />
                              Reassign Server
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminJobs;
