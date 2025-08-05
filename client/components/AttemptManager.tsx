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
import AddressAutocomplete from "./AddressAutocomplete";
import {
  MapPin,
  Clock,
  Camera,
  FileText,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Upload,
  Eye,
  Calendar,
  Navigation,
  Phone,
  Mail,
  Save,
  Send,
  Lock,
  Unlock,
  Image,
  Video,
  Mic,
  FileIcon,
} from "lucide-react";
import { toast } from "sonner";

interface AttemptAttachment {
  id: string;
  type: "photo" | "document" | "audio" | "video";
  name: string;
  url: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  uploadedBy: string;
}

interface ServiceAttempt {
  id: string;
  jobId: string;
  recipientId: string;
  workspaceId: string;
  attemptNumber: number;
  attemptDate: string;
  serverIds: string[];
  serviceMethod:
    | "personal"
    | "substitute"
    | "posted"
    | "certified_mail"
    | "publication"
    | "other";
  serviceAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    county: string;
    coordinates?: { lat: number; lng: number; accuracy?: number };
    addressType: "primary" | "secondary" | "work" | "alternate" | "unknown";
  };
  serviceLocation: string;
  status:
    | "successful"
    | "unsuccessful"
    | "partial"
    | "refused"
    | "no_answer"
    | "unable_to_locate"
    | "pending";
  outcome: string;
  servedTo?: string;
  servedToRelationship?: string;
  notes: string;
  circumstances: string;
  witnessName?: string;
  witnessContact?: string;
  gpsCoordinates?: {
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: string;
  };
  attachments: AttemptAttachment[];
  photos: AttemptAttachment[];
  affidavitRequired: boolean;
  affidavitGenerated?: boolean;
  timeSpent: number;
  mileage?: number;
  expenses?: number;
  billable: boolean;
  followUpRequired: boolean;
  followUpDate?: string;
  nextAttemptScheduled?: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: string;
  isActive: boolean;
  isFinal: boolean;
  priority: "low" | "normal" | "high" | "urgent";
  tags: string[];
}

interface AttemptManagerProps {
  jobId?: string;
  recipientId?: string;
  mode?: "standalone" | "embedded";
  onAttemptCreated?: (attempt: ServiceAttempt) => void;
}

