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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Alert, AlertDescription } from "./ui/alert";
import { ScrollArea } from "./ui/scroll-area";
import {
  FileText,
  Download,
  Eye,
  Edit,
  Trash2,
  Plus,
  Save,
  Send,
  Clock,
  CheckCircle,
  AlertTriangle,
  User,
  MapPin,
  Calendar,
  Stamp,
  Signature,
  Shield,
  RefreshCw,
  Printer,
} from "lucide-react";
import { toast } from "sonner";

interface AffidavitTemplate {
  id: string;
  name: string;
  description: string;
  templateContent: string;
  requiredFields: string[];
  jurisdiction: string;
  category: "service" | "return" | "diligent_search" | "substitute" | "custom";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AffidavitData {
  id?: string;
  jobId: string;
  recipientId: string;
  templateId: string;
  templateName: string;

  // Service Information
  attempts: Array<{
    id: string;
    attemptDate: string;
    status: string;
    outcome: string;
    serviceMethod: string;
    serviceAddress: string;
    circumstances: string;
    servedTo?: string;
    witnessName?: string;
  }>;

  // Job Details
  jobDetails: {
    jobNumber: string;
    caseNumber: string;
    caseName: string;
    courtName: string;
    clientName: string;
    documents: string[];
  };

  // Recipient Details
  recipientDetails: {
    name: string;
    type: string;
    addresses: Array<{
      street: string;
      city: string;
      state: string;
      zipCode: string;
      type: string;
    }>;
  };

  // Server Information
  serverInfo: {
    name: string;
    license: string;
    address: string;
    certification: string;
  };

  // Affidavit Content
  content: string;
  customFields: Record<string, any>;

  // Status and Workflow
  status: "draft" | "ready_for_review" | "approved" | "notarized" | "filed";
  generatedAt: string;
  generatedBy: string;
  reviewedAt?: string;
  reviewedBy?: string;
  notarizedAt?: string;
  notaryInfo?: {
    notaryName: string;
    commission: string;
    expiration: string;
    seal: boolean;
  };

  // Output
  pdfUrl?: string;
  filedAt?: string;
  filingReference?: string;
}

interface AffidavitWorkflowProps {
  jobId?: string;
  recipientId?: string;
  mode?: "standalone" | "embedded";
  onAffidavitGenerated?: (affidavit: AffidavitData) => void;
}

const AffidavitWorkflow: React.FC<AffidavitWorkflowProps> = ({
  jobId,
  recipientId,
  mode = "standalone",
  onAffidavitGenerated,
}) => {
  const { user } = useAuth();
  const [affidavits, setAffidavits] = useState<AffidavitData[]>([]);
  const [templates, setTemplates] = useState<AffidavitTemplate[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [recipients, setRecipients] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedJob, setSelectedJob] = useState(jobId || "");
  const [selectedRecipient, setSelectedRecipient] = useState(recipientId || "");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewContent, setPreviewContent] = useState("");
  const [customFields, setCustomFields] = useState<Record<string, any>>({});

