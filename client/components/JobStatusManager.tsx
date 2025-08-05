import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Textarea } from "./ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Alert, AlertDescription } from "./ui/alert";
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Play,
  Pause,
  RotateCcw,
  Lock,
  Unlock,
  MessageSquare,
  User,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";

// Job status types and their allowed transitions
const JOB_STATUSES = {
  draft: {
    label: "Draft",
    color: "bg-gray-100 text-gray-800",
    icon: Clock,
    description: "Job is being prepared",
    allowedTransitions: ["pending_review", "approved", "cancelled"],
    canEdit: true,
    fieldsLocked: [],
  },
  pending_review: {
    label: "Pending Review",
    color: "bg-yellow-100 text-yellow-800",
    icon: AlertTriangle,
    description: "Awaiting supervisor approval",
    allowedTransitions: ["approved", "needs_revision", "cancelled"],
    canEdit: false,
    fieldsLocked: ["client", "documents", "court", "caseNumber"],
  },
  needs_revision: {
    label: "Needs Revision",
    color: "bg-orange-100 text-orange-800",
    icon: RotateCcw,
    description: "Requires changes before approval",
    allowedTransitions: ["pending_review", "cancelled"],
    canEdit: true,
    fieldsLocked: ["client"],
  },
  approved: {
    label: "Approved",
    color: "bg-blue-100 text-blue-800",
    icon: CheckCircle,
    description: "Ready for assignment",
    allowedTransitions: ["assigned", "on_hold", "cancelled"],
    canEdit: false,
    fieldsLocked: ["client", "documents", "court", "caseNumber", "recipients"],
  },
  assigned: {
    label: "Assigned",
    color: "bg-purple-100 text-purple-800",
    icon: User,
    description: "Assigned to process server",
    allowedTransitions: ["in_progress", "unassigned", "on_hold"],
    canEdit: false,
    fieldsLocked: [
      "client",
      "documents",
      "court",
      "caseNumber",
      "recipients",
      "serverId",
    ],
  },
  in_progress: {
    label: "In Progress",
    color: "bg-indigo-100 text-indigo-800",
    icon: Play,
    description: "Service attempts underway",
    allowedTransitions: ["completed", "unable_to_serve", "on_hold"],
    canEdit: false,
    fieldsLocked: [
      "client",
      "documents",
      "court",
      "caseNumber",
      "recipients",
      "serverId",
    ],
  },
  on_hold: {
    label: "On Hold",
    color: "bg-gray-100 text-gray-800",
    icon: Pause,
    description: "Temporarily paused",
    allowedTransitions: ["assigned", "in_progress", "cancelled"],
    canEdit: false,
    fieldsLocked: ["client", "documents", "court", "caseNumber", "recipients"],
  },
  completed: {
    label: "Completed",
    color: "bg-green-100 text-green-800",
    icon: CheckCircle,
    description: "Successfully served",
    allowedTransitions: ["invoiced"],
    canEdit: false,
    fieldsLocked: ["*"], // All fields locked
  },
  unable_to_serve: {
    label: "Unable to Serve",
    color: "bg-red-100 text-red-800",
    icon: XCircle,
    description: "Service could not be completed",
    allowedTransitions: ["assigned", "cancelled"],
    canEdit: false,
    fieldsLocked: ["client", "documents", "court", "caseNumber", "recipients"],
  },
  invoiced: {
    label: "Invoiced",
    color: "bg-emerald-100 text-emerald-800",
    icon: Calendar,
    description: "Invoice generated",
    allowedTransitions: [],
    canEdit: false,
    fieldsLocked: ["*"],
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-slate-100 text-slate-800",
    icon: XCircle,
    description: "Job cancelled",
    allowedTransitions: [],
    canEdit: false,
    fieldsLocked: ["*"],
  },
} as const;

type JobStatus = keyof typeof JOB_STATUSES;

