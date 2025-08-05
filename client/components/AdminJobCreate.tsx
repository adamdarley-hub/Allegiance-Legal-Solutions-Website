import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Switch } from "./ui/switch";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { Alert, AlertDescription } from "./ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import JobStatusManager from "./JobStatusManager";
import { type JobStatus } from "./JobStatusManager";
import {
  User,
  Building,
  FileText,
  MapPin,
  Users,
  Upload,
  Calendar,
  DollarSign,
  Shield,
  AlertTriangle,
  Info,
  ChevronDown,
  Save,
  Send,
  RefreshCw,
  Edit,
  Clock,
  CheckCircle,
  Eye,
  Settings,
  Lightbulb,
  Plus,
  Building2,
  UserCog,
  Paperclip,
} from "lucide-react";
import { toast } from "sonner";
import SmartCourtInput from "./SmartCourtInput";
import { type CourtInfo } from "../services/courtService";
import RadarAddressAutocomplete from "./RadarAddressAutocomplete";

interface Recipient {
  name: string;
  alias?: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  gateCode?: string;
  phone?: string;
  businessName?: string;
  apartment?: string;
  description?: string;
  serviceNotes?: string;
  riskLevel: "standard" | "avoid" | "caution" | "high_security";
  serviceMethod:
    | "personal"
    | "substitute"
    | "posted"
    | "certified_mail"
    | "publication";
}

interface JobFormData {
  // Basic Information
  jobNumber: string;
  jobType: string;
  serviceType:
    | "process_service"
    | "court_filing"
    | "document_retrieval"
    | "skip_trace";
  priority: "standard" | "rush" | "urgent";
  deadline: string;
  status: JobStatus;

  // Client Information
  clientId: string;
  clientJobNumber: string;
  clientContactMethod: "email" | "phone" | "portal";

  // Court & Case Information
  court: CourtInfo | null;
  caseNumber: string;
  caseName: string;
  judge: string;
  hearingDate?: string;
  filingDeadline?: string;

  // Single Recipient
  recipient: Recipient;
  requiresAffidavit: boolean;
  affidavitType?: string;

  // Service Details
  serverId: string;
  serviceInstructions: string;
  specialInstructions: string;
  locationRestrictions: string[];
  timeRestrictions: string;
  attemptLimits: number;

  // Documents
  documents: File[];
  documentTypes: string[];
  requiresReturn: boolean;

  // Financial
  estimatedCost: number;
  rushFee: number;
  billingNotes: string;

  // Administrative
  internalNotes: string;
  assignedTo: string;
  reviewRequired: boolean;

  // Metadata
  createdBy: string;
  createdAt: string;
  lastModified: string;
  lastModifiedBy: string;
}

interface AdminJobCreateProps {
  initialData?: Partial<JobFormData>;
  mode?: "create" | "edit";
  jobId?: string;
}

