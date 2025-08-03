import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from './ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from './ui/table';
import {
  FileText,
  Plus,
  Edit,
  Trash2,
  Save,
  RefreshCw,
  Search,
  Copy,
  Eye,
  Settings,
  Type,
  Hash,
  Calendar,
  DollarSign,
  User,
  Building,
  MapPin,
  Phone,
  Mail,
  FileSpreadsheet,
  ChevronUp,
  ChevronDown,
  GripVertical
} from 'lucide-react';
import { toast } from 'sonner';

interface FormField {
  id: string;
  type: 'text' | 'number' | 'date' | 'textarea' | 'merge' | 'calculated' | 'table' | 'signature';
  label: string;
  placeholder?: string;
  required: boolean;
  defaultValue?: string;
  mergeField?: string; // For merge fields like {{client.name}}
  calculation?: string; // For calculated fields
  width: 'full' | 'half' | 'third' | 'quarter';
  order: number;
}

interface FormTemplate {
  id: string;
  name: string;
  description: string;
  type: 'invoice' | 'affidavit';
  category?: string;
  isActive: boolean;
  isDefault: boolean;
  fields: FormField[];
  headerHtml?: string;
  footerHtml?: string;
  styling?: {
    fontFamily: string;
    fontSize: string;
    color: string;
    backgroundColor: string;
  };
  createdAt: string;
  updatedAt: string;
}

