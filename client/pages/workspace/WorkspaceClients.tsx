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
import { Textarea } from "../../components/ui/textarea";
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
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { toast } from "sonner";
import AddressAutocomplete, { AddressData } from "../../components/AddressAutocomplete";

const WorkspaceClients = () => {
  const location = useLocation();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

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
    // Update legacy client form fields for compatibility
    setClientForm(prev => ({
      ...prev,
      companyAddress: newAddressData.addressLine1 + (newAddressData.addressLine2 ? ' ' + newAddressData.addressLine2 : ''),
      companyCity: newAddressData.city,
      companyState: newAddressData.stateAbbr,
      companyZip: newAddressData.zipCode
    }));
  };

  // Load workspace clients
  const loadClients = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      if (!workspaceId) {
        toast.error('No workspace selected');
        return;
      }

      const response = await fetch(`/api/clients?workspaceId=${workspaceId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setClients(data.clients || []);
      } else {
        throw new Error(data.error || 'Failed to load clients');
      }
    } catch (error) {
      console.error('Failed to load clients:', error);
      toast.error('Failed to load clients');
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  // Form validation
  const validateClientForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields - only require the essentials
    if (!clientForm.firstName.trim())
      newErrors.firstName = "First name is required";
    if (!clientForm.lastName.trim())
      newErrors.lastName = "Last name is required";
    if (!clientForm.email.trim())
      newErrors.email = "Email is required";
    if (!clientForm.companyName.trim())
      newErrors.companyName = "Company name is required";

    // Email format validation
    if (
      clientForm.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientForm.email)
    ) {
      newErrors.email = "Please enter a valid email address";
    }

    // Phone format validation
    if (clientForm.phone && !/^[\d\s\(\)\-\.\+]+$/.test(clientForm.phone)) {
      newErrors.phone = "Please enter a valid phone number";
    }

    // Password validation if setting password
    if (clientForm.setPassword) {
      if (!clientForm.password.trim()) {
        newErrors.password = "Password is required when setting password";
      } else if (clientForm.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters";
      }
    }

    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle client creation
  const handleCreateClient = async () => {
    if (!validateClientForm()) {
      toast.error("Please correct the errors in the form");
      return;
    }

    setIsCreating(true);

    try {
      const workspaceId = localStorage.getItem('workspaceId');
      if (!workspaceId) {
        throw new Error('No workspace selected');
      }

      // Create new client locally
      const newClient = {
        id: `client_${Date.now()}`,
        workspaceId: workspaceId,
        name: clientForm.companyName.trim(),
        contactName: `${clientForm.firstName.trim()} ${clientForm.lastName.trim()}`,
        email: clientForm.email.trim().toLowerCase(),
        phone: clientForm.phone.trim() || clientForm.companyPhone.trim(),
        address: clientAddressData.addressLine1
          ? `${clientAddressData.addressLine1}${clientAddressData.addressLine2 ? ' ' + clientAddressData.addressLine2 : ''}, ${clientAddressData.city}, ${clientAddressData.stateAbbr} ${clientAddressData.zipCode}`.trim()
          : [
              clientForm.companyAddress.trim(),
              clientForm.companyCity.trim(),
              clientForm.companyState.trim(),
              clientForm.companyZip.trim()
            ].filter(Boolean).join(', '),
        status: 'active',
        billingAddress: clientAddressData.addressLine1
          ? `${clientAddressData.addressLine1}${clientAddressData.addressLine2 ? ' ' + clientAddressData.addressLine2 : ''}, ${clientAddressData.city}, ${clientAddressData.stateAbbr} ${clientAddressData.zipCode}`.trim()
          : [
              clientForm.companyAddress.trim(),
              clientForm.companyCity.trim(),
              clientForm.companyState.trim(),
              clientForm.companyZip.trim()
            ].filter(Boolean).join(', '),
        paymentMethods: [],
        firstName: clientForm.firstName.trim(),
        lastName: clientForm.lastName.trim(),
        companyPhone: clientForm.companyPhone.trim(),
        companyAddress: clientAddressData.addressLine1 || clientForm.companyAddress.trim(),
        companyCity: clientAddressData.city || clientForm.companyCity.trim(),
        companyState: clientAddressData.stateAbbr || clientForm.companyState.trim(),
        companyZip: clientAddressData.zipCode || clientForm.companyZip.trim(),
        county: clientAddressData.county,
        fullAddressData: clientAddressData
      };

      console.log('Creating workspace client with data:', JSON.stringify(newClient, null, 2));

      const response = await fetch("/api/clients/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newClient)
      });

      if (!response.ok) {
        let errorMessage = "Failed to create client";
        try {
          const errorData = await response.json();
          console.error('Client creation error response:', JSON.stringify(errorData, null, 2));
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to create client");
      }

      toast.success("Attorney client created successfully!");

      // Reset form and close dialog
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
      setFormErrors({});
      setShowAddDialog(false);

      // Reload clients
      await loadClients();
    } catch (error) {
      console.error("Client creation failed:", error);
      toast.error(`Client creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCreating(false);
    }
  };

  // Filter clients based on search term
  const filteredClients = clients.filter((client) =>
    client.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.contactName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isWorkspace = location.pathname.startsWith('/workspace');
  const pageTitle = "Clients";
  const pageDescription = "Manage your clients and their information";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{pageTitle}</h2>
          <p className="text-muted-foreground">{pageDescription}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadClients} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Client
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Attorney Client</DialogTitle>
                <DialogDescription>
                  Create a new attorney client account for your workspace.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={clientForm.firstName}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, firstName: e.target.value })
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
                    value={clientForm.lastName}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, lastName: e.target.value })
                    }
                    className={formErrors.lastName ? "border-red-500" : ""}
                  />
                  {formErrors.lastName && (
                    <p className="text-sm text-red-500">{formErrors.lastName}</p>
                  )}
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="companyName">Law Firm / Company Name *</Label>
                  <Input
                    id="companyName"
                    value={clientForm.companyName}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, companyName: e.target.value })
                    }
                    className={formErrors.companyName ? "border-red-500" : ""}
                  />
                  {formErrors.companyName && (
                    <p className="text-sm text-red-500">{formErrors.companyName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={clientForm.email}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, email: e.target.value })
                    }
                    className={formErrors.email ? "border-red-500" : ""}
                  />
                  {formErrors.email && (
                    <p className="text-sm text-red-500">{formErrors.email}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Contact Phone</Label>
                  <Input
                    id="phone"
                    value={clientForm.phone}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, phone: e.target.value })
                    }
                    className={formErrors.phone ? "border-red-500" : ""}
                  />
                  {formErrors.phone && (
                    <p className="text-sm text-red-500">{formErrors.phone}</p>
                  )}
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="companyAddress">Office Address</Label>
                  <Input
                    id="companyAddress"
                    value={clientForm.companyAddress}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, companyAddress: e.target.value })
                    }
                    className={formErrors.companyAddress ? "border-red-500" : ""}
                  />
                  {formErrors.companyAddress && (
                    <p className="text-sm text-red-500">{formErrors.companyAddress}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyCity">City</Label>
                  <Input
                    id="companyCity"
                    value={clientForm.companyCity}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, companyCity: e.target.value })
                    }
                    className={formErrors.companyCity ? "border-red-500" : ""}
                  />
                  {formErrors.companyCity && (
                    <p className="text-sm text-red-500">{formErrors.companyCity}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyState">State</Label>
                  <Input
                    id="companyState"
                    value={clientForm.companyState}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, companyState: e.target.value })
                    }
                    className={formErrors.companyState ? "border-red-500" : ""}
                  />
                  {formErrors.companyState && (
                    <p className="text-sm text-red-500">{formErrors.companyState}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyZip">ZIP Code</Label>
                  <Input
                    id="companyZip"
                    value={clientForm.companyZip}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, companyZip: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyPhone">Office Phone</Label>
                  <Input
                    id="companyPhone"
                    value={clientForm.companyPhone}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, companyPhone: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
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
                      Create Client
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
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clients.length}</div>
            <p className="text-xs text-muted-foreground">
              Attorney clients in your workspace
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Clients</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {clients.filter(c => c.status === 'active').length}
            </div>
            <p className="text-xs text-muted-foreground">
              Currently active accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Clients</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {clients.filter(c => {
                const created = new Date(c.createdAt || c.created_at);
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                return created > thirtyDaysAgo;
              }).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Added in last 30 days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Clients List */}
      <Card>
        <CardHeader>
          <CardTitle>Attorney Clients</CardTitle>
          <CardDescription>
            {loading
              ? "Loading clients..."
              : filteredClients.length === 0 && clients.length === 0
              ? "No attorney clients found. Add your first client to get started."
              : filteredClients.length === 0
              ? "No clients match your search criteria."
              : `Showing ${filteredClients.length} of ${clients.length} clients`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading clients...</span>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {clients.length === 0 ? "No attorney clients yet" : "No clients found"}
              </h3>
              <p className="text-gray-500 mb-4">
                {clients.length === 0
                  ? "Add your first attorney client to start managing their cases and documents."
                  : "Try adjusting your search criteria to find the client you're looking for."}
              </p>
              {clients.length === 0 && (
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Client
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredClients.map((client) => (
                <div
                  key={client.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <Avatar>
                      <AvatarFallback>
                        {client.contactName
                          ?.split(" ")
                          .map((n: string) => n[0])
                          .join("")
                          .toUpperCase() || client.name?.[0]?.toUpperCase() || "C"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-medium">{client.name}</h3>
                      <div className="text-sm text-gray-500 space-y-1">
                        {client.contactName && (
                          <div className="flex items-center">
                            <User className="h-3 w-3 mr-1" />
                            {client.contactName}
                          </div>
                        )}
                        {client.email && (
                          <div className="flex items-center">
                            <Mail className="h-3 w-3 mr-1" />
                            {client.email}
                          </div>
                        )}
                        {client.phone && (
                          <div className="flex items-center">
                            <Phone className="h-3 w-3 mr-1" />
                            {client.phone}
                          </div>
                        )}
                        {client.address && (
                          <div className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {client.address}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge
                      variant={
                        client.status === "active" ? "default" : "secondary"
                      }
                    >
                      {client.status || "active"}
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
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Client
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Briefcase className="h-4 w-4 mr-2" />
                          View Cases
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

export default WorkspaceClients;
