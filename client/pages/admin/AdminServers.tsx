import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { 
  User, 
  MapPin, 
  Phone, 
  Mail,
  Calendar,
  Activity,
  CheckCircle,
  Clock,
  Plus,
  Edit,
  MoreHorizontal,
  TrendingUp,
  Briefcase,
  RefreshCw,
  Search,
  AlertCircle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { useApi } from '../../contexts/ApiContext';
import { toast } from 'sonner';

const AdminServers = () => {
  const { servers, loadingServers, refreshServers } = useApi();
  const [searchTerm, setSearchTerm] = useState('');

  // Server creation state
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [serverForm, setServerForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    status: 'active'
  });
  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({});

  // Validate server form
  const validateServerForm = () => {
    const errors: {[key: string]: string} = {};

    if (!serverForm.name.trim()) {
      errors.name = 'Server name is required';
    }

    if (!serverForm.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(serverForm.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!serverForm.location.trim()) {
      errors.location = 'Location is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle server creation
  const handleCreateServer = async () => {
    console.log('Server form state before validation:', JSON.stringify(serverForm, null, 2));

    const isValid = validateServerForm();
    console.log('Form validation result:', isValid);
    console.log('Form errors:', formErrors);

    if (!isValid) {
      toast.error("Please correct the errors in the form");
      return;
    }

    setIsCreating(true);

    try {
      const newServer = {
        name: serverForm.name.trim(),
        email: serverForm.email.trim().toLowerCase(),
        phone: serverForm.phone.trim(),
        location: serverForm.location.trim(),
        status: serverForm.status,
        coverageAreas: [serverForm.location.trim()],
        skills: ['Standard Service'],
        rating: 5.0,
        completionRate: 100,
        activeJobs: 0,
        totalJobs: 0,
        earnings: 0
      };

      console.log('Server data being sent:', JSON.stringify(newServer, null, 2));

      const response = await fetch("/api/servers/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newServer)
      });

      if (!response.ok) {
        let errorMessage = "Failed to create server";
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
          console.error('Server creation error response:', JSON.stringify(errorData, null, 2));
        } catch {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        console.error('Server creation request data:', JSON.stringify(newServer, null, 2));
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to create server");
      }

      toast.success("Server created successfully!");

      // Reset form and close dialog
      setServerForm({
        name: '',
        email: '',
        phone: '',
        location: '',
        status: 'active'
      });
      setFormErrors({});
      setShowAddDialog(false);

      // Refresh servers list
      await refreshServers();
    } catch (error) {
      console.error("Server creation failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create server",
      );
    } finally {
      setIsCreating(false);
    }
  };

  // Filter servers based on search
  const filteredServers = useMemo(() => {
    return servers.filter(server => 
      server.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.location.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [servers, searchTerm]);

  // Calculate stats from real data
  const stats = useMemo(() => {
    const total = servers.length;
    const active = servers.filter(server => server.status === 'active').length;
    const avgCompletion = servers.length > 0 
      ? Math.round(servers.reduce((sum, server) => sum + server.completionRate, 0) / servers.length)
      : 0;
    const avgEarnings = servers.length > 0
      ? servers.reduce((sum, server) => sum + server.earnings, 0) / servers.length
      : 0;

    return { total, active, avgCompletion, avgEarnings };
  }, [servers]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'busy':
        return 'bg-yellow-100 text-yellow-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4.8) return 'text-green-600';
    if (rating >= 4.5) return 'text-blue-600';
    if (rating >= 4.0) return 'text-yellow-600';
    return 'text-red-600';
  };

  const handleRefresh = async () => {
    const toastId = toast.loading('Refreshing servers...');
    try {
      await refreshServers();
      toast.dismiss(toastId);
      toast.success('Servers refreshed successfully');
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Failed to refresh servers');
    }
  };

  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Process Server Network</h1>
          <p className="text-slate-600">Manage actual process servers who perform document service work</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={handleRefresh} disabled={loadingServers}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingServers ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                const response = await fetch('/api/dev/clear-data', { method: 'POST' });
                const result = await response.json();
                if (result.success) {
                  toast.success('Data cleared - try creating server again');
                  refreshServers();
                }
              } catch (error) {
                toast.error('Failed to clear data');
              }
            }}
          >
            🗑️ Clear Data
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Server
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Process Server</DialogTitle>
                <DialogDescription>
                  Add a new process server who will perform document service work
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="server-name">Full Name *</Label>
                  <Input
                    id="server-name"
                    value={serverForm.name}
                    onChange={(e) => {
                      setServerForm(prev => ({ ...prev, name: e.target.value }));
                      if (formErrors.name) setFormErrors(prev => ({ ...prev, name: "" }));
                    }}
                    className={formErrors.name ? "border-red-300" : ""}
                    placeholder="John Doe"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-600">{formErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="server-email">Email Address *</Label>
                  <Input
                    id="server-email"
                    type="email"
                    value={serverForm.email}
                    onChange={(e) => {
                      setServerForm(prev => ({ ...prev, email: e.target.value }));
                      if (formErrors.email) setFormErrors(prev => ({ ...prev, email: "" }));
                    }}
                    className={formErrors.email ? "border-red-300" : ""}
                    placeholder="john@example.com"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-red-600">{formErrors.email}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="server-phone">Phone Number</Label>
                  <Input
                    id="server-phone"
                    type="tel"
                    value={serverForm.phone}
                    onChange={(e) => setServerForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="server-location">Location/Territory *</Label>
                  <Input
                    id="server-location"
                    value={serverForm.location}
                    onChange={(e) => {
                      setServerForm(prev => ({ ...prev, location: e.target.value }));
                      if (formErrors.location) setFormErrors(prev => ({ ...prev, location: "" }));
                    }}
                    className={formErrors.location ? "border-red-300" : ""}
                    placeholder="Dallas, TX"
                  />
                  {formErrors.location && (
                    <p className="text-xs text-red-600">{formErrors.location}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="server-status">Status</Label>
                  <Select
                    value={serverForm.status}
                    onValueChange={(value) => setServerForm(prev => ({ ...prev, status: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowAddDialog(false)}
                    disabled={isCreating}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleCreateServer} disabled={isCreating}>
                    {isCreating ? "Creating..." : "Create Server"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search servers..."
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
                <p className="text-sm text-slate-600">Total Servers</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <User className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Now</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Activity className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Completion</p>
                <p className="text-2xl font-bold">{stats.avgCompletion}%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Earnings</p>
                <p className="text-2xl font-bold">${Math.round(stats.avgEarnings).toLocaleString()}</p>
              </div>
              <Clock className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content */}
      {loadingServers ? (
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="h-6 w-6 animate-spin mr-2" />
          <span>Loading servers...</span>
        </div>
      ) : filteredServers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8">
          <AlertCircle className="h-8 w-8 text-slate-400 mb-2" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">No servers found</h3>
          <p className="text-sm text-slate-500 mb-4">
            {servers.length === 0 
              ? 'No servers have been loaded from ServeManager API yet.'
              : 'No servers match your current search.'}
          </p>
          {servers.length === 0 && (
            <Button onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Load Servers
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Server Cards */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {filteredServers.map((server) => (
              <Card key={server.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-100 text-blue-700">
                          {server.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg">{server.name}</CardTitle>
                        <div className="flex items-center space-x-2">
                          <Badge className={getStatusColor(server.status)}>
                            {formatStatus(server.status)}
                          </Badge>
                          <span className={`text-sm font-medium ${getRatingColor(server.rating)}`}>
                            ★ {server.rating}
                          </span>
                        </div>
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
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Server
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Mail className="mr-2 h-4 w-4" />
                          Send Message
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Calendar className="mr-2 h-4 w-4" />
                          View Schedule
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Contact Info */}
                    <div className="space-y-2">
                      <div className="flex items-center text-sm text-slate-600">
                        <Mail className="mr-2 h-4 w-4" />
                        {server.email}
                      </div>
                      <div className="flex items-center text-sm text-slate-600">
                        <Phone className="mr-2 h-4 w-4" />
                        {server.phone}
                      </div>
                      <div className="flex items-center text-sm text-slate-600">
                        <MapPin className="mr-2 h-4 w-4" />
                        {server.location}
                      </div>
                    </div>

                    {/* Coverage Areas */}
                    {server.coverageAreas && server.coverageAreas.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-700 mb-2">Coverage Areas</p>
                        <div className="flex flex-wrap gap-1">
                          {server.coverageAreas.map((area, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {area}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Performance Stats */}
                    <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Active Jobs</span>
                          <span className="font-semibold text-blue-600">{server.activeJobs}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Total Jobs</span>
                          <span className="font-semibold">{server.totalJobs}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Success Rate</span>
                          <span className="font-semibold text-green-600">{server.completionRate}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">Rating</span>
                          <span className={`font-semibold ${getRatingColor(server.rating)}`}>
                            ★ {server.rating}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Earnings */}
                    <div className="pt-3 border-t">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Total Earnings</span>
                        <span className="font-semibold text-lg">${server.earnings.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Activity */}
                    <div className="pt-3 border-t text-xs text-slate-500">
                      {server.createdAt && (
                        <p>Joined: {new Date(server.createdAt).toLocaleDateString()}</p>
                      )}
                      {server.lastActiveAt && (
                        <p>Last Active: {new Date(server.lastActiveAt).toLocaleDateString()}</p>
                      )}
                    </div>

                    {/* Quick Actions */}
                    <div className="flex space-x-2 pt-3">
                      <Button size="sm" variant="outline" className="flex-1">
                        <Briefcase className="h-4 w-4 mr-2" />
                        Assign Job
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        View Stats
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Performance Overview */}
          <Card>
            <CardHeader>
              <CardTitle>Server Performance Overview</CardTitle>
              <CardDescription>
                Comparative performance metrics across all servers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredServers.map((server) => (
                  <div key={server.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-blue-100 text-blue-700 text-sm">
                          {server.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{server.name}</p>
                        <p className="text-sm text-slate-600">{server.location}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-6 text-sm">
                      <div className="text-center">
                        <p className="font-medium">{server.activeJobs}</p>
                        <p className="text-slate-500">Active</p>
                      </div>
                      <div className="text-center">
                        <p className="font-medium">{server.completionRate}%</p>
                        <p className="text-slate-500">Success</p>
                      </div>
                      <div className="text-center">
                        <p className="font-medium">{server.totalJobs}</p>
                        <p className="text-slate-500">Total</p>
                      </div>
                      <div className="text-center">
                        <p className={`font-medium ${getRatingColor(server.rating)}`}>★ {server.rating}</p>
                        <p className="text-slate-500">Rating</p>
                      </div>
                      <Badge className={getStatusColor(server.status)}>
                        {formatStatus(server.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default AdminServers;
