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
import ZipServiceAreaSelector from "../../components/ZipServiceAreaSelector";
import CountyServiceAreaSelector from "../../components/CountyServiceAreaSelector";
import ServerAddressAutocomplete, { AddressData } from "../../components/ServerAddressAutocomplete";
import { ZipServiceArea, CountyServiceArea, DEFAULT_ROUTINE_PRICE, DEFAULT_RUSH_PRICE } from "../../../shared/types/server";

const WorkspaceServers = () => {
  const location = useLocation();
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingServer, setEditingServer] = useState<any>(null);
  const [isUpdating, setIsUpdating] = useState(false);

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
    serviceAreas: "",
    specializations: "",
    certifications: "",
  });

  // ZIP-based service area state (legacy)
  const [zipServiceAreas, setZipServiceAreas] = useState<ZipServiceArea[]>([]);

  // County-based service area state (new)
  const [countyServiceAreas, setCountyServiceAreas] = useState<CountyServiceArea[]>([]);

  const [defaultRoutinePrice, setDefaultRoutinePrice] = useState<number | string>("");
  const [defaultRushPrice, setDefaultRushPrice] = useState<number | string>("");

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
    // Update legacy server form fields for compatibility
    setServerForm(prev => ({
      ...prev,
      address: newAddressData.addressLine1 + (newAddressData.addressLine2 ? ' ' + newAddressData.addressLine2 : ''),
      city: newAddressData.city,
      state: newAddressData.stateAbbr,
      zipCode: newAddressData.zipCode
    }));

    // Auto-add server's ZIP code to coverage area if it's valid and not already added
    if (newAddressData.zipCode && newAddressData.city && newAddressData.county) {
      const serverZip = newAddressData.zipCode;
      const existingArea = zipServiceAreas.find(area => area.zipCode === serverZip);

      const routineRate = Number(defaultRoutinePrice);
      const rushRate = Number(defaultRushPrice);

      // Only auto-add if we have valid default rates
      if (!existingArea && routineRate > 0 && rushRate > 0) {
        const newServiceArea = {
          zipCode: serverZip,
          city: newAddressData.city,
          county: newAddressData.county,
          state: newAddressData.stateAbbr || 'TX',
          routinePrice: routineRate,
          rushPrice: rushRate
        };

        console.log('Auto-adding server ZIP to coverage with rates:', {
          zipCode: serverZip,
          routinePrice: routineRate,
          rushPrice: rushRate
        });

        setZipServiceAreas(prev => [newServiceArea, ...prev]);
      }
    }
  };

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

  // Auto-add server's manually entered ZIP code to coverage area (only when default rates are set)
  useEffect(() => {
    const zipCode = serverForm.zipCode?.trim();
    const city = serverForm.city?.trim();
    const state = serverForm.state?.trim();
    const routineRate = Number(defaultRoutinePrice);
    const rushRate = Number(defaultRushPrice);

    // Only auto-add if we have valid default rates
    if (zipCode && zipCode.length === 5 && city && state && routineRate > 0 && rushRate > 0) {
      const existingArea = zipServiceAreas.find(area => area.zipCode === zipCode);

      if (!existingArea) {
        const newServiceArea = {
          zipCode: zipCode,
          city: city,
          county: '', // Will need to be filled manually or looked up
          state: state,
          routinePrice: routineRate,
          rushPrice: rushRate
        };

        console.log('Auto-adding manual ZIP to coverage with rates:', {
          zipCode: zipCode,
          routinePrice: routineRate,
          rushPrice: rushRate
        });

        setZipServiceAreas(prev => [newServiceArea, ...prev]);
      }
    }
  }, [serverForm.zipCode, serverForm.city, serverForm.state, defaultRoutinePrice, defaultRushPrice]);

  // Form validation
  // Handle edit server
  const handleEditServer = (server: any) => {
    setEditingServer(server);

    // Populate form with server data
    setServerForm({
      firstName: server.firstName || '',
      lastName: server.lastName || '',
      companyName: server.companyName || '',
      email: server.email || '',
      phone: server.phone || '',
      address: server.address || '',
      city: server.city || '',
      state: server.state || '',
      zipCode: server.zipCode || '',
      serviceAreas: server.serviceAreas || '',
      specializations: server.specializations || '',
      certifications: server.certifications || '',
    });

    // Populate address data
    setServerAddressData({
      addressLine1: server.address?.split(',')[0] || '',
      addressLine2: '',
      city: server.city || '',
      state: server.state || '',
      stateAbbr: server.state || '',
      zipCode: server.zipCode || '',
      county: server.county || '',
      formattedAddress: server.address || '',
      placeId: ''
    });

    // Populate service areas and rates
    setZipServiceAreas(server.zipServiceAreas || []);
    setCountyServiceAreas(server.countyServiceAreas || []);
    setDefaultRoutinePrice(server.defaultRoutinePrice || "");
    setDefaultRushPrice(server.defaultRushPrice || "");

    setShowEditDialog(true);
  };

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

    // Default rates validation
    if (!defaultRoutinePrice || Number(defaultRoutinePrice) <= 0) {
      newErrors.defaultRoutinePrice = "Default routine price is required and must be greater than 0";
    }
    if (!defaultRushPrice || Number(defaultRushPrice) <= 0) {
      newErrors.defaultRushPrice = "Default rush price is required and must be greater than 0";
    }

    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle server update
  const handleUpdateServer = async () => {
    if (!validateServerForm()) {
      toast.error("Please correct the errors in the form");
      return;
    }

    if (!editingServer) {
      toast.error("No server selected for editing");
      return;
    }

    setIsUpdating(true);

    try {
      const workspaceId = localStorage.getItem('workspaceId');
      if (!workspaceId) {
        throw new Error('No workspace selected');
      }

      // Update server data
      const updatedServer = {
        ...editingServer,
        name: `${serverForm.firstName.trim()} ${serverForm.lastName.trim()}`,
        firstName: serverForm.firstName.trim(),
        lastName: serverForm.lastName.trim(),
        companyName: serverForm.companyName.trim(),
        email: serverForm.email.trim().toLowerCase(),
        phone: serverForm.phone.trim(),
        address: serverAddressData.addressLine1
          ? `${serverAddressData.addressLine1}${serverAddressData.addressLine2 ? ' ' + serverAddressData.addressLine2 : ''}, ${serverAddressData.city}, ${serverAddressData.stateAbbr} ${serverAddressData.zipCode}`.trim()
          : [
              serverForm.address.trim(),
              serverForm.city.trim(),
              serverForm.state.trim(),
              serverForm.zipCode.trim()
            ].filter(Boolean).join(', '),
        city: serverAddressData.city || serverForm.city.trim(),
        state: serverAddressData.stateAbbr || serverForm.state.trim(),
        zipCode: serverAddressData.zipCode || serverForm.zipCode.trim(),
        county: serverAddressData.county,

        // ZIP-based service areas (legacy)
        zipServiceAreas: zipServiceAreas,

        // County-based service areas (new)
        countyServiceAreas: countyServiceAreas,

        defaultRoutinePrice: Number(defaultRoutinePrice),
        defaultRushPrice: Number(defaultRushPrice),

        // Legacy field for server compatibility
        serviceAreas: serverForm.serviceAreas.trim() || zipServiceAreas.map(area =>
          `${area.zipCode} (${area.city}, ${area.county})`
        ).join(', '),

        specializations: serverForm.specializations.trim(),
        certifications: serverForm.certifications.trim(),
        updatedAt: new Date().toISOString()
      };

      console.log('Updating server with data:', JSON.stringify(updatedServer, null, 2));

      const response = await fetch(`/api/servers/${editingServer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedServer)
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Server update error response:', JSON.stringify(data, null, 2));
        throw new Error(errorMessage);
      }

      if (!data.success) {
        throw new Error(data.error || "Failed to update server");
      }

      toast.success("Process server updated successfully!");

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
        serviceAreas: "",
        specializations: "",
        certifications: "",
      });
      setZipServiceAreas([]);
      setCountyServiceAreas([]);
      setDefaultRoutinePrice("");
      setDefaultRushPrice("");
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
      setEditingServer(null);
      setShowEditDialog(false);

      // Reload servers
      await loadServers();
    } catch (error) {
      console.error("Server update failed:", error);
      toast.error(`Server update failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsUpdating(false);
    }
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
        address: serverAddressData.addressLine1
          ? `${serverAddressData.addressLine1}${serverAddressData.addressLine2 ? ' ' + serverAddressData.addressLine2 : ''}, ${serverAddressData.city}, ${serverAddressData.stateAbbr} ${serverAddressData.zipCode}`.trim()
          : [
              serverForm.address.trim(),
              serverForm.city.trim(),
              serverForm.state.trim(),
              serverForm.zipCode.trim()
            ].filter(Boolean).join(', '),
        city: serverAddressData.city || serverForm.city.trim(),
        state: serverAddressData.stateAbbr || serverForm.state.trim(),
        zipCode: serverAddressData.zipCode || serverForm.zipCode.trim(),
        county: serverAddressData.county,

        // ZIP-based service areas (legacy)
        zipServiceAreas: zipServiceAreas,

        // County-based service areas (new)
        countyServiceAreas: countyServiceAreas,

        defaultRoutinePrice: Number(defaultRoutinePrice),
        defaultRushPrice: Number(defaultRushPrice),

        // Legacy field for server compatibility
        serviceAreas: serverForm.serviceAreas.trim() || zipServiceAreas.map(area =>
          `${area.zipCode} (${area.city}, ${area.county})`
        ).join(', '),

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

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Server creation error response:', JSON.stringify(data, null, 2));
        throw new Error(errorMessage);
      }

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
        serviceAreas: "",
        specializations: "",
        certifications: "",
      });
      setZipServiceAreas([]);
      setCountyServiceAreas([]);
      setDefaultRoutinePrice("");
      setDefaultRushPrice("");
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
      // Search in ZIP service areas
      (server.zipServiceAreas && Array.isArray(server.zipServiceAreas) &&
        server.zipServiceAreas.some(area =>
          area.zipCode?.includes(searchTerm) ||
          area.city?.toLowerCase().includes(lowerSearchTerm) ||
          area.county?.toLowerCase().includes(lowerSearchTerm) ||
          area.state?.toLowerCase().includes(lowerSearchTerm)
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
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="coverage">Coverage Area</TabsTrigger>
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

                <div className="col-span-2">
                  <ServerAddressAutocomplete
                    onAddressChange={handleServerAddressChange}
                    initialAddress={serverAddressData}
                    label="Server Address"
                    placeholder="Enter process server address..."
                  />
                </div>



                {/* Default Service Rates */}
                <div className="col-span-2 space-y-4 pt-4 border-t">
                  <h3 className="text-lg font-medium">Default Service Rates</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="defaultRoutinePrice">Routine Service ($) *</Label>
                      <Input
                        id="defaultRoutinePrice"
                        type="number"
                        step="0.01"
                        value={defaultRoutinePrice}
                        onChange={(e) => setDefaultRoutinePrice(e.target.value)}
                        placeholder="Enter routine service rate"
                        className={formErrors.defaultRoutinePrice ? "border-red-500" : ""}
                        required
                      />
                      {formErrors.defaultRoutinePrice && (
                        <p className="text-sm text-red-500">{formErrors.defaultRoutinePrice}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Standard service fee for routine processes
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="defaultRushPrice">Rush Service ($) *</Label>
                      <Input
                        id="defaultRushPrice"
                        type="number"
                        step="0.01"
                        value={defaultRushPrice}
                        onChange={(e) => setDefaultRushPrice(e.target.value)}
                        placeholder="Enter rush service rate"
                        className={formErrors.defaultRushPrice ? "border-red-500" : ""}
                        required
                      />
                      {formErrors.defaultRushPrice && (
                        <p className="text-sm text-red-500">{formErrors.defaultRushPrice}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Premium service fee for rush/expedited processes
                      </p>
                    </div>
                  </div>
                </div>

                </div>
                </TabsContent>

                <TabsContent value="coverage" className="space-y-6">
                  {/* County-based Coverage (Recommended) */}
                  <CountyServiceAreaSelector
                    countyServiceAreas={countyServiceAreas}
                    onCountyServiceAreasChange={setCountyServiceAreas}
                    defaultRoutinePrice={defaultRoutinePrice}
                    defaultRushPrice={defaultRushPrice}
                  />

                  {/* Legacy ZIP-based Coverage */}
                  <div className="border-t pt-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-medium text-gray-900">Legacy ZIP Code Coverage</h3>
                      <p className="text-sm text-gray-500">
                        Individual ZIP code management. Consider using county-based coverage above for better organization.
                      </p>
                    </div>
                    <ZipServiceAreaSelector
                      zipServiceAreas={zipServiceAreas}
                      onZipServiceAreasChange={setZipServiceAreas}
                      defaultRoutinePrice={defaultRoutinePrice}
                      defaultRushPrice={defaultRushPrice}
                      onDefaultRatesChange={(routine, rush) => {
                        setDefaultRoutinePrice(routine);
                        setDefaultRushPrice(rush);
                      }}
                    />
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

          {/* Edit Server Dialog */}
          <Dialog open={showEditDialog} onOpenChange={(open) => {
            setShowEditDialog(open);
            if (!open) {
              // Reset form when dialog closes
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
                serviceAreas: "",
                specializations: "",
                certifications: "",
              });
              setZipServiceAreas([]);
              setCountyServiceAreas([]);
              setDefaultRoutinePrice("");
              setDefaultRushPrice("");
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
              setEditingServer(null);
            }
          }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Process Server</DialogTitle>
                <DialogDescription>
                  Update process server information and service area coverage.
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="coverage">Coverage Area</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-firstName">First Name *</Label>
                  <Input
                    id="edit-firstName"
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
                  <Label htmlFor="edit-lastName">Last Name *</Label>
                  <Input
                    id="edit-lastName"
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
                  <Label htmlFor="edit-companyName">Company Name</Label>
                  <Input
                    id="edit-companyName"
                    value={serverForm.companyName}
                    onChange={(e) =>
                      setServerForm({ ...serverForm, companyName: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email Address *</Label>
                  <Input
                    id="edit-email"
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
                  <Label htmlFor="edit-phone">Phone Number *</Label>
                  <Input
                    id="edit-phone"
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

                <div className="col-span-2">
                  <ServerAddressAutocomplete
                    onAddressChange={handleServerAddressChange}
                    initialAddress={serverAddressData}
                    label="Server Address"
                    placeholder="Enter process server address..."
                  />
                </div>



                {/* Default Service Rates */}
                <div className="col-span-2 space-y-4 pt-4 border-t">
                  <h3 className="text-lg font-medium">Default Service Rates</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-defaultRoutinePrice">Routine Service ($) *</Label>
                      <Input
                        id="edit-defaultRoutinePrice"
                        type="number"
                        step="0.01"
                        value={defaultRoutinePrice}
                        onChange={(e) => setDefaultRoutinePrice(e.target.value)}
                        placeholder="Enter routine service rate"
                        className={formErrors.defaultRoutinePrice ? "border-red-500" : ""}
                        required
                      />
                      {formErrors.defaultRoutinePrice && (
                        <p className="text-sm text-red-500">{formErrors.defaultRoutinePrice}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Standard service fee for routine processes
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-defaultRushPrice">Rush Service ($) *</Label>
                      <Input
                        id="edit-defaultRushPrice"
                        type="number"
                        step="0.01"
                        value={defaultRushPrice}
                        onChange={(e) => setDefaultRushPrice(e.target.value)}
                        placeholder="Enter rush service rate"
                        className={formErrors.defaultRushPrice ? "border-red-500" : ""}
                        required
                      />
                      {formErrors.defaultRushPrice && (
                        <p className="text-sm text-red-500">{formErrors.defaultRushPrice}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Premium service fee for rush/expedited processes
                      </p>
                    </div>
                  </div>
                </div>

                </div>
                </TabsContent>

                <TabsContent value="coverage" className="space-y-6">
                  {/* County-based Coverage (Recommended) */}
                  <CountyServiceAreaSelector
                    countyServiceAreas={countyServiceAreas}
                    onCountyServiceAreasChange={setCountyServiceAreas}
                    defaultRoutinePrice={defaultRoutinePrice}
                    defaultRushPrice={defaultRushPrice}
                  />

                  {/* Legacy ZIP-based Coverage */}
                  <div className="border-t pt-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-medium text-gray-900">Legacy ZIP Code Coverage</h3>
                      <p className="text-sm text-gray-500">
                        Individual ZIP code management. Consider using county-based coverage above for better organization.
                      </p>
                    </div>
                    <ZipServiceAreaSelector
                      zipServiceAreas={zipServiceAreas}
                      onZipServiceAreasChange={setZipServiceAreas}
                      defaultRoutinePrice={defaultRoutinePrice}
                      defaultRushPrice={defaultRushPrice}
                      onDefaultRatesChange={(routine, rush) => {
                        setDefaultRoutinePrice(routine);
                        setDefaultRushPrice(rush);
                      }}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowEditDialog(false)}
                  disabled={isUpdating}
                >
                  Cancel
                </Button>
                <Button onClick={handleUpdateServer} disabled={isUpdating}>
                  {isUpdating ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Edit className="h-4 w-4 mr-2" />
                      Update Server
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
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 hover:border-blue-300 cursor-pointer transition-all duration-200 hover:shadow-md"
                  onClick={() => handleEditServer(server)}
                  title="Click to edit server details"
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
                        {(server.zipServiceAreas?.length > 0 || server.serviceAreasText) && (
                          <div className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {server.zipServiceAreas?.length > 0
                              ? `${server.zipServiceAreas.length} ZIP codes`
                              : server.serviceAreasText || server.serviceAreas
                            }
                          </div>
                        )}
                        {server.zipServiceAreas?.length > 0 && (
                          <div className="flex items-center">
                            <DollarSign className="h-3 w-3 mr-1" />
                            ${(server.zipServiceAreas.reduce((sum, area) => sum + area.routinePrice, 0) / server.zipServiceAreas.length).toFixed(0)} avg routine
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => e.stopPropagation()}
                        >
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
                        <DropdownMenuItem onClick={() => handleEditServer(server)}>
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