const AttemptManager: React.FC<AttemptManagerProps> = ({
  jobId,
  recipientId,
  mode = "standalone",
  onAttemptCreated,
}) => {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<ServiceAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingAttempt, setEditingAttempt] = useState<ServiceAttempt | null>(
    null,
  );
  const [selectedAttempt, setSelectedAttempt] = useState<ServiceAttempt | null>(
    null,
  );

  // New attempt form
  const [newAttempt, setNewAttempt] = useState<Partial<ServiceAttempt>>({
    jobId: jobId || "",
    recipientId: recipientId || "",
    attemptDate: new Date().toISOString().slice(0, 16), // YYYY-MM-DDTHH:MM
    serviceMethod: "personal",
    status: "pending",
    serviceAddress: {
      street: "",
      city: "",
      state: "",
      zipCode: "",
      county: "",
      addressType: "primary",
    },
    serviceLocation: "",
    outcome: "",
    notes: "",
    circumstances: "",
    affidavitRequired: true,
    timeSpent: 0,
    billable: true,
    followUpRequired: false,
    isActive: true,
    isFinal: false,
    priority: "normal",
    tags: [],
    attachments: [],
    photos: [],
    serverIds: [],
  });

  // Available data for dropdowns
  const [recipients, setRecipients] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);

  useEffect(() => {
    loadAttempts();
    loadFormData();
  }, [jobId, recipientId]);

  const loadAttempts = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem("workspaceId");
      const params = new URLSearchParams();
      if (workspaceId) params.append("workspaceId", workspaceId);
      if (jobId) params.append("jobId", jobId);
      if (recipientId) params.append("recipientId", recipientId);

      const response = await fetch(`/api/attempts?${params}`);
      if (response.ok) {
        const data = await response.json();
        setAttempts(data.attempts || []);
      }
    } catch (error) {
      console.error("Failed to load attempts:", error);
      toast.error("Failed to load attempts");
    } finally {
      setLoading(false);
    }
  };

  const loadFormData = async () => {
    try {
      const workspaceId = localStorage.getItem("workspaceId");
      await Promise.all([
        loadRecipients(workspaceId),
        loadServers(workspaceId),
        loadJobs(workspaceId),
      ]);
    } catch (error) {
      console.error("Failed to load form data:", error);
    }
  };

  const loadRecipients = async (workspaceId: string | null) => {
    if (!workspaceId) return;
    try {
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

  const loadServers = async (workspaceId: string | null) => {
    if (!workspaceId) return;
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

  const loadJobs = async (workspaceId: string | null) => {
    if (!workspaceId) return;
    try {
      const response = await fetch(`/api/jobs?workspaceId=${workspaceId}`);
      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
      }
    } catch (error) {
      console.error("Failed to load jobs:", error);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setNewAttempt((prev) => ({
            ...prev,
            gpsCoordinates: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: new Date().toISOString(),
            },
          }));
          toast.success("Location captured");
        },
        (error) => {
          console.error("Error getting location:", error);
          toast.error("Failed to get current location");
        },
      );
    } else {
      toast.error("Geolocation is not supported by this browser");
    }
  };

  const handleCreateAttempt = async () => {
    try {
      const attemptData = {
        ...newAttempt,
        workspaceId: localStorage.getItem("workspaceId"),
        createdBy: user?.id || "",
        updatedBy: user?.id || "",
      };

      const response = await fetch("/api/attempts/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attemptData),
      });

      if (response.ok) {
        const data = await response.json();
        setAttempts((prev) => [data.attempt, ...prev]);
        setShowCreateDialog(false);
        resetForm();
        toast.success("Service attempt created successfully");
        onAttemptCreated?.(data.attempt);
      } else {
        throw new Error("Failed to create attempt");
      }
    } catch (error) {
      console.error("Failed to create attempt:", error);
      toast.error("Failed to create attempt");
    }
  };

  const handleFinalizeAttempt = async (attemptId: string) => {
    try {
      const response = await fetch(`/api/attempts/${attemptId}/finalize`, {
        method: "POST",
      });

      if (response.ok) {
        await loadAttempts();
        toast.success("Attempt finalized successfully");
      } else {
        throw new Error("Failed to finalize attempt");
      }
    } catch (error) {
      console.error("Failed to finalize attempt:", error);
      toast.error("Failed to finalize attempt");
    }
  };

  const resetForm = () => {
    setNewAttempt({
      jobId: jobId || "",
      recipientId: recipientId || "",
      attemptDate: new Date().toISOString().slice(0, 16),
      serviceMethod: "personal",
      status: "pending",
      serviceAddress: {
        street: "",
        city: "",
        state: "",
        zipCode: "",
        county: "",
        addressType: "primary",
      },
      serviceLocation: "",
      outcome: "",
      notes: "",
      circumstances: "",
      affidavitRequired: true,
      timeSpent: 0,
      billable: true,
      followUpRequired: false,
      isActive: true,
      isFinal: false,
      priority: "normal",
      tags: [],
      attachments: [],
      photos: [],
      serverIds: [],
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "successful":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "unsuccessful":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "refused":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "no_answer":
        return <AlertTriangle className="h-4 w-4 text-orange-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "successful":
        return "bg-green-100 text-green-800";
      case "unsuccessful":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "refused":
        return "bg-red-100 text-red-800";
      case "no_answer":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {mode === "standalone" && (
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Service Attempts</h2>
            <p className="text-muted-foreground">
              Track and manage service attempts for jobs and recipients
            </p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Attempt
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Service Attempt</DialogTitle>
                <DialogDescription>
                  Record a new service attempt with all relevant details
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="location">Location</TabsTrigger>
                  <TabsTrigger value="outcome">Outcome</TabsTrigger>
                  <TabsTrigger value="details">Details</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="jobId">Job</Label>
                      <Select
                        value={newAttempt.jobId}
                        onValueChange={(value) =>
                          setNewAttempt((prev) => ({ ...prev, jobId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select job" />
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
                      <Label htmlFor="recipientId">Recipient</Label>
                      <Select
                        value={newAttempt.recipientId}
                        onValueChange={(value) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            recipientId: value,
                          }))
                        }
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
                      <Label htmlFor="attemptDate">Attempt Date & Time</Label>
                      <Input
                        id="attemptDate"
                        type="datetime-local"
                        value={newAttempt.attemptDate}
                        onChange={(e) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            attemptDate: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="serviceMethod">Service Method</Label>
                      <Select
                        value={newAttempt.serviceMethod}
                        onValueChange={(value) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            serviceMethod: value as any,
                          }))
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
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="serverIds">Process Server(s)</Label>
                    <Select
                      value={newAttempt.serverIds?.[0] || ""}
                      onValueChange={(value) =>
                        setNewAttempt((prev) => ({
                          ...prev,
                          serverIds: [value],
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select process server" />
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
                </TabsContent>

                <TabsContent value="location" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Service Location</h4>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={getCurrentLocation}
                    >
                      <Navigation className="h-4 w-4 mr-2" />
                      Get Current Location
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="serviceLocation">
                        Service Location Description
                      </Label>
                      <Input
                        id="serviceLocation"
                        value={newAttempt.serviceLocation}
                        onChange={(e) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            serviceLocation: e.target.value,
                          }))
                        }
                        placeholder="e.g., Front door, Reception desk, Mailbox"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Street Address</Label>
                        <AddressAutocomplete
                          value={newAttempt.serviceAddress?.street || ""}
                          onChange={(address) => {
                            setNewAttempt((prev) => ({
                              ...prev,
                              serviceAddress: {
                                ...prev.serviceAddress!,
                                street: address.formattedAddress,
                                city: address.city || "",
                                state: address.state || "",
                                zipCode: address.zipCode || "",
                                county: address.county || "",
                                coordinates: address.coordinates,
                              },
                            }));
                          }}
                          placeholder="Enter service address"
                        />
                      </div>

                      <div>
                        <Label htmlFor="addressType">Address Type</Label>
                        <Select
                          value={newAttempt.serviceAddress?.addressType}
                          onValueChange={(value) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              serviceAddress: {
                                ...prev.serviceAddress!,
                                addressType: value as any,
                              },
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="primary">Primary</SelectItem>
                            <SelectItem value="secondary">Secondary</SelectItem>
                            <SelectItem value="work">Work</SelectItem>
                            <SelectItem value="alternate">Alternate</SelectItem>
                            <SelectItem value="unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {newAttempt.gpsCoordinates && (
                      <Alert>
                        <Navigation className="h-4 w-4" />
                        <AlertDescription>
                          GPS Location captured:{" "}
                          {newAttempt.gpsCoordinates.lat.toFixed(6)},{" "}
                          {newAttempt.gpsCoordinates.lng.toFixed(6)}
                          <br />
                          Accuracy: ±{newAttempt.gpsCoordinates.accuracy}m
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="outcome" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="status">Attempt Status</Label>
                      <Select
                        value={newAttempt.status}
                        onValueChange={(value) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            status: value as any,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="successful">Successful</SelectItem>
                          <SelectItem value="unsuccessful">
                            Unsuccessful
                          </SelectItem>
                          <SelectItem value="partial">Partial</SelectItem>
                          <SelectItem value="refused">Refused</SelectItem>
                          <SelectItem value="no_answer">No Answer</SelectItem>
                          <SelectItem value="unable_to_locate">
                            Unable to Locate
                          </SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="priority">Priority</Label>
                      <Select
                        value={newAttempt.priority}
                        onValueChange={(value) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            priority: value as any,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="outcome">Outcome Description</Label>
                    <Textarea
                      id="outcome"
                      value={newAttempt.outcome}
                      onChange={(e) =>
                        setNewAttempt((prev) => ({
                          ...prev,
                          outcome: e.target.value,
                        }))
                      }
                      placeholder="Brief description of the attempt outcome"
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label htmlFor="circumstances">
                      Detailed Circumstances
                    </Label>
                    <Textarea
                      id="circumstances"
                      value={newAttempt.circumstances}
                      onChange={(e) =>
                        setNewAttempt((prev) => ({
                          ...prev,
                          circumstances: e.target.value,
                        }))
                      }
                      placeholder="Detailed description of circumstances, interactions, and observations"
                      rows={4}
                    />
                  </div>

                  {newAttempt.status === "successful" && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="servedTo">Served To</Label>
                        <Input
                          id="servedTo"
                          value={newAttempt.servedTo || ""}
                          onChange={(e) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              servedTo: e.target.value,
                            }))
                          }
                          placeholder="Name of person who received service"
                        />
                      </div>

                      <div>
                        <Label htmlFor="servedToRelationship">
                          Relationship to Recipient
                        </Label>
                        <Input
                          id="servedToRelationship"
                          value={newAttempt.servedToRelationship || ""}
                          onChange={(e) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              servedToRelationship: e.target.value,
                            }))
                          }
                          placeholder="e.g., Self, Spouse, Secretary"
                        />
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="details" className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="timeSpent">Time Spent (minutes)</Label>
                      <Input
                        id="timeSpent"
                        type="number"
                        value={newAttempt.timeSpent}
                        onChange={(e) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            timeSpent: parseInt(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="mileage">Mileage</Label>
                      <Input
                        id="mileage"
                        type="number"
                        step="0.1"
                        value={newAttempt.mileage || ""}
                        onChange={(e) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            mileage: parseFloat(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="expenses">Expenses ($)</Label>
                      <Input
                        id="expenses"
                        type="number"
                        step="0.01"
                        value={newAttempt.expenses || ""}
                        onChange={(e) =>
                          setNewAttempt((prev) => ({
                            ...prev,
                            expenses: parseFloat(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center space-x-6">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="billable"
                          checked={newAttempt.billable}
                          onCheckedChange={(checked) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              billable: !!checked,
                            }))
                          }
                        />
                        <Label htmlFor="billable">Billable</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="affidavitRequired"
                          checked={newAttempt.affidavitRequired}
                          onCheckedChange={(checked) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              affidavitRequired: !!checked,
                            }))
                          }
                        />
                        <Label htmlFor="affidavitRequired">
                          Affidavit Required
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="followUpRequired"
                          checked={newAttempt.followUpRequired}
                          onCheckedChange={(checked) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              followUpRequired: !!checked,
                            }))
                          }
                        />
                        <Label htmlFor="followUpRequired">
                          Follow-up Required
                        </Label>
                      </div>
                    </div>

                    {newAttempt.followUpRequired && (
                      <div>
                        <Label htmlFor="followUpDate">Follow-up Date</Label>
                        <Input
                          id="followUpDate"
                          type="date"
                          value={newAttempt.followUpDate || ""}
                          onChange={(e) =>
                            setNewAttempt((prev) => ({
                              ...prev,
                              followUpDate: e.target.value,
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="notes">Additional Notes</Label>
                    <Textarea
                      id="notes"
                      value={newAttempt.notes}
                      onChange={(e) =>
                        setNewAttempt((prev) => ({
                          ...prev,
                          notes: e.target.value,
                        }))
                      }
                      placeholder="Any additional notes or observations"
                      rows={3}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end space-x-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowCreateDialog(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateAttempt}>
                  <Save className="h-4 w-4 mr-2" />
                  Create Attempt
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Attempts List */}
      <Card>
        <CardHeader>
          <CardTitle>Service Attempts</CardTitle>
          <CardDescription>
            {jobId
              ? "Attempts for this job"
              : recipientId
                ? "Attempts for this recipient"
                : "All service attempts"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Loading attempts...</div>
          ) : attempts.length === 0 ? (
            <div className="text-center py-8">
              <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">
                No service attempts found
              </h3>
              <p className="text-muted-foreground">
                Create your first service attempt to get started.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Attempt #</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Server</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.map((attempt) => (
                  <TableRow key={attempt.id}>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">
                          #{attempt.attemptNumber}
                        </Badge>
                        {attempt.isFinal && (
                          <Lock className="h-3 w-3 text-muted-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div>
                          {new Date(attempt.attemptDate).toLocaleDateString()}
                        </div>
                        <div className="text-muted-foreground">
                          {new Date(attempt.attemptDate).toLocaleTimeString()}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(attempt.status)}
                        <Badge className={getStatusColor(attempt.status)}>
                          {attempt.status.replace("_", " ")}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {attempt.serviceMethod.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {/* Server name would be resolved from serverIds */}
                        {attempt.serverIds.length > 0
                          ? "Assigned"
                          : "Unassigned"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div>{attempt.serviceLocation}</div>
                        <div className="text-muted-foreground">
                          {attempt.serviceAddress.city},{" "}
                          {attempt.serviceAddress.state}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        {!attempt.isFinal && (
                          <>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleFinalizeAttempt(attempt.id)}
                            >
                              <Lock className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {attempt.photos.length > 0 && (
                          <Badge variant="outline" className="text-xs">
                            {attempt.photos.length} photos
                          </Badge>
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

export default AttemptManager;
export type { ServiceAttempt, AttemptAttachment };
