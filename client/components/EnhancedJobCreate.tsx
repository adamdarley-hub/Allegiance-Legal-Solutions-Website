import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  User,
  FileText,
  MapPin,
  UserCog,
  Building,
  Calendar,
  AlertTriangle,
  Upload,
  Plus,
  X,
  ChevronRight,
  ChevronLeft,
  Save,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";

// Enhanced interfaces
interface Client {
  id: string;
  name: string;
  companyName?: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  type: "individual" | "organization";
  isActive: boolean;
}

interface Court {
  id: string;
  courtName: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  county: string;
  type: string;
  isActive: boolean;
}

interface Recipient {
  id: string;
  type: "individual" | "organization" | "entity";
  // Individual fields
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  // Organization fields
  organizationName?: string;
  organizationType?: string;
  registeredAgent?: string;
  // Common fields
  address: string;
  city: string;
  state: string;
  zipCode: string;
  relationship: string;
  servicePreference: "personal" | "substitute" | "posted" | "any";
  notes: string;
  isMinor: boolean;
  requiresSpecialHandling: boolean;
}

interface JobFormData {
  // Basic Info
  jobType: string;
  serviceType:
    | "process_service"
    | "court_filing"
    | "document_retrieval"
    | "skip_trace";
  priority: "standard" | "rush" | "urgent";
  deadline: string;

  // Client
  client: Client | null;
  clientJobNumber: string;
  clientContactMethod: "email" | "phone" | "portal";

  // Court & Case (conditional based on service type)
  court: Court | null;
  caseNumber: string;
  caseName: string;
  judge: string;
  hearingDate?: string;
  filingDeadline?: string;

  // Documents
  documents: File[];
  documentTypes: string[];
  requiresReturn: boolean;

  // Recipients (conditional visibility)
  recipients: Recipient[];
  requiresAffidavit: boolean;
  affidavitType?: string;

  // Service Details
  serverId: string;
  serviceInstructions: string;
  specialInstructions: string;
  locationRestrictions: string[];
  timeRestrictions: string;
  attemptLimits: number;

  // Advanced Options (role-based visibility)
  internalNotes: string;
  billingNotes: string;
  rushFee: number;
  estimatedCost: number;

  // Status and tracking
  status:
    | "draft"
    | "pending_review"
    | "approved"
    | "assigned"
    | "in_progress"
    | "completed";
  createdBy: string;
}

