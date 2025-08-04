import React, { useState, useEffect } from "react";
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
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Switch } from "../../components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import {
  Webhook,
  Plus,
  Search,
  Edit,
  Eye,
  Play,
  Pause,
  MoreHorizontal,
  RefreshCw,
  Zap,
  Calendar,
  Activity,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  Copy,
} from "lucide-react";
import { toast } from "sonner";

interface WebhookConfig {
  id: string;
  name: string;
  description?: string;
  url: string;
  secret: string;
  events: string[];
  isEnabled: boolean;
  retryAttempts: number;
  timeout: number;
  lastTriggered?: string;
  lastStatus?: 'success' | 'failed' | 'pending';
  successCount: number;
  failureCount: number;
  headers?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

const WorkspaceWebhooks = () => {
  const location = useLocation();
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Webhook form state
  const [webhookForm, setWebhookForm] = useState({
    name: "",
    description: "",
    url: "",
    events: [] as string[],
    retryAttempts: "3",
    timeout: "30",
    isEnabled: true,
    headers: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Available webhook events
  const availableEvents = [
    { id: "job.created", label: "Job Created", description: "When a new job is created" },
    { id: "job.updated", label: "Job Updated", description: "When job details are modified" },
    { id: "job.completed", label: "Job Completed", description: "When a job is marked as completed" },
    { id: "job.cancelled", label: "Job Cancelled", description: "When a job is cancelled" },
    { id: "case.created", label: "Case Created", description: "When a new case is filed" },
    { id: "case.updated", label: "Case Updated", description: "When case details change" },
    { id: "client.created", label: "Client Created", description: "When a new client is added" },
    { id: "client.updated", label: "Client Updated", description: "When client information changes" },
    { id: "invoice.created", label: "Invoice Created", description: "When a new invoice is generated" },
    { id: "invoice.paid", label: "Invoice Paid", description: "When an invoice payment is received" },
    { id: "document.uploaded", label: "Document Uploaded", description: "When a document is uploaded" },
    { id: "document.signed", label: "Document Signed", description: "When a document is digitally signed" },
    { id: "payment.received", label: "Payment Received", description: "When any payment is processed" },
    { id: "user.login", label: "User Login", description: "When a user logs into the system" },
  ];

  // Load webhooks
  const loadWebhooks = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/webhooks?workspaceId=${workspaceId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setWebhooks(data.webhooks || []);
      } else {
        throw new Error(data.error || 'Failed to load webhooks');
      }
    } catch (error) {
      console.error('Failed to load webhooks:', error);
      toast.error('Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  };

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!webhookForm.name.trim()) errors.name = 'Webhook name is required';
    if (!webhookForm.url.trim()) errors.url = 'Webhook URL is required';
    
    // Basic URL validation
    try {
      new URL(webhookForm.url);
    } catch {
      errors.url = 'Please enter a valid URL';
    }
    
    if (webhookForm.events.length === 0) errors.events = 'At least one event must be selected';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Create webhook
  const handleCreateWebhook = async () => {
    if (!validateForm()) return;

    setIsCreating(true);
    try {
      let parsedHeaders = {};
      if (webhookForm.headers.trim()) {
        try {
          parsedHeaders = JSON.parse(webhookForm.headers);
        } catch {
          toast.error('Invalid JSON format for headers');
          setIsCreating(false);
          return;
        }
      }

      const newWebhook = {
        name: webhookForm.name.trim(),
        description: webhookForm.description.trim(),
        url: webhookForm.url.trim(),
        events: webhookForm.events,
        retryAttempts: parseInt(webhookForm.retryAttempts),
        timeout: parseInt(webhookForm.timeout),
        isEnabled: webhookForm.isEnabled,
        headers: Object.keys(parsedHeaders).length > 0 ? parsedHeaders : undefined,
      };

      const response = await fetch('/api/webhooks/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWebhook),
      });

      if (!response.ok) throw new Error('Failed to create webhook');

      const data = await response.json();
      if (data.success) {
        setWebhooks(prev => [data.webhook, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success('Webhook created successfully');
      } else {
        throw new Error(data.error || 'Failed to create webhook');
      }
    } catch (error) {
      console.error('Failed to create webhook:', error);
      toast.error('Failed to create webhook');
    } finally {
      setIsCreating(false);
    }
  };

  // Toggle webhook status
  const toggleWebhookStatus = async (webhookId: string, isEnabled: boolean) => {
    try {
      const response = await fetch(`/api/webhooks/${webhookId}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled }),
      });

      if (!response.ok) throw new Error('Failed to update webhook status');

      const data = await response.json();
      if (data.success) {
        setWebhooks(prev => prev.map(w => 
          w.id === webhookId ? { ...w, isEnabled } : w
        ));
        toast.success(`Webhook ${isEnabled ? 'enabled' : 'disabled'}`);
      }
    } catch (error) {
      console.error('Failed to toggle webhook:', error);
      toast.error('Failed to update webhook status');
    }
  };

  // Test webhook
  const testWebhook = async (webhookId: string) => {
    try {
      const response = await fetch(`/api/webhooks/${webhookId}/test`, {
        method: 'POST',
      });

      if (!response.ok) throw new Error('Failed to test webhook');

      const data = await response.json();
      if (data.success) {
        toast.success('Test webhook sent successfully');
      } else {
        toast.error('Webhook test failed');
      }
    } catch (error) {
      console.error('Failed to test webhook:', error);
      toast.error('Failed to test webhook');
    }
  };

  // Copy secret to clipboard
  const copySecret = async (secret: string) => {
    try {
      await navigator.clipboard.writeText(secret);
      toast.success('Webhook secret copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  // Reset form
  const resetForm = () => {
    setWebhookForm({
      name: "",
      description: "",
      url: "",
      events: [],
      retryAttempts: "3",
      timeout: "30",
      isEnabled: true,
      headers: "",
    });
    setFormErrors({});
  };

  // Filter webhooks
  const filteredWebhooks = webhooks.filter(webhook =>
    webhook.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    webhook.url?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    webhook.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate metrics
  const totalWebhooks = webhooks.length;
  const enabledWebhooks = webhooks.filter(w => w.isEnabled).length;
  const recentlyTriggered = webhooks.filter(w => w.lastTriggered && 
    new Date(w.lastTriggered) > new Date(Date.now() - 24 * 60 * 60 * 1000)
  ).length;
  const failingWebhooks = webhooks.filter(w => w.lastStatus === 'failed').length;

  useEffect(() => {
    loadWebhooks();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading webhooks...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Webhooks</h1>
          <p className="text-slate-600">Automatically send event data to external services</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Webhook
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Webhooks</CardTitle>
            <Webhook className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalWebhooks}</div>
            <p className="text-xs text-muted-foreground">Configured</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enabled</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{enabledWebhooks}</div>
            <p className="text-xs text-muted-foreground">Active webhooks</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentlyTriggered}</div>
            <p className="text-xs text-muted-foreground">Triggered today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failing</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{failingWebhooks}</div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search webhooks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Webhooks Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name & URL</TableHead>
              <TableHead>Events</TableHead>
              <TableHead>Secret</TableHead>
              <TableHead>Last Triggered</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Stats</TableHead>
              <TableHead className="w-[70px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredWebhooks.map((webhook) => (
              <TableRow key={webhook.id} className="cursor-pointer hover:bg-muted/50">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                      <Webhook className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <div className="font-medium">{webhook.name}</div>
                      <div className="text-sm text-muted-foreground flex items-center gap-1">
                        {webhook.url}
                        <ExternalLink className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {webhook.events.slice(0, 2).map((event) => (
                      <Badge key={event} variant="secondary" className="text-xs">
                        {event.replace('.', ' ')}
                      </Badge>
                    ))}
                    {webhook.events.length > 2 && (
                      <Badge variant="secondary" className="text-xs">
                        +{webhook.events.length - 2}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                      {webhook.secret.substring(0, 8)}...
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copySecret(webhook.secret)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  {webhook.lastTriggered ? (
                    <div className="space-y-1">
                      <div className="text-sm">{new Date(webhook.lastTriggered).toLocaleDateString()}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(webhook.lastTriggered).toLocaleTimeString()}
                      </div>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Never triggered</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleWebhookStatus(webhook.id, !webhook.isEnabled)}
                    >
                      {webhook.isEnabled ? (
                        <Pause className="h-4 w-4 text-orange-600" />
                      ) : (
                        <Play className="h-4 w-4 text-green-600" />
                      )}
                    </Button>
                    <Badge variant={webhook.isEnabled ? "default" : "secondary"}>
                      {webhook.isEnabled ? "Enabled" : "Disabled"}
                    </Badge>
                    {webhook.lastStatus && (
                      <Badge 
                        variant={webhook.lastStatus === 'success' ? "default" : 
                                webhook.lastStatus === 'failed' ? "destructive" : "outline"}
                        className="text-xs"
                      >
                        {webhook.lastStatus === 'success' && <CheckCircle className="h-3 w-3 mr-1" />}
                        {webhook.lastStatus === 'failed' && <AlertCircle className="h-3 w-3 mr-1" />}
                        {webhook.lastStatus}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1 text-xs">
                    <div className="text-green-600">✓ {webhook.successCount}</div>
                    <div className="text-red-600">✗ {webhook.failureCount}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => testWebhook(webhook.id)}>
                        <Zap className="mr-2 h-4 w-4" />
                        Test Webhook
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Eye className="mr-2 h-4 w-4" />
                        View Logs
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Webhook
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {filteredWebhooks.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Webhook className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No webhooks found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Try adjusting your search terms.' : 'Set up your first webhook to receive real-time notifications.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Webhook
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Webhook Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Webhook</DialogTitle>
            <DialogDescription>
              Set up a webhook to receive real-time notifications for events in your workspace.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Webhook Name *</Label>
                <Input
                  id="name"
                  value={webhookForm.name}
                  onChange={(e) => setWebhookForm(prev => ({ ...prev, name: e.target.value }))}
                  className={formErrors.name ? "border-red-500" : ""}
                  placeholder="e.g., Slack Notifications"
                />
                {formErrors.name && (
                  <p className="text-sm text-red-600">{formErrors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">Webhook URL *</Label>
                <Input
                  id="url"
                  type="url"
                  value={webhookForm.url}
                  onChange={(e) => setWebhookForm(prev => ({ ...prev, url: e.target.value }))}
                  className={formErrors.url ? "border-red-500" : ""}
                  placeholder="https://hooks.slack.com/services/..."
                />
                {formErrors.url && (
                  <p className="text-sm text-red-600">{formErrors.url}</p>
                )}
              </div>

              <div className="col-span-2 space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={webhookForm.description}
                  onChange={(e) => setWebhookForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description of what this webhook does"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="retryAttempts">Retry Attempts</Label>
                <Select value={webhookForm.retryAttempts} onValueChange={(value) => setWebhookForm(prev => ({ ...prev, retryAttempts: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0 (No retries)</SelectItem>
                    <SelectItem value="1">1</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="5">5</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timeout">Timeout (seconds)</Label>
                <Select value={webhookForm.timeout} onValueChange={(value) => setWebhookForm(prev => ({ ...prev, timeout: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 seconds</SelectItem>
                    <SelectItem value="30">30 seconds</SelectItem>
                    <SelectItem value="60">1 minute</SelectItem>
                    <SelectItem value="120">2 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4">
              <Label>Events to Subscribe To *</Label>
              <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                {availableEvents.map((event) => (
                  <div key={event.id} className="flex items-start space-x-2">
                    <input
                      type="checkbox"
                      id={event.id}
                      checked={webhookForm.events.includes(event.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setWebhookForm(prev => ({
                            ...prev,
                            events: [...prev.events, event.id]
                          }));
                        } else {
                          setWebhookForm(prev => ({
                            ...prev,
                            events: prev.events.filter(e => e !== event.id)
                          }));
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label
                        htmlFor={event.id}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {event.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {event.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {formErrors.events && (
                <p className="text-sm text-red-600">{formErrors.events}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="headers">Custom Headers (JSON)</Label>
              <Textarea
                id="headers"
                value={webhookForm.headers}
                onChange={(e) => setWebhookForm(prev => ({ ...prev, headers: e.target.value }))}
                placeholder='{"Authorization": "Bearer token", "Content-Type": "application/json"}'
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Optional custom headers in JSON format
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isEnabled"
                checked={webhookForm.isEnabled}
                onCheckedChange={(checked) => setWebhookForm(prev => ({ ...prev, isEnabled: checked }))}
              />
              <Label htmlFor="isEnabled">Enable webhook immediately</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddDialog(false);
                resetForm();
              }}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateWebhook} disabled={isCreating}>
              {isCreating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Webhook className="h-4 w-4 mr-2" />
                  Create Webhook
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceWebhooks;
