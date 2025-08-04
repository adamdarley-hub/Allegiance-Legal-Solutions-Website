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
  Key,
  Plus,
  Search,
  Edit,
  Eye,
  Copy,
  Trash2,
  MoreHorizontal,
  RefreshCw,
  Shield,
  Calendar,
  Activity,
  AlertTriangle,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";

interface ApiKey {
  id: string;
  title: string;
  description?: string;
  keyPreview: string;
  fullKey?: string;
  permissions: string[];
  isActive: boolean;
  expiresAt?: string;
  lastUsedAt?: string;
  lastUserAgent?: string;
  usageCount: number;
  rateLimit?: number;
  ipWhitelist?: string[];
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

const WorkspaceApiKeys = () => {
  const location = useLocation();
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

  // API Key form state
  const [apiKeyForm, setApiKeyForm] = useState({
    title: "",
    description: "",
    permissions: [] as string[],
    expiresAt: "",
    rateLimit: "",
    ipWhitelist: "",
    isActive: true,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Available permissions
  const availablePermissions = [
    { id: "read", label: "Read Access", description: "View data and resources" },
    { id: "write", label: "Write Access", description: "Create and update resources" },
    { id: "delete", label: "Delete Access", description: "Remove resources" },
    { id: "admin", label: "Admin Access", description: "Full administrative control" },
    { id: "jobs", label: "Jobs Management", description: "Manage jobs and cases" },
    { id: "clients", label: "Client Management", description: "Manage client data" },
    { id: "invoices", label: "Invoice Management", description: "Handle billing and invoices" },
    { id: "reports", label: "Reports Access", description: "Generate and view reports" },
    { id: "webhooks", label: "Webhook Management", description: "Configure webhooks and integrations" },
  ];

  // Load API keys
  const loadApiKeys = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/api-keys?workspaceId=${workspaceId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setApiKeys(data.apiKeys || []);
      } else {
        throw new Error(data.error || 'Failed to load API keys');
      }
    } catch (error) {
      console.error('Failed to load API keys:', error);
      toast.error('Failed to load API keys');
    } finally {
      setLoading(false);
    }
  };

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!apiKeyForm.title.trim()) errors.title = 'API key title is required';
    if (apiKeyForm.permissions.length === 0) errors.permissions = 'At least one permission is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Create API key
  const handleCreateApiKey = async () => {
    if (!validateForm()) return;

    setIsCreating(true);
    try {
      const newApiKey = {
        title: apiKeyForm.title.trim(),
        description: apiKeyForm.description.trim(),
        permissions: apiKeyForm.permissions,
        expiresAt: apiKeyForm.expiresAt || undefined,
        rateLimit: apiKeyForm.rateLimit ? parseInt(apiKeyForm.rateLimit) : undefined,
        ipWhitelist: apiKeyForm.ipWhitelist ? apiKeyForm.ipWhitelist.split(',').map(ip => ip.trim()) : undefined,
        isActive: apiKeyForm.isActive,
      };

      const response = await fetch('/api/api-keys/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newApiKey),
      });

      if (!response.ok) throw new Error('Failed to create API key');

      const data = await response.json();
      if (data.success) {
        setApiKeys(prev => [data.apiKey, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success('API key created successfully');
        
        // Show the full key temporarily
        if (data.apiKey.fullKey) {
          setVisibleKeys(prev => new Set([...prev, data.apiKey.id]));
          setTimeout(() => {
            setVisibleKeys(prev => {
              const newSet = new Set(prev);
              newSet.delete(data.apiKey.id);
              return newSet;
            });
          }, 30000); // Hide after 30 seconds
        }
      } else {
        throw new Error(data.error || 'Failed to create API key');
      }
    } catch (error) {
      console.error('Failed to create API key:', error);
      toast.error('Failed to create API key');
    } finally {
      setIsCreating(false);
    }
  };

  // Toggle key visibility
  const toggleKeyVisibility = (keyId: string) => {
    setVisibleKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(keyId)) {
        newSet.delete(keyId);
      } else {
        newSet.add(keyId);
      }
      return newSet;
    });
  };

  // Copy key to clipboard
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('API key copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  // Reset form
  const resetForm = () => {
    setApiKeyForm({
      title: "",
      description: "",
      permissions: [],
      expiresAt: "",
      rateLimit: "",
      ipWhitelist: "",
      isActive: true,
    });
    setFormErrors({});
  };

  // Filter API keys
  const filteredApiKeys = apiKeys.filter(key =>
    key.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    key.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate metrics
  const totalKeys = apiKeys.length;
  const activeKeys = apiKeys.filter(k => k.isActive).length;
  const expiredKeys = apiKeys.filter(k => k.expiresAt && new Date(k.expiresAt) < new Date()).length;
  const recentlyUsedKeys = apiKeys.filter(k => k.lastUsedAt && 
    new Date(k.lastUsedAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length;

  useEffect(() => {
    loadApiKeys();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading API keys...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">API Keys</h1>
          <p className="text-slate-600">Generate and manage API keys for third-party integrations</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New API Key
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Keys</CardTitle>
            <Key className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalKeys}</div>
            <p className="text-xs text-muted-foreground">API keys created</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Keys</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeKeys}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recently Used</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentlyUsedKeys}</div>
            <p className="text-xs text-muted-foreground">Used this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expired Keys</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expiredKeys}</div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search API keys..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* API Keys Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>Permissions</TableHead>
              <TableHead>Last Used</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="w-[70px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredApiKeys.map((apiKey) => (
              <TableRow key={apiKey.id} className="cursor-pointer hover:bg-muted/50">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-purple-100 rounded-full">
                      <Key className="h-4 w-4 text-purple-600" />
                    </div>
                    <div>
                      <div className="font-medium">{apiKey.title}</div>
                      {apiKey.description && (
                        <div className="text-sm text-muted-foreground">{apiKey.description}</div>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                        {visibleKeys.has(apiKey.id) ? apiKey.fullKey || apiKey.keyPreview : apiKey.keyPreview}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleKeyVisibility(apiKey.id)}
                      >
                        {visibleKeys.has(apiKey.id) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(apiKey.fullKey || apiKey.keyPreview)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="text-xs text-gray-500">
                      Treat this key like a password. Share only with trusted services.
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {apiKey.permissions.slice(0, 2).map((permission) => (
                      <Badge key={permission} variant="secondary" className="text-xs">
                        {permission}
                      </Badge>
                    ))}
                    {apiKey.permissions.length > 2 && (
                      <Badge variant="secondary" className="text-xs">
                        +{apiKey.permissions.length - 2}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {apiKey.lastUsedAt ? (
                    <div className="space-y-1">
                      <div className="text-sm">{new Date(apiKey.lastUsedAt).toLocaleDateString()}</div>
                      {apiKey.lastUserAgent && (
                        <div className="text-xs text-muted-foreground">{apiKey.lastUserAgent}</div>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Never used</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <Badge variant={apiKey.isActive ? "default" : "secondary"}>
                      {apiKey.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {apiKey.expiresAt && (
                      <Badge 
                        variant={new Date(apiKey.expiresAt) < new Date() ? "destructive" : "outline"}
                        className="text-xs"
                      >
                        {new Date(apiKey.expiresAt) < new Date() ? "Expired" : "Expires"}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {new Date(apiKey.createdAt).toLocaleDateString()}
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
                      <DropdownMenuItem>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Key
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Copy className="mr-2 h-4 w-4" />
                        Copy Key
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Key
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {filteredApiKeys.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Key className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No API keys found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Try adjusting your search terms.' : 'Generate your first API key to get started with integrations.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New API Key
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add API Key Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate New API Key</DialogTitle>
            <DialogDescription>
              Create a new API key for third-party app or custom integration access.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label htmlFor="title">API Key Title *</Label>
                <Input
                  id="title"
                  value={apiKeyForm.title}
                  onChange={(e) => setApiKeyForm(prev => ({ ...prev, title: e.target.value }))}
                  className={formErrors.title ? "border-red-500" : ""}
                  placeholder="e.g., Mobile App Integration"
                />
                {formErrors.title && (
                  <p className="text-sm text-red-600">{formErrors.title}</p>
                )}
              </div>

              <div className="col-span-2 space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={apiKeyForm.description}
                  onChange={(e) => setApiKeyForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description of what this API key will be used for"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiresAt">Expiration Date</Label>
                <Input
                  id="expiresAt"
                  type="date"
                  value={apiKeyForm.expiresAt}
                  onChange={(e) => setApiKeyForm(prev => ({ ...prev, expiresAt: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rateLimit">Rate Limit (requests/hour)</Label>
                <Input
                  id="rateLimit"
                  type="number"
                  value={apiKeyForm.rateLimit}
                  onChange={(e) => setApiKeyForm(prev => ({ ...prev, rateLimit: e.target.value }))}
                  placeholder="1000"
                />
              </div>

              <div className="col-span-2 space-y-2">
                <Label htmlFor="ipWhitelist">IP Whitelist (comma-separated)</Label>
                <Input
                  id="ipWhitelist"
                  value={apiKeyForm.ipWhitelist}
                  onChange={(e) => setApiKeyForm(prev => ({ ...prev, ipWhitelist: e.target.value }))}
                  placeholder="192.168.1.1, 10.0.0.1"
                />
              </div>
            </div>

            <div className="space-y-4">
              <Label>Permissions *</Label>
              <div className="grid grid-cols-2 gap-3">
                {availablePermissions.map((permission) => (
                  <div key={permission.id} className="flex items-start space-x-2">
                    <input
                      type="checkbox"
                      id={permission.id}
                      checked={apiKeyForm.permissions.includes(permission.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setApiKeyForm(prev => ({
                            ...prev,
                            permissions: [...prev.permissions, permission.id]
                          }));
                        } else {
                          setApiKeyForm(prev => ({
                            ...prev,
                            permissions: prev.permissions.filter(p => p !== permission.id)
                          }));
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label
                        htmlFor={permission.id}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {permission.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {permission.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {formErrors.permissions && (
                <p className="text-sm text-red-600">{formErrors.permissions}</p>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={apiKeyForm.isActive}
                onCheckedChange={(checked) => setApiKeyForm(prev => ({ ...prev, isActive: checked }))}
              />
              <Label htmlFor="isActive">API key is active</Label>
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
            <Button onClick={handleCreateApiKey} disabled={isCreating}>
              {isCreating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Key className="h-4 w-4 mr-2" />
                  Generate API Key
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceApiKeys;
