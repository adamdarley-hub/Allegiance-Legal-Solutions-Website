import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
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
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Alert, AlertDescription } from "./ui/alert";
import JobStatusManager, {
  useFieldPermissions,
  type JobStatus,
} from "./JobStatusManager";
import {
  Lock,
  Unlock,
  Save,
  RotateCcw,
  Edit3,
  Eye,
  AlertTriangle,
  FileText,
  User,
  Building,
  MapPin,
  Calendar,
  DollarSign,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";

interface JobData {
  id: string;
  jobNumber: string;
  status: JobStatus;
  serviceType: string;
  jobType: string;
  priority: "standard" | "rush" | "urgent";
  deadline: string;

  // Client info
  client: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  clientJobNumber: string;

  // Court & Case
  court?: {
    id: string;
    courtName: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  caseNumber: string;
  caseName: string;
  judge: string;

  // Recipients
  recipients: Array<{
    id: string;
    name: string;
    type: "individual" | "organization";
    address: string;
    city: string;
    state: string;
    zipCode: string;
    relationship: string;
    servicePreference: string;
    notes: string;
  }>;

  // Service details
  serverId?: string;
  serverName?: string;
  serviceInstructions: string;
  specialInstructions: string;
  attemptLimits: number;

  // Documents
  documents: Array<{
    id: string;
    name: string;
    type: string;
    uploadedAt: string;
  }>;

  // Financial
  estimatedCost: number;
  actualCost?: number;
  rushFee: number;

  // Notes and comments
  internalNotes: string;
  clientNotes: string;

  // Audit info
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

interface EnhancedJobEditProps {
  jobId: string;
  initialData: JobData;
  onSave: (data: Partial<JobData>) => Promise<void>;
  onCancel: () => void;
}

const EnhancedJobEdit: React.FC<EnhancedJobEditProps> = ({
  jobId,
  initialData,
  onSave,
  onCancel,
}) => {
  const { user } = useAuth();
  const [jobData, setJobData] = useState<JobData>(initialData);
  const [originalData] = useState<JobData>(initialData);
  const [activeTab, setActiveTab] = useState("basic");
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const userRole = user?.role || "client";
  const { isFieldLocked, canEditJob } = useFieldPermissions(
    jobData.status,
    userRole,
  );

  // Track changes
  useEffect(() => {
    const hasDataChanged =
      JSON.stringify(jobData) !== JSON.stringify(originalData);
    setHasChanges(hasDataChanged);
  }, [jobData, originalData]);

  const updateJobData = (field: string, value: any) => {
    if (isFieldLocked(field)) {
      toast.error(`Field "${field}" is locked and cannot be edited`);
      return;
    }

    setJobData((prev) => ({
      ...prev,
      [field]: value,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || "",
    }));
  };

  const updateNestedJobData = (section: string, field: string, value: any) => {
    if (isFieldLocked(section)) {
      toast.error(`Section "${section}" is locked and cannot be edited`);
      return;
    }

    setJobData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section as keyof JobData],
        [field]: value,
      },
      updatedAt: new Date().toISOString(),
      updatedBy: user?.id || "",
    }));
  };

  const handleSave = async () => {
    if (!canEditJob()) {
      toast.error("You do not have permission to edit this job");
      return;
    }

    setIsSaving(true);
    try {
      await onSave(jobData);
      toast.success("Job saved successfully");
    } catch (error) {
      console.error("Failed to save job:", error);
      toast.error("Failed to save job");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (
    newStatus: JobStatus,
    reason: string,
    notes?: string,
  ) => {
    try {
      // API call to update status
      const response = await fetch(`/api/jobs/${jobId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, reason, notes }),
      });

      if (response.ok) {
        setJobData((prev) => ({ ...prev, status: newStatus }));
      } else {
        throw new Error("Failed to update status");
      }
    } catch (error) {
      console.error("Failed to update status:", error);
      throw error;
    }
  };

  const FieldWrapper: React.FC<{
    fieldName: string;
    children: React.ReactNode;
    label?: string;
    showLockIcon?: boolean;
  }> = ({ fieldName, children, label, showLockIcon = true }) => {
    const locked = isFieldLocked(fieldName);

    return (
      <div className="relative">
        {label && (
          <Label className="flex items-center space-x-2 mb-2">
            <span>{label}</span>
            {showLockIcon && locked && (
              <Lock className="h-3 w-3 text-muted-foreground" />
            )}
          </Label>
        )}
        <div className={locked ? "pointer-events-none opacity-50" : ""}>
          {children}
        </div>
        {locked && (
          <div className="absolute inset-0 bg-muted/10 rounded flex items-center justify-center">
            <Lock className="h-4 w-4 text-muted-foreground" />
          </div>
        )}
      </div>
    );
  };

  const renderBasicInfo = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <FieldWrapper fieldName="jobType" label="Job Type">
          <Select
            value={jobData.jobType}
            onValueChange={(value) => updateJobData("jobType", value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="summons">Summons</SelectItem>
              <SelectItem value="subpoena">Subpoena</SelectItem>
              <SelectItem value="notice">Notice</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </FieldWrapper>

        <FieldWrapper fieldName="priority" label="Priority">
          <Select
            value={jobData.priority}
            onValueChange={(value) => updateJobData("priority", value)}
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
        </FieldWrapper>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FieldWrapper fieldName="deadline" label="Deadline">
          <Input
            type="date"
            value={jobData.deadline}
            onChange={(e) => updateJobData("deadline", e.target.value)}
          />
        </FieldWrapper>

        <FieldWrapper fieldName="clientJobNumber" label="Client Job Number">
          <Input
            value={jobData.clientJobNumber}
            onChange={(e) => updateJobData("clientJobNumber", e.target.value)}
            placeholder="Client's reference number"
          />
        </FieldWrapper>
      </div>

      <FieldWrapper
        fieldName="serviceInstructions"
        label="Service Instructions"
      >
        <Textarea
          value={jobData.serviceInstructions}
          onChange={(e) => updateJobData("serviceInstructions", e.target.value)}
          placeholder="Special instructions for service"
          rows={3}
        />
      </FieldWrapper>
    </div>
  );

  const renderClientInfo = () => (
    <div className="space-y-4">
      <Alert>
        <User className="h-4 w-4" />
        <AlertDescription>
          Client information is locked after job creation. Contact an
          administrator to make changes.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Client Name</Label>
          <Input value={jobData.client.name} disabled />
        </div>
        <div>
          <Label>Email</Label>
          <Input value={jobData.client.email} disabled />
        </div>
        <div>
          <Label>Phone</Label>
          <Input value={jobData.client.phone} disabled />
        </div>
      </div>
    </div>
  );

  const renderCourtInfo = () => (
    <div className="space-y-4">
      {jobData.court ? (
        <div className="space-y-4">
          <FieldWrapper fieldName="court" label="Court">
            <Input value={jobData.court.courtName} disabled />
          </FieldWrapper>

          <div className="grid grid-cols-2 gap-4">
            <FieldWrapper fieldName="caseNumber" label="Case Number">
              <Input
                value={jobData.caseNumber}
                onChange={(e) => updateJobData("caseNumber", e.target.value)}
                placeholder="Case number"
              />
            </FieldWrapper>

            <FieldWrapper fieldName="caseName" label="Case Name">
              <Input
                value={jobData.caseName}
                onChange={(e) => updateJobData("caseName", e.target.value)}
                placeholder="Case name"
              />
            </FieldWrapper>
          </div>

          <FieldWrapper fieldName="judge" label="Judge">
            <Input
              value={jobData.judge}
              onChange={(e) => updateJobData("judge", e.target.value)}
              placeholder="Presiding judge"
            />
          </FieldWrapper>
        </div>
      ) : (
        <Alert>
          <Building className="h-4 w-4" />
          <AlertDescription>
            No court information available for this job type.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );

  const renderRecipients = () => (
    <div className="space-y-4">
      {jobData.recipients.map((recipient, index) => (
        <Card key={recipient.id}>
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              <span>
                Recipient {index + 1}: {recipient.name}
              </span>
              <Badge variant="outline">{recipient.relationship}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <FieldWrapper fieldName="recipients" label="Name">
              <Input
                value={recipient.name}
                onChange={(e) => {
                  const updatedRecipients = [...jobData.recipients];
                  updatedRecipients[index] = {
                    ...recipient,
                    name: e.target.value,
                  };
                  updateJobData("recipients", updatedRecipients);
                }}
                placeholder="Recipient name"
              />
            </FieldWrapper>

            <div className="text-sm text-muted-foreground">
              <div>{recipient.address}</div>
              <div>
                {recipient.city}, {recipient.state} {recipient.zipCode}
              </div>
            </div>

            <FieldWrapper fieldName="recipients" label="Service Preference">
              <Select
                value={recipient.servicePreference}
                onValueChange={(value) => {
                  const updatedRecipients = [...jobData.recipients];
                  updatedRecipients[index] = {
                    ...recipient,
                    servicePreference: value,
                  };
                  updateJobData("recipients", updatedRecipients);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">Personal Service</SelectItem>
                  <SelectItem value="substitute">Substitute Service</SelectItem>
                  <SelectItem value="posted">Posted Service</SelectItem>
                  <SelectItem value="any">Any Method</SelectItem>
                </SelectContent>
              </Select>
            </FieldWrapper>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const renderFinancial = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <FieldWrapper fieldName="estimatedCost" label="Estimated Cost">
          <Input
            type="number"
            step="0.01"
            value={jobData.estimatedCost}
            onChange={(e) =>
              updateJobData("estimatedCost", parseFloat(e.target.value) || 0)
            }
          />
        </FieldWrapper>

        <FieldWrapper fieldName="rushFee" label="Rush Fee">
          <Input
            type="number"
            step="0.01"
            value={jobData.rushFee}
            onChange={(e) =>
              updateJobData("rushFee", parseFloat(e.target.value) || 0)
            }
          />
        </FieldWrapper>

        <div>
          <Label>Actual Cost</Label>
          <Input
            type="number"
            step="0.01"
            value={jobData.actualCost || 0}
            disabled
          />
        </div>
      </div>
    </div>
  );

  const renderNotes = () => (
    <div className="space-y-4">
      <FieldWrapper
        fieldName="internalNotes"
        label="Internal Notes"
        showLockIcon={false}
      >
        <Textarea
          value={jobData.internalNotes}
          onChange={(e) => updateJobData("internalNotes", e.target.value)}
          placeholder="Internal notes (not visible to client)"
          rows={4}
        />
      </FieldWrapper>

      <FieldWrapper
        fieldName="clientNotes"
        label="Client Notes"
        showLockIcon={false}
      >
        <Textarea
          value={jobData.clientNotes}
          onChange={(e) => updateJobData("clientNotes", e.target.value)}
          placeholder="Notes visible to client"
          rows={4}
        />
      </FieldWrapper>
    </div>
  );

  if (!canEditJob()) {
    return (
      <div className="text-center py-8">
        <Eye className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium mb-2">View Only Mode</h3>
        <p className="text-muted-foreground">
          You can view this job but cannot make changes due to its current
          status or your role permissions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Edit Job #{jobData.jobNumber}</h2>
          <p className="text-muted-foreground">
            Last updated {new Date(jobData.updatedAt).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!hasChanges || isSaving}>
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Status Management */}
      <JobStatusManager
        jobId={jobId}
        currentStatus={jobData.status}
        onStatusChange={handleStatusChange}
        userRole={userRole}
      />

      {/* Main Edit Form */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="basic">
            <FileText className="h-4 w-4 mr-2" />
            Basic Info
          </TabsTrigger>
          <TabsTrigger value="client">
            <User className="h-4 w-4 mr-2" />
            Client
          </TabsTrigger>
          <TabsTrigger value="court">
            <Building className="h-4 w-4 mr-2" />
            Court & Case
          </TabsTrigger>
          <TabsTrigger value="recipients">
            <MapPin className="h-4 w-4 mr-2" />
            Recipients
          </TabsTrigger>
          <TabsTrigger value="financial">
            <DollarSign className="h-4 w-4 mr-2" />
            Financial
          </TabsTrigger>
          <TabsTrigger value="notes">
            <MessageSquare className="h-4 w-4 mr-2" />
            Notes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Job type, priority, and service details
              </CardDescription>
            </CardHeader>
            <CardContent>{renderBasicInfo()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="client">
          <Card>
            <CardHeader>
              <CardTitle>Client Information</CardTitle>
              <CardDescription>
                Client contact and reference details
              </CardDescription>
            </CardHeader>
            <CardContent>{renderClientInfo()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="court">
          <Card>
            <CardHeader>
              <CardTitle>Court & Case Information</CardTitle>
              <CardDescription>
                Court details and case information
              </CardDescription>
            </CardHeader>
            <CardContent>{renderCourtInfo()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recipients">
          <Card>
            <CardHeader>
              <CardTitle>Recipients</CardTitle>
              <CardDescription>
                People and entities to be served
              </CardDescription>
            </CardHeader>
            <CardContent>{renderRecipients()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financial">
          <Card>
            <CardHeader>
              <CardTitle>Financial Information</CardTitle>
              <CardDescription>
                Cost estimates and billing details
              </CardDescription>
            </CardHeader>
            <CardContent>{renderFinancial()}</CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <CardTitle>Notes & Comments</CardTitle>
              <CardDescription>
                Internal and client-facing notes
              </CardDescription>
            </CardHeader>
            <CardContent>{renderNotes()}</CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Changes indicator */}
      {hasChanges && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You have unsaved changes. Make sure to save before leaving this
            page.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default EnhancedJobEdit;