interface RadarAddressData {
  streetNumber?: string;
  streetName?: string;
  city?: string;
  state?: string;
  county?: string;
  zipCode?: string;
  country?: string;
  formattedAddress: string;
  placeId?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

const AdminJobCreate: React.FC<AdminJobCreateProps> = ({
  initialData,
  mode = "create",
  jobId,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState<JobFormData>({
    jobNumber: "",
    jobType: "",
    serviceType: "process_service",
    priority: "standard",
    deadline: "",
    status: "draft",
    clientId: "",
    clientJobNumber: "",
    clientContactMethod: "email",
    court: null,
    caseNumber: "",
    caseName: "",
    judge: "",
    recipient: {
      name: "",
      alias: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      gateCode: "",
      phone: "",
      businessName: "",
      apartment: "",
      description: "",
      serviceNotes: "",
      riskLevel: "standard",
      serviceMethod: "personal",
    },
    requiresAffidavit: true,
    serverId: "",
    serviceInstructions: "",
    specialInstructions: "",
    locationRestrictions: [],
    timeRestrictions: "",
    attemptLimits: 3,
    documents: [],
    documentTypes: [],
    requiresReturn: false,
    estimatedCost: 0,
    rushFee: 0,
    billingNotes: "",
    internalNotes: "",
    assignedTo: "",
    reviewRequired: false,
    createdBy: user?.id || "",
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    lastModifiedBy: user?.id || "",
    ...initialData,
  });

  // UI State - Restore original collapsible sections
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    client: true,
    court: false,
    recipient: false,
    service: false,
    documents: false,
    financial: false,
    administrative: false,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);

  // Client modal state
  const [showClientModal, setShowClientModal] = useState(false);
  const [clientModalData, setClientModalData] = useState({
    firstName: "",
    lastName: "",
    companyName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
  });

  // Data for dropdowns
  const [clients, setClients] = useState<any[]>([]);
  const [courts, setCourts] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [jobTypes, setJobTypes] = useState<string[]>([]);

  useEffect(() => {
    loadFormData();
    if (mode === "create") {
      generateJobNumber();
    }
  }, []);

  useEffect(() => {
    if (autoSave && hasUnsavedChanges && mode === "edit") {
      const timer = setTimeout(handleAutoSave, 2000);
      return () => clearTimeout(timer);
    }
  }, [formData, autoSave, hasUnsavedChanges]);

  const loadFormData = async () => {
    try {
      await Promise.all([
        loadClients(),
        loadCourts(),
        loadServers(),
        loadJobTypes(),
      ]);
    } catch (error) {
      console.error("Failed to load form data:", error);
      toast.error("Failed to load form data");
    }
  };

  const loadClients = async () => {
    try {
      const response = await fetch("/api/clients");
      if (response.ok) {
        const data = await response.json();
        setClients(data.clients || []);
      }
    } catch (error) {
      console.error("Failed to load clients:", error);
    }
  };

  const loadCourts = async () => {
    try {
      const response = await fetch("/api/courts");
      if (response.ok) {
        const data = await response.json();
        setCourts(data.courts || []);
      }
    } catch (error) {
      console.error("Failed to load courts:", error);
    }
  };

  const loadServers = async () => {
    try {
      const response = await fetch("/api/servers");
      if (response.ok) {
        const data = await response.json();
        setServers(data.servers || []);
      }
    } catch (error) {
      console.error("Failed to load servers:", error);
    }
  };

  const loadJobTypes = async () => {
    try {
      const response = await fetch("/api/job-types");
      if (response.ok) {
        const data = await response.json();
        setJobTypes(data.jobTypes?.map((jt: any) => jt.name) || []);
      }
    } catch (error) {
      console.error("Failed to load job types:", error);
    }
  };

  const generateJobNumber = async () => {
    try {
      const { getNextJobNumber } = await import("../utils/jobNumbering");
      const jobNumber = await getNextJobNumber();
      setFormData((prev) => ({ ...prev, jobNumber }));
    } catch (error) {
      console.error("Failed to generate job number:", error);
      toast.error("Failed to generate job number");
    }
  };

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
      lastModified: new Date().toISOString(),
      lastModifiedBy: user?.id || "",
    }));
    setHasUnsavedChanges(true);
  };

  const updateRecipient = (field: keyof Recipient, value: any) => {
    setFormData((prev) => ({
      ...prev,
      recipient: {
        ...prev.recipient,
        [field]: value,
      },
      lastModified: new Date().toISOString(),
      lastModifiedBy: user?.id || "",
    }));
    setHasUnsavedChanges(true);
  };

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleAutoSave = async () => {
    if (mode === "edit" && jobId) {
      await handleSave(true);
    }
  };

  const handleSave = async (isAutoSave = false) => {
    if (mode === "create" && !validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      const endpoint =
        mode === "create" ? "/api/jobs/create" : `/api/jobs/${jobId}`;
      const method = mode === "create" ? "POST" : "PUT";

      // Format data for server compatibility
      const serverData = {
        ...formData,
        // Ensure recipient has a properly formatted address
        recipient: {
          ...formData.recipient,
          address:
            formData.recipient.address ||
            `${formData.recipient.city || ""}, ${formData.recipient.state || ""} ${formData.recipient.zipCode || ""}`
              .replace(/^,\s*/, "")
              .replace(/,\s*,/g, ",")
              .trim(),
        },
      };

      // Final validation - ensure we have required data
      console.log("Sending job data:", {
        ...serverData,
        recipient: {
          name: serverData.recipient.name,
          address: serverData.recipient.address,
        },
      });

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(serverData),
      });

      if (response.ok) {
        const data = await response.json();
        setHasUnsavedChanges(false);

        if (isAutoSave) {
          setShowSaveIndicator(true);
          setTimeout(() => setShowSaveIndicator(false), 2000);
        } else {
          toast.success(
            `Job ${mode === "create" ? "created" : "saved"} successfully`,
          );
          if (mode === "create") {
            navigate(`/workspace/jobs/${data.job.id}`);
          }
        }
      } else {
        // Get detailed error message from server
        let errorMessage = `Failed to ${mode} job`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.error("Server error details:", errorData);
        } catch (parseError) {
          console.error("Could not parse error response:", parseError);
          const text = await response.text();
          console.error("Raw error response:", text);
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error(`Failed to ${mode} job:`, error);
      if (!isAutoSave) {
        toast.error(`Failed to ${mode} job`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const validateForm = (): boolean => {
    const required = ["jobType", "clientId", "serviceType"];
    const missing = required.filter(
      (field) => !formData[field as keyof JobFormData],
    );

    if (missing.length > 0) {
      toast.error(`Please fill in required fields: ${missing.join(", ")}`);
      return false;
    }

    if (!formData.recipient.name) {
      toast.error("Recipient name is required");
      return false;
    }

    return true;
  };

  const handleStatusChange = async (
    newStatus: JobStatus,
    reason: string,
    notes?: string,
  ) => {
    try {
      if (mode === "edit" && jobId) {
        const response = await fetch(`/api/jobs/${jobId}/status`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus, reason, notes }),
        });

        if (response.ok) {
          updateFormData("status", newStatus);
          toast.success("Status updated successfully");
        } else {
          throw new Error("Failed to update status");
        }
      } else {
        updateFormData("status", newStatus);
      }
    } catch (error) {
      console.error("Failed to update status:", error);
      throw error;
    }
  };

  // Client modal functions
  const openClientModal = () => {
    setShowClientModal(true);
  };

  const createClientFromModal = async () => {
    try {
      const newClient = {
        id: `client_${Date.now()}`,
        workspaceId: localStorage.getItem("workspaceId"),
        name: clientModalData.companyName,
        contactName:
          `${clientModalData.firstName} ${clientModalData.lastName}`.trim(),
        firstName: clientModalData.firstName,
        lastName: clientModalData.lastName,
        email: clientModalData.email,
        phone: clientModalData.phone,
        address:
          `${clientModalData.address}, ${clientModalData.city}, ${clientModalData.state} ${clientModalData.zipCode}`
            .replace(/^,\s*/, "")
            .replace(/,\s*,/g, ",")
            .trim(),
        companyAddress: clientModalData.address,
        companyCity: clientModalData.city,
        companyState: clientModalData.state,
        companyZip: clientModalData.zipCode,
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const response = await fetch("/api/clients/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newClient),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setClients((prev) => [...prev, data.client]);
          setFormData((prev) => ({ ...prev, clientId: data.client.id }));
          setShowClientModal(false);
          setClientModalData({
            firstName: "",
            lastName: "",
            companyName: "",
            email: "",
            phone: "",
            address: "",
            city: "",
            state: "",
            zipCode: "",
          });
          toast.success("New client created successfully!");
        } else {
          throw new Error(data.error || "Failed to create client");
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create client");
      }
    } catch (error) {
      console.error("Failed to create client:", error);
      toast.error(
        `Failed to create client: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleClientAddressSelect = (addressData: RadarAddressData) => {
    setClientModalData((prev) => ({
      ...prev,
      address:
        `${addressData.streetNumber || ""} ${addressData.streetName || ""}`.trim() ||
        addressData.formattedAddress,
      city: addressData.city || "",
      state: addressData.state || "",
      zipCode: addressData.zipCode || "",
    }));
  };

  const handleRecipientAddressSelect = (addressData: RadarAddressData) => {
    updateRecipient(
      "address",
      `${addressData.streetNumber || ""} ${addressData.streetName || ""}`.trim() ||
        addressData.formattedAddress,
    );
    updateRecipient("city", addressData.city || "");
    updateRecipient("state", addressData.state || "");
    updateRecipient("zipCode", addressData.zipCode || "");
  };

  // Restore original SectionHeader component
  const SectionHeader: React.FC<{
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    isExpanded: boolean;
    onToggle: () => void;
    required?: boolean;
  }> = ({ title, icon: Icon, isExpanded, onToggle, required }) => (
    <CollapsibleTrigger onClick={onToggle} className="w-full">
      <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
        <div className="flex items-center space-x-3">
          <Icon className="h-5 w-5" />
          <span className="font-medium">{title}</span>
          {required && (
            <Badge variant="secondary" className="text-xs">
              Required
            </Badge>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
        />
      </div>
    </CollapsibleTrigger>
  );

  return (
    <div className="container mx-auto py-6 max-w-6xl">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-3 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">
                {mode === "create"
                  ? "Create New Job"
                  : `Edit Job #${formData.jobNumber}`}
              </h1>
              <p className="text-muted-foreground">
                {mode === "create"
                  ? "Complete job details with full administrative controls"
                  : `Last modified ${new Date(formData.lastModified).toLocaleString()}`}
              </p>
            </div>

            <div className="flex items-center space-x-2">
              {mode === "edit" && (
                <div className="flex items-center space-x-2">
                  <Switch
                    id="autosave"
                    checked={autoSave}
                    onCheckedChange={setAutoSave}
                  />
                  <Label htmlFor="autosave" className="text-sm">
                    Auto-save
                  </Label>
                  {showSaveIndicator && (
                    <Badge variant="secondary" className="text-xs">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Saved
                    </Badge>
                  )}
                </div>
              )}

              <Button variant="outline" onClick={() => handleSave()}>
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? "Saving..." : "Save"}
              </Button>

              {mode === "create" && (
                <Button onClick={() => handleSave()}>
                  <Send className="h-4 w-4 mr-2" />
                  Create Job
                </Button>
              )}
            </div>
          </div>

          {/* Auto-save indicator */}
          {hasUnsavedChanges && autoSave && mode === "edit" && (
            <Alert>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <AlertDescription>Auto-saving changes...</AlertDescription>
            </Alert>
          )}

          {/* Status Management for Edit Mode */}
          {mode === "edit" && (
            <JobStatusManager
              jobId={jobId!}
              currentStatus={formData.status}
              onStatusChange={handleStatusChange}
              userRole={user?.role || "admin"}
            />
          )}

          {/* Basic Information Section */}
          <Collapsible open={expandedSections.basic}>
            <SectionHeader
              title="Basic Information"
              icon={FileText}
              isExpanded={expandedSections.basic}
              onToggle={() => toggleSection("basic")}
              required
            />
            <CollapsibleContent>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="jobNumber">Job Number</Label>
                      <div className="flex space-x-2">
                        <Input
                          id="jobNumber"
                          value={formData.jobNumber}
                          onChange={(e) =>
                            updateFormData("jobNumber", e.target.value)
                          }
                          placeholder="Auto-generated"
                        />
                        {mode === "create" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={generateJobNumber}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="serviceType">Service Type *</Label>
                      <Select
                        value={formData.serviceType}
                        onValueChange={(value) =>
                          updateFormData("serviceType", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="process_service">
                            Process Service
                          </SelectItem>
                          <SelectItem value="court_filing">
                            Court Filing
                          </SelectItem>
                          <SelectItem value="document_retrieval">
                            Document Retrieval
                          </SelectItem>
                          <SelectItem value="skip_trace">Skip Trace</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="priority">Priority</Label>
                      <Select
                        value={formData.priority}
                        onValueChange={(value) =>
                          updateFormData("priority", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="standard">Standard</SelectItem>
                          <SelectItem value="rush">Rush</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="jobType">Job Type *</Label>
                      <Select
                        value={formData.jobType}
                        onValueChange={(value) =>
                          updateFormData("jobType", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select job type" />
                        </SelectTrigger>
                        <SelectContent>
                          {jobTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="deadline">Deadline</Label>
                      <Input
                        id="deadline"
                        type="date"
                        value={formData.deadline}
                        onChange={(e) =>
                          updateFormData("deadline", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          {/* Client Information Section */}
          <Collapsible open={expandedSections.client}>
            <SectionHeader
              title="Client Information"
              icon={User}
              isExpanded={expandedSections.client}
              onToggle={() => toggleSection("client")}
              required
            />
            <CollapsibleContent>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label htmlFor="clientId">Client *</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={openClientModal}
                        className="text-xs"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add New Client
                      </Button>
                    </div>
                    <Select
                      value={formData.clientId}
                      onValueChange={(value) =>
                        updateFormData("clientId", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.firstName} {client.lastName} -{" "}
                            {client.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="clientJobNumber">Client Job Number</Label>
                      <Input
                        id="clientJobNumber"
                        value={formData.clientJobNumber}
                        onChange={(e) =>
                          updateFormData("clientJobNumber", e.target.value)
                        }
                        placeholder="Client's reference number"
                      />
                    </div>

                    <div>
                      <Label htmlFor="clientContactMethod">
                        Preferred Contact Method
                      </Label>
                      <Select
                        value={formData.clientContactMethod}
                        onValueChange={(value) =>
                          updateFormData("clientContactMethod", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="phone">Phone</SelectItem>
                          <SelectItem value="portal">Client Portal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          {/* Court & Case Section */}
          {["process_service", "court_filing"].includes(
            formData.serviceType,
          ) && (
            <Collapsible open={expandedSections.court}>
              <SectionHeader
                title="Court & Case Information"
                icon={Building}
                isExpanded={expandedSections.court}
                onToggle={() => toggleSection("court")}
              />
              <CollapsibleContent>
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    <SmartCourtInput
                      value={formData.court}
                      onChange={(court) => updateFormData("court", court)}
                      caseNumber={formData.caseNumber}
                      onCaseNumberChange={(caseNumber) =>
                        updateFormData("caseNumber", caseNumber)
                      }
                      clientLocation={(() => {
                        const client = clients.find(
                          (c) => c.id === formData.clientId,
                        );
                        return client
                          ? {
                              city: client.city || client.businessCity,
                              state: client.state || client.businessState,
                            }
                          : undefined;
                      })()}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="caseName">Case Name</Label>
                        <Input
                          id="caseName"
                          value={formData.caseName}
                          onChange={(e) =>
                            updateFormData("caseName", e.target.value)
                          }
                          placeholder="Case title or name"
                        />
                      </div>

                      <div>
                        <Label htmlFor="judge">Judge</Label>
                        <Input
                          id="judge"
                          value={formData.judge}
                          onChange={(e) =>
                            updateFormData("judge", e.target.value)
                          }
                          placeholder="Presiding judge"
                        />
                      </div>
                    </div>

                    {formData.serviceType === "court_filing" && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="hearingDate">Hearing Date</Label>
                          <Input
                            id="hearingDate"
                            type="date"
                            value={formData.hearingDate || ""}
                            onChange={(e) =>
                              updateFormData("hearingDate", e.target.value)
                            }
                          />
                        </div>

                        <div>
                          <Label htmlFor="filingDeadline">
                            Filing Deadline
                          </Label>
                          <Input
                            id="filingDeadline"
                            type="date"
                            value={formData.filingDeadline || ""}
                            onChange={(e) =>
                              updateFormData("filingDeadline", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </CollapsibleContent>
            </Collapsible>
          )}

          {/* Recipient Section */}
          <Collapsible open={expandedSections.recipient}>
            <SectionHeader
              title="Recipient Information"
              icon={Users}
              isExpanded={expandedSections.recipient}
              onToggle={() => toggleSection("recipient")}
            />
            <CollapsibleContent>
              <Card>
                <CardHeader>
                  <CardDescription>
                    Person or entity to be served
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recipientName">Full Name *</Label>
                      <Input
                        id="recipientName"
                        value={formData.recipient.name}
                        onChange={(e) =>
                          updateRecipient("name", e.target.value)
                        }
                        placeholder="Individual or business name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="recipientAlias">Alias (if any)</Label>
                      <Input
                        id="recipientAlias"
                        value={formData.recipient.alias || ""}
                        onChange={(e) =>
                          updateRecipient("alias", e.target.value)
                        }
                        placeholder="Also known as"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Address *</Label>
                    <RadarAddressAutocomplete
                      placeholder="Start typing street address..."
                      onAddressSelect={handleRecipientAddressSelect}
                      defaultValue={formData.recipient.address || ""}
                      required
                      allowManualEntry={true}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="recipientCity">City *</Label>
                      <Input
                        id="recipientCity"
                        value={formData.recipient.city}
                        onChange={(e) =>
                          updateRecipient("city", e.target.value)
                        }
                        placeholder="City"
                      />
                    </div>

                    <div>
                      <Label htmlFor="recipientState">State *</Label>
                      <Input
                        id="recipientState"
                        value={formData.recipient.state}
                        onChange={(e) =>
                          updateRecipient("state", e.target.value)
                        }
                        placeholder="State"
                      />
                    </div>

                    <div>
                      <Label htmlFor="recipientZip">ZIP Code</Label>
                      <Input
                        id="recipientZip"
                        value={formData.recipient.zipCode}
                        onChange={(e) =>
                          updateRecipient("zipCode", e.target.value)
                        }
                        placeholder="ZIP"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recipientPhone">Phone Number</Label>
                      <Input
                        id="recipientPhone"
                        value={formData.recipient.phone || ""}
                        onChange={(e) =>
                          updateRecipient("phone", e.target.value)
                        }
                        placeholder="(555) 123-4567"
                      />
                    </div>

                    <div>
                      <Label htmlFor="recipientBusiness">
                        Business Name (optional)
                      </Label>
                      <Input
                        id="recipientBusiness"
                        value={formData.recipient.businessName || ""}
                        onChange={(e) =>
                          updateRecipient("businessName", e.target.value)
                        }
                        placeholder="If serving at business"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="recipientApartment">
                        Apartment / Suite (optional)
                      </Label>
                      <Input
                        id="recipientApartment"
                        value={formData.recipient.apartment || ""}
                        onChange={(e) =>
                          updateRecipient("apartment", e.target.value)
                        }
                        placeholder="Apt, Suite, Unit"
                      />
                    </div>

                    <div>
                      <Label htmlFor="recipientGateCode">
                        Gate Code or Access Notes
                      </Label>
                      <Input
                        id="recipientGateCode"
                        value={formData.recipient.gateCode || ""}
                        onChange={(e) =>
                          updateRecipient("gateCode", e.target.value)
                        }
                        placeholder="Gate codes, door instructions"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="recipientDescription">
                      Description or Identifiers
                    </Label>
                    <Textarea
                      id="recipientDescription"
                      value={formData.recipient.description || ""}
                      onChange={(e) =>
                        updateRecipient("description", e.target.value)
                      }
                      placeholder="Physical description, vehicle, or other identifying information"
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="riskLevel">Risk Level</Label>
                      <Select
                        value={formData.recipient.riskLevel}
                        onValueChange={(value) =>
                          updateRecipient("riskLevel", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="standard">Standard</SelectItem>
                          <SelectItem value="caution">Caution</SelectItem>
                          <SelectItem value="avoid">Avoid</SelectItem>
                          <SelectItem value="high_security">
                            High Security
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="serviceMethod">
                        Service Method Requested
                      </Label>
                      <Select
                        value={formData.recipient.serviceMethod}
                        onValueChange={(value) =>
                          updateRecipient("serviceMethod", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="personal">
                            Personal Service
                          </SelectItem>
                          <SelectItem value="substitute">
                            Substitute Service
                          </SelectItem>
                          <SelectItem value="posted">Posted Service</SelectItem>
                          <SelectItem value="certified_mail">
                            Certified Mail
                          </SelectItem>
                          <SelectItem value="publication">
                            Publication
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="serviceNotes">Service Notes</Label>
                    <Textarea
                      id="serviceNotes"
                      value={formData.recipient.serviceNotes || ""}
                      onChange={(e) =>
                        updateRecipient("serviceNotes", e.target.value)
                      }
                      placeholder="Special instructions, best times to serve, location-specific notes"
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          {/* Service Details Section */}
          <Collapsible open={expandedSections.service}>
            <SectionHeader
              title="Service Details"
              icon={UserCog}
              isExpanded={expandedSections.service}
              onToggle={() => toggleSection("service")}
            />
            <CollapsibleContent>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="serverId">Assigned Server</Label>
                      <Select
                        value={formData.serverId}
                        onValueChange={(value) =>
                          updateFormData("serverId", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select server" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">
                            Auto-Assign Best Available
                          </SelectItem>
                          {servers.map((server) => (
                            <SelectItem key={server.id} value={server.id}>
                              {server.firstName} {server.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="attemptLimits">Attempt Limits</Label>
                      <Select
                        value={formData.attemptLimits.toString()}
                        onValueChange={(value) =>
                          updateFormData("attemptLimits", parseInt(value))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 Attempt</SelectItem>
                          <SelectItem value="2">2 Attempts</SelectItem>
                          <SelectItem value="3">3 Attempts</SelectItem>
                          <SelectItem value="5">5 Attempts</SelectItem>
                          <SelectItem value="10">10 Attempts</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="serviceInstructions">
                      Service Instructions
                    </Label>
                    <Textarea
                      id="serviceInstructions"
                      value={formData.serviceInstructions}
                      onChange={(e) =>
                        updateFormData("serviceInstructions", e.target.value)
                      }
                      placeholder="Specific instructions for the process server"
                      rows={3}
                    />
                  </div>

                  <div>
                    <Label htmlFor="specialInstructions">
                      Special Instructions
                    </Label>
                    <Textarea
                      id="specialInstructions"
                      value={formData.specialInstructions}
                      onChange={(e) =>
                        updateFormData("specialInstructions", e.target.value)
                      }
                      placeholder="Any special handling requirements"
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label htmlFor="timeRestrictions">Time Restrictions</Label>
                    <Input
                      id="timeRestrictions"
                      value={formData.timeRestrictions}
                      onChange={(e) =>
                        updateFormData("timeRestrictions", e.target.value)
                      }
                      placeholder="e.g., Business hours only, no weekends"
                    />
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          {/* Documents & Uploads Section */}
          <Collapsible open={expandedSections.documents}>
            <SectionHeader
              title="Documents & Uploads"
              icon={Paperclip}
              isExpanded={expandedSections.documents}
              onToggle={() => toggleSection("documents")}
            />
            <CollapsibleContent>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="requiresAffidavit"
                      checked={formData.requiresAffidavit}
                      onCheckedChange={(checked) =>
                        updateFormData("requiresAffidavit", !!checked)
                      }
                    />
                    <Label htmlFor="requiresAffidavit">
                      Requires Affidavit of Service
                    </Label>
                  </div>

                  {formData.requiresAffidavit && (
                    <div>
                      <Label htmlFor="affidavitType">Affidavit Type</Label>
                      <Select
                        value={formData.affidavitType || ""}
                        onValueChange={(value) =>
                          updateFormData("affidavitType", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select affidavit type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="standard">
                            Standard Affidavit
                          </SelectItem>
                          <SelectItem value="certified">
                            Certified Affidavit
                          </SelectItem>
                          <SelectItem value="notarized">
                            Notarized Affidavit
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="requiresReturn"
                      checked={formData.requiresReturn}
                      onCheckedChange={(checked) =>
                        updateFormData("requiresReturn", !!checked)
                      }
                    />
                    <Label htmlFor="requiresReturn">
                      Return Documents Required
                    </Label>
                  </div>

                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">
                      Drag and drop files here, or click to browse
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      PDF, DOC, DOCX, JPG, PNG up to 10MB each
                    </p>
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          {/* Financial Information Section */}
          <Collapsible open={expandedSections.financial}>
            <SectionHeader
              title="Financial Information"
              icon={DollarSign}
              isExpanded={expandedSections.financial}
              onToggle={() => toggleSection("financial")}
            />
            <CollapsibleContent>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="estimatedCost">Estimated Cost</Label>
                      <Input
                        id="estimatedCost"
                        type="number"
                        step="0.01"
                        value={formData.estimatedCost}
                        onChange={(e) =>
                          updateFormData(
                            "estimatedCost",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div>
                      <Label htmlFor="rushFee">Rush Fee</Label>
                      <Input
                        id="rushFee"
                        type="number"
                        step="0.01"
                        value={formData.rushFee}
                        onChange={(e) =>
                          updateFormData(
                            "rushFee",
                            parseFloat(e.target.value) || 0,
                          )
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div className="flex items-end">
                      <div className="text-lg font-semibold">
                        Total: $
                        {(formData.estimatedCost + formData.rushFee).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="billingNotes">Billing Notes</Label>
                    <Textarea
                      id="billingNotes"
                      value={formData.billingNotes}
                      onChange={(e) =>
                        updateFormData("billingNotes", e.target.value)
                      }
                      placeholder="Special billing instructions or notes"
                      rows={2}
                    />
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          {/* Administrative Section */}
          <Collapsible open={expandedSections.administrative}>
            <SectionHeader
              title="Administrative"
              icon={Shield}
              isExpanded={expandedSections.administrative}
              onToggle={() => toggleSection("administrative")}
            />
            <CollapsibleContent>
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="assignedTo">Assigned To</Label>
                      <Select
                        value={formData.assignedTo}
                        onValueChange={(value) =>
                          updateFormData("assignedTo", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select assignee" />
                        </SelectTrigger>
                        <SelectContent>
                          {servers.map((server) => (
                            <SelectItem key={server.id} value={server.id}>
                              {server.firstName} {server.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center space-x-2 mt-8">
                      <Checkbox
                        id="reviewRequired"
                        checked={formData.reviewRequired}
                        onCheckedChange={(checked) =>
                          updateFormData("reviewRequired", !!checked)
                        }
                      />
                      <Label htmlFor="reviewRequired">Requires Review</Label>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="internalNotes">Internal Notes</Label>
                    <Textarea
                      id="internalNotes"
                      value={formData.internalNotes}
                      onChange={(e) =>
                        updateFormData("internalNotes", e.target.value)
                      }
                      placeholder="Internal notes (not visible to client)"
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-6">
          {/* Workflow Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Lightbulb className="h-4 w-4 mr-2" />
                Workflow Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-3">
              <div className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium">Start with client selection</p>
                  <p className="text-muted-foreground">
                    Choose client first to auto-populate contact preferences
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <Info className="h-4 w-4 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-medium">Upload documents early</p>
                  <p className="text-muted-foreground">
                    Documents help auto-extract case details
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium">Review special handling</p>
                  <p className="text-muted-foreground">
                    Check recipients for special requirements
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Job Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Info className="h-4 w-4 mr-2" />
                Job Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-3">
              <div>
                <p className="font-medium">Client</p>
                <p className="text-muted-foreground">
                  {formData.clientId
                    ? clients.find((c) => c.id === formData.clientId)?.name ||
                      "Selected"
                    : "Not selected"}
                </p>
              </div>

              <div>
                <p className="font-medium">Service Type</p>
                <p className="text-muted-foreground">
                  {formData.serviceType
                    .replace("_", " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                </p>
              </div>

              <div>
                <p className="font-medium">Recipient</p>
                <p className="text-muted-foreground">
                  {formData.recipient.name || "Not specified"}
                </p>
              </div>

              <div>
                <p className="font-medium">Service Address</p>
                <p className="text-muted-foreground">
                  {formData.recipient.address
                    ? `${formData.recipient.address}, ${formData.recipient.city}, ${formData.recipient.state}`
                    : "Not specified"}
                </p>
              </div>

              <div>
                <p className="font-medium">Status</p>
                <Badge
                  variant={
                    formData.status === "draft" ? "secondary" : "default"
                  }
                >
                  {formData.status
                    .replace("_", " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                </Badge>
              </div>

              {formData.estimatedCost > 0 && (
                <div>
                  <p className="font-medium">Estimated Cost</p>
                  <p className="text-muted-foreground">
                    ${(formData.estimatedCost + formData.rushFee).toFixed(2)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Audit Information */}
          {mode === "edit" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center">
                  <Clock className="h-4 w-4 mr-2" />
                  Audit Trail
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <div>
                  <p className="font-medium">Created</p>
                  <p className="text-muted-foreground">
                    {new Date(formData.createdAt).toLocaleString()}
                  </p>
                  <p className="text-muted-foreground">
                    by {formData.createdBy}
                  </p>
                </div>

                <div>
                  <p className="font-medium">Last Modified</p>
                  <p className="text-muted-foreground">
                    {new Date(formData.lastModified).toLocaleString()}
                  </p>
                  <p className="text-muted-foreground">
                    by {formData.lastModifiedBy}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Settings className="h-4 w-4 mr-2" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview Job
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <Edit className="h-4 w-4 mr-2" />
                Duplicate Job
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <FileText className="h-4 w-4 mr-2" />
                Generate Quote
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Client Creation Modal */}
      <Dialog
        open={showClientModal}
        onOpenChange={(open) => {
          setShowClientModal(open);
          if (!open) {
            setClientModalData({
              firstName: "",
              lastName: "",
              companyName: "",
              email: "",
              phone: "",
              address: "",
              city: "",
              state: "",
              zipCode: "",
            });
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Client</DialogTitle>
            <DialogDescription>
              Add a new attorney client to your workspace
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="clientFirstName">First Name *</Label>
              <Input
                id="clientFirstName"
                value={clientModalData.firstName}
                onChange={(e) =>
                  setClientModalData((prev) => ({
                    ...prev,
                    firstName: e.target.value,
                  }))
                }
                placeholder="Attorney first name"
              />
            </div>
            <div>
              <Label htmlFor="clientLastName">Last Name *</Label>
              <Input
                id="clientLastName"
                value={clientModalData.lastName}
                onChange={(e) =>
                  setClientModalData((prev) => ({
                    ...prev,
                    lastName: e.target.value,
                  }))
                }
                placeholder="Attorney last name"
              />
            </div>
            <div className="col-span-2">
              <Label htmlFor="clientCompanyName">Law Firm/Company Name *</Label>
              <Input
                id="clientCompanyName"
                value={clientModalData.companyName}
                onChange={(e) =>
                  setClientModalData((prev) => ({
                    ...prev,
                    companyName: e.target.value,
                  }))
                }
                placeholder="Law firm or company name"
              />
            </div>
            <div>
              <Label htmlFor="clientEmail">Email *</Label>
              <Input
                id="clientEmail"
                type="email"
                value={clientModalData.email}
                onChange={(e) =>
                  setClientModalData((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                placeholder="attorney@lawfirm.com"
              />
            </div>
            <div>
              <Label htmlFor="clientPhone">Phone</Label>
              <Input
                id="clientPhone"
                value={clientModalData.phone}
                onChange={(e) =>
                  setClientModalData((prev) => ({
                    ...prev,
                    phone: e.target.value,
                  }))
                }
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="col-span-2">
              <RadarAddressAutocomplete
                label="Office Address"
                placeholder="Start typing office address..."
                onAddressSelect={handleClientAddressSelect}
                required
                allowManualEntry={true}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowClientModal(false);
                setClientModalData({
                  firstName: "",
                  lastName: "",
                  companyName: "",
                  email: "",
                  phone: "",
                  address: "",
                  city: "",
                  state: "",
                  zipCode: "",
                });
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={createClientFromModal}
              disabled={
                !clientModalData.firstName ||
                !clientModalData.lastName ||
                !clientModalData.companyName ||
                !clientModalData.email
              }
            >
              Create Client
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminJobCreate;
