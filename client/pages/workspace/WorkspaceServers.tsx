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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  UserCog,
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
  Users,
  Star,
  Clock,
  TrendingUp,
  Activity,
  Target,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import ServerAddressAutocomplete, { AddressData } from "../../components/ServerAddressAutocomplete";
import ViewToggle, { ViewMode } from "../../components/ViewToggle";
import ServerDetailsDialog from "../../components/ServerDetailsDialog";
import CountyServiceAreaSelector from "../../components/CountyServiceAreaSelector";
import { CountyServiceArea } from "../../../shared/types/server";

type ServerWorkStatus = 'preferred' | 'neutral' | 'blacklisted';

interface Server {
  id: string;
  workspaceId: string;
  name: string;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  status: string; // active/inactive
  workStatus: ServerWorkStatus; // preferred/neutral/blacklisted
  workStatusReason?: string;
  rating: number;
  completedJobs: number;
  totalEarnings: number;
  defaultRoutinePrice: number;
  defaultRushPrice: number;
  specializations: string;
  certifications: string;
  createdAt: string;
  updatedAt: string;
  lastActiveAt?: string;
  countyServiceAreas?: CountyServiceArea[];
}

const WorkspaceServers = () => {
  const location = useLocation();
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);


  // Server form state
  const [serverForm, setServerForm] = useState({
    firstName: "",
    lastName: "",
    companyName: "",
    email: "",
    phone: "",
    specializations: "",
    certifications: "",
  });

  const [countyServiceAreas, setCountyServiceAreas] = useState<CountyServiceArea[]>([]);
  const [defaultRoutinePrice, setDefaultRoutinePrice] = useState<number | string>("50");
  const [defaultRushPrice, setDefaultRushPrice] = useState<number | string>("75");

  // Address data from autocomplete
  const [serverAddressData, setServerAddressData] = useState<AddressData>({
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    stateAbbr: "",
    zipCode: "",
    county: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});



  // Handle address change from autocomplete
  const handleServerAddressChange = (newAddressData: AddressData) => {
    setServerAddressData(newAddressData);
  };

  // Load servers
  const loadServers = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/servers?workspaceId=${workspaceId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setServers(data.servers || []);
      } else {
        throw new Error(data.error || 'Failed to load servers');
      }
    } catch (error) {
      console.error('Failed to load servers:', error);
      toast.error('Failed to load servers');
    } finally {
      setLoading(false);
    }
  };

  // Create server
  const handleCreateServer = async () => {
    setFormErrors({});
    
    // Validation
    const errors: Record<string, string> = {};
    if (!serverForm.firstName.trim()) errors.firstName = 'First name is required';
    if (!serverForm.lastName.trim()) errors.lastName = 'Last name is required';
    if (!serverForm.email.trim()) errors.email = 'Email is required';
    if (!serverForm.phone.trim()) errors.phone = 'Phone is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsCreating(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const newServer = {
        workspaceId: workspaceId,
        name: `${serverForm.firstName} ${serverForm.lastName}`,
        firstName: serverForm.firstName,
        lastName: serverForm.lastName,
        companyName: serverForm.companyName,
        email: serverForm.email,
        phone: serverForm.phone,
        address: `${serverAddressData.addressLine1}${serverAddressData.addressLine2 ? ' ' + serverAddressData.addressLine2 : ''}`,
        city: serverAddressData.city,
        state: serverAddressData.stateAbbr,
        zipCode: serverAddressData.zipCode,
        specializations: serverForm.specializations,
        certifications: serverForm.certifications,
        countyServiceAreas: countyServiceAreas,
        defaultRoutinePrice: parseFloat(defaultRoutinePrice.toString()) || 50,
        defaultRushPrice: parseFloat(defaultRushPrice.toString()) || 75,
        status: 'active',
        workStatus: 'neutral' as ServerWorkStatus,
        rating: 0,
        completedJobs: 0,
        totalEarnings: 0,
      };

      const response = await fetch('/api/servers/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newServer),
      });

      if (!response.ok) {
        throw new Error('Failed to create server');
      }

      const data = await response.json();
      if (data.success) {
        setServers(prev => [data.server, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success('Process server created successfully');
      } else {
        throw new Error(data.error || 'Failed to create server');
      }
    } catch (error) {
      console.error('Failed to create server:', error);
      toast.error('Failed to create process server');
    } finally {
      setIsCreating(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setServerForm({
      firstName: "",
      lastName: "",
      companyName: "",
      email: "",
      phone: "",
      specializations: "",
      certifications: "",
    });
    setCountyServiceAreas([]);
    setDefaultRoutinePrice("50");
    setDefaultRushPrice("75");
    setServerAddressData({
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

  // Filter servers based on search
  const filteredServers = servers.filter(server => {
    const matchesSearch =
      server.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      server.specializations?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${server.city} ${server.state}`.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  // Calculate metrics
  const totalServers = servers.length;
  const activeServers = servers.filter(s => s.status === 'active').length;
  const averageRating = servers.length > 0 ? 
    servers.reduce((sum, s) => sum + (s.rating || 0), 0) / servers.length : 0;
  const totalJobs = servers.reduce((sum, s) => sum + (s.completedJobs || 0), 0);

  // Handle server click
  const handleServerClick = (server: Server) => {
    setSelectedServer(server);
    setShowDetailsDialog(true);
  };

  // Handle server update
  const handleServerUpdate = (updatedServer: Server) => {
    setServers(prev => prev.map(s => s.id === updatedServer.id ? updatedServer : s));
  };

  // Get coverage area summary
  const getCoverageAreaSummary = (server: Server) => {
    if (server.countyServiceAreas && server.countyServiceAreas.length > 0) {
      const counties = server.countyServiceAreas.length;
      const totalZips = server.countyServiceAreas.reduce((sum, area) =>
        sum + (area.zipCodes?.length || 0), 0);
      return `${counties} counties, ${totalZips} ZIP codes`;
    }
    return 'No coverage areas';
  };

  // Get row styling based on work status
  const getRowStyling = (server: Server) => {
    if (server.workStatus === 'blacklisted') {
      return 'bg-gray-50 opacity-60 hover:bg-gray-100';
    }
    if (server.workStatus === 'preferred') {
      return 'bg-green-25 hover:bg-green-50 border-l-2 border-l-green-400';
    }
    return 'hover:bg-muted/50';
  };

  // Get card styling based on work status
  const getCardStyling = (server: Server) => {
    if (server.workStatus === 'blacklisted') {
      return 'cursor-pointer transition-all duration-200 border-2 border-red-300 bg-red-50 opacity-75 hover:shadow-md hover:border-red-400';
    }
    if (server.workStatus === 'preferred') {
      return 'cursor-pointer transition-all duration-200 border-2 border-green-200 bg-green-25 hover:shadow-lg hover:border-green-300';
    }
    return 'cursor-pointer hover:shadow-lg transition-all duration-200 border-2 hover:border-green-200 bg-white';
  };

  useEffect(() => {
    loadServers();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading servers...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Process Servers</h1>
          <p className="text-slate-600">Manage your network of process servers and their service areas</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Server
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Servers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalServers}</div>
            <p className="text-xs text-muted-foreground">
              In your network
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Servers</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeServers}</div>
            <p className="text-xs text-muted-foreground">
              Currently available
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageRating.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">
              Out of 5 stars
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Jobs Completed</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalJobs}</div>
            <p className="text-xs text-muted-foreground">
              All time total
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search and View Toggle */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search servers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />
      </div>

      {/* Content based on view mode */}
      {viewMode === 'table' ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Server</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Jobs</TableHead>
                <TableHead>Coverage</TableHead>
                <TableHead className="w-[70px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredServers.map((server) => (
                <TableRow
                  key={server.id}
                  className={`cursor-pointer ${getRowStyling(server)}`}
                  onClick={() => handleServerClick(server)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-green-100 text-green-700">
                          {server.firstName?.charAt(0)}{server.lastName?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{server.name}</span>
                          {server.workStatus === 'preferred' && (
                            <span className="text-green-600 text-sm" title="Preferred Server">✅</span>
                          )}
                          {server.workStatus === 'blacklisted' && (
                            <span className="text-red-600 text-sm" title="Blacklisted Server">🚫</span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">{server.companyName || 'Independent'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-3 w-3 text-muted-foreground" />
                        {server.email}
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        {server.phone}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{server.city}, {server.state}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {server.rating > 0 ? (
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-medium">{server.rating}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">No rating</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">{server.completedJobs || 0}</div>
                    <div className="text-xs text-muted-foreground">completed</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{getCoverageAreaSummary(server)}</div>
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
                          handleServerClick(server);
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          setSelectedServer(server);
                          setShowDetailsDialog(true);
                        }}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          // Toggle between preferred and neutral
                          const newStatus = server.workStatus === 'preferred' ? 'neutral' : 'preferred';
                          // In real app, make API call here
                          toast.success(`Server marked as ${newStatus}`);
                        }}>
                          {server.workStatus === 'preferred' ? '⚪' : '✅'}
                          <span className="ml-2">
                            {server.workStatus === 'preferred' ? 'Remove Preference' : 'Mark Preferred'}
                          </span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          // Toggle blacklist status
                          const newStatus = server.workStatus === 'blacklisted' ? 'neutral' : 'blacklisted';
                          // In real app, make API call here
                          toast.success(`Server ${newStatus === 'blacklisted' ? 'blacklisted' : 'removed from blacklist'}`);
                        }}>
                          {server.workStatus === 'blacklisted' ? '⚪' : '🚫'}
                          <span className="ml-2">
                            {server.workStatus === 'blacklisted' ? 'Remove from Blacklist' : 'Blacklist'}
                          </span>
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
          {filteredServers.map((server) => (
            <Card
              key={server.id}
              className={getCardStyling(server)}
              onClick={() => handleServerClick(server)}
            >
              <CardHeader className={`pb-4 border-b ${
                server.workStatus === 'blacklisted'
                  ? 'bg-gradient-to-r from-red-100 to-red-200 border-b-red-300'
                  : server.workStatus === 'preferred'
                  ? 'bg-gradient-to-r from-green-50 to-green-75 border-b-green-200'
                  : 'bg-gradient-to-r from-slate-50 to-gray-50 border-b-gray-200'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                      <AvatarFallback className="bg-green-600 text-white font-semibold text-lg">
                        {server.firstName?.charAt(0)}{server.lastName?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg font-bold text-gray-900 leading-tight flex items-center gap-2">
                        <span>{server.name}</span>
                        {server.workStatus === 'preferred' && (
                          <span className="text-green-600" title="Preferred Server">✅</span>
                        )}
                        {server.workStatus === 'blacklisted' && (
                          <span className="text-red-600" title="Blacklisted Server">🚫</span>
                        )}
                      </CardTitle>
                      <CardDescription className="text-gray-600 font-medium">
                        {server.companyName || 'Independent'}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {server.rating > 0 && (
                      <div className="flex items-center gap-1 bg-yellow-100 px-2 py-1 rounded-full">
                        <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
                        <span className="text-xs font-bold text-yellow-700">{server.rating}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                    <Mail className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{server.email}</p>
                    <p className="text-xs text-gray-500">Email Address</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-green-100 rounded-full">
                    <Phone className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{server.phone}</p>
                    <p className="text-xs text-gray-500">Phone Number</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-purple-100 rounded-full">
                    <MapPin className="h-4 w-4 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{server.city}, {server.state}</p>
                    <p className="text-xs text-gray-500">Location</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
                    <Briefcase className="h-4 w-4 text-orange-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{server.completedJobs || 0} completed</p>
                    <p className="text-xs text-gray-500">Total Jobs</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-indigo-100 rounded-full">
                    <Target className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{getCoverageAreaSummary(server)}</p>
                    <p className="text-xs text-gray-500">Service Coverage</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      Added {new Date(server.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-green-600 font-medium">Available</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredServers.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <UserCog className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No servers found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first process server.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Server
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Server Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Process Server</DialogTitle>
            <DialogDescription>
              Add a process server to your network with service area coverage and pricing.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="coverage">Coverage Areas</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Personal Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      value={serverForm.firstName}
                      onChange={(e) => setServerForm(prev => ({ ...prev, firstName: e.target.value }))}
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
                      value={serverForm.lastName}
                      onChange={(e) => setServerForm(prev => ({ ...prev, lastName: e.target.value }))}
                      className={formErrors.lastName ? "border-red-500" : ""}
                    />
                    {formErrors.lastName && (
                      <p className="text-sm text-red-600">{formErrors.lastName}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={serverForm.companyName}
                    onChange={(e) => setServerForm(prev => ({ ...prev, companyName: e.target.value }))}
                    placeholder="Leave blank if independent"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={serverForm.email}
                    onChange={(e) => setServerForm(prev => ({ ...prev, email: e.target.value }))}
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
                    value={serverForm.phone}
                    onChange={(e) => setServerForm(prev => ({ ...prev, phone: e.target.value }))}
                    className={formErrors.phone ? "border-red-500" : ""}
                  />
                  {formErrors.phone && (
                    <p className="text-sm text-red-600">{formErrors.phone}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Address</Label>
                  <ServerAddressAutocomplete
                    onAddressChange={handleServerAddressChange}
                    initialAddress={serverAddressData}
                    placeholder="Enter server address"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specializations">Specializations</Label>
                  <Input
                    id="specializations"
                    value={serverForm.specializations}
                    onChange={(e) => setServerForm(prev => ({ ...prev, specializations: e.target.value }))}
                    placeholder="e.g., Corporate, Family Law, etc."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="certifications">Certifications</Label>
                  <Input
                    id="certifications"
                    value={serverForm.certifications}
                    onChange={(e) => setServerForm(prev => ({ ...prev, certifications: e.target.value }))}
                    placeholder="e.g., NAPS Certified, State Licensed"
                  />
                </div>

                {/* Default Pricing */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Default Pricing</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="defaultRoutinePrice">Default Routine Price ($)</Label>
                      <Input
                        id="defaultRoutinePrice"
                        type="number"
                        step="0.01"
                        value={defaultRoutinePrice}
                        onChange={(e) => setDefaultRoutinePrice(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="defaultRushPrice">Default Rush Price ($)</Label>
                      <Input
                        id="defaultRushPrice"
                        type="number"
                        step="0.01"
                        value={defaultRushPrice}
                        onChange={(e) => setDefaultRushPrice(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="coverage" className="space-y-6">
              <CountyServiceAreaSelector
                countyServiceAreas={countyServiceAreas}
                onCountyServiceAreasChange={setCountyServiceAreas}
                defaultRoutinePrice={defaultRoutinePrice}
                defaultRushPrice={defaultRushPrice}
              />
            </TabsContent>
          </Tabs>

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
            <Button onClick={handleCreateServer} disabled={isCreating}>
              {isCreating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Server
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Server Details Dialog */}
      <ServerDetailsDialog
        server={selectedServer}
        open={showDetailsDialog}
        onOpenChange={setShowDetailsDialog}
        onUpdate={handleServerUpdate}
      />
    </div>
  );
};

export default WorkspaceServers;