interface JobStatusChange {
  id: string;
  fromStatus: JobStatus;
  toStatus: JobStatus;
  changedBy: string;
  changedAt: string;
  reason: string;
  notes?: string;
}

interface JobStatusManagerProps {
  jobId: string;
  currentStatus: JobStatus;
  onStatusChange: (
    newStatus: JobStatus,
    reason: string,
    notes?: string,
  ) => void;
  userRole: string;
  canChangeStatus?: boolean;
  statusHistory?: JobStatusChange[];
}

const JobStatusManager: React.FC<JobStatusManagerProps> = ({
  jobId,
  currentStatus,
  onStatusChange,
  userRole,
  canChangeStatus = true,
  statusHistory = [],
}) => {
  const { user } = useAuth();
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<JobStatus | "">("");
  const [statusReason, setStatusReason] = useState("");
  const [statusNotes, setStatusNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const currentStatusConfig = JOB_STATUSES[currentStatus];
  const StatusIcon = currentStatusConfig.icon;

  // Role-based status change permissions
  const canUserChangeStatus = (
    fromStatus: JobStatus,
    toStatus: JobStatus,
  ): boolean => {
    const rolePermissions = {
      admin: ["*"], // Can change any status
      manager: [
        "draft",
        "pending_review",
        "needs_revision",
        "approved",
        "assigned",
        "on_hold",
      ],
      coordinator: ["draft", "pending_review", "assigned"],
      server: ["assigned", "in_progress", "completed", "unable_to_serve"],
      client: [], // Clients cannot change status
    };

    const userPermissions =
      rolePermissions[userRole as keyof typeof rolePermissions] || [];

    if (userPermissions.includes("*")) return true;
    if (!userPermissions.includes(fromStatus)) return false;

    return currentStatusConfig.allowedTransitions.includes(toStatus);
  };

  const getAvailableTransitions = (): JobStatus[] => {
    return currentStatusConfig.allowedTransitions.filter((status) =>
      canUserChangeStatus(currentStatus, status),
    );
  };

  const handleStatusChange = async () => {
    if (!selectedStatus || !statusReason.trim()) {
      toast.error("Please provide a status and reason");
      return;
    }

    setIsUpdating(true);
    try {
      await onStatusChange(
        selectedStatus as JobStatus,
        statusReason,
        statusNotes,
      );
      setShowStatusDialog(false);
      setSelectedStatus("");
      setStatusReason("");
      setStatusNotes("");
      toast.success("Job status updated successfully");
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Failed to update job status");
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadgeColor = (status: JobStatus) => {
    return JOB_STATUSES[status].color;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const availableTransitions = getAvailableTransitions();

  return (
    <div className="space-y-4">
      {/* Current Status Display */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-full ${currentStatusConfig.color}`}>
                <StatusIcon className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {currentStatusConfig.label}
                </CardTitle>
                <CardDescription>
                  {currentStatusConfig.description}
                </CardDescription>
              </div>
            </div>

            {canChangeStatus && availableTransitions.length > 0 && (
              <Dialog
                open={showStatusDialog}
                onOpenChange={setShowStatusDialog}
              >
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    Change Status
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Change Job Status</DialogTitle>
                    <DialogDescription>
                      Update the status of Job #{jobId}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">New Status</label>
                      <Select
                        value={selectedStatus}
                        onValueChange={setSelectedStatus}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select new status" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableTransitions.map((status) => {
                            const statusConfig = JOB_STATUSES[status];
                            return (
                              <SelectItem key={status} value={status}>
                                <div className="flex items-center space-x-2">
                                  <statusConfig.icon className="h-4 w-4" />
                                  <span>{statusConfig.label}</span>
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium">
                        Reason (Required)
                      </label>
                      <Select
                        value={statusReason}
                        onValueChange={setStatusReason}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select reason" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="client_request">
                            Client Request
                          </SelectItem>
                          <SelectItem value="supervisor_decision">
                            Supervisor Decision
                          </SelectItem>
                          <SelectItem value="server_assignment">
                            Server Assignment
                          </SelectItem>
                          <SelectItem value="service_completed">
                            Service Completed
                          </SelectItem>
                          <SelectItem value="unable_to_locate">
                            Unable to Locate
                          </SelectItem>
                          <SelectItem value="client_cancelled">
                            Client Cancelled
                          </SelectItem>
                          <SelectItem value="documents_incomplete">
                            Documents Incomplete
                          </SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium">
                        Additional Notes
                      </label>
                      <Textarea
                        value={statusNotes}
                        onChange={(e) => setStatusNotes(e.target.value)}
                        placeholder="Optional additional details..."
                        rows={3}
                      />
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowStatusDialog(false)}
                        disabled={isUpdating}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleStatusChange}
                        disabled={
                          !selectedStatus || !statusReason || isUpdating
                        }
                      >
                        {isUpdating ? "Updating..." : "Update Status"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>

        {/* Field Lock Indicator */}
        {currentStatusConfig.fieldsLocked.length > 0 && (
          <CardContent className="pt-0">
            <Alert>
              <Lock className="h-4 w-4" />
              <AlertDescription>
                {currentStatusConfig.fieldsLocked.includes("*")
                  ? "All fields are locked for editing in this status."
                  : `Locked fields: ${currentStatusConfig.fieldsLocked.join(", ")}`}
              </AlertDescription>
            </Alert>
          </CardContent>
        )}
      </Card>

      {/* Status History */}
      {statusHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center">
              <Clock className="h-4 w-4 mr-2" />
              Status History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {statusHistory.map((change, index) => (
                <div
                  key={change.id}
                  className="flex items-start space-x-3 p-3 border rounded-lg"
                >
                  <div className="flex-shrink-0">
                    <Badge className={getStatusBadgeColor(change.toStatus)}>
                      {JOB_STATUSES[change.toStatus].label}
                    </Badge>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 text-sm">
                      <User className="h-3 w-3" />
                      <span className="font-medium">{change.changedBy}</span>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-muted-foreground">
                        {formatDate(change.changedAt)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Reason: {change.reason}
                    </p>
                    {change.notes && (
                      <div className="mt-2 p-2 bg-muted rounded text-sm">
                        <MessageSquare className="h-3 w-3 inline mr-1" />
                        {change.notes}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Available Actions */}
      {availableTransitions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Available Actions</CardTitle>
            <CardDescription>
              Actions you can take based on your role and the current status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {availableTransitions.map((status) => {
                const statusConfig = JOB_STATUSES[status];
                return (
                  <Button
                    key={status}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedStatus(status);
                      setShowStatusDialog(true);
                    }}
                    className="flex items-center space-x-2"
                  >
                    <statusConfig.icon className="h-3 w-3" />
                    <span>Mark as {statusConfig.label}</span>
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Hook to check if a field is editable based on job status and user role
export const useFieldPermissions = (jobStatus: JobStatus, userRole: string) => {
  const isFieldLocked = (fieldName: string): boolean => {
    const statusConfig = JOB_STATUSES[jobStatus];

    // If all fields are locked
    if (statusConfig.fieldsLocked.includes("*")) {
      return true;
    }

    // If specific field is locked
    if (statusConfig.fieldsLocked.includes(fieldName)) {
      return true;
    }

    // Role-based permissions
    if (userRole === "client" && jobStatus !== "draft") {
      return true; // Clients can only edit drafts
    }

    return false;
  };

  const canEditJob = (): boolean => {
    const statusConfig = JOB_STATUSES[jobStatus];

    if (userRole === "admin") return true;
    if (userRole === "client" && jobStatus === "draft") return true;
    if (["manager", "coordinator"].includes(userRole) && statusConfig.canEdit)
      return true;

    return false;
  };

  return { isFieldLocked, canEditJob };
};

export default JobStatusManager;
export { JOB_STATUSES, type JobStatus, type JobStatusChange };
