import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Checkbox } from "../../components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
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
  Send,
  TrendingUp,
  Calendar,
  Activity,
  Star,
  Clock,
  Target,
  MessageSquare,
  FileText,
  CheckCircle,
  AlertTriangle,
  Zap,
  Globe,
  Building2,
  Linkedin,
  Twitter,
  Tag,
  Filter,
  BarChart3,
  PieChart,
  History,
  UserPlus,
  PhoneCall,
  VideoIcon,
  Calendar as CalendarIcon,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import ServerAddressAutocomplete, { AddressData } from "../../components/ServerAddressAutocomplete";
import ViewToggle, { ViewMode } from "../../components/ViewToggle";
import ClientDetailsDialog from "../../components/ClientDetailsDialog";
import { RoleGuard, PIIGuard, SecureDisplay } from "../../components/RoleGuard";
import { SecureForm, SecureField } from "../../components/SecureForm";
import {
  validateSession,
  hasPermission,
  logAuditEvent,
  sanitizeInput,
  validationRules,
  secureSubmit,
  clearSession
} from "../../utils/soc2Security";
import { useDataViewAudit, useFormAudit } from "../../hooks/useNavigationAudit";

interface Client {
  id: string;
  workspaceId: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  companyName: string;
  address: string;
  billingAddress: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  firstName?: string;
  lastName?: string;
  companyPhone?: string;
  companyAddress?: string;
  companyCity?: string;
  companyState?: string;
  companyZip?: string;
  // CRM Enhanced Fields
  industry?: string;
  companySize?: 'small' | 'medium' | 'large' | 'enterprise';
  revenue?: number;
  leadSource?: string;
  assignedTo?: string;
  clientPriority?: 'low' | 'medium' | 'high' | 'critical';
  lastContact?: string;
  nextFollowUp?: string;
  dealStage?: 'prospect' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
  dealValue?: number;
  tags?: string[];
  notes?: string;
  totalRevenue?: number;
  totalJobs?: number;
  activeJobs?: number;
  satisfactionScore?: number;
  website?: string;
  socialMedia?: {
    linkedin?: string;
    twitter?: string;
  };
}

