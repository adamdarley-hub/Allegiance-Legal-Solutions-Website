import { useState, useMemo, useCallback } from "react";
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
import { useApi } from "../../contexts/ApiContext";
import { toast } from "sonner";

const AdminClients = () => {
  const { clients, loadingClients, refreshClients, jobs } = useApi();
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

  // Form validation
  const validateClientForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields
    if (!clientForm.firstName.trim())
      newErrors.firstName = "First name is required";
    if (!clientForm.lastName.trim())
      newErrors.lastName = "Last name is required";
    if (!clientForm.email.trim()) newErrors.email = "Email is required";
    if (!clientForm.phone.trim()) newErrors.phone = "Phone is required";
    if (!clientForm.companyName.trim())
      newErrors.companyName = "Company name is required";
    if (!clientForm.companyAddress.trim())
      newErrors.companyAddress = "Company address is required";
    if (!clientForm.companyCity.trim())
      newErrors.companyCity = "City is required";
    if (!clientForm.companyState.trim())
      newErrors.companyState = "State is required";
    if (!clientForm.companyZip.trim())
      newErrors.companyZip = "ZIP code is required";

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

    // Street address validation - just check for basic format since we have separate city/state fields
    if (clientForm.companyAddress && clientForm.companyAddress.trim()) {
      const hasNumbers = /\d/.test(clientForm.companyAddress);
      if (!hasNumbers) {
        newErrors.companyAddress = "Please include a street number";
      }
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
      // Step 1: Check API configuration
      const configResponse = await fetch("/api/servemanager/config");
      const configData = await configResponse.json();

      if (!configData.success || !configData.config?.hasServeManagerKey) {
        toast.error(
          "ServeManager API not configured. Please check admin settings.",
        );
        return;
      }

      // Step 2: Check if company already exists by name or email
      const existingClientResponse = await fetch(
        `/api/servemanager/companies?clientEmail=${encodeURIComponent(clientForm.email)}`,
      );
      const existingClientData = await existingClientResponse.json();

      // Check all companies for name match too
      const allCompaniesResponse = await fetch("/api/servemanager/companies");
      const allCompaniesData = await allCompaniesResponse.json();

      let existingCompany = null;

      if (
        existingClientData.success &&
        existingClientData.companies &&
        existingClientData.companies.length > 0
      ) {
        existingCompany = existingClientData.companies[0];
        toast.error(
          "A client with this email already exists. Please use a different email.",
        );
        return;
      }

      // Check if company name already exists
      if (allCompaniesData.success && allCompaniesData.companies) {
        const nameMatch = allCompaniesData.companies.find(
          (company: any) =>
            company.name &&
            company.name.toLowerCase().trim() ===
              clientForm.companyName.toLowerCase().trim(),
        );

        if (nameMatch) {
          console.log("Found existing company with same name:", nameMatch);
          // Use the existing company instead of creating a new one
          existingCompany = nameMatch;
          toast.success(`Using existing company: ${nameMatch.name}`);
        }
      }

      // Step 3: Create or use existing company
      let companyResult;

      if (existingCompany) {
        // Use existing company
        companyResult = { data: existingCompany };
        console.log("Using existing company:", existingCompany);
      } else {
        // Create new company in ServeManager with complete contact and address data
        const companyData = {
          name: clientForm.companyName.trim(),
          firstName: clientForm.firstName.trim(),
          lastName: clientForm.lastName.trim(),
          email: clientForm.email.trim().toLowerCase(),
          phone: clientForm.companyPhone.trim() || clientForm.phone.trim(),
          address: clientForm.companyAddress.trim(),
          city: clientForm.companyCity.trim(),
          state: clientForm.companyState.trim(),
          zip: clientForm.companyZip.trim(),
        };

        console.log(
          "Creating new company with data:",
          JSON.stringify(companyData, null, 2),
        );

        const companyResponse = await fetch("/api/servemanager/companies", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(companyData),
        });

        console.log(
          "Company response status:",
          companyResponse.status,
          companyResponse.statusText,
        );

        if (!companyResponse.ok) {
          const errorDetails = `HTTP ${companyResponse.status} ${companyResponse.statusText}`;
          console.error(
            "Company creation failed:",
            JSON.stringify(
              {
                status: companyResponse.status,
                statusText: companyResponse.statusText,
                companyData,
              },
              null,
              2,
            ),
          );
          throw new Error(
            `Failed to create company in ServeManager: ${errorDetails}`,
          );
        }

        companyResult = await companyResponse.json();
        console.log("Company created successfully:", companyResult);
      }

      // Generate password if needed
      let generatedPassword = "";
      if (clientForm.setPassword) {
        generatedPassword = clientForm.password;
      } else {
        // Generate random password
        const charset =
          "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        generatedPassword = Array.from(
          { length: 12 },
          () => charset[Math.floor(Math.random() * charset.length)],
        ).join("");
      }

      // Step 4: Send credentials if requested
      if (clientForm.sendCredentials) {
        // TODO: Implement email sending functionality
        toast.success(
          `Client created successfully! Credentials would be sent to ${clientForm.email}`,
        );
        console.log("Generated credentials:", {
          email: clientForm.email,
          password: generatedPassword,
          loginUrl: window.location.origin + "/login",
        });
      } else {
        toast.success("Client created successfully!");
      }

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

      // Refresh clients list
      await refreshClients();
    } catch (error) {
      console.error("Client creation failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create client",
      );
    } finally {
      setIsCreating(false);
    }
  };

  // Filter clients based on search
  const filteredClients = useMemo(() => {
    return clients.filter(
      (client) =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [clients, searchTerm]);

  // Helper functions for client calculations
  const getClientJobs = useCallback(
    (clientId: string) => {
      // Try multiple matching strategies since client IDs might be stored differently
      return jobs.filter((job) => {
        // Direct ID match
        if (job.client.id === clientId) return true;
        // String comparison in case of type differences
        if (job.client.id?.toString() === clientId?.toString()) return true;
        // Check if the client ID from ServeManager matches
        if (job.client.id?.toString() === clientId?.toString()) return true;
        return false;
      });
    },
    [jobs],
  );

  const getClientRevenue = useCallback(
    (clientId: string) => {
      const clientJobs = getClientJobs(clientId);

      // Calculate revenue from job amounts (this is from job list)
      const jobRevenue = clientJobs.reduce(
        (sum, job) => sum + (job.amount || 0),
        0,
      );

      // Also check invoices for this client's jobs if available
      // Note: In a real implementation, we'd need to correlate invoices with jobs

      return jobRevenue;
    },
    [getClientJobs],
  );

  // Calculate stats from real data
  const stats = useMemo(() => {
    const total = clients.length;

    // Calculate active clients - those with recent or ongoing jobs
    const active = clients.filter((client) => {
      const clientJobs = getClientJobs(client.id);
      return clientJobs.some((job) =>
        ["pending", "in_progress", "assigned"].includes(job.status),
      );
    }).length;

    const totalJobs = jobs.length;
    const totalRevenue = jobs.reduce((sum, job) => sum + (job.amount || 0), 0);

    // Debug logging to understand the data structure
    console.log("Client Stats Debug:", {
      totalClients: total,
      activeClients: active,
      totalJobs,
      totalRevenue,
      sampleClient: clients[0]
        ? {
            id: clients[0].id,
            name: clients[0].name,
            status: clients[0].status,
          }
        : "No clients",
      sampleJob: jobs[0]
        ? {
            id: jobs[0].id,
            clientId: jobs[0].client?.id,
            clientName: jobs[0].client?.name,
            amount: jobs[0].amount,
          }
        : "No jobs",
    });

    return { total, active, totalJobs, totalRevenue };
  }, [clients, jobs, getClientJobs]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800";
      case "inactive":
        return "bg-gray-100 text-gray-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "suspended":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handleRefresh = async () => {
    const toastId = toast.loading("Refreshing clients...");
    try {
      await refreshClients();
      toast.dismiss(toastId);
      toast.success("Clients refreshed successfully");
    } catch (error) {
      toast.dismiss(toastId);
      toast.error("Failed to refresh clients");
    }
  };

  const formatStatus = (status: string) => {
    return status?.charAt(0).toUpperCase() + status?.slice(1) || "Unknown";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Client Management
          </h1>
          <p className="text-slate-600">
            Manage your client relationships and accounts
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={loadingClients}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loadingClients ? "animate-spin" : ""}`}
            />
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
                <DialogTitle>Add New Client</DialogTitle>
                <DialogDescription>
                  Create a new client account and company profile in
                  ServeManager
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">
                    Personal Information
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="client-first-name">First Name *</Label>
                      <Input
                        id="client-first-name"
                        value={clientForm.firstName}
                        onChange={(e) => {
                          setClientForm((prev) => ({
                            ...prev,
                            firstName: e.target.value,
                          }));
                          if (formErrors.firstName)
                            setFormErrors((prev) => ({
                              ...prev,
                              firstName: "",
                            }));
                        }}
                        className={formErrors.firstName ? "border-red-300" : ""}
                        placeholder="John"
                      />
                      {formErrors.firstName && (
                        <p className="text-xs text-red-600">
                          {formErrors.firstName}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="client-last-name">Last Name *</Label>
                      <Input
                        id="client-last-name"
                        value={clientForm.lastName}
                        onChange={(e) => {
                          setClientForm((prev) => ({
                            ...prev,
                            lastName: e.target.value,
                          }));
                          if (formErrors.lastName)
                            setFormErrors((prev) => ({
                              ...prev,
                              lastName: "",
                            }));
                        }}
                        className={formErrors.lastName ? "border-red-300" : ""}
                        placeholder="Smith"
                      />
                      {formErrors.lastName && (
                        <p className="text-xs text-red-600">
                          {formErrors.lastName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="client-email">Email Address *</Label>
                    <Input
                      id="client-email"
                      type="email"
                      value={clientForm.email}
                      onChange={(e) => {
                        setClientForm((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }));
                        if (formErrors.email)
                          setFormErrors((prev) => ({ ...prev, email: "" }));
                      }}
                      className={formErrors.email ? "border-red-300" : ""}
                      placeholder="john.smith@lawfirm.com"
                    />
                    {formErrors.email && (
                      <p className="text-xs text-red-600">{formErrors.email}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="client-phone">Phone Number *</Label>
                    <Input
                      id="client-phone"
                      type="tel"
                      value={clientForm.phone}
                      onChange={(e) => {
                        setClientForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }));
                        if (formErrors.phone)
                          setFormErrors((prev) => ({ ...prev, phone: "" }));
                      }}
                      className={formErrors.phone ? "border-red-300" : ""}
                      placeholder="(555) 123-4567"
                    />
                    {formErrors.phone && (
                      <p className="text-xs text-red-600">{formErrors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Company Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">
                    Company Information
                  </h4>

                  <div className="space-y-2">
                    <Label htmlFor="client-company-name">Company Name *</Label>
                    <Input
                      id="client-company-name"
                      value={clientForm.companyName}
                      onChange={(e) => {
                        setClientForm((prev) => ({
                          ...prev,
                          companyName: e.target.value,
                        }));
                        if (formErrors.companyName)
                          setFormErrors((prev) => ({
                            ...prev,
                            companyName: "",
                          }));
                      }}
                      className={formErrors.companyName ? "border-red-300" : ""}
                      placeholder="Smith & Associates Law Firm"
                    />
                    {formErrors.companyName && (
                      <p className="text-xs text-red-600">
                        {formErrors.companyName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="client-company-address">
                      Street Address *
                    </Label>
                    <Input
                      id="client-company-address"
                      value={clientForm.companyAddress}
                      onChange={(e) => {
                        setClientForm((prev) => ({
                          ...prev,
                          companyAddress: e.target.value,
                        }));
                        if (formErrors.companyAddress)
                          setFormErrors((prev) => ({
                            ...prev,
                            companyAddress: "",
                          }));
                      }}
                      className={
                        formErrors.companyAddress ? "border-red-300" : ""
                      }
                      placeholder="123 Main Street"
                    />
                    {formErrors.companyAddress && (
                      <p className="text-xs text-red-600">
                        {formErrors.companyAddress}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="client-company-city">City *</Label>
                      <Input
                        id="client-company-city"
                        value={clientForm.companyCity}
                        onChange={(e) => {
                          setClientForm((prev) => ({
                            ...prev,
                            companyCity: e.target.value,
                          }));
                          if (formErrors.companyCity)
                            setFormErrors((prev) => ({
                              ...prev,
                              companyCity: "",
                            }));
                        }}
                        className={
                          formErrors.companyCity ? "border-red-300" : ""
                        }
                        placeholder="Austin"
                      />
                      {formErrors.companyCity && (
                        <p className="text-xs text-red-600">
                          {formErrors.companyCity}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="client-company-state">State *</Label>
                      <Input
                        id="client-company-state"
                        value={clientForm.companyState}
                        onChange={(e) => {
                          setClientForm((prev) => ({
                            ...prev,
                            companyState: e.target.value,
                          }));
                          if (formErrors.companyState)
                            setFormErrors((prev) => ({
                              ...prev,
                              companyState: "",
                            }));
                        }}
                        className={
                          formErrors.companyState ? "border-red-300" : ""
                        }
                        placeholder="TX"
                        maxLength={2}
                      />
                      {formErrors.companyState && (
                        <p className="text-xs text-red-600">
                          {formErrors.companyState}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="client-company-zip">ZIP Code *</Label>
                      <Input
                        id="client-company-zip"
                        value={clientForm.companyZip}
                        onChange={(e) => {
                          setClientForm((prev) => ({
                            ...prev,
                            companyZip: e.target.value,
                          }));
                          if (formErrors.companyZip)
                            setFormErrors((prev) => ({
                              ...prev,
                              companyZip: "",
                            }));
                        }}
                        className={
                          formErrors.companyZip ? "border-red-300" : ""
                        }
                        placeholder="78701"
                        maxLength={10}
                      />
                      {formErrors.companyZip && (
                        <p className="text-xs text-red-600">
                          {formErrors.companyZip}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="client-company-phone">
                        Company Phone
                      </Label>
                      <Input
                        id="client-company-phone"
                        type="tel"
                        value={clientForm.companyPhone}
                        onChange={(e) =>
                          setClientForm((prev) => ({
                            ...prev,
                            companyPhone: e.target.value,
                          }))
                        }
                        placeholder="(555) 987-6543"
                      />
                      <p className="text-xs text-slate-500">
                        Leave blank to use personal phone
                      </p>
                    </div>
                  </div>
                </div>

                {/* Account Settings */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">
                    Account Settings
                  </h4>

                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="set-password"
                        checked={clientForm.setPassword}
                        onCheckedChange={(checked) =>
                          setClientForm((prev) => ({
                            ...prev,
                            setPassword: !!checked,
                            password: "",
                          }))
                        }
                      />
                      <div className="flex-1">
                        <Label htmlFor="set-password" className="font-medium">
                          Set password for user
                        </Label>
                        <p className="text-sm text-slate-600">
                          Check this to set a specific password, otherwise a
                          random password will be generated
                        </p>
                      </div>
                    </div>

                    {clientForm.setPassword && (
                      <div className="space-y-2 ml-6">
                        <Label htmlFor="client-password">Password *</Label>
                        <Input
                          id="client-password"
                          type="password"
                          value={clientForm.password}
                          onChange={(e) => {
                            setClientForm((prev) => ({
                              ...prev,
                              password: e.target.value,
                            }));
                            if (formErrors.password)
                              setFormErrors((prev) => ({
                                ...prev,
                                password: "",
                              }));
                          }}
                          className={
                            formErrors.password ? "border-red-300" : ""
                          }
                          placeholder="Minimum 8 characters"
                        />
                        {formErrors.password && (
                          <p className="text-xs text-red-600">
                            {formErrors.password}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id="send-credentials"
                        checked={clientForm.sendCredentials}
                        onCheckedChange={(checked) =>
                          setClientForm((prev) => ({
                            ...prev,
                            sendCredentials: !!checked,
                          }))
                        }
                      />
                      <div className="flex-1">
                        <Label
                          htmlFor="send-credentials"
                          className="font-medium"
                        >
                          Send login credentials to user
                        </Label>
                        <p className="text-sm text-slate-600">
                          Email the user their login credentials and access
                          instructions
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateClient} disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create Client"}
                </Button>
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
                <p className="text-2xl font-bold text-green-600">
                  {stats.active}
                </p>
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
                <p className="text-2xl font-bold">
                  ${stats.totalRevenue.toLocaleString()}
                </p>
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
          <h3 className="text-lg font-medium text-slate-900 mb-1">
            No clients found
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            {clients.length === 0
              ? "No clients have been loaded from ServeManager API yet."
              : "No clients match your current search."}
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
              <Card
                key={client.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-blue-100 text-blue-700">
                          {client.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg">{client.name}</CardTitle>
                        <p className="text-sm text-slate-600">
                          {client.contactName}
                        </p>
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
                          <span className="text-sm text-slate-600">
                            Active Jobs
                          </span>
                          <span className="font-semibold text-blue-600">
                            {
                              clientJobs.filter(
                                (job) =>
                                  !["completed", "served"].includes(job.status),
                              ).length
                            }
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">
                            Total Jobs
                          </span>
                          <span className="font-semibold">
                            {clientJobs.length}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">
                            Revenue
                          </span>
                          <span className="font-semibold text-green-600">
                            ${clientRevenue.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-600">
                            Avg Job
                          </span>
                          <span className="font-semibold">
                            $
                            {clientJobs.length > 0
                              ? Math.round(clientRevenue / clientJobs.length)
                              : 0}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Payment Methods */}
                    {client.paymentMethods &&
                      client.paymentMethods.length > 0 && (
                        <div className="pt-3 border-t">
                          <p className="text-sm font-medium text-slate-700 mb-2">
                            Payment Methods
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {client.paymentMethods.map((method, index) => (
                              <Badge
                                key={index}
                                variant="outline"
                                className="text-xs capitalize"
                              >
                                {method}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Activity */}
                    <div className="pt-3 border-t text-xs text-slate-500">
                      {client.createdAt && (
                        <p>
                          Client since:{" "}
                          {new Date(client.createdAt).toLocaleDateString()}
                        </p>
                      )}
                      {client.updatedAt && (
                        <p>
                          Last updated:{" "}
                          {new Date(client.updatedAt).toLocaleDateString()}
                        </p>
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
