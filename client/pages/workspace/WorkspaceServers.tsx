import { useState, useEffect } from "react";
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
  DialogTrigger,
} from "../../components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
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
  UserCog,
  Key,
  Send,
  Star,
  Clock,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { toast } from "sonner";
import ServiceAreaSelector from "../../components/ServiceAreaSelector";
import { ServiceArea, DEFAULT_ROUTINE_PRICE, DEFAULT_RUSH_PRICE } from "../../../shared/types/server";

const WorkspaceServers = () => {
  const location = useLocation();
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Server form state
  const [serverForm, setServerForm] = useState({
    firstName: "",
    lastName: "",
    companyName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    hourlyRate: "",
    serviceAreas: "",
    specializations: "",
    certifications: "",
  });

  // Enhanced service area state
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [defaultRoutinePrice, setDefaultRoutinePrice] = useState(DEFAULT_ROUTINE_PRICE.toString());
  const [defaultRushPrice, setDefaultRushPrice] = useState(DEFAULT_RUSH_PRICE.toString());

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Load workspace servers
  const loadServers = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      if (!workspaceId) {
        toast.error('No workspace selected');
        return;
      }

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
      toast.error('Failed to load process servers');
      setServers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServers();
  }, []);

  // Form validation
  const validateServerForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields
    if (!serverForm.firstName.trim())
      newErrors.firstName = "First name is required";
    if (!serverForm.lastName.trim())
      newErrors.lastName = "Last name is required";
    if (!serverForm.email.trim())
      newErrors.email = "Email is required";
    if (!serverForm.phone.trim())
      newErrors.phone = "Phone number is required";

    // Email format validation
    if (
      serverForm.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(serverForm.email)
    ) {
      newErrors.email = "Please enter a valid email address";
    }

    // Phone format validation
    if (serverForm.phone && !/^[\d\s\(\)\-\.\+]+$/.test(serverForm.phone)) {
      newErrors.phone = "Please enter a valid phone number";
    }

    // Hourly rate validation
    if (serverForm.hourlyRate && isNaN(Number(serverForm.hourlyRate))) {
      newErrors.hourlyRate = "Please enter a valid hourly rate";
    }

    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle server creation
  const handleCreateServer = async () => {
    if (!validateServerForm()) {
      toast.error("Please correct the errors in the form");
      return;
    }

    setIsCreating(true);

    try {
      const workspaceId = localStorage.getItem('workspaceId');
      if (!workspaceId) {
        throw new Error('No workspace selected');
      }

      // Create new server
      const newServer = {
        id: `server_${Date.now()}`,
        workspaceId: workspaceId,
        name: `${serverForm.firstName.trim()} ${serverForm.lastName.trim()}`,
        firstName: serverForm.firstName.trim(),
        lastName: serverForm.lastName.trim(),
        companyName: serverForm.companyName.trim(),
        email: serverForm.email.trim().toLowerCase(),
        phone: serverForm.phone.trim(),
        address: [
          serverForm.address.trim(),
          serverForm.city.trim(),
          serverForm.state.trim(),
          serverForm.zipCode.trim()
        ].filter(Boolean).join(', '),
        city: serverForm.city.trim(),
        state: serverForm.state.trim(),
        zipCode: serverForm.zipCode.trim(),
        hourlyRate: serverForm.hourlyRate ? Number(serverForm.hourlyRate) : 0,

        // Enhanced service areas
        serviceAreas: serviceAreas,
        defaultRoutinePrice: parseFloat(defaultRoutinePrice) || DEFAULT_ROUTINE_PRICE,
        defaultRushPrice: parseFloat(defaultRushPrice) || DEFAULT_RUSH_PRICE,

        // Legacy field for backward compatibility
        serviceAreasText: serverForm.serviceAreas.trim(),

        specializations: serverForm.specializations.trim(),
        certifications: serverForm.certifications.trim(),
        status: 'active',
        rating: 0,
        completedJobs: 0,
        totalEarnings: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log('Creating workspace server with data:', JSON.stringify(newServer, null, 2));

      const response = await fetch("/api/servers/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newServer)
      });

      if (!response.ok) {
        let errorMessage = "Failed to create server";
        try {
          const errorData = await response.json();
          console.error('Server creation error response:', JSON.stringify(errorData, null, 2));
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to create server");
      }

      toast.success("Process server added successfully!");

      // Reset form and close dialog
      setServerForm({
        firstName: "",
        lastName: "",
        companyName: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        zipCode: "",
        hourlyRate: "",
        serviceAreas: "",
        specializations: "",
        certifications: "",
      });
      setServiceAreas([]);
      setDefaultRoutinePrice(DEFAULT_ROUTINE_PRICE.toString());
      setDefaultRushPrice(DEFAULT_RUSH_PRICE.toString());
      setFormErrors({});
      setShowAddDialog(false);

      // Reload servers
      await loadServers();
    } catch (error) {
      console.error("Server creation failed:", error);
      toast.error(`Server creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCreating(false);
    }
  };

  // Filter servers based on search term
  const filteredServers = servers.filter((server) => {
    const lowerSearchTerm = searchTerm.toLowerCase();
    return (
      server.name?.toLowerCase().includes(lowerSearchTerm) ||
      server.email?.toLowerCase().includes(lowerSearchTerm) ||
      server.serviceAreasText?.toLowerCase().includes(lowerSearchTerm) ||
      server.specializations?.toLowerCase().includes(lowerSearchTerm) ||
      // Search in enhanced service areas
      (server.serviceAreas && Array.isArray(server.serviceAreas) &&
        server.serviceAreas.some(area =>
          area.countyName?.toLowerCase().includes(lowerSearchTerm) ||
          area.state?.toLowerCase().includes(lowerSearchTerm) ||
          area.zipCodes?.some(zip => zip.includes(searchTerm))
        )
      )
    );
  });

  const isWorkspace = location.pathname.startsWith('/workspace');
  const pageTitle = "Process Servers";
  const pageDescription = "Manage your network of process servers";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{pageTitle}</h2>
          <p className="text-muted-foreground">{pageDescription}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadServers} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Server
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Process Server</DialogTitle>
                <DialogDescription>
                  Add a process server to your network with service area coverage and pricing.
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="service-areas">Service Areas</TabsTrigger>
                  <TabsTrigger value="additional">Additional Info</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={serverForm.firstName}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, firstName: e.target.value })
                    }
                    className={formErrors.firstName ? "border-red-500" : ""}
                  />
                  {formErrors.firstName && (
                    <p className="text-sm text-red-500">{formErrors.firstName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={serverForm.lastName}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, lastName: e.target.value })
                    }
                    className={formErrors.lastName ? "border-red-500" : ""}
                  />
                  {formErrors.lastName && (
                    <p className="text-sm text-red-500">{formErrors.lastName}</p>
                  )}
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={serverForm.companyName}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, companyName: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={serverForm.email}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, email: e.target.value })
                    }
                    className={formErrors.email ? "border-red-500" : ""}
                  />
                  {formErrors.email && (
                    <p className="text-sm text-red-500">{formErrors.email}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    value={serverForm.phone}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, phone: e.target.value })
                    }
                    className={formErrors.phone ? "border-red-500" : ""}
                  />
                  {formErrors.phone && (
                    <p className="text-sm text-red-500">{formErrors.phone}</p>
                  )}
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={serverForm.address}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, address: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={serverForm.city}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, city: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={serverForm.state}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, state: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    value={serverForm.zipCode}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, zipCode: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
                  <Input
                    id="hourlyRate"
                    type="number"
                    step="0.01"
                    value={serverForm.hourlyRate}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, hourlyRate: e.target.value })
                    }
                    className={formErrors.hourlyRate ? "border-red-500" : ""}
                  />
                  {formErrors.hourlyRate && (
                    <p className="text-sm text-red-500">{formErrors.hourlyRate}</p>
                  )}
                </div>

                </div>

                {/* Default Pricing */}
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="defaultRoutine">Default Routine Price ($)</Label>
                    <Input
                      id="defaultRoutine"
                      type="number"
                      step="0.01"
                      value={defaultRoutinePrice}
                      onChange={(e) => setDefaultRoutinePrice(e.target.value)}
                      placeholder="85.00"
                    />
                    <p className="text-xs text-muted-foreground">
                      Default price for new counties (standard service)
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="defaultRush">Default Rush Price ($)</Label>
                    <Input
                      id="defaultRush"
                      type="number"
                      step="0.01"
                      value={defaultRushPrice}
                      onChange={(e) => setDefaultRushPrice(e.target.value)}
                      placeholder="120.00"
                    />
                    <p className="text-xs text-muted-foreground">
                      Default price for new counties (rush service)
                    </p>
                  </div>
                </div>
                </TabsContent>

                <TabsContent value="service-areas">
                  <ServiceAreaSelector
                    serviceAreas={serviceAreas}
                    onServiceAreasChange={setServiceAreas}
                    defaultRoutinePrice={parseFloat(defaultRoutinePrice) || DEFAULT_ROUTINE_PRICE}
                    defaultRushPrice={parseFloat(defaultRushPrice) || DEFAULT_RUSH_PRICE}
                  />
                </TabsContent>

                <TabsContent value="additional" className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="serviceAreas">Service Areas (Legacy Text)</Label>
                      <Input
                        id="serviceAreas"
                        value={serverForm.serviceAreas}
                        onChange={(e) =>
                          setServerForm({ ...serverForm, serviceAreas: e.target.value })
                        }
                        placeholder="Optional: Text description of service areas"
                      />
                      <p className="text-xs text-muted-foreground">
                        Use the Service Areas tab for detailed county-based coverage
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="specializations">Specializations</Label>
                      <Input
                        id="specializations"
                        value={serverForm.specializations}
                        onChange={(e) =>
                          setServerForm({ ...serverForm, specializations: e.target.value })
                        }
                        placeholder="e.g., Rush services, difficult serves, commercial"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="certifications">Certifications</Label>
                      <Input
                        id="certifications"
                        value={serverForm.certifications}
                        onChange={(e) =>
                          setServerForm({ ...serverForm, certifications: e.target.value })
                        }
                        placeholder="e.g., NAPPS certified, state licensed"
                      />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateServer} disabled={isCreating}>
                  {isCreating ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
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
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search servers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Servers</CardTitle>
            <UserCog className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servers.length}</div>
            <p className="text-xs text-muted-foreground">
              Process servers in your network
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Servers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {servers.filter(s => s.status === 'active').length}
            </div>
            <p className="text-xs text-muted-foreground">
              Available for jobs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {servers.length > 0 
                ? (servers.reduce((sum, s) => sum + (s.rating || 0), 0) / servers.length).toFixed(1)
                : "0.0"}
            </div>
            <p className="text-xs text-muted-foreground">
              Average server rating
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {servers.reduce((sum, s) => sum + (s.completedJobs || 0), 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total jobs completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Servers List */}
      <Card>
        <CardHeader>
          <CardTitle>Process Servers</CardTitle>
          <CardDescription>
            {loading
              ? "Loading process servers..."
              : filteredServers.length === 0 && servers.length === 0
              ? "No process servers found. Add your first server to get started."
              : filteredServers.length === 0
              ? "No servers match your search criteria."
              : `Showing ${filteredServers.length} of ${servers.length} servers`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading servers...</span>
            </div>
          ) : filteredServers.length === 0 ? (
            <div className="text-center py-8">
              <UserCog className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {servers.length === 0 ? "No process servers yet" : "No servers found"}
              </h3>
              <p className="text-gray-500 mb-4">
                {servers.length === 0
                  ? "Add your first process server to start assigning jobs."
                  : "Try adjusting your search criteria to find the server you're looking for."}
              </p>
              {servers.length === 0 && (
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Server
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredServers.map((server) => (
                <div
                  key={server.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <Avatar>
                      <AvatarFallback>
                        {server.name
                          ?.split(" ")
                          .map((n: string) => n[0])
                          .join("")
                          .toUpperCase() || "S"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-medium">{server.name}</h3>
                      {server.companyName && (
                        <p className="text-sm text-gray-600">{server.companyName}</p>
                      )}
                      <div className="text-sm text-gray-500 space-y-1">
                        {server.email && (
                          <div className="flex items-center">
                            <Mail className="h-3 w-3 mr-1" />
                            {server.email}
                          </div>
                        )}
                        {server.phone && (
                          <div className="flex items-center">
                            <Phone className="h-3 w-3 mr-1" />
                            {server.phone}
                          </div>
                        )}
                        {(server.serviceAreas?.length > 0 || server.serviceAreasText) && (
                          <div className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {server.serviceAreas?.length > 0
                              ? `${server.serviceAreas.length} counties, ${server.serviceAreas.reduce((sum, area) => sum + area.zipCodes.length, 0)} ZIP codes`
                              : server.serviceAreasText || server.serviceAreas
                            }
                          </div>
                        )}
                        {(server.hourlyRate > 0 || (server.serviceAreas?.length > 0)) && (
                          <div className="flex items-center">
                            <DollarSign className="h-3 w-3 mr-1" />
                            {server.serviceAreas?.length > 0
                              ? `$${(server.serviceAreas.reduce((sum, area) => sum + area.routinePrice, 0) / server.serviceAreas.length).toFixed(0)} avg routine`
                              : `$${server.hourlyRate}/hour`
                            }
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="text-right">
                      {server.rating > 0 && (
                        <div className="flex items-center text-sm text-yellow-600">
                          <Star className="h-3 w-3 mr-1 fill-current" />
                          {server.rating.toFixed(1)}
                        </div>
                      )}
                      <div className="text-xs text-gray-500">
                        {server.completedJobs || 0} jobs completed
                      </div>
                    </div>
                    <Badge
                      variant={
                        server.status === "active" ? "default" : "secondary"
                      }
                    >
                      {server.status || "active"}
                    </Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <MapPin className="h-4 w-4 mr-2" />
                          View Coverage
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Server
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Briefcase className="h-4 w-4 mr-2" />
                          View Jobs
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Send className="h-4 w-4 mr-2" />
                          Assign Job
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default WorkspaceServers;
