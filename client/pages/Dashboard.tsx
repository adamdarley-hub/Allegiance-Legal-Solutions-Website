import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import {
  Briefcase,
  CheckCircle,
  Clock,
  Archive,
  AlertTriangle,
  Calendar,
  DollarSign,
  TrendingUp,
  Settings
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApi } from '../contexts/ApiContext';

// Mock data - in real app this would come from ServeManager API
const mockStats = {
  total: 24,
  inProgress: 8,
  served: 12,
  archived: 4,
};

const mockRecentJobs = [
  {
    id: 'SRV-2024-001',
    clientJobNumber: 'LAW-456',
    status: 'In Progress',
    recipient: 'John Doe',
    dueDate: '2024-01-15',
    priority: 'high'
  },
  {
    id: 'SRV-2024-002',
    clientJobNumber: 'LAW-457',
    status: 'Served',
    recipient: 'Jane Smith',
    dueDate: '2024-01-10',
    priority: 'medium'
  },
  {
    id: 'SRV-2024-003',
    clientJobNumber: 'LAW-458',
    status: 'In Progress',
    recipient: 'Bob Johnson',
    dueDate: '2024-01-20',
    priority: 'low'
  },
];

const mockUpcomingDates = [
  {
    date: '2024-01-15',
    type: 'Due Date',
    jobNumber: 'SRV-2024-001',
    description: 'Service deadline for John Doe'
  },
  {
    date: '2024-01-18',
    type: 'Court Date',
    jobNumber: 'SRV-2024-004',
    description: 'Hearing scheduled'
  },
];

const mockInvoiceAlerts = [
  {
    invoiceNumber: 'INV-2024-001',
    amount: 125.00,
    status: 'Overdue',
    dueDate: '2024-01-05'
  },
  {
    invoiceNumber: 'INV-2024-002',
    amount: 85.00,
    status: 'Pending',
    dueDate: '2024-01-20'
  },
];

const Dashboard = () => {
  const { jobs, invoices, loadingJobs, loadingInvoices } = useApi();

  // Calculate stats from real data
  const stats = {
    total: jobs.length,
    inProgress: jobs.filter(job => job.status === 'in_progress').length,
    served: jobs.filter(job => job.status === 'served').length,
    archived: jobs.filter(job => job.status === 'archived').length,
  };

  const recentJobs = jobs.slice(0, 3); // Show first 3 jobs
  const pendingInvoices = invoices.filter(inv => inv.status === 'sent' || inv.status === 'overdue').slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              All active service jobs
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{stats.inProgress}</div>
            <p className="text-xs text-muted-foreground">
              Currently being served
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Served</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.served}</div>
            <p className="text-xs text-muted-foreground">
              Successfully completed
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Archived</CardTitle>
            <Archive className="h-4 w-4 text-slate-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.archived}</div>
            <p className="text-xs text-muted-foreground">
              Completed jobs
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Briefcase className="mr-2 h-5 w-5" />
              Recent Jobs
            </CardTitle>
            <CardDescription>
              Your latest service requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingJobs ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : recentJobs.length > 0 ? (
              <>
                <div className="space-y-4">
                  {recentJobs.map((job) => (
                    <div key={job.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-sm">{job.clientJobNumber}</span>
                          <Badge
                            variant={job.status === 'served' ? 'default' : 'secondary'}
                            className={job.status === 'served' ? 'bg-green-100 text-green-800' : ''}
                          >
                            {job.status}
                          </Badge>
                          {job.priority === 'high' && (
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                        <p className="text-sm text-slate-600">{job.recipient?.name}</p>
                        <p className="text-xs text-slate-500">Due: {job.dueDate}</p>
                      </div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/jobs/${job.id}`}>View</Link>
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <Button variant="outline" className="w-full" asChild>
                    <Link to="/jobs">View All Jobs</Link>
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                <p className="text-slate-500 mb-4">No jobs found</p>
                <Button variant="outline" asChild>
                  <Link to="/admin/settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Configure API
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Dates */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="mr-2 h-5 w-5" />
              Upcoming Dates
            </CardTitle>
            <CardDescription>
              Important deadlines and court dates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockUpcomingDates.map((item, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Calendar className="h-4 w-4 text-blue-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-sm">{item.date}</span>
                      <Badge variant="outline">{item.type}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">{item.description}</p>
                    <p className="text-xs text-slate-500">{item.jobNumber}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invoice Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <DollarSign className="mr-2 h-5 w-5" />
            Invoice Alerts
          </CardTitle>
          <CardDescription>
            Pending and overdue invoices requiring attention
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mockInvoiceAlerts.length > 0 ? (
            <div className="space-y-3">
              {mockInvoiceAlerts.map((invoice) => (
                <div key={invoice.invoiceNumber} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className={`h-5 w-5 ${invoice.status === 'Overdue' ? 'text-red-500' : 'text-amber-500'}`} />
                    <div>
                      <p className="font-medium text-sm">{invoice.invoiceNumber}</p>
                      <p className="text-sm text-slate-600">${invoice.amount.toFixed(2)} - Due {invoice.dueDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={invoice.status === 'Overdue' ? 'destructive' : 'secondary'}>
                      {invoice.status}
                    </Badge>
                    <Button size="sm" asChild>
                      <Link to="/invoices">Pay Now</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-slate-500">
              <DollarSign className="h-12 w-12 mx-auto mb-2 text-slate-300" />
              <p>No pending invoices</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
