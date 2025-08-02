import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import {
  Building,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  Briefcase,
  Plus,
  Eye,
  Edit,
  MoreHorizontal,
  RefreshCw,
  Search,
  AlertCircle,
  Users,
  User,
  Key,
  Send
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { useApi } from '../../contexts/ApiContext';
import { toast } from 'sonner';

const AdminClients = () => {
  const { clients, loadingClients, refreshClients, jobs } = useApi();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Client form state
  const [clientForm, setClientForm] = useState({
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    phone: '',
    companyAddress: '',
    companyPhone: '',
    website: '',
    setPassword: false,
    password: '',
    sendCredentials: false
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Filter clients based on search
  const filteredClients = useMemo(() => {
    return clients.filter(client => 
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [clients, searchTerm]);

  // Calculate stats from real data
  const stats = useMemo(() => {
    const total = clients.length;
    const active = clients.filter(client => client.status === 'active').length;
    const totalJobs = jobs.length;
    const totalRevenue = jobs.reduce((sum, job) => sum + job.amount, 0);

    return { total, active, totalJobs, totalRevenue };
  }, [clients, jobs]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleRefresh = async () => {
    const toastId = toast.loading('Refreshing clients...');
    try {
      await refreshClients();
      toast.dismiss(toastId);
      toast.success('Clients refreshed successfully');
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Failed to refresh clients');
    }
  };

  const formatStatus = (status: string) => {
    return status?.charAt(0).toUpperCase() + status?.slice(1) || 'Unknown';
  };

  const getClientJobs = (clientId: string) => {
    return jobs.filter(job => job.client.id === clientId);
  };

  const getClientRevenue = (clientId: string) => {
    return getClientJobs(clientId).reduce((sum, job) => sum + job.amount, 0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Client Management</h1>
          <p className="text-slate-600">Manage your client relationships and accounts</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={handleRefresh} disabled={loadingClients}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingClients ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Clients</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Clients</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Building className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Jobs</p>
                <p className="text-2xl font-bold">{stats.totalJobs}</p>
              </div>
              <Briefcase className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Revenue</p>
                <p className="text-2xl font-bold">${stats.totalRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content */}
      {loadingClients ? (
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin mr-2" />
          <span>Loading clients...</span>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8">
          <AlertCircle className="h-8 w-8 text-slate-400 mb-2" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No clients found</h3>
          <p className="text-sm text-slate-500 mb-4">
            {clients.length === 0 
              ? 'No clients have been loaded from ServeManager API yet.'
              : 'No clients match your current search.'}
          </p>
          {clients.length === 0 && (
            <Button onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Load Clients
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredClients.map((client) => {
            const clientJobs = getClientJobs(client.id);
            const clientRevenue = getClientRevenue(client.id);
            
            return (
              <Card key={client.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-100 text-blue-700">
                          {client.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg">{client.name}</CardTitle>
                        <p className="text-sm text-slate-600">{client.contactName}</p>
                        <Badge className={getStatusColor(client.status)}>
                          {formatStatus(client.status)}
                        </Badge>
                      </div>
                    </div>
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
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Client
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Mail className="mr-2 h-4 w-4" />
                          Send Message
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Briefcase className="mr-2 h-4 w-4" />
                          Create Job
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Contact Information */}
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-slate-600">
                        <Mail className="mr-2 h-4 w-4" />
                        {client.email}
                      </div>
                      <div className="flex items-center text-sm text-slate-600">
                        <Phone className="mr-2 h-4 w-4" />
                        {client.phone}
                      </div>
                      {client.address && (
                        <div className="flex items-center text-sm text-slate-600">
                          <MapPin className="mr-2 h-4 w-4" />
                          {client.address}
                        </div>
                      )}
                    </div>

                    {/* Client Stats */}
                    <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Active Jobs</span>
                          <span className="font-semibold text-blue-600">
                            {clientJobs.filter(job => !['completed', 'served'].includes(job.status)).length}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Total Jobs</span>
                          <span className="font-semibold">{clientJobs.length}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Revenue</span>
                          <span className="font-semibold text-green-600">${clientRevenue.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Avg Job</span>
                          <span className="font-semibold">
                            ${clientJobs.length > 0 ? Math.round(clientRevenue / clientJobs.length) : 0}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Payment Methods */}
                    {client.paymentMethods && client.paymentMethods.length > 0 && (
                      <div className="pt-3 border-t">
                        <p className="text-sm font-medium text-slate-700 mb-2">Payment Methods</p>
                        <div className="flex flex-wrap gap-1">
                          {client.paymentMethods.map((method, index) => (
                            <Badge key={index} variant="outline" className="text-xs capitalize">
                              {method}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Activity */}
                    <div className="pt-3 border-t text-xs text-slate-500">
                      {client.createdAt && (
                        <p>Client since: {new Date(client.createdAt).toLocaleDateString()}</p>
                      )}
                      {client.updatedAt && (
                        <p>Last updated: {new Date(client.updatedAt).toLocaleDateString()}</p>
                      )}
                    </div>

                    {/* Quick Actions */}
                    <div className="flex space-x-2 pt-3">
                      <Button size="sm" variant="outline" className="flex-1">
                        <Briefcase className="h-4 w-4 mr-2" />
                        New Job
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        View Jobs
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminClients;