const FormBuilder = () => {
  const [templates, setTemplates] = useState<FormTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<FormTemplate | null>(null);
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<FormTemplate | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'invoice' | 'affidavit'>('all');

  // Field editing states
  const [editingField, setEditingField] = useState<FormField | null>(null);
  const [showFieldDialog, setShowFieldDialog] = useState(false);

  const mergeFields = [
    { category: 'Job', fields: [
      '{{job.id}}', '{{job.clientJobNumber}}', '{{job.serviceType}}', '{{job.priority}}',
      '{{job.amount}}', '{{job.createdAt}}', '{{job.dueDate}}', '{{job.status}}'
    ]},
    { category: 'Client', fields: [
      '{{client.name}}', '{{client.email}}', '{{client.phone}}', '{{client.address}}',
      '{{client.businessName}}', '{{client.contactPerson}}'
    ]},
    { category: 'Recipient', fields: [
      '{{recipient.name}}', '{{recipient.address}}', '{{recipient.phone}}', '{{recipient.email}}'
    ]},
    { category: 'Server', fields: [
      '{{server.name}}', '{{server.license}}', '{{server.phone}}', '{{server.email}}'
    ]},
    { category: 'Workspace', fields: [
      '{{workspace.firmName}}', '{{workspace.ownerName}}', '{{workspace.businessAddress}}',
      '{{workspace.businessPhone}}', '{{workspace.businessEmail}}', '{{workspace.businessLicense}}'
    ]},
    { category: 'System', fields: [
      '{{today}}', '{{invoiceNumber}}', '{{affidavitNumber}}', '{{pageNumber}}'
    ]}
  ];

  const fieldTypes = [
    { value: 'text', label: 'Text Field', icon: Type },
    { value: 'number', label: 'Number Field', icon: Hash },
    { value: 'date', label: 'Date Field', icon: Calendar },
    { value: 'textarea', label: 'Text Area', icon: FileText },
    { value: 'merge', label: 'Merge Field', icon: User },
    { value: 'calculated', label: 'Calculated Field', icon: DollarSign },
    { value: 'table', label: 'Table/Line Items', icon: FileSpreadsheet },
    { value: 'signature', label: 'Signature Field', icon: Edit }
  ];

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to load templates
      const mockTemplates: FormTemplate[] = [
        {
          id: 'invoice-standard',
          name: 'Standard Invoice',
          description: 'Basic invoice template with line items and totals',
          type: 'invoice',
          category: 'Standard',
          isActive: true,
          isDefault: true,
          fields: [
            { id: '1', type: 'merge', label: 'Invoice Number', mergeField: '{{invoiceNumber}}', required: true, width: 'half', order: 1 },
            { id: '2', type: 'merge', label: 'Date', mergeField: '{{today}}', required: true, width: 'half', order: 2 },
            { id: '3', type: 'merge', label: 'Client Name', mergeField: '{{client.name}}', required: true, width: 'full', order: 3 },
            { id: '4', type: 'table', label: 'Service Items', required: true, width: 'full', order: 4 },
            { id: '5', type: 'calculated', label: 'Total Amount', calculation: 'SUM(lineItems)', required: true, width: 'half', order: 5 }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'affidavit-service',
          name: 'Standard Affidavit of Service',
          description: 'Basic affidavit template for process service',
          type: 'affidavit',
          category: 'Service',
          isActive: true,
          isDefault: true,
          fields: [
            { id: '1', type: 'merge', label: 'Case Number', mergeField: '{{job.caseNumber}}', required: true, width: 'full', order: 1 },
            { id: '2', type: 'merge', label: 'Recipient Name', mergeField: '{{recipient.name}}', required: true, width: 'full', order: 2 },
            { id: '3', type: 'merge', label: 'Service Address', mergeField: '{{recipient.address}}', required: true, width: 'full', order: 3 },
            { id: '4', type: 'date', label: 'Date of Service', required: true, width: 'half', order: 4 },
            { id: '5', type: 'textarea', label: 'Description of Service', required: true, width: 'full', order: 5 },
            { id: '6', type: 'signature', label: 'Process Server Signature', required: true, width: 'half', order: 6 }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'affidavit-substitute',
          name: 'Substitute Service Affidavit',
          description: 'Affidavit template for substitute service attempts',
          type: 'affidavit',
          category: 'Substitute',
          isActive: true,
          isDefault: false,
          fields: [
            { id: '1', type: 'merge', label: 'Case Number', mergeField: '{{job.caseNumber}}', required: true, width: 'full', order: 1 },
            { id: '2', type: 'merge', label: 'Defendant Name', mergeField: '{{recipient.name}}', required: true, width: 'full', order: 2 },
            { id: '3', type: 'textarea', label: 'Attempts Made', required: true, width: 'full', order: 3 },
            { id: '4', type: 'text', label: 'Person Served', required: true, width: 'half', order: 4 },
            { id: '5', type: 'text', label: 'Relationship to Defendant', required: true, width: 'half', order: 5 },
            { id: '6', type: 'date', label: 'Date Mailed', required: true, width: 'third', order: 6 },
            { id: '7', type: 'signature', label: 'Process Server Signature', required: true, width: 'half', order: 7 }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ];
      setTemplates(mockTemplates);
    } catch (error) {
      console.error('Failed to load templates:', error);
      toast.error('Failed to load form templates');
    } finally {
      setIsLoading(false);
    }
  };

  const saveTemplate = async (template: FormTemplate) => {
    try {
      // TODO: Implement API call to save template
      const updatedTemplates = templates.map(t => t.id === template.id ? template : t);
      if (!templates.find(t => t.id === template.id)) {
        updatedTemplates.push({ ...template, id: Date.now().toString() });
      }
      setTemplates(updatedTemplates);
      setEditingTemplate(null);
      setShowTemplateDialog(false);
      toast.success('Template saved successfully');
    } catch (error) {
      console.error('Failed to save template:', error);
      toast.error('Failed to save template');
    }
  };

  const deleteTemplate = async (templateId: string) => {
    try {
      setTemplates(prev => prev.filter(t => t.id !== templateId));
      toast.success('Template deleted successfully');
    } catch (error) {
      console.error('Failed to delete template:', error);
      toast.error('Failed to delete template');
    }
  };

  const duplicateTemplate = async (template: FormTemplate) => {
    const newTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (Copy)`,
      isDefault: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setTemplates(prev => [...prev, newTemplate]);
    toast.success('Template duplicated successfully');
  };

  const handleEditTemplate = (template?: FormTemplate) => {
    if (template) {
      setEditingTemplate(template);
    } else {
      setEditingTemplate({
        id: '',
        name: '',
        description: '',
        type: 'invoice',
        isActive: true,
        isDefault: false,
        fields: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    setShowTemplateDialog(true);
  };

  const addField = () => {
    setEditingField({
      id: Date.now().toString(),
      type: 'text',
      label: '',
      required: false,
      width: 'full',
      order: (editingTemplate?.fields.length || 0) + 1
    });
    setShowFieldDialog(true);
  };

  const saveField = (field: FormField) => {
    if (!editingTemplate) return;
    
    const updatedFields = editingTemplate.fields.find(f => f.id === field.id) 
      ? editingTemplate.fields.map(f => f.id === field.id ? field : f)
      : [...editingTemplate.fields, field];
    
    setEditingTemplate({ ...editingTemplate, fields: updatedFields });
    setEditingField(null);
    setShowFieldDialog(false);
  };

  const removeField = (fieldId: string) => {
    if (!editingTemplate) return;
    setEditingTemplate({
      ...editingTemplate,
      fields: editingTemplate.fields.filter(f => f.id !== fieldId)
    });
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (template.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || template.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            Form Templates
          </h2>
          <p className="text-slate-600">Create and manage invoice and affidavit templates</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={loadTemplates} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => handleEditTemplate()}>
            <Plus className="h-4 w-4 mr-2" />
            New Template
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search templates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="invoice">Invoices</SelectItem>
            <SelectItem value="affidavit">Affidavits</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Templates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Template Library</CardTitle>
          <CardDescription>
            Manage your invoice and affidavit templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTemplates.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <p>No templates found</p>
              <p className="text-sm">Create templates to generate professional documents</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Template</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Fields</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTemplates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell>
                      <div className="flex items-center">
                        {template.type === 'invoice' ? (
                          <DollarSign className="h-5 w-5 text-green-600 mr-3" />
                        ) : (
                          <FileText className="h-5 w-5 text-blue-600 mr-3" />
                        )}
                        <div>
                          <div className="font-medium flex items-center">
                            {template.name}
                            {template.isDefault && (
                              <Badge variant="secondary" className="ml-2 text-xs">
                                Default
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                            {template.description}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${
                          template.type === 'invoice' 
                            ? 'border-green-300 text-green-700' 
                            : 'border-blue-300 text-blue-700'
                        }`}
                      >
                        {template.type === 'invoice' ? 'Invoice' : 'Affidavit'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {template.category && (
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-slate-600">
                        {template.fields.length} fields
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={template.isActive ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {template.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setPreviewTemplate(template);
                            setShowPreviewDialog(true);
                          }}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => duplicateTemplate(template)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditTemplate(template)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteTemplate(template.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Template Edit Dialog */}
      <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate?.id ? 'Edit Template' : 'Create New Template'}
            </DialogTitle>
          </DialogHeader>
          {editingTemplate && (
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">Basic Info</TabsTrigger>
                <TabsTrigger value="fields">Fields</TabsTrigger>
                <TabsTrigger value="styling">Styling</TabsTrigger>
              </TabsList>
              
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Template Name</Label>
                    <Input
                      value={editingTemplate.name}
                      onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, name: e.target.value } : null)}
                      placeholder="e.g., Standard Invoice"
                    />
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select
                      value={editingTemplate.type}
                      onValueChange={(value) => setEditingTemplate(prev => prev ? { ...prev, type: value as any } : null)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="invoice">Invoice</SelectItem>
                        <SelectItem value="affidavit">Affidavit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={editingTemplate.description}
                    onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, description: e.target.value } : null)}
                    placeholder="Describe when to use this template"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Input
                      value={editingTemplate.category || ''}
                      onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, category: e.target.value } : null)}
                      placeholder="e.g., Standard, Rush, Court"
                    />
                  </div>
                  <div className="flex items-center space-x-4 pt-6">
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={editingTemplate.isActive}
                        onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, isActive: e.target.checked } : null)}
                        className="rounded"
                      />
                      <span className="text-sm">Active</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={editingTemplate.isDefault}
                        onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, isDefault: e.target.checked } : null)}
                        className="rounded"
                      />
                      <span className="text-sm">Default Template</span>
                    </label>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="fields" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">Form Fields</h3>
                  <Button onClick={addField}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Field
                  </Button>
                </div>

                <div className="space-y-3">
                  {editingTemplate.fields
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <div key={field.id} className="flex items-center justify-between p-3 border rounded-lg bg-slate-50">
                        <div className="flex items-center space-x-3">
                          <GripVertical className="h-4 w-4 text-slate-400" />
                          <div className="flex items-center space-x-2">
                            {fieldTypes.find(t => t.value === field.type)?.icon && (
                              <span className="text-slate-600">
                                {React.createElement(fieldTypes.find(t => t.value === field.type)!.icon, { className: "h-4 w-4" })}
                              </span>
                            )}
                            <span className="font-medium">{field.label}</span>
                            <Badge variant="outline" className="text-xs">
                              {fieldTypes.find(t => t.value === field.type)?.label}
                            </Badge>
                            {field.required && (
                              <Badge variant="destructive" className="text-xs">Required</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingField(field);
                              setShowFieldDialog(true);
                            }}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeField(field.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  
                  {editingTemplate.fields.length === 0 && (
                    <div className="text-center py-8 text-slate-500">
                      <FileText className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      <p>No fields added yet</p>
                      <p className="text-sm">Click "Add Field" to start building your template</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="styling" className="space-y-4">
                <div>
                  <Label>Header HTML (Optional)</Label>
                  <Textarea
                    value={editingTemplate.headerHtml || ''}
                    onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, headerHtml: e.target.value } : null)}
                    placeholder="Custom HTML for document header"
                    rows={4}
                    className="font-mono text-sm"
                  />
                </div>
                
                <div>
                  <Label>Footer HTML (Optional)</Label>
                  <Textarea
                    value={editingTemplate.footerHtml || ''}
                    onChange={(e) => setEditingTemplate(prev => prev ? { ...prev, footerHtml: e.target.value } : null)}
                    placeholder="Custom HTML for document footer"
                    rows={4}
                    className="font-mono text-sm"
                  />
                </div>
              </TabsContent>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowTemplateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={() => editingTemplate && saveTemplate(editingTemplate)}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Template
                </Button>
              </div>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Field Edit Dialog */}
      <Dialog open={showFieldDialog} onOpenChange={setShowFieldDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingField?.id && editingTemplate?.fields.find(f => f.id === editingField.id) ? 'Edit Field' : 'Add Field'}
            </DialogTitle>
          </DialogHeader>
          {editingField && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Field Type</Label>
                  <Select
                    value={editingField.type}
                    onValueChange={(value) => setEditingField(prev => prev ? { ...prev, type: value as any } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {fieldTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center">
                            <type.icon className="h-4 w-4 mr-2" />
                            {type.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Width</Label>
                  <Select
                    value={editingField.width}
                    onValueChange={(value) => setEditingField(prev => prev ? { ...prev, width: value as any } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full">Full Width</SelectItem>
                      <SelectItem value="half">Half Width</SelectItem>
                      <SelectItem value="third">Third Width</SelectItem>
                      <SelectItem value="quarter">Quarter Width</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Label</Label>
                <Input
                  value={editingField.label}
                  onChange={(e) => setEditingField(prev => prev ? { ...prev, label: e.target.value } : null)}
                  placeholder="Field label"
                />
              </div>

              {editingField.type === 'merge' && (
                <div>
                  <Label>Merge Field</Label>
                  <Select
                    value={editingField.mergeField || ''}
                    onValueChange={(value) => setEditingField(prev => prev ? { ...prev, mergeField: value } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select merge field" />
                    </SelectTrigger>
                    <SelectContent>
                      {mergeFields.map(category => (
                        <div key={category.category}>
                          <div className="px-2 py-1 text-xs font-medium text-slate-500 bg-slate-100">
                            {category.category}
                          </div>
                          {category.fields.map(field => (
                            <SelectItem key={field} value={field}>
                              {field}
                            </SelectItem>
                          ))}
                        </div>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {(editingField.type === 'text' || editingField.type === 'textarea') && (
                <div>
                  <Label>Placeholder</Label>
                  <Input
                    value={editingField.placeholder || ''}
                    onChange={(e) => setEditingField(prev => prev ? { ...prev, placeholder: e.target.value } : null)}
                    placeholder="Placeholder text"
                  />
                </div>
              )}

              {editingField.type === 'calculated' && (
                <div>
                  <Label>Calculation</Label>
                  <Input
                    value={editingField.calculation || ''}
                    onChange={(e) => setEditingField(prev => prev ? { ...prev, calculation: e.target.value } : null)}
                    placeholder="e.g., SUM(lineItems), job.amount * 1.08"
                  />
                </div>
              )}

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="fieldRequired"
                  checked={editingField.required}
                  onChange={(e) => setEditingField(prev => prev ? { ...prev, required: e.target.checked } : null)}
                  className="rounded"
                />
                <Label htmlFor="fieldRequired">Required field</Label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowFieldDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={() => editingField && saveField(editingField)}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Field
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Template Preview: {previewTemplate?.name}</DialogTitle>
          </DialogHeader>
          {previewTemplate && (
            <div className="bg-white border rounded-lg p-6 space-y-4">
              <div className="border-b pb-4">
                <h3 className="text-lg font-bold">{previewTemplate.name}</h3>
                <p className="text-sm text-slate-600">{previewTemplate.description}</p>
              </div>
              
              <div className="space-y-4">
                {previewTemplate.fields
                  .sort((a, b) => a.order - b.order)
                  .map((field) => (
                    <div key={field.id} className={`${
                      field.width === 'half' ? 'w-1/2' : 
                      field.width === 'third' ? 'w-1/3' : 
                      field.width === 'quarter' ? 'w-1/4' : 'w-full'
                    } ${field.width !== 'full' ? 'inline-block pr-4' : ''}`}>
                      <div className="border rounded p-3 bg-slate-50">
                        <div className="flex items-center space-x-2 mb-1">
                          {fieldTypes.find(t => t.value === field.type)?.icon && (
                            <span className="text-slate-600">
                              {React.createElement(fieldTypes.find(t => t.value === field.type)!.icon, { className: "h-3 w-3" })}
                            </span>
                          )}
                          <label className="text-sm font-medium text-slate-700">
                            {field.label}
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                          </label>
                        </div>
                        <div className="text-xs text-slate-500">
                          {field.type === 'merge' && field.mergeField && (
                            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">
                              {field.mergeField}
                            </span>
                          )}
                          {field.type === 'calculated' && field.calculation && (
                            <span className="bg-green-100 text-green-700 px-2 py-1 rounded">
                              = {field.calculation}
                            </span>
                          )}
                          {field.type === 'table' && (
                            <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded">
                              Table with line items
                            </span>
                          )}
                          {(field.type === 'text' || field.type === 'textarea') && (
                            <span className="text-slate-400">{field.placeholder || 'User input field'}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FormBuilder;