  const [currentAffidavit, setCurrentAffidavit] =
    useState<AffidavitData | null>(null);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    loadData();
  }, [jobId, recipientId]);

  const loadData = async () => {
    try {
      await Promise.all([
        loadAffidavits(),
        loadTemplates(),
        loadJobs(),
        loadRecipients(),
      ]);
    } catch (error) {
      console.error("Failed to load data:", error);
      toast.error("Failed to load affidavit data");
    }
  };

  const loadAffidavits = async () => {
    try {
      const workspaceId = localStorage.getItem("workspaceId");
      const params = new URLSearchParams();
      if (workspaceId) params.append("workspaceId", workspaceId);
      if (jobId) params.append("jobId", jobId);
      if (recipientId) params.append("recipientId", recipientId);

      const response = await fetch(`/api/affidavits?${params}`);
      if (response.ok) {
        const data = await response.json();
        setAffidavits(data.affidavits || []);
      }
    } catch (error) {
      console.error("Failed to load affidavits:", error);
    }
  };

  const loadTemplates = async () => {
    try {
      const response = await fetch("/api/templates?type=affidavit");
      if (response.ok) {
        const data = await response.json();
        setTemplates(data.templates || []);
      }
    } catch (error) {
      console.error("Failed to load templates:", error);
    }
  };

  const loadJobs = async () => {
    try {
      const workspaceId = localStorage.getItem("workspaceId");
      const response = await fetch(
        `/api/jobs?workspaceId=${workspaceId}&status=completed`,
      );
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
      }
    } catch (error) {
      console.error("Failed to load jobs:", error);
    }
  };

  const loadRecipients = async () => {
    try {
      const workspaceId = localStorage.getItem("workspaceId");
      const response = await fetch(
        `/api/recipients?workspaceId=${workspaceId}`,
      );
      if (response.ok) {
        const data = await response.json();
        setRecipients(data.recipients || []);
      }
    } catch (error) {
      console.error("Failed to load recipients:", error);
    }
  };

  const loadAttempts = async (jobId: string, recipientId: string) => {
    try {
      const response = await fetch(
        `/api/attempts?jobId=${jobId}&recipientId=${recipientId}`,
      );
      if (response.ok) {
        const data = await response.json();
        setAttempts(data.attempts || []);
        return data.attempts || [];
      }
    } catch (error) {
      console.error("Failed to load attempts:", error);
    }
    return [];
  };

  const generateAffidavit = async () => {
    if (!selectedJob || !selectedRecipient || !selectedTemplate) {
      toast.error("Please select job, recipient, and template");
      return;
    }

    setIsGenerating(true);
    try {
      // Load attempts for this job/recipient
      const jobAttempts = await loadAttempts(selectedJob, selectedRecipient);

      // Get job details
      const job = jobs.find((j) => j.id === selectedJob);
      const recipient = recipients.find((r) => r.id === selectedRecipient);
      const template = templates.find((t) => t.id === selectedTemplate);

      if (!job || !recipient || !template) {
        throw new Error("Missing required data for affidavit generation");
      }

      // Prepare affidavit data
      const affidavitData: Partial<AffidavitData> = {
        jobId: selectedJob,
        recipientId: selectedRecipient,
        templateId: selectedTemplate,
        templateName: template.name,
        attempts: jobAttempts.map((attempt: any) => ({
          id: attempt.id,
          attemptDate: attempt.attemptDate,
          status: attempt.status,
          outcome: attempt.outcome,
          serviceMethod: attempt.serviceMethod,
          serviceAddress: `${attempt.serviceAddress.street}, ${attempt.serviceAddress.city}, ${attempt.serviceAddress.state}`,
          circumstances: attempt.circumstances,
          servedTo: attempt.servedTo,
          witnessName: attempt.witnessName,
        })),
        jobDetails: {
          jobNumber: job.jobNumber,
          caseNumber: job.caseNumber,
          caseName: job.caseName,
          courtName: job.court?.courtName || "",
          clientName: job.client?.name || "",
          documents: job.documents?.map((doc: any) => doc.name) || [],
        },
        recipientDetails: {
          name: recipient.displayName,
          type: recipient.type,
          addresses: recipient.addresses || [],
        },
        serverInfo: {
          name: user?.name || "",
          license: user?.license || "",
          address: user?.address || "",
          certification: user?.certification || "",
        },
        customFields,
        status: "draft",
        generatedAt: new Date().toISOString(),
        generatedBy: user?.id || "",
      };

      // Generate content from template
      const content = await generateContentFromTemplate(
        template,
        affidavitData,
      );
      affidavitData.content = content;

      // Create affidavit
      const response = await fetch("/api/affidavits/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(affidavitData),
      });

      if (response.ok) {
        const data = await response.json();
        setAffidavits((prev) => [data.affidavit, ...prev]);
        setCurrentAffidavit(data.affidavit);
        setShowCreateDialog(false);
        toast.success("Affidavit generated successfully");
        onAffidavitGenerated?.(data.affidavit);
      } else {
        throw new Error("Failed to create affidavit");
      }
    } catch (error) {
      console.error("Failed to generate affidavit:", error);
      toast.error("Failed to generate affidavit");
    } finally {
      setIsGenerating(false);
    }
  };

  const generateContentFromTemplate = async (
    template: AffidavitTemplate,
    data: Partial<AffidavitData>,
  ): Promise<string> => {
    let content = template.templateContent;

    // Replace template variables
    const replacements = {
      "{{server.name}}": data.serverInfo?.name || "",
      "{{server.license}}": data.serverInfo?.license || "",
      "{{server.address}}": data.serverInfo?.address || "",
      "{{job.number}}": data.jobDetails?.jobNumber || "",
      "{{job.caseNumber}}": data.jobDetails?.caseNumber || "",
      "{{job.caseName}}": data.jobDetails?.caseName || "",
      "{{job.courtName}}": data.jobDetails?.courtName || "",
      "{{job.clientName}}": data.jobDetails?.clientName || "",
      "{{recipient.name}}": data.recipientDetails?.name || "",
      "{{recipient.type}}": data.recipientDetails?.type || "",
      "{{date}}": new Date().toLocaleDateString(),
      "{{time}}": new Date().toLocaleTimeString(),
    };

    // Apply basic replacements
    for (const [placeholder, value] of Object.entries(replacements)) {
      content = content.replace(new RegExp(placeholder, "g"), value);
    }

    // Generate attempts section
    if (data.attempts && data.attempts.length > 0) {
      const attemptsText = data.attempts
        .map((attempt, index) => {
          return `Attempt ${index + 1} on ${new Date(attempt.attemptDate).toLocaleDateString()}: ${attempt.outcome}. ${attempt.circumstances}`;
        })
        .join("\n\n");

      content = content.replace("{{attempts}}", attemptsText);
    }

    // Generate addresses section
    if (
      data.recipientDetails?.addresses &&
      data.recipientDetails.addresses.length > 0
    ) {
      const addressesText = data.recipientDetails.addresses
        .map((addr, index) => {
          return `${addr.type === "primary" ? "Primary" : "Alternate"} Address: ${addr.street}, ${addr.city}, ${addr.state} ${addr.zipCode}`;
        })
        .join("\n");

      content = content.replace("{{addresses}}", addressesText);
    }

    // Apply custom fields
    for (const [key, value] of Object.entries(data.customFields || {})) {
      content = content.replace(new RegExp(`{{${key}}}`, "g"), String(value));
    }

    return content;
  };

  const generatePDF = async (affidavitId: string) => {
    try {
      const response = await fetch(`/api/affidavits/${affidavitId}/pdf`, {
        method: "POST",
      });

      if (response.ok) {
        const data = await response.json();
        toast.success("PDF generated successfully");
        // Update affidavit with PDF URL
        setAffidavits((prev) =>
          prev.map((aff) =>
            aff.id === affidavitId ? { ...aff, pdfUrl: data.pdfUrl } : aff,
          ),
        );
      } else {
        throw new Error("Failed to generate PDF");
      }
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      toast.error("Failed to generate PDF");
    }
  };

  const updateAffidavitStatus = async (
    affidavitId: string,
    status: AffidavitData["status"],
    additionalData: any = {},
  ) => {
    try {
      const response = await fetch(`/api/affidavits/${affidavitId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...additionalData }),
      });

      if (response.ok) {
        const data = await response.json();
        setAffidavits((prev) =>
          prev.map((aff) => (aff.id === affidavitId ? data.affidavit : aff)),
        );
        toast.success(`Affidavit ${status.replace("_", " ")}`);
      } else {
        throw new Error("Failed to update affidavit status");
      }
    } catch (error) {
      console.error("Failed to update affidavit status:", error);
      toast.error("Failed to update affidavit status");
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "draft":
        return <Edit className="h-4 w-4 text-gray-600" />;
      case "ready_for_review":
        return <Eye className="h-4 w-4 text-blue-600" />;
      case "approved":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "notarized":
        return <Stamp className="h-4 w-4 text-purple-600" />;
      case "filed":
        return <FileText className="h-4 w-4 text-emerald-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "ready_for_review":
        return "bg-blue-100 text-blue-800";
      case "approved":
        return "bg-green-100 text-green-800";
      case "notarized":
        return "bg-purple-100 text-purple-800";
      case "filed":
        return "bg-emerald-100 text-emerald-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {mode === "standalone" && (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Affidavit Workflow</h2>
            <p className="text-muted-foreground">
              Generate and manage affidavits for completed service jobs
            </p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Generate Affidavit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Generate Service Affidavit</DialogTitle>
                <DialogDescription>
                  Create an affidavit from completed job attempts and service
                  records
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="job">Job</Label>
                    <Select value={selectedJob} onValueChange={setSelectedJob}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select completed job" />
                      </SelectTrigger>
                      <SelectContent>
                        {jobs.map((job) => (
                          <SelectItem key={job.id} value={job.id}>
                            Job #{job.jobNumber} - {job.caseName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="recipient">Recipient</Label>
                    <Select
                      value={selectedRecipient}
                      onValueChange={setSelectedRecipient}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select recipient" />
                      </SelectTrigger>
                      <SelectContent>
                        {recipients.map((recipient) => (
                          <SelectItem key={recipient.id} value={recipient.id}>
                            {recipient.displayName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="template">Template</Label>
                    <Select
                      value={selectedTemplate}
                      onValueChange={setSelectedTemplate}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {selectedTemplate && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        Template Preview
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-32">
                        <div className="text-sm whitespace-pre-wrap">
                          {
                            templates.find((t) => t.id === selectedTemplate)
                              ?.templateContent
                          }
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={generateAffidavit} disabled={isGenerating}>
                    {isGenerating ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Generate Affidavit
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Affidavits List */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Affidavits</CardTitle>
          <CardDescription>
            Affidavits for service attempts and legal documentation
          </CardDescription>
        </CardHeader>
        <CardContent>
          {affidavits.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">
                No affidavits generated yet
              </h3>
              <p className="text-muted-foreground">
                Generate your first affidavit from completed service jobs.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Template</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {affidavits.map((affidavit) => (
                  <TableRow key={affidavit.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {affidavit.templateName}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {affidavit.attempts.length} attempt(s)
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          #{affidavit.jobDetails.jobNumber}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {affidavit.jobDetails.caseName}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {affidavit.recipientDetails.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(affidavit.status)}
                        <Badge className={getStatusColor(affidavit.status)}>
                          {affidavit.status.replace("_", " ")}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {new Date(affidavit.generatedAt).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>

                        {affidavit.status === "draft" && (
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}

                        {affidavit.pdfUrl ? (
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => generatePDF(affidavit.id!)}
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                        )}

                        {["admin", "manager"].includes(user?.role || "") && (
                          <>
                            {affidavit.status === "ready_for_review" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateAffidavitStatus(
                                    affidavit.id!,
                                    "approved",
                                    {
                                      reviewedBy: user?.id,
                                      reviewedAt: new Date().toISOString(),
                                    },
                                  )
                                }
                              >
                                <CheckCircle className="h-3 w-3" />
                              </Button>
                            )}

                            {affidavit.status === "approved" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateAffidavitStatus(
                                    affidavit.id!,
                                    "notarized",
                                  )
                                }
                              >
                                <Stamp className="h-3 w-3" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AffidavitWorkflow;
export type { AffidavitData, AffidavitTemplate };
