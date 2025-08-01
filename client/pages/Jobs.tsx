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

// Mock jobs data - in real app this would come from ServeManager API
const mockJobs = [
  {
    id: 'SRV-2024-001',
    clientJobNumber: 'LAW-456',
    status: 'In Progress',
    priority: 'High',
    recipient: 'John Doe',
    address: '123 Main St, Anytown, ST 12345',
    server: 'Mike Johnson',
    dueDate: '2024-01-15',
    createdDate: '2024-01-05',
    serviceType: 'Summons & Complaint',
    attempts: 2,
  },
  {
    id: 'SRV-2024-002',
    clientJobNumber: 'LAW-457',
    status: 'Served',
    priority: 'Medium',
    recipient: 'Jane Smith',
    address: '456 Oak Ave, Somewhere, ST 67890',
    server: 'Sarah Davis',
    dueDate: '2024-01-10',
    createdDate: '2024-01-02',
    serviceType: 'Subpoena',
    attempts: 1,
  },
  {
    id: 'SRV-2024-003',
    clientJobNumber: 'LAW-458',
    status: 'In Progress',
    priority: 'Low',
    recipient: 'Bob Johnson',
    address: '789 Pine Rd, Elsewhere, ST 13579',
    server: 'Tom Wilson',
    dueDate: '2024-01-20',
    createdDate: '2024-01-08',
    serviceType: 'Notice to Quit',
    attempts: 0,
  },
  {
    id: 'SRV-2024-004',
    clientJobNumber: 'LAW-459',
    status: 'Not Served',
    priority: 'High',
    recipient: 'Alice Brown',
    address: '321 Elm St, Nowhere, ST 24680',
    server: 'Lisa Chen',
    dueDate: '2024-01-12',
    createdDate: '2024-01-01',
    serviceType: 'Summons & Complaint',
    attempts: 3,
  },
  {
    id: 'SRV-2024-005',
    clientJobNumber: 'LAW-460',
    status: 'Archived',
    priority: 'Medium',
    recipient: 'Charlie Wilson',
    address: '654 Maple Dr, Somewhere, ST 97531',
    server: 'Mike Johnson',
    dueDate: '2024-01-08',
    createdDate: '2023-12-28',
    serviceType: 'Eviction Notice',
    attempts: 1,
  },
];

const statusOptions = ['All', 'In Progress', 'Served', 'Not Served', 'Archived'];
const priorityOptions = ['All', 'High', 'Medium', 'Low'];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Served':
      return 'bg-green-100 text-green-800';
    case 'In Progress':
      return 'bg-blue-100 text-blue-800';
    case 'Not Served':
      return 'bg-red-100 text-red-800';
    case 'Archived':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'High':
      return 'bg-red-100 text-red-800';
    case 'Medium':
      return 'bg-yellow-100 text-yellow-800';
    case 'Low':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const Jobs = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortField, setSortField] = useState('dueDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Filter and sort jobs
  const filteredJobs = mockJobs
    .filter(job => {
      const matchesSearch = 
        job.clientJobNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.recipient.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.serviceType.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
      const matchesPriority = priorityFilter === 'All' || job.priority === priorityFilter;
      
      return matchesSearch && matchesStatus && matchesPriority;
    })
    .sort((a, b) => {
      const aValue = a[sortField as keyof typeof a];
      const bValue = b[sortField as keyof typeof b];
      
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Service Jobs</h1>
          <p className="text-slate-600">Track and manage your process service requests</p>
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
                  <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                {priorityOptions.map(priority => (
                  <SelectItem key={priority} value={priority}>{priority}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button 
              variant="outline" 
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('All');
                setPriorityFilter('All');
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
                  <TableRow key={job.id} className="hover:bg-slate-50">
                    <TableCell className="font-medium">
                      {job.clientJobNumber}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(job.status)}>
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getPriorityColor(job.priority)}>
                        {job.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{job.recipient}</p>
                        <div className="flex items-center text-xs text-slate-500">
                          <MapPin className="mr-1 h-3 w-3" />
                          {job.address.split(',')[0]}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{job.serviceType}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {job.dueDate}
                        {new Date(job.dueDate) < new Date() && job.status !== 'Served' && (
                          <div className="text-red-600 text-xs">Overdue</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{job.attempts}</span>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/jobs/${job.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          
          {filteredJobs.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              <Search className="h-12 w-12 mx-auto mb-2 text-slate-300" />
              <p>No jobs found matching your criteria</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Jobs;
