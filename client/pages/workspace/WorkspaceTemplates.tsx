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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  FileText,
  Plus,
  Search,
  Edit,
  Eye,
  Copy,
  MoreHorizontal,
  RefreshCw,
  Mail,
  MessageSquare,
  Calendar,
  Users,
  Tag,
  Globe,
  User,
} from "lucide-react";
import { toast } from "sonner";

interface Template {
  id: string;
  name: string;
  label?: string;
  description?: string;
  type: 'note' | 'email' | 'document' | 'sms' | 'letter';
  category: string;
  content: string;
  variables: string[];
  jobTypes: string[];
  isActive: boolean;
  isDefault: boolean;
  clientVisible: boolean;
  clientEmailSharing: boolean;
  serverVisible: boolean;
  serverEmailSharing: boolean;
  usageCount: number;
  lastUsed?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

const WorkspaceTemplates = () => {
  const location = useLocation();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Template form state
  const [templateForm, setTemplateForm] = useState({
    name: "",
    label: "",
    description: "",
    type: "note" as Template['type'],
    category: "",
    content: "",
    jobTypes: [] as string[],
    isActive: true,
    isDefault: false,
    clientVisible: false,
    clientEmailSharing: false,
    serverVisible: false,
    serverEmailSharing: false,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Available template types
  const templateTypes = [
    { id: "note", label: "Note Template", icon: MessageSquare, description: "Internal notes and comments" },
    { id: "email", label: "Email Template", icon: Mail, description: "Email communications" },
    { id: "document", label: "Document Template", icon: FileText, description: "Legal documents and forms" },
    { id: "sms", label: "SMS Template", icon: MessageSquare, description: "Text message templates" },
    { id: "letter", label: "Letter Template", icon: FileText, description: "Formal correspondence" },
  ];

  // Dynamic categories loaded from API
  const [categories, setCategories] = useState<string[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  // Dynamic job types loaded from API
  const [jobTypes, setJobTypes] = useState<string[]>([]);
  const [jobTypesLoading, setJobTypesLoading] = useState(false);

  // Common template variables
  const commonVariables = [
    "{{client_name}}",
    "{{client_company}}",
    "{{case_number}}",
    "{{case_name}}",
    "{{court_name}}",
    "{{service_date}}",
    "{{document_type}}",
    "{{defendant_name}}",
    "{{plaintiff_name}}",
    "{{server_name}}",
    "{{current_date}}",
    "{{due_date}}",
  ];

  // Load templates
  const loadTemplates = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/templates?workspaceId=${workspaceId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setTemplates(data.templates || []);
      } else {
        throw new Error(data.error || 'Failed to load templates');
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  // Load categories from API
  const loadCategories = async () => {
    setCategoriesLoading(true);
    try {
      const response = await fetch('/api/categories?type=template');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCategories(data.categories.map((cat: any) => cat.name));
        }
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Load job types from API
  const loadJobTypes = async () => {
    setJobTypesLoading(true);
    try {
      const response = await fetch('/api/job-types');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setJobTypes(data.jobTypes.map((jt: any) => jt.name));
        }
      }
    } catch (error) {
      console.error('Failed to load job types:', error);
    } finally {
      setJobTypesLoading(false);
    }
  };

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!templateForm.name.trim()) errors.name = 'Template name is required';
    if (!templateForm.content.trim()) errors.content = 'Template content is required';
    if (!templateForm.category) errors.category = 'Category is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Extract variables from content
  const extractVariables = (content: string): string[] => {
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = content.match(regex) || [];
    return [...new Set(matches)];
  };

  // Create template
  const handleCreateTemplate = async () => {
    if (!validateForm()) return;

    setIsCreating(true);
    try {
      const variables = extractVariables(templateForm.content);
      
      const newTemplate = {
        name: templateForm.name.trim(),
        label: templateForm.label.trim(),
        description: templateForm.description.trim(),
        type: templateForm.type,
        category: templateForm.category,
        content: templateForm.content.trim(),
        variables,
        jobTypes: templateForm.jobTypes,
        isActive: templateForm.isActive,
        isDefault: templateForm.isDefault,
        clientVisible: templateForm.clientVisible,
        clientEmailSharing: templateForm.clientEmailSharing,
        serverVisible: templateForm.serverVisible,
        serverEmailSharing: templateForm.serverEmailSharing,
      };

      const response = await fetch('/api/templates/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTemplate),
      });

      if (!response.ok) throw new Error('Failed to create template');

      const data = await response.json();
      if (data.success) {
        setTemplates(prev => [data.template, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success('Template created successfully');
      } else {
        throw new Error(data.error || 'Failed to create template');
      }
    } catch (error) {
      console.error('Failed to create template:', error);
      toast.error('Failed to create template');
    } finally {
      setIsCreating(false);
    }
  };

  // Duplicate template
  const duplicateTemplate = async (template: Template) => {
    try {
      const newTemplate = {
        ...template,
        name: `${template.name} (Copy)`,
        isDefault: false,
      };
      delete (newTemplate as any).id;
      delete (newTemplate as any).createdAt;
      delete (newTemplate as any).updatedAt;
      delete (newTemplate as any).usageCount;
      delete (newTemplate as any).lastUsed;

      const response = await fetch('/api/templates/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTemplate),
      });

      if (!response.ok) throw new Error('Failed to duplicate template');

      const data = await response.json();
      if (data.success) {
        setTemplates(prev => [data.template, ...prev]);
        toast.success('Template duplicated successfully');
      }
    } catch (error) {
      console.error('Failed to duplicate template:', error);
      toast.error('Failed to duplicate template');
    }
  };

  // Insert variable into content
  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('content') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const content = templateForm.content;
      const newContent = content.substring(0, start) + variable + content.substring(end);
      setTemplateForm(prev => ({ ...prev, content: newContent }));
      
      // Reset cursor position after variable
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    }
  };

  // Reset form
  const resetForm = () => {
    setTemplateForm({
      name: "",
      label: "",
      description: "",
      type: "note",
      category: "",
      content: "",
      jobTypes: [],
      isActive: true,
      isDefault: false,
      clientVisible: false,
      clientEmailSharing: false,
      serverVisible: false,
      serverEmailSharing: false,
    });
    setFormErrors({});
  };

  // Filter templates
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.content?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = selectedType === "all" || template.type === selectedType;
    
    return matchesSearch && matchesType;
  });

  // Calculate metrics
  const totalTemplates = templates.length;
  const activeTemplates = templates.filter(t => t.isActive).length;
  const defaultTemplates = templates.filter(t => t.isDefault).length;
  const recentlyUsed = templates.filter(t => t.lastUsed && 
    new Date(t.lastUsed) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length;

  useEffect(() => {
    loadTemplates();
    loadCategories();
    loadJobTypes();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading templates...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Templates</h1>
          <p className="text-slate-600">Manage reusable templates for notes, emails, and documents</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Template
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Templates</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTemplates}</div>
            <p className="text-xs text-muted-foreground">Available templates</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Templates</CardTitle>
            <Tag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeTemplates}</div>
            <p className="text-xs text-muted-foreground">Ready to use</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Default Templates</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{defaultTemplates}</div>
            <p className="text-xs text-muted-foreground">Auto-applied</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recently Used</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentlyUsed}</div>
            <p className="text-xs text-muted-foreground">Used this week</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {templateTypes.map(type => (
              <SelectItem key={type.id} value={type.id}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Templates Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Template</TableHead>
              <TableHead>Type & Category</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead>Job Types</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[70px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTemplates.map((template) => {
              const TypeIcon = templateTypes.find(t => t.id === template.type)?.icon || FileText;
              return (
                <TableRow key={template.id} className="cursor-pointer hover:bg-muted/50">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                        <TypeIcon className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">{template.name}</div>
                        {template.label && (
                          <div className="text-sm text-muted-foreground">{template.label}</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="outline" className="text-xs">
                        {templateTypes.find(t => t.id === template.type)?.label || template.type}
                      </Badge>
                      <div className="text-sm text-muted-foreground">{template.category}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {template.clientVisible && (
                        <div className="flex items-center gap-1 text-xs">
                          <User className="h-3 w-3" />
                          <span>Client</span>
                          {template.clientEmailSharing && <Mail className="h-3 w-3" />}
                        </div>
                      )}
                      {template.serverVisible && (
                        <div className="flex items-center gap-1 text-xs">
                          <Users className="h-3 w-3" />
                          <span>Server</span>
                          {template.serverEmailSharing && <Mail className="h-3 w-3" />}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {template.jobTypes.slice(0, 2).map((type, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {type}
                        </Badge>
                      ))}
                      {template.jobTypes.length > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{template.jobTypes.length - 2}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm font-medium">{template.usageCount} times</div>
                      {template.lastUsed && (
                        <div className="text-xs text-muted-foreground">
                          Last: {new Date(template.lastUsed).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant={template.isActive ? "default" : "secondary"}>
                        {template.isActive ? "Active" : "Inactive"}
                      </Badge>
                      {template.isDefault && (
                        <Badge variant="outline" className="text-xs">Default</Badge>
                      )}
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
                          Preview
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Template
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => duplicateTemplate(template)}>
                          <Copy className="mr-2 h-4 w-4" />
                          Duplicate
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {filteredTemplates.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No templates found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || selectedType !== "all" ? 'Try adjusting your search or filters.' : 'Create your first template to streamline communications.'}
            </p>
            {!searchTerm && selectedType === "all" && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Template
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Template Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Template</DialogTitle>
            <DialogDescription>
              Create a reusable template for notes, emails, documents, or other communications.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="templateName">Template Name *</Label>
                  <Input
                    id="templateName"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm(prev => ({ ...prev, name: e.target.value }))}
                    className={formErrors.name ? "border-red-500" : ""}
                    placeholder="e.g., Service Confirmation"
                  />
                  {formErrors.name && (
                    <p className="text-sm text-red-600">{formErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="templateLabel">Label</Label>
                  <Input
                    id="templateLabel"
                    value={templateForm.label}
                    onChange={(e) => setTemplateForm(prev => ({ ...prev, label: e.target.value }))}
                    placeholder="Optional display label"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="templateType">Template Type</Label>
                  <Select value={templateForm.type} onValueChange={(value: Template['type']) => setTemplateForm(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {templateTypes.map(type => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select value={templateForm.category} onValueChange={(value) => setTemplateForm(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger className={formErrors.category ? "border-red-500" : ""}>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.category && (
                    <p className="text-sm text-red-600">{formErrors.category}</p>
                  )}
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={templateForm.description}
                    onChange={(e) => setTemplateForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional description of when to use this template"
                    rows={2}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="content" className="space-y-4 mt-6">
              <div className="grid grid-cols-4 gap-4">
                <div className="col-span-3 space-y-2">
                  <Label htmlFor="content">Template Content *</Label>
                  <Textarea
                    id="content"
                    value={templateForm.content}
                    onChange={(e) => setTemplateForm(prev => ({ ...prev, content: e.target.value }))}
                    className={`min-h-[300px] ${formErrors.content ? "border-red-500" : ""}`}
                    placeholder="Enter your template content here. Use {{variable_name}} for dynamic content."
                  />
                  {formErrors.content && (
                    <p className="text-sm text-red-600">{formErrors.content}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Insert Variables</Label>
                  <div className="space-y-1 max-h-[300px] overflow-y-auto">
                    {commonVariables.map((variable) => (
                      <Button
                        key={variable}
                        variant="outline"
                        size="sm"
                        className="w-full justify-start text-xs"
                        onClick={() => insertVariable(variable)}
                      >
                        {variable}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6 mt-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">Client Settings</h4>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="clientVisible"
                        checked={templateForm.clientVisible}
                        onCheckedChange={(checked) => setTemplateForm(prev => ({ ...prev, clientVisible: checked }))}
                      />
                      <Label htmlFor="clientVisible">Visible to clients</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="clientEmailSharing"
                        checked={templateForm.clientEmailSharing}
                        onCheckedChange={(checked) => setTemplateForm(prev => ({ ...prev, clientEmailSharing: checked }))}
                      />
                      <Label htmlFor="clientEmailSharing">Email to clients</Label>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">Server Settings</h4>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="serverVisible"
                        checked={templateForm.serverVisible}
                        onCheckedChange={(checked) => setTemplateForm(prev => ({ ...prev, serverVisible: checked }))}
                      />
                      <Label htmlFor="serverVisible">Visible to servers</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="serverEmailSharing"
                        checked={templateForm.serverEmailSharing}
                        onCheckedChange={(checked) => setTemplateForm(prev => ({ ...prev, serverEmailSharing: checked }))}
                      />
                      <Label htmlFor="serverEmailSharing">Email to servers</Label>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      checked={templateForm.isActive}
                      onCheckedChange={(checked) => setTemplateForm(prev => ({ ...prev, isActive: checked }))}
                    />
                    <Label htmlFor="isActive">Template is active</Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isDefault"
                      checked={templateForm.isDefault}
                      onCheckedChange={(checked) => setTemplateForm(prev => ({ ...prev, isDefault: checked }))}
                    />
                    <Label htmlFor="isDefault">Set as default template</Label>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-4 border-t">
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
            <Button onClick={handleCreateTemplate} disabled={isCreating}>
              {isCreating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Create Template
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceTemplates;
