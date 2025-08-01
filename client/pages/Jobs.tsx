import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  RefreshCw
} from 'lucide-react';
import { useApi } from '../contexts/ApiContext';
import { useAuth } from '../contexts/AuthContext';

const statusOptions = ['all', 'pending', 'in_progress', 'assigned', 'served', 'completed', 'not_served'];
const priorityOptions = ['all', 'high', 'medium', 'low'];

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

const Jobs = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { jobs, loadingJobs, refreshJobs } = useApi();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortField, setSortField] = useState('dueDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Filter and sort jobs
  const filteredJobs = jobs
    .filter(job => {
      const matchesSearch =
        job.clientJobNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.recipient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.serviceType.toLowerCase().includes(searchTerm.toLowerCase());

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
    navigate(`/jobs/${jobId}`);
  };

  const handleRefresh = async () => {
    await refreshJobs();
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
          <Button variant="outline" onClick={handleRefresh} disabled={loadingJobs}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingJobs ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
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
                        onClick={() => handleSort('clientJobNumber')}
                      >
                        <div className="flex items-center">
                          Job Number
                          <ArrowUpDown className="ml-2 h-4 w-4" />
                        </div>
                      </TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => handleSort('recipient')}
                      >
                        <div className="flex items-center">
                          <User className="mr-2 h-4 w-4" />
                          Recipient
                        </div>
                      </TableHead>
                      <TableHead>Service Type</TableHead>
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
                        <TableCell className="font-medium">
                          {job.clientJobNumber}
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
                        <TableCell className="text-sm">{job.serviceType}</TableCell>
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