const EnhancedJobCreate: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [currentSection, setCurrentSection] = useState(0);
  const [formData, setFormData] = useState<JobFormData>({
    jobType: "",
    serviceType: "process_service",
    priority: "standard",
    deadline: "",
    client: null,
    clientJobNumber: "",
    clientContactMethod: "email",
    court: null,
    caseNumber: "",
    caseName: "",
    judge: "",
    documents: [],
    documentTypes: [],
    requiresReturn: false,
    recipients: [],
    requiresAffidavit: true,
    serverId: "",
    serviceInstructions: "",
    specialInstructions: "",
    locationRestrictions: [],
    timeRestrictions: "",
    attemptLimits: 3,
    internalNotes: "",
    billingNotes: "",
    rushFee: 0,
    estimatedCost: 0,
    status: "draft",
    createdBy: user?.id || "",
  });

  // Dynamic data
  const [clients, setClients] = useState<Client[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [jobTypes, setJobTypes] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Conditional sections based on service type and user role
  const sections = useMemo(() => {
    const baseSections = [
      {
        title: "Service Type",
        description: "Select the type of service required",
        icon: FileText,
        fields: ["serviceType", "jobType", "priority"],
        required: true,
      },
      {
        title: "Client Information",
        description: "Select or add client details",
        icon: User,
        fields: ["client", "clientJobNumber", "clientContactMethod"],
        required: true,
      },
    ];

    // Conditionally add Court section for process service and court filing
    if (["process_service", "court_filing"].includes(formData.serviceType)) {
      baseSections.push({
        title: "Court & Case Details",
        description: "Case information and court details",
        icon: Building,
        fields: ["court", "caseNumber", "caseName", "judge"],
        required: true,
      });
    }

    baseSections.push({
      title: "Documents",
      description: "Upload documents for service",
      icon: Upload,
      fields: ["documents", "documentTypes", "requiresReturn"],
      required: true,
    });

    // Recipients section for process service
    if (formData.serviceType === "process_service") {
      baseSections.push({
        title: "Recipients",
        description: "Add people or entities to be served",
        icon: MapPin,
        fields: ["recipients", "requiresAffidavit"],
        required: true,
      });
    }

    baseSections.push({
      title: "Service Instructions",
      description: "Special requirements and assignment",
      icon: UserCog,
      fields: ["serverId", "serviceInstructions", "specialInstructions"],
      required: false,
    });

    // Advanced options for admins and managers
    if (user?.role && ["admin", "manager"].includes(user.role)) {
      baseSections.push({
        title: "Advanced Options",
        description: "Internal notes and billing information",
        icon: AlertTriangle,
        fields: ["internalNotes", "billingNotes", "rushFee"],
        required: false,
      });
    }

    return baseSections;
  }, [formData.serviceType, user?.role]);

  // Load initial data
  useEffect(() => {
    loadClients();
    loadCourts();
    loadJobTypes();
  }, []);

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

  // Auto-populate court info when case number is entered
  useEffect(() => {
    if (formData.caseNumber && formData.court) {
      // In a real implementation, this would make an API call to get case details
      // For now, we'll just show the concept
      console.log(
        `Auto-populating court info for case: ${formData.caseNumber}`,
      );
    }
  }, [formData.caseNumber, formData.court]);

  const addRecipient = () => {
    const newRecipient: Recipient = {
      id: Date.now().toString(),
      type: "individual",
      firstName: "",
      lastName: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      relationship: "defendant",
      servicePreference: "personal",
      notes: "",
      isMinor: false,
      requiresSpecialHandling: false,
    };

    setFormData((prev) => ({
      ...prev,
      recipients: [...prev.recipients, newRecipient],
    }));
  };

  const updateRecipient = (id: string, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      recipients: prev.recipients.map((r) =>
        r.id === id ? { ...r, [field]: value } : r,
      ),
    }));
  };

  const removeRecipient = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      recipients: prev.recipients.filter((r) => r.id !== id),
    }));
  };

  const validateCurrentSection = () => {
    const section = sections[currentSection];
    // Implement validation logic based on section
    return true;
  };

  const handleNext = () => {
    if (validateCurrentSection() && currentSection < sections.length - 1) {
      setCurrentSection(currentSection + 1);
    }
  };

  const handlePrevious = () => {
    if (currentSection > 0) {
      setCurrentSection(currentSection - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Get workspaceId and include it in the form data
      const workspaceId = localStorage.getItem('workspaceId');
      const jobData = {
        ...formData,
        workspaceId
      };

      const response = await fetch(`/api/jobs?workspaceId=${workspaceId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jobData),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success("Job created successfully!");
        // Redirect to jobs list instead of job details
        navigate("/workspace/jobs");
      } else {
        throw new Error("Failed to create job");
      }
    } catch (error) {
      console.error("Error creating job:", error);
      toast.error("Failed to create job");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderServiceTypeSection = () => (
    <div className="space-y-6">
      <div>
        <Label htmlFor="serviceType">Service Type</Label>
        <Select
          value={formData.serviceType}
          onValueChange={(value) =>
            setFormData((prev) => ({ ...prev, serviceType: value as any }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select service type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="process_service">Process Service</SelectItem>
            <SelectItem value="court_filing">Court Filing</SelectItem>
            <SelectItem value="document_retrieval">
              Document Retrieval
            </SelectItem>
            <SelectItem value="skip_trace">Skip Trace</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="jobType">Job Type</Label>
        <Select
          value={formData.jobType}
          onValueChange={(value) =>
            setFormData((prev) => ({ ...prev, jobType: value }))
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
        <Label htmlFor="priority">Priority</Label>
        <Select
          value={formData.priority}
          onValueChange={(value) =>
            setFormData((prev) => ({ ...prev, priority: value as any }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="rush">Rush</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  const renderRecipientsSection = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Recipients to be Served</h3>
        <Button onClick={addRecipient} variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Recipient
        </Button>
      </div>

      {formData.recipients.map((recipient, index) => (
        <Card key={recipient.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Recipient {index + 1}</CardTitle>
              {formData.recipients.length > 1 && (
                <Button
                  onClick={() => removeRecipient(recipient.id)}
                  variant="ghost"
                  size="sm"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Recipient Type</Label>
              <Select
                value={recipient.type}
                onValueChange={(value) =>
                  updateRecipient(recipient.id, "type", value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="organization">Organization</SelectItem>
                  <SelectItem value="entity">Entity</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Conditional fields based on recipient type */}
            {recipient.type === "individual" ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>First Name</Label>
                  <Input
                    value={recipient.firstName || ""}
                    onChange={(e) =>
                      updateRecipient(recipient.id, "firstName", e.target.value)
                    }
                    placeholder="First name"
                  />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input
                    value={recipient.lastName || ""}
                    onChange={(e) =>
                      updateRecipient(recipient.id, "lastName", e.target.value)
                    }
                    placeholder="Last name"
                  />
                </div>
              </div>
            ) : (
              <div>
                <Label>Organization Name</Label>
                <Input
                  value={recipient.organizationName || ""}
                  onChange={(e) =>
                    updateRecipient(
                      recipient.id,
                      "organizationName",
                      e.target.value,
                    )
                  }
                  placeholder="Organization or entity name"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Relationship</Label>
                <Select
                  value={recipient.relationship}
                  onValueChange={(value) =>
                    updateRecipient(recipient.id, "relationship", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="defendant">Defendant</SelectItem>
                    <SelectItem value="plaintiff">Plaintiff</SelectItem>
                    <SelectItem value="witness">Witness</SelectItem>
                    <SelectItem value="registered_agent">
                      Registered Agent
                    </SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Service Preference</Label>
                <Select
                  value={recipient.servicePreference}
                  onValueChange={(value) =>
                    updateRecipient(recipient.id, "servicePreference", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="personal">Personal Service</SelectItem>
                    <SelectItem value="substitute">
                      Substitute Service
                    </SelectItem>
                    <SelectItem value="posted">Posted Service</SelectItem>
                    <SelectItem value="any">Any Method</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`minor-${recipient.id}`}
                  checked={recipient.isMinor}
                  onCheckedChange={(checked) =>
                    updateRecipient(recipient.id, "isMinor", checked)
                  }
                />
                <Label htmlFor={`minor-${recipient.id}`}>Is Minor</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`special-${recipient.id}`}
                  checked={recipient.requiresSpecialHandling}
                  onCheckedChange={(checked) =>
                    updateRecipient(
                      recipient.id,
                      "requiresSpecialHandling",
                      checked,
                    )
                  }
                />
                <Label htmlFor={`special-${recipient.id}`}>
                  Requires Special Handling
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex items-center space-x-2">
        <Switch
          id="requiresAffidavit"
          checked={formData.requiresAffidavit}
          onCheckedChange={(checked) =>
            setFormData((prev) => ({ ...prev, requiresAffidavit: checked }))
          }
        />
        <Label htmlFor="requiresAffidavit">Affidavit Required</Label>
      </div>
    </div>
  );

  const currentSectionData = sections[currentSection];

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Create New Job</h1>
        <p className="text-muted-foreground">
          Set up a new service job with enhanced workflow
        </p>
      </div>

      {/* Progress indicator */}
      <div className="mb-8">
        <div className="flex items-center space-x-2">
          {sections.map((section, index) => (
            <React.Fragment key={section.title}>
              <div
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${
                  index === currentSection
                    ? "bg-primary text-primary-foreground"
                    : index < currentSection
                      ? "bg-green-100 text-green-700"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                <section.icon className="h-4 w-4" />
                <span className="text-sm font-medium">{section.title}</span>
                {index < currentSection && <CheckCircle className="h-4 w-4" />}
              </div>
              {index < sections.length - 1 && (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Main form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <currentSectionData.icon className="h-5 w-5 mr-2" />
            {currentSectionData.title}
          </CardTitle>
          <CardDescription>{currentSectionData.description}</CardDescription>
        </CardHeader>
        <CardContent>
          {currentSection === 0 && renderServiceTypeSection()}
          {currentSection === 1 && (
            <div>Client selection section placeholder</div>
          )}
          {currentSection === 2 && formData.serviceType !== "skip_trace" && (
            <div>Court section placeholder</div>
          )}
          {currentSection === 3 && <div>Documents section placeholder</div>}
          {sections[currentSection]?.title === "Recipients" &&
            renderRecipientsSection()}
          {sections[currentSection]?.title === "Service Instructions" && (
            <div>Service instructions placeholder</div>
          )}
          {sections[currentSection]?.title === "Advanced Options" && (
            <div>Advanced options placeholder</div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <Button
          onClick={handlePrevious}
          disabled={currentSection === 0}
          variant="outline"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>

        <div className="flex items-center space-x-2">
          <Button
            onClick={() =>
              setFormData((prev) => ({ ...prev, status: "draft" }))
            }
            variant="outline"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>

          {currentSection === sections.length - 1 ? (
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Job"}
            </Button>
          ) : (
            <Button onClick={handleNext} disabled={!validateCurrentSection()}>
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnhancedJobCreate;