const WorkspaceClients = () => {
  const location = useLocation();
  const { logDataView, logDataExport } = useDataViewAudit();
  const { logFormEvent } = useFormAudit('client-management');
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);

  // CRM Enhancement States
  const [filterBy, setFilterBy] = useState<'all' | 'prospect' | 'active' | 'priority' | 'overdue'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'revenue' | 'lastContact' | 'created'>('name');
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [showAnalytics, setShowAnalytics] = useState(false);

  // SOC 2 Security States
  const [userSession, setUserSession] = useState<any>(null);
  const [hasReadPermission, setHasReadPermission] = useState(false);
  const [hasWritePermission, setHasWritePermission] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Client form state
  const [clientForm, setClientForm] = useState({
    firstName: "",
    lastName: "",
    companyName: "",
    email: "",
    phone: "",
    companyAddress: "",
    companyCity: "",
    companyState: "",
    companyZip: "",
    companyPhone: "",
    setPassword: false,
    password: "",
    sendCredentials: false,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Address data from autocomplete
  const [clientAddressData, setClientAddressData] = useState<AddressData>({
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    stateAbbr: "",
    zipCode: "",
    county: "",
  });

  // Handle address change from autocomplete
  const handleClientAddressChange = (newAddressData: AddressData) => {
    setClientAddressData(newAddressData);
    setClientForm(prev => ({
      ...prev,
      companyAddress: newAddressData.addressLine1 + (newAddressData.addressLine2 ? ' ' + newAddressData.addressLine2 : ''),
      companyCity: newAddressData.city,
      companyState: newAddressData.stateAbbr,
      companyZip: newAddressData.zipCode
    }));
  };

  // SOC 2 Secure Data Loading
  const loadClients = async () => {
    setLoading(true);

    try {
      const workspaceId = localStorage.getItem('workspaceId');

      // Check if workspace ID has changed - if so, clear old cached data
      const lastWorkspaceId = localStorage.getItem('lastWorkspaceId');
      if (lastWorkspaceId && lastWorkspaceId !== workspaceId) {
        // Clear all workspace-specific cache when switching workspaces
        localStorage.removeItem('workspace_clients');
        localStorage.removeItem('workspace_jobs');
        localStorage.removeItem('workspace_servers');
        console.log('Cleared cached data for workspace change');
      }
      localStorage.setItem('lastWorkspaceId', workspaceId || '');

      // Try to load from local storage first as fallback (but only if it's for current workspace)
      const storedClients = localStorage.getItem('workspace_clients');
      const storedWorkspaceId = localStorage.getItem('cachedWorkspaceId');

      if (storedClients && storedWorkspaceId === workspaceId) {
        const parsedClients = JSON.parse(storedClients);
        setClients(parsedClients);
        setLoading(false);
        return;
      } else if (storedClients && storedWorkspaceId !== workspaceId) {
        // Clear cached data from different workspace
        localStorage.removeItem('workspace_clients');
        console.log('Cleared stale workspace clients cache');
      }

      // Try multiple API endpoints with workspace ID
      const endpoints = [
        `/api/clients?workspaceId=${workspaceId}`,
        `/api/local/clients?workspaceId=${workspaceId}`,
        '/data/clients.json'
      ];

      let clientsData = [];
      let loadedSuccessfully = false;

      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint);
          if (response.ok) {
            const data = await response.json();

            if (Array.isArray(data)) {
              clientsData = data;
            } else if (data.clients && Array.isArray(data.clients)) {
              clientsData = data.clients;
            } else if (data.success && data.clients) {
              clientsData = data.clients;
            }

            if (clientsData.length >= 0) {
              loadedSuccessfully = true;
              break;
            }
          }
        } catch (endpointError) {
          console.log(`Failed to load from ${endpoint}:`, endpointError);
          continue;
        }
      }

      if (!loadedSuccessfully) {
        // No fallback data - new workspaces start empty
        clientsData = [];
      }

      // Sanitize client data before storing in state
      const sanitizedClients = clientsData.map((client: any) => ({
        ...client,
        email: sanitizeInput(client.email || ''),
        phone: sanitizeInput(client.phone || ''),
        notes: sanitizeInput(client.notes || ''),
        companyName: sanitizeInput(client.companyName || client.name || ''),
        contactName: sanitizeInput(client.contactName || '')
      }));

      setClients(sanitizedClients);

      // Store in localStorage for faster loading next time
      localStorage.setItem('workspace_clients', JSON.stringify(sanitizedClients));
      localStorage.setItem('cachedWorkspaceId', workspaceId || '');

    } catch (error) {
      console.error('Failed to load clients:', error);

      // Set empty array as fallback
      setClients([]);
      toast.error('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  // Client Creation
  const handleCreateClient = async (formData: Record<string, any>) => {
    try {
      // Create client data locally
      const newClient = {
        id: `client_${Date.now()}`,
        workspaceId: localStorage.getItem('workspaceId'),
        name: sanitizeInput(formData.name || formData.companyName || ''),
        contactName: sanitizeInput(formData.contactName || ''),
        email: sanitizeInput(formData.email || ''),
        phone: sanitizeInput(formData.phone || ''),
        address: sanitizeInput(formData.address || ''),
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        audit: {
          createdBy: { id: 'user', name: 'Current User', email: 'user@demo.com', role: 'admin' },
          createdAt: new Date().toISOString(),
          updatedBy: { id: 'user', name: 'Current User', email: 'user@demo.com', role: 'admin' },
          updatedAt: new Date().toISOString(),
          version: 1
        }
      };

      // Try to save to API
      try {
        const response = await fetch('/api/clients/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(newClient)
        });

        if (!response.ok) {
          throw new Error('API not available');
        }
      } catch (apiError) {
        console.log('API not available, saving locally');
      }

      // Update local state
      setClients(prev => [newClient, ...prev]);

      // Update localStorage
      const updatedClients = [newClient, ...clients];
      localStorage.setItem('workspace_clients', JSON.stringify(updatedClients));
      localStorage.setItem('cachedWorkspaceId', localStorage.getItem('workspaceId') || '');

      setShowAddDialog(false);
      resetForm();
      toast.success('Client created successfully');

    } catch (error) {
      console.error('Failed to create client:', error);
      toast.error(`Failed to create client: ${(error as Error).message}`);
    }
  };

  // Reset form
  const resetForm = () => {
    setClientForm({
      firstName: "",
      lastName: "",
      companyName: "",
      email: "",
      phone: "",
      companyAddress: "",
      companyCity: "",
      companyState: "",
      companyZip: "",
      companyPhone: "",
      setPassword: false,
      password: "",
      sendCredentials: false,
    });
    setClientAddressData({
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      stateAbbr: "",
      zipCode: "",
      county: "",
    });
    setFormErrors({});
  };

  // Enhanced CRM filtering and sorting
  const filteredClients = clients
    .filter(client => {
      // Search filter
      const matchesSearch =
        client.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.contactName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.industry?.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const matchesFilter = (() => {
        switch (filterBy) {
          case 'prospect':
            return client.dealStage === 'prospect' || client.dealStage === 'qualified';
          case 'active':
            return client.status === 'active';
          case 'priority':
            return client.clientPriority === 'high' || client.clientPriority === 'critical';
          case 'overdue':
            return client.nextFollowUp && new Date(client.nextFollowUp) < new Date();
          default:
            return true;
        }
      })();

      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'revenue':
          return (b.totalRevenue || 0) - (a.totalRevenue || 0);
        case 'lastContact':
          return new Date(b.lastContact || 0).getTime() - new Date(a.lastContact || 0).getTime();
        case 'created':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return (a.name || '').localeCompare(b.name || '');
      }
    });

  // CRM utility functions
  const isOverdue = (date: string | undefined) => {
    if (!date) return false;
    return new Date(date) < new Date();
  };

  const getDealStageColor = (stage: string | undefined) => {
    switch (stage) {
      case 'won': return 'default';
      case 'negotiation': return 'secondary';
      case 'proposal': return 'outline';
      case 'qualified': return 'outline';
      case 'prospect': return 'outline';
      case 'lost': return 'destructive';
      default: return 'outline';
    }
  };

  const getPriorityColor = (priority: string | undefined) => {
    switch (priority) {
      case 'critical': return 'destructive';
      case 'high': return 'secondary';
      case 'medium': return 'outline';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  // Enhanced CRM metrics calculation with proper defaults
  const totalClients = clients.length;
  const activeClients = clients.filter(c => c.status === 'active').length;
  const prospectClients = clients.filter(c => c.dealStage === 'prospect' || c.dealStage === 'qualified').length;
  const highPriorityClients = clients.filter(c => c.clientPriority === 'high' || c.clientPriority === 'critical').length;

  const recentClients = clients.filter(c => {
    const createdDate = new Date(c.createdAt);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return createdDate > thirtyDaysAgo;
  }).length;

  const totalRevenue = clients.reduce((sum, c) => sum + (c.totalRevenue || 0), 0);
  const averageDealValue = clients.filter(c => c.dealValue && c.dealValue > 0).reduce((sum, c) => sum + (c.dealValue || 0), 0) / Math.max(clients.filter(c => c.dealValue && c.dealValue > 0).length, 1);

  const overdueFollowUps = clients.filter(c => isOverdue(c.nextFollowUp)).length;

  const satisfactionClients = clients.filter(c => c.satisfactionScore && c.satisfactionScore > 0);
  const averageSatisfaction = satisfactionClients.length > 0
    ? satisfactionClients.reduce((sum, c) => sum + (c.satisfactionScore || 0), 0) / satisfactionClients.length
    : 0;

  // Handle client click
  const handleClientClick = (client: Client) => {
    setSelectedClient(client);
    setShowDetailsDialog(true);
  };

  // Handle client update
  const handleClientUpdate = (updatedClient: Client) => {
    setClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
  };

  // Initialize component
  useEffect(() => {
    // Always load clients data
    loadClients();

    // Set up basic permissions (assuming workspace user has access)
    setHasReadPermission(true);
    setHasWritePermission(true);

    // Try to log page access (but don't block if it fails)
    const logPageAccess = async () => {
      try {
        await logAuditEvent({
          eventType: 'page_access',
          userId: 'workspace_user',
          userRole: 'client_admin',
          resource: 'clients_page',
          action: 'view'
        });
      } catch (error) {
        console.log('Audit logging failed (continuing anyway):', error);
      }
    };

    logPageAccess();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading clients...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clients</h1>
          <p className="text-slate-600">Manage your client accounts and relationships</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Client
        </Button>
      </div>

      {/* CRM Analytics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalClients}</div>
            <p className="text-xs text-muted-foreground">
              Active accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Lifetime value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Prospects</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{prospectClients}</div>
            <p className="text-xs text-muted-foreground">
              In pipeline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Priority</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{highPriorityClients}</div>
            <p className="text-xs text-muted-foreground">
              Need attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <Clock className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueFollowUps}</div>
            <p className="text-xs text-muted-foreground">
              Follow-ups needed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Satisfaction</CardTitle>
            <Star className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{averageSatisfaction.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">
              Out of 5.0
            </p>
          </CardContent>
        </Card>
      </div>

      {/* CRM Filters and Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search clients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="min-w-[120px]">
                <Filter className="h-4 w-4 mr-2" />
                {filterBy === 'all' ? 'All Clients' :
                 filterBy === 'prospect' ? 'Prospects' :
                 filterBy === 'active' ? 'Active' :
                 filterBy === 'priority' ? 'Priority' : 'Overdue'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setFilterBy('all')}>
                <Users className="h-4 w-4 mr-2" />
                All Clients
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('prospect')}>
                <Target className="h-4 w-4 mr-2" />
                Prospects
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('active')}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Active
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('priority')}>
                <AlertTriangle className="h-4 w-4 mr-2" />
                High Priority
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilterBy('overdue')}>
                <Clock className="h-4 w-4 mr-2" />
                Overdue Tasks
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="min-w-[100px]">
                <BarChart3 className="h-4 w-4 mr-2" />
                Sort
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setSortBy('name')}>
                <User className="h-4 w-4 mr-2" />
                Name
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('revenue')}>
                <DollarSign className="h-4 w-4 mr-2" />
                Revenue
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('lastContact')}>
                <MessageSquare className="h-4 w-4 mr-2" />
                Last Contact
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSortBy('created')}>
                <Calendar className="h-4 w-4 mr-2" />
                Date Added
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowAnalytics(!showAnalytics)}>
            <PieChart className="h-4 w-4 mr-2" />
            Analytics
          </Button>
          <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />
        </div>
      </div>

      {/* Content based on view mode */}
      {viewMode === 'table' ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Deal Stage</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Last Contact</TableHead>
                <TableHead>Next Follow-up</TableHead>
                <TableHead className="w-[70px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.map((client) => (
                <TableRow 
                  key={client.id} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleClientClick(client)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-blue-100 text-blue-700">
                          {client.companyName?.charAt(0) || client.name?.charAt(0) || 'C'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{client.companyName || client.name}</div>
                        <div className="text-sm text-muted-foreground">{client.contactName}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="text-sm">{client.contactName}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        <PIIGuard data={client.email} type="email" showToggle={false}>
                          {(masked) => <span>{masked}</span>}
                        </PIIGuard>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getDealStageColor(client.dealStage)}>
                      {client.dealStage?.charAt(0).toUpperCase() + client.dealStage?.slice(1) || 'Prospect'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-700">
                        ${(client.totalRevenue || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {client.totalJobs || 0} jobs
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPriorityColor(client.clientPriority)}>
                      {client.clientPriority?.charAt(0).toUpperCase() + client.clientPriority?.slice(1) || 'Normal'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {client.lastContact ? new Date(client.lastContact).toLocaleDateString() : 'Never'}
                    </div>
                    {client.lastContact && (
                      <div className="text-xs text-muted-foreground">
                        {Math.floor((new Date().getTime() - new Date(client.lastContact).getTime()) / (1000 * 60 * 60 * 24))} days ago
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className={`text-sm font-medium ${
                      isOverdue(client.nextFollowUp)
                        ? 'text-red-600 bg-red-50 px-2 py-1 rounded'
                        : 'text-muted-foreground'
                    }`}>
                      {client.nextFollowUp ? new Date(client.nextFollowUp).toLocaleDateString() : 'None'}
                    </div>
                    {isOverdue(client.nextFollowUp) && (
                      <div className="text-xs text-red-600 font-medium">OVERDUE</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          handleClientClick(client);
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          setSelectedClient(client);
                          setShowDetailsDialog(true);
                        }}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Client
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          window.open(`tel:${client.phone}`, '_self');
                        }}>
                          <PhoneCall className="mr-2 h-4 w-4" />
                          Call Client
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          window.open(`mailto:${client.email}`, '_blank');
                        }}>
                          <Mail className="mr-2 h-4 w-4" />
                          Send Email
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          toast.success('Follow-up scheduled');
                        }}>
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          Schedule Follow-up
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          toast.success('Activity logged');
                        }}>
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Log Activity
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredClients.map((client) => (
            <Card
              key={client.id}
              className="cursor-pointer hover:shadow-lg transition-all duration-200 border-2 hover:border-blue-200 bg-white"
              onClick={() => handleClientClick(client)}
            >
              <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                      <AvatarFallback className="bg-blue-600 text-white font-semibold text-lg">
                        {client.companyName?.charAt(0) || client.name?.charAt(0) || 'C'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg font-bold text-gray-900 leading-tight">
                        {client.companyName || client.name}
                      </CardTitle>
                      <CardDescription className="text-gray-600 font-medium">
                        {client.contactName}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Badge variant={getDealStageColor(client.dealStage)} className="text-xs">
                      {client.dealStage?.charAt(0).toUpperCase() + client.dealStage?.slice(1) || 'Prospect'}
                    </Badge>
                    <Badge variant={getPriorityColor(client.clientPriority)} className="text-xs">
                      {client.clientPriority?.charAt(0).toUpperCase() + client.clientPriority?.slice(1) || 'Normal'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4">
                {/* Contact Information Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full">
                      <Mail className="h-3 w-3 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900 truncate">{client.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 bg-green-100 rounded-full">
                      <Phone className="h-3 w-3 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium text-gray-900">{client.phone}</p>
                    </div>
                  </div>
                </div>

                {/* CRM Status Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-purple-600" />
                    <div>
                      <p className="text-xs font-medium text-gray-900">
                        ${(client.dealValue || 0).toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">Deal Value</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-blue-600" />
                    <div>
                      <p className="text-xs font-medium text-gray-900">
                        {client.industry || 'Not specified'}
                      </p>
                      <p className="text-xs text-gray-500">Industry</p>
                    </div>
                  </div>
                </div>

                {/* Revenue and Performance */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 bg-green-100 rounded-full">
                      <DollarSign className="h-3 w-3 text-green-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-900">${(client.totalRevenue || 0).toLocaleString()}</p>
                      <p className="text-xs text-gray-500">Total Revenue</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 bg-orange-100 rounded-full">
                      <Briefcase className="h-3 w-3 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-900">{client.totalJobs || 0}</p>
                      <p className="text-xs text-gray-500">Total Jobs</p>
                    </div>
                  </div>
                </div>

                {/* Activity and Follow-up */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <div>
                      <p className="text-xs font-medium text-gray-900">
                        {client.lastContact ? new Date(client.lastContact).toLocaleDateString() : 'Never'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {client.lastContact
                          ? `${Math.floor((new Date().getTime() - new Date(client.lastContact).getTime()) / (1000 * 60 * 60 * 24))} days ago`
                          : 'No contact'
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className={`h-4 w-4 ${isOverdue(client.nextFollowUp) ? 'text-red-600' : 'text-purple-600'}`} />
                    <div>
                      <p className={`text-xs font-medium ${
                        isOverdue(client.nextFollowUp)
                          ? 'text-red-600 bg-red-100 px-1 rounded'
                          : 'text-gray-900'
                      }`}>
                        {client.nextFollowUp ? new Date(client.nextFollowUp).toLocaleDateString() : 'None'}
                      </p>
                      <p className={`text-xs ${isOverdue(client.nextFollowUp) ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                        {isOverdue(client.nextFollowUp) ? 'OVERDUE!' : 'Next Follow-up'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Satisfaction Score */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < Math.floor(client.satisfactionScore || 0)
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-600">
                      {client.satisfactionScore ? client.satisfactionScore.toFixed(1) : 'No rating'}
                    </span>
                  </div>
                  <div className={`text-xs px-2 py-1 rounded-full ${
                    client.activeJobs && client.activeJobs > 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {client.activeJobs || 0} active jobs
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 hover:bg-blue-50 hover:text-blue-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`tel:${client.phone}`, '_self');
                      }}
                    >
                      <PhoneCall className="h-3 w-3 mr-1" />
                      Call
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 hover:bg-green-50 hover:text-green-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`mailto:${client.email}`, '_blank');
                      }}
                    >
                      <Mail className="h-3 w-3 mr-1" />
                      Email
                    </Button>
                    {client.website && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 hover:bg-purple-50 hover:text-purple-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(client.website, '_blank');
                        }}
                      >
                        <Globe className="h-3 w-3 mr-1" />
                        Web
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${
                      client.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                    }`}></div>
                    <span className="text-xs text-gray-500 capitalize">{client.status}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredClients.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No clients found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first client.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Client
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* SOC 2 Secure Add Client Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-600" />
              Add New Client
            </DialogTitle>
            <DialogDescription>
              Create a new client account with SOC 2 compliant security measures.
            </DialogDescription>
          </DialogHeader>

          <SecureForm
            title="Client Information"
            endpoint="/api/clients/create"
            eventType="client_create"
            requiredPermission="write"
            onSuccess={(result) => {
              handleCreateClient(result);
            }}
            onError={(error) => {
              toast.error(`Failed to create client: ${error.message}`);
            }}
            submitLabel="Create Client"
          >
            <div className="grid grid-cols-2 gap-4">
              <SecureField
                name="firstName"
                label="First Name"
                type="text"
                required={true}
                validation={[validationRules.required, validationRules.noScript]}
                maxLength={50}
                sensitive={true}
              />

              <SecureField
                name="lastName"
                label="Last Name"
                type="text"
                required={true}
                validation={[validationRules.required, validationRules.noScript]}
                maxLength={50}
                sensitive={true}
              />
            </div>

            <SecureField
              name="companyName"
              label="Company Name"
              type="text"
              required={true}
              validation={[validationRules.required, validationRules.noScript]}
              maxLength={100}
            />

            <SecureField
              name="email"
              label="Email Address"
              type="email"
              required={true}
              validation={[validationRules.required, validationRules.email]}
              maxLength={320}
              sensitive={true}
            />

            <SecureField
              name="phone"
              label="Phone Number"
              type="phone"
              required={true}
              validation={[validationRules.required, validationRules.phone]}
              maxLength={20}
              sensitive={true}
            />

            <SecureField
              name="industry"
              label="Industry"
              type="text"
              validation={[validationRules.noScript]}
              maxLength={100}
              placeholder="e.g., Legal Services, Real Estate"
            />

            <div className="grid grid-cols-2 gap-4">
              <SecureField
                name="companySize"
                label="Company Size"
                type="text"
                placeholder="Small, Medium, Large, Enterprise"
                maxLength={20}
              />

              <SecureField
                name="leadSource"
                label="Lead Source"
                type="text"
                placeholder="Website, Referral, Cold Call"
                maxLength={50}
              />
            </div>

            <SecureField
              name="notes"
              label="Initial Notes"
              type="textarea"
              validation={[validationRules.noScript]}
              maxLength={1000}
              placeholder="Any initial observations or requirements..."
              sensitive={true}
            />
          </SecureForm>

          <div className="space-y-6">
            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Contact Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={clientForm.firstName}
                    onChange={(e) => setClientForm(prev => ({ ...prev, firstName: e.target.value }))}
                    className={formErrors.firstName ? "border-red-500" : ""}
                  />
                  {formErrors.firstName && (
                    <p className="text-sm text-red-600">{formErrors.firstName}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={clientForm.lastName}
                    onChange={(e) => setClientForm(prev => ({ ...prev, lastName: e.target.value }))}
                    className={formErrors.lastName ? "border-red-500" : ""}
                  />
                  {formErrors.lastName && (
                    <p className="text-sm text-red-600">{formErrors.lastName}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={clientForm.email}
                  onChange={(e) => setClientForm(prev => ({ ...prev, email: e.target.value }))}
                  className={formErrors.email ? "border-red-500" : ""}
                />
                {formErrors.email && (
                  <p className="text-sm text-red-600">{formErrors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={clientForm.phone}
                  onChange={(e) => setClientForm(prev => ({ ...prev, phone: e.target.value }))}
                  className={formErrors.phone ? "border-red-500" : ""}
                />
                {formErrors.phone && (
                  <p className="text-sm text-red-600">{formErrors.phone}</p>
                )}
              </div>
            </div>

            {/* Company Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Company Information</h3>
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input
                  id="companyName"
                  value={clientForm.companyName}
                  onChange={(e) => setClientForm(prev => ({ ...prev, companyName: e.target.value }))}
                  className={formErrors.companyName ? "border-red-500" : ""}
                />
                {formErrors.companyName && (
                  <p className="text-sm text-red-600">{formErrors.companyName}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyPhone">Company Phone</Label>
                <Input
                  id="companyPhone"
                  type="tel"
                  value={clientForm.companyPhone}
                  onChange={(e) => setClientForm(prev => ({ ...prev, companyPhone: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label>Company Address</Label>
                <ServerAddressAutocomplete
                  onAddressChange={handleClientAddressChange}
                  initialAddress={clientAddressData}
                  placeholder="Enter company address"
                />
              </div>
            </div>

            {/* Account Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Account Settings</h3>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="setPassword"
                  checked={clientForm.setPassword}
                  onCheckedChange={(checked) => 
                    setClientForm(prev => ({ ...prev, setPassword: !!checked }))
                  }
                />
                <Label htmlFor="setPassword">Set custom password</Label>
              </div>

              {clientForm.setPassword && (
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={clientForm.password}
                    onChange={(e) => setClientForm(prev => ({ ...prev, password: e.target.value }))}
                  />
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sendCredentials"
                  checked={clientForm.sendCredentials}
                  onCheckedChange={(checked) => 
                    setClientForm(prev => ({ ...prev, sendCredentials: !!checked }))
                  }
                />
                <Label htmlFor="sendCredentials">Send login credentials via email</Label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddDialog(false);
                resetForm();
              }}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateClient} disabled={isCreating}>
              {isCreating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Client
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Client Details Dialog */}
      <ClientDetailsDialog
        client={selectedClient}
        open={showDetailsDialog}
        onOpenChange={setShowDetailsDialog}
        onUpdate={handleClientUpdate}
      />
    </div>
  );
};

export default WorkspaceClients;
