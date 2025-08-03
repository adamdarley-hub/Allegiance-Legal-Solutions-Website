import React, { useState, useEffect, useRef } from 'react';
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
  GripVertical,
  Layout,
  Palette,
  Monitor,
  Smartphone,
  Tablet,
  Undo,
  Redo,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight
} from 'lucide-react';
import { toast } from 'sonner';

interface FormField {
  id: string;
  type: 'text' | 'number' | 'date' | 'textarea' | 'merge' | 'calculated' | 'table' | 'signature' | 'heading' | 'paragraph' | 'image';
  label: string;
  placeholder?: string;
  required: boolean;
  defaultValue?: string;
  mergeField?: string;
  calculation?: string;
  width: 'full' | 'half' | 'third' | 'quarter';
  order: number;
  position?: {
    x: number;
    y: number;
    absolute?: boolean;
  };
  styling?: {
    fontSize?: string;
    fontWeight?: string;
    color?: string;
    backgroundColor?: string;
    textAlign?: 'left' | 'center' | 'right';
    padding?: string;
    margin?: string;
    border?: string;
    display?: 'block' | 'inline' | 'inline-block';
    float?: 'left' | 'right' | 'none';
  };
  content?: string; // For headings, paragraphs, etc.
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
    pageSize: 'letter' | 'a4' | 'legal';
    margins: string;
  };
  createdAt: string;
  updatedAt: string;
}

const VisualFormBuilder = () => {
  const [templates, setTemplates] = useState<FormTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<FormTemplate | null>(null);
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'invoice' | 'affidavit'>('all');
  
  // Visual editor states
  const [isVisualMode, setIsVisualMode] = useState(true);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [draggedFieldId, setDraggedFieldId] = useState<string | null>(null);
  const [showFieldLibrary, setShowFieldLibrary] = useState(true);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState(100);

  const editorRef = useRef<HTMLDivElement>(null);

  const mergeFields = [
    { category: 'Job (Actual Fields)', fields: [
      '{{job.id}}', '{{job.clientJobNumber}}', '{{job.status}}', '{{job.priority}}',
      '{{job.serviceType}}', '{{job.createdAt}}', '{{job.updatedAt}}'
    ]},
    { category: 'Client (Actual Fields)', fields: [
      '{{client.id}}', '{{client.name}}', '{{client.contactName}}', '{{client.email}}',
      '{{client.phone}}', '{{client.address}}', '{{client.status}}', '{{client.billingAddress}}',
      '{{client.firstName}}', '{{client.lastName}}', '{{client.companyPhone}}',
      '{{client.companyAddress}}', '{{client.companyCity}}', '{{client.companyState}}',
      '{{client.companyZip}}', '{{client.createdAt}}', '{{client.updatedAt}}'
    ]},
    { category: 'Recipient (Actual Fields)', fields: [
      '{{recipient.name}}', '{{recipient.address}}', '{{recipient.phone}}',
      '{{recipient.email}}', '{{recipient.description}}'
    ]},
    { category: 'Server (Actual Fields)', fields: [
      '{{server.id}}', '{{server.name}}', '{{server.firstName}}', '{{server.lastName}}',
      '{{server.companyName}}', '{{server.email}}', '{{server.phone}}', '{{server.address}}',
      '{{server.city}}', '{{server.state}}', '{{server.zipCode}}', '{{server.hourlyRate}}',
      '{{server.serviceAreas}}', '{{server.specializations}}', '{{server.certifications}}',
      '{{server.status}}', '{{server.rating}}', '{{server.completedJobs}}', '{{server.totalEarnings}}',
      '{{server.createdAt}}', '{{server.updatedAt}}'
    ]},
    { category: 'Workspace (Actual Fields)', fields: [
      '{{workspace.id}}', '{{workspace.firmName}}', '{{workspace.slug}}', '{{workspace.ownerName}}',
      '{{workspace.ownerEmail}}', '{{workspace.ownerPhone}}', '{{workspace.businessAddress}}',
      '{{workspace.businessPhone}}', '{{workspace.businessWebsite}}', '{{workspace.businessLicense}}',
      '{{workspace.logoUrl}}', '{{workspace.primaryColor}}', '{{workspace.secondaryColor}}',
      '{{workspace.subscriptionPlanId}}', '{{workspace.subscriptionStatus}}', '{{workspace.currentJobsThisMonth}}',
      '{{workspace.totalJobsAllTime}}', '{{workspace.totalRevenue}}', '{{workspace.allowHiveJobs}}',
      '{{workspace.autoAssignJobs}}', '{{workspace.emailNotifications}}', '{{workspace.smsNotifications}}',
      '{{workspace.status}}', '{{workspace.isVerified}}'
    ]},
    { category: 'Common Service Fields', fields: [
      '{{service.dateOfService}}', '{{service.timeOfService}}', '{{service.serviceLocation}}',
      '{{service.county}}', '{{service.state}}', '{{service.methodOfService}}',
      '{{service.personServed}}', '{{service.relationshipToDefendant}}', '{{service.witnessName}}',
      '{{service.witnessAddress}}', '{{service.mileage}}', '{{service.expenses}}'
    ]},
    { category: 'System', fields: [
      '{{today}}', '{{currentTime}}', '{{invoiceNumber}}', '{{affidavitNumber}}',
      '{{pageNumber}}', '{{documentId}}', '{{printDate}}', '{{formattedDate}}',
      '{{currentUser}}', '{{workspaceName}}'
    ]}
  ];

  const fieldTypes = [
    { value: 'heading', label: 'Heading', icon: Type, category: 'Layout' },
    { value: 'paragraph', label: 'Paragraph', icon: FileText, category: 'Layout' },
    { value: 'text', label: 'Text Input', icon: Type, category: 'Input' },
    { value: 'number', label: 'Number Input', icon: Hash, category: 'Input' },
    { value: 'date', label: 'Date Input', icon: Calendar, category: 'Input' },
    { value: 'textarea', label: 'Text Area', icon: FileText, category: 'Input' },
    { value: 'merge', label: 'Merge Field', icon: User, category: 'Dynamic' },
    { value: 'calculated', label: 'Calculated Field', icon: DollarSign, category: 'Dynamic' },
    { value: 'table', label: 'Table/Line Items', icon: FileSpreadsheet, category: 'Layout' },
    { value: 'signature', label: 'Signature Field', icon: Edit, category: 'Input' }
  ];

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      // Basic templates that users can fully customize
      const mockTemplates: FormTemplate[] = [
        {
          id: 'blank-affidavit',
          name: 'Blank Affidavit Template',
          description: 'Start with a blank template - add any fields you need',
          type: 'affidavit',
          category: 'Basic',
          isActive: true,
          isDefault: true,
          fields: [
            {
              id: '1',
              type: 'heading',
              label: 'Document Title',
              content: 'AFFIDAVIT OF SERVICE',
              required: false,
              width: 'full',
              order: 1,
              styling: {
                fontSize: '16px',
                fontWeight: 'bold',
                textAlign: 'center',
                margin: '20px 0'
              }
            },
            {
              id: '2',
              type: 'paragraph',
              label: 'Sample Text',
              content: 'Add your document content here. Click to edit this text or add merge fields.',
              required: false,
              width: 'full',
              order: 2,
              styling: {
                fontSize: '12px',
                margin: '15px 0'
              }
            }
          ],
          styling: {
            fontFamily: 'Times New Roman, serif',
            fontSize: '12px',
            color: '#000000',
            backgroundColor: '#ffffff',
            pageSize: 'letter',
            margins: '1in'
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'basic-invoice',
          name: 'Basic Invoice Template',
          description: 'Simple invoice template - fully customizable',
          type: 'invoice',
          category: 'Basic',
          isActive: true,
          isDefault: false,
          fields: [
            {
              id: '1',
              type: 'heading',
              label: 'Document Title',
              content: 'INVOICE',
              required: false,
              width: 'full',
              order: 1,
              styling: {
                fontSize: '24px',
                fontWeight: 'bold',
                textAlign: 'center',
                margin: '20px 0'
              }
            },
            {
              id: '2',
              type: 'merge',
              label: 'Invoice Number',
              mergeField: '{{system.invoiceNumber}}',
              required: true,
              width: 'half',
              order: 2,
              styling: {
                fontSize: '12px',
                backgroundColor: '#dbeafe',
                padding: '4px 8px'
              }
            },
            {
              id: '3',
              type: 'merge',
              label: 'Invoice Date',
              mergeField: '{{today}}',
              required: true,
              width: 'half',
              order: 3,
              styling: {
                fontSize: '12px',
                backgroundColor: '#dbeafe',
                padding: '4px 8px'
              }
            }
          ],
          styling: {
            fontFamily: 'Arial, sans-serif',
            fontSize: '12px',
            color: '#000000',
            backgroundColor: '#ffffff',
            pageSize: 'letter',
            margins: '1in'
          },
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

  const addField = (fieldType: string) => {
    if (!editingTemplate) return;

    const newField: FormField = {
      id: Date.now().toString(),
      type: fieldType as any,
      label: `New ${fieldTypes.find(t => t.value === fieldType)?.label}`,
      required: false,
      width: 'full',
      order: editingTemplate.fields.length + 1,
      content: fieldType === 'heading' ? 'New Heading' : fieldType === 'paragraph' ? 'New paragraph content' : undefined
    };

    setEditingTemplate({
      ...editingTemplate,
      fields: [...editingTemplate.fields, newField]
    });
    setSelectedFieldId(newField.id);
    setShowFieldLibrary(false);
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    if (!editingTemplate) return;

    setEditingTemplate({
      ...editingTemplate,
      fields: editingTemplate.fields.map(field =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
    });
  };

  const removeField = (fieldId: string) => {
    if (!editingTemplate) return;
    
    setEditingTemplate({
      ...editingTemplate,
      fields: editingTemplate.fields.filter(f => f.id !== fieldId)
    });
    if (selectedFieldId === fieldId) {
      setSelectedFieldId(null);
    }
  };

  const duplicateField = (fieldId: string) => {
    if (!editingTemplate) return;

    const fieldToDuplicate = editingTemplate.fields.find(f => f.id === fieldId);
    if (!fieldToDuplicate) return;

    const newField = {
      ...fieldToDuplicate,
      id: Date.now().toString(),
      label: `${fieldToDuplicate.label} (Copy)`,
      order: editingTemplate.fields.length + 1
    };

    setEditingTemplate({
      ...editingTemplate,
      fields: [...editingTemplate.fields, newField]
    });
  };

  const getFieldPreview = (field: FormField) => {
    const display = field.styling?.display || 'block';
    const isInline = display === 'inline';
    const isInlineBlock = display === 'inline-block';
    const float = field.styling?.float || 'none';

    const baseClasses = isInline ? "relative" : "border rounded p-3 bg-white relative transition-all duration-200 hover:shadow-md";
    const selectedClasses = selectedFieldId === field.id ? "ring-2 ring-blue-500 shadow-lg" : "";
    const widthClasses = {
      full: isInlineBlock ? "w-full" : "w-full",
      half: isInlineBlock ? "w-1/2" : "w-1/2",
      third: isInlineBlock ? "w-1/3" : "w-1/3",
      quarter: isInlineBlock ? "w-1/4" : "w-1/4"
    };

    const fieldStyle = {
      fontSize: field.styling?.fontSize || '12px',
      fontWeight: field.styling?.fontWeight || 'normal',
      color: field.styling?.color || '#000000',
      backgroundColor: field.styling?.backgroundColor || 'transparent',
      textAlign: field.styling?.textAlign || 'left',
      padding: field.styling?.padding || (isInline ? '2px 4px' : '8px'),
      margin: field.styling?.margin || (isInline ? '0 2px' : '4px 0'),
      border: isInline ? 'none' : (field.styling?.border || '1px solid #d1d5db'),
      display: display,
      float: float !== 'none' ? float : undefined,
      verticalAlign: isInline ? 'baseline' : undefined
    } as React.CSSProperties;

    const handleFieldClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedFieldId(field.id);
    };

    const handleFieldDoubleClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (field.type === 'heading' || field.type === 'paragraph') {
        // Enable inline editing for text content
        const element = e.target as HTMLElement;
        element.contentEditable = 'true';
        element.focus();
      }
    };

    const handleContentBlur = (e: React.FocusEvent<HTMLElement>) => {
      const newContent = e.target.textContent || '';
      updateField(field.id, { content: newContent });
      e.target.contentEditable = 'false';
    };

    switch (field.type) {
      case 'heading':
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onDoubleClick={handleFieldDoubleClick}
          >
            <h3
              style={fieldStyle}
              onBlur={handleContentBlur}
              suppressContentEditableWarning={true}
            >
              {field.content || 'Heading Text'}
            </h3>
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      case 'paragraph':
        // Function to render content with merge fields highlighted
        const renderContentWithMergeFields = (content: string) => {
          if (!content) return 'Add your document content here. Click to edit this text or add merge fields.';

          // Split content by merge field pattern and render with highlighting
          const parts = content.split(/({{[^}]+}})/g);
          return parts.map((part, index) => {
            if (part.match(/{{[^}]+}}/)) {
              return (
                <span key={index} className="bg-blue-100 text-blue-800 px-1 py-0.5 rounded mx-0.5">
                  {part}
                </span>
              );
            }
            return part;
          });
        };

        if (isInline || isInlineBlock) {
          return (
            <span
              className={`${selectedClasses} cursor-pointer`}
              onClick={handleFieldClick}
              onDoubleClick={handleFieldDoubleClick}
              style={{
                ...fieldStyle,
                display: isInlineBlock ? 'inline-block' : 'inline',
                verticalAlign: 'top'
              }}
            >
              <span
                onBlur={handleContentBlur}
                suppressContentEditableWarning={true}
              >
                {renderContentWithMergeFields(field.content || '')}
              </span>
              {selectedFieldId === field.id && (
                <span className="absolute z-10 -top-6 -right-2 flex space-x-1 bg-white rounded shadow-lg p-1">
                  <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </span>
              )}
            </span>
          );
        }
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onDoubleClick={handleFieldDoubleClick}
            style={{
              ...fieldStyle,
              float: float !== 'none' ? float : undefined,
              marginBottom: '8px'
            }}
          >
            <div
              style={{
                fontSize: fieldStyle.fontSize,
                fontWeight: fieldStyle.fontWeight,
                color: fieldStyle.color,
                textAlign: fieldStyle.textAlign,
                lineHeight: '1.5'
              }}
              onBlur={handleContentBlur}
              suppressContentEditableWarning={true}
            >
              {renderContentWithMergeFields(field.content || '')}
            </div>
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      case 'merge':
        if (isInline) {
          return (
            <span
              className={`cursor-pointer ${selectedClasses} bg-blue-100 text-blue-800 px-1 py-0.5 rounded`}
              onClick={handleFieldClick}
              style={fieldStyle}
            >
              {field.mergeField ? field.mergeField.replace(/[{}]/g, '') : 'merge.field'}
              {selectedFieldId === field.id && (
                <span className="absolute z-10 -top-6 -right-2 flex space-x-1 bg-white rounded shadow-lg p-1">
                  <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </span>
              )}
            </span>
          );
        }
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            style={{ float: float !== 'none' ? float : undefined }}
          >
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div
              style={fieldStyle}
              className="bg-blue-50 border-blue-200 text-blue-800 px-3 py-2 rounded"
            >
              {field.mergeField || '{{merge.field}}'}
            </div>
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      case 'text':
      case 'number':
      case 'date':
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
          >
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type={field.type}
              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
              style={fieldStyle}
              className="w-full border rounded px-3 py-2"
              readOnly
            />
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      case 'textarea':
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
          >
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <textarea
              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
              style={fieldStyle}
              className="w-full border rounded px-3 py-2 h-24"
              readOnly
            />
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      case 'signature':
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
          >
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div
              style={fieldStyle}
              className="border-2 border-dashed border-gray-300 h-20 flex items-center justify-center text-gray-500"
            >
              <Edit className="h-6 w-6 mr-2" />
              Signature Area
            </div>
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      case 'table':
        return (
          <div
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
          >
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div style={fieldStyle} className="border rounded">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Description</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Qty</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Rate</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-3 py-2 text-sm text-gray-500">Service Item 1</td>
                    <td className="px-3 py-2 text-sm text-gray-500">1</td>
                    <td className="px-3 py-2 text-sm text-gray-500">$50.00</td>
                    <td className="px-3 py-2 text-sm text-gray-500">$50.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {selectedFieldId === field.id && (
              <div className="absolute -top-2 -right-2 flex space-x-1">
                <Button size="sm" variant="outline" onClick={() => duplicateField(field.id)}>
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeField(field.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses}`}>
            <div className="text-center text-gray-500 py-4">
              Unknown field type: {field.type}
            </div>
          </div>
        );
    }
  };

  const selectedField = editingTemplate?.fields.find(f => f.id === selectedFieldId);

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (template.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || template.type === filterType;
    return matchesSearch && matchesType;
  });

  const saveTemplate = async (template: FormTemplate) => {
    try {
      const updatedTemplates = templates.map(t => t.id === template.id ? template : t);
      if (!templates.find(t => t.id === template.id)) {
        updatedTemplates.push({ ...template, id: Date.now().toString() });
      }
      setTemplates(updatedTemplates);
      toast.success('Template saved successfully');
    } catch (error) {
      console.error('Failed to save template:', error);
      toast.error('Failed to save template');
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Main Interface */}
      {!editingTemplate ? (
        /* Template Library View */
        <div className="space-y-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center">
                <Layout className="h-5 w-5 mr-2" />
                Visual Form Builder
              </h2>
              <p className="text-slate-600">Create professional documents with visual editing</p>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" onClick={loadTemplates} disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button onClick={() => {
                setEditingTemplate({
                  id: '',
                  name: 'New Template',
                  description: '',
                  type: 'affidavit',
                  isActive: true,
                  isDefault: false,
                  fields: [],
                  styling: {
                    fontFamily: 'Times New Roman, serif',
                    fontSize: '12px',
                    color: '#000000',
                    backgroundColor: '#ffffff',
                    pageSize: 'letter',
                    margins: '1in'
                  },
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                });
                setShowFieldLibrary(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                New Template
              </Button>
            </div>
          </div>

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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => (
              <Card key={template.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center">
                      {template.type === 'invoice' ? (
                        <DollarSign className="h-5 w-5 text-green-600 mr-2" />
                      ) : (
                        <FileText className="h-5 w-5 text-blue-600 mr-2" />
                      )}
                      {template.name}
                    </CardTitle>
                    {template.isDefault && (
                      <Badge variant="secondary" className="text-xs">Default</Badge>
                    )}
                  </div>
                  <CardDescription>{template.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {template.fields.length} fields
                      </Badge>
                      {template.category && (
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                      )}
                    </div>
                    <Badge variant={template.isActive ? "default" : "secondary"} className="text-xs">
                      {template.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setEditingTemplate(template);
                        setShowFieldLibrary(true);
                      }}
                    >
                      <Edit className="h-3 w-3 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newTemplate = {
                          ...template,
                          id: Date.now().toString(),
                          name: `${template.name} (Copy)`,
                          isDefault: false,
                          createdAt: new Date().toISOString(),
                          updatedAt: new Date().toISOString()
                        };
                        setTemplates(prev => [...prev, newTemplate]);
                        toast.success('Template duplicated');
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        /* Visual Editor View */
        <div className="flex h-full">
          {/* Left Panel - Field Library */}
          <div className={`${showFieldLibrary ? 'w-64' : 'w-12'} bg-slate-50 border-r border-slate-200 transition-all duration-300 flex flex-col`}>
            <div className="p-3 border-b border-slate-200">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFieldLibrary(!showFieldLibrary)}
                className="w-full justify-start"
              >
                <Plus className="h-4 w-4 mr-2" />
                {showFieldLibrary ? 'Hide Fields' : ''}
              </Button>
            </div>
            
            {showFieldLibrary && (
              <div className="flex-1 overflow-y-auto p-3">
                <div className="space-y-4">
                  {Object.entries(fieldTypes.reduce((acc, field) => {
                    const category = field.category;
                    if (!acc[category]) {
                      acc[category] = [];
                    }
                    acc[category].push(field);
                    return acc;
                  }, {} as Record<string, typeof fieldTypes>)).map(([category, fields]) => (
                    <div key={category}>
                      <h4 className="text-xs font-medium text-slate-600 mb-2">{category}</h4>
                      <div className="space-y-1">
                        {fields.map((field) => (
                          <Button
                            key={field.value}
                            variant="ghost"
                            size="sm"
                            className="w-full justify-start text-xs"
                            onClick={() => addField(field.value)}
                          >
                            <field.icon className="h-3 w-3 mr-2" />
                            {field.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Center Panel - Visual Editor */}
          <div className="flex-1 flex flex-col bg-gray-100">
            {/* Editor Toolbar */}
            <div className="bg-white border-b border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingTemplate(null)}
                  >
                    ← Back to Library
                  </Button>
                  <div className="h-4 w-px bg-slate-300" />
                  <Input
                    value={editingTemplate.name}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    className="w-64"
                  />
                </div>
                
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1 bg-slate-100 rounded-lg p-1">
                    <Button
                      variant={previewMode === 'desktop' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setPreviewMode('desktop')}
                    >
                      <Monitor className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={previewMode === 'tablet' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setPreviewMode('tablet')}
                    >
                      <Tablet className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={previewMode === 'mobile' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setPreviewMode('mobile')}
                    >
                      <Smartphone className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    <Button variant="outline" size="sm">
                      <Undo className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Redo className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <Button onClick={() => editingTemplate && saveTemplate(editingTemplate)}>
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                </div>
              </div>
            </div>

            {/* Document Canvas */}
            <div className="flex-1 overflow-auto p-8" style={{ zoom: `${zoom}%` }}>
              <div
                className={`mx-auto bg-white shadow-lg ${
                  previewMode === 'desktop' ? 'max-w-4xl' :
                  previewMode === 'tablet' ? 'max-w-2xl' :
                  'max-w-md'
                }`}
                style={{
                  minHeight: '11in',
                  fontFamily: editingTemplate.styling?.fontFamily || 'Times New Roman, serif',
                  fontSize: editingTemplate.styling?.fontSize || '12px',
                  color: editingTemplate.styling?.color || '#000000',
                  backgroundColor: editingTemplate.styling?.backgroundColor || '#ffffff'
                }}
                onClick={() => setSelectedFieldId(null)}
              >
                <div className="p-8">
                  {/* All fields are editable - no hardcoded content */}
                  {editingTemplate.fields.length > 0 ? (
                    <div className="space-y-2">
                      {editingTemplate.fields
                        .sort((a, b) => a.order - b.order)
                        .reduce((acc, field, index, array) => {
                          // Check if this field and adjacent fields should be inline
                          const display = field.styling?.display || 'block';
                          const isInline = display === 'inline';
                          const isInlineBlock = display === 'inline-block';
                          const float = field.styling?.float || 'none';
                          const nextField = array[index + 1];
                          const nextDisplay = nextField?.styling?.display || 'block';
                          const nextIsInline = nextDisplay === 'inline';

                          if (isInline) {
                            // Start a new inline group or add to existing
                            if (acc.length === 0 || acc[acc.length - 1].type !== 'inline') {
                              acc.push({ type: 'inline', fields: [field] });
                            } else {
                              acc[acc.length - 1].fields.push(field);
                            }

                            // If next field is not inline, close the group
                            if (!nextIsInline) {
                              acc[acc.length - 1].closed = true;
                            }
                          } else if (isInlineBlock || float !== 'none') {
                            // Inline-block or floated elements
                            acc.push({ type: 'flex', field });
                          } else {
                            // Block level element
                            acc.push({ type: 'block', field });
                          }

                          return acc;
                        }, [] as Array<{ type: 'inline' | 'block' | 'flex', fields?: FormField[], field?: FormField, closed?: boolean }>)
                        .map((group, groupIndex, array) => {
                          const nextGroup = array[groupIndex + 1];
                          const needsClearfix = group.field?.styling?.float !== 'none' &&
                                              (!nextGroup || nextGroup.field?.styling?.float === 'none');

                          return (
                            <div key={groupIndex}>
                              {group.type === 'inline' ? (
                                <div className="leading-relaxed">
                                  {group.fields?.map((field) => (
                                    <span key={field.id}>
                                      {getFieldPreview(field)}
                                    </span>
                                  ))}
                                </div>
                              ) : group.type === 'flex' ? (
                                <>
                                  {getFieldPreview(group.field!)}
                                  {needsClearfix && <div className="clear-both"></div>}
                                </>
                              ) : (
                                <>
                                  {getFieldPreview(group.field!)}
                                  {needsClearfix && <div className="clear-both"></div>}
                                </>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-slate-400">
                      <FileText className="h-16 w-16 mx-auto mb-4" />
                      <h3 className="text-lg font-medium">Start Building Your Document</h3>
                      <p className="mt-2">Click any field type from the left panel or use the buttons below</p>
                      <div className="flex flex-wrap justify-center gap-2 mt-6">
                        <Button
                          variant="outline"
                          onClick={() => addField('heading')}
                        >
                          <Type className="h-4 w-4 mr-2" />
                          Add Heading
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => addField('paragraph')}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Add Text
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => addField('merge')}
                        >
                          <User className="h-4 w-4 mr-2" />
                          Add Data Field
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => addField('signature')}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Add Signature
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Properties */}
          <div className="w-80 bg-white border-l border-slate-200 overflow-y-auto">
            <div className="p-4">
              <Tabs defaultValue="field" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="field">Field</TabsTrigger>
                  <TabsTrigger value="document">Document</TabsTrigger>
                </TabsList>
                
                <TabsContent value="field" className="space-y-4">
                  {selectedField ? (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-lg font-medium mb-4">Field Properties</h3>
                        
                        <div className="space-y-3">
                          <div>
                            <Label>Label</Label>
                            <Input
                              value={selectedField.label}
                              onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                            />
                          </div>
                          
                          {(selectedField.type === 'heading' || selectedField.type === 'paragraph') && (
                            <div>
                              <Label>Content</Label>
                              <Textarea
                                value={selectedField.content || ''}
                                onChange={(e) => updateField(selectedField.id, { content: e.target.value })}
                                rows={4}
                                placeholder="Add your document content here. Click to edit this text or add merge fields. {{job.status}}"
                              />
                              <div className="mt-2">
                                <Label className="text-xs">Insert Merge Field</Label>
                                <Select
                                  value=""
                                  onValueChange={(value) => {
                                    const currentContent = selectedField.content || '';
                                    const newContent = currentContent + value;
                                    updateField(selectedField.id, { content: newContent });
                                  }}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a merge field to insert" />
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
                            </div>
                          )}
                          
                          {selectedField.type === 'merge' && (
                            <div>
                              <Label>Merge Field</Label>
                              <Select
                                value={selectedField.mergeField || ''}
                                onValueChange={(value) => updateField(selectedField.id, { mergeField: value })}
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
                          
                          <div>
                            <Label>Width</Label>
                            <Select
                              value={selectedField.width}
                              onValueChange={(value) => updateField(selectedField.id, { width: value as any })}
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

                          <div>
                            <Label>Float Position</Label>
                            <Select
                              value={selectedField.styling?.float || 'none'}
                              onValueChange={(value) => updateField(selectedField.id, {
                                styling: { ...selectedField.styling, float: value as 'left' | 'right' | 'none' }
                              })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No Float</SelectItem>
                                <SelectItem value="left">Float Left</SelectItem>
                                <SelectItem value="right">Float Right</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id="fieldRequired"
                              checked={selectedField.required}
                              onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                              className="rounded"
                            />
                            <Label htmlFor="fieldRequired">Required field</Label>
                          </div>
                        </div>
                      </div>
                      
                      {/* Styling Options */}
                      <div className="border-t pt-4">
                        <h4 className="font-medium mb-3">Styling</h4>
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-xs">Font Size</Label>
                              <Input
                                value={selectedField.styling?.fontSize || '12px'}
                                onChange={(e) => updateField(selectedField.id, {
                                  styling: { ...selectedField.styling, fontSize: e.target.value }
                                })}
                                placeholder="12px"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Font Weight</Label>
                              <Select
                                value={selectedField.styling?.fontWeight || 'normal'}
                                onValueChange={(value) => updateField(selectedField.id, {
                                  styling: { ...selectedField.styling, fontWeight: value }
                                })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="normal">Normal</SelectItem>
                                  <SelectItem value="bold">Bold</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          
                          <div>
                            <Label className="text-xs">Text Align</Label>
                            <div className="flex space-x-1 mt-1">
                              <Button
                                variant={selectedField.styling?.textAlign === 'left' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => updateField(selectedField.id, {
                                  styling: { ...selectedField.styling, textAlign: 'left' }
                                })}
                              >
                                <AlignLeft className="h-3 w-3" />
                              </Button>
                              <Button
                                variant={selectedField.styling?.textAlign === 'center' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => updateField(selectedField.id, {
                                  styling: { ...selectedField.styling, textAlign: 'center' }
                                })}
                              >
                                <AlignCenter className="h-3 w-3" />
                              </Button>
                              <Button
                                variant={selectedField.styling?.textAlign === 'right' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => updateField(selectedField.id, {
                                  styling: { ...selectedField.styling, textAlign: 'right' }
                                })}
                              >
                                <AlignRight className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          <div>
                            <Label className="text-xs">Display Style</Label>
                            <Select
                              value={selectedField.styling?.display || 'block'}
                              onValueChange={(value) => updateField(selectedField.id, {
                                styling: { ...selectedField.styling, display: value as 'block' | 'inline' | 'inline-block' }
                              })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="block">Block (New Line)</SelectItem>
                                <SelectItem value="inline">Inline (Same Line)</SelectItem>
                                <SelectItem value="inline-block">Inline Block (Side by Side)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-xs">Margin Top</Label>
                              <Input
                                value={selectedField.styling?.margin?.split(' ')[0] || '0px'}
                                onChange={(e) => {
                                  const margins = selectedField.styling?.margin?.split(' ') || ['0px', '0px', '0px', '0px'];
                                  margins[0] = e.target.value;
                                  updateField(selectedField.id, {
                                    styling: { ...selectedField.styling, margin: margins.join(' ') }
                                  });
                                }}
                                placeholder="0px"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Margin Bottom</Label>
                              <Input
                                value={selectedField.styling?.margin?.split(' ')[2] || '0px'}
                                onChange={(e) => {
                                  const margins = selectedField.styling?.margin?.split(' ') || ['0px', '0px', '0px', '0px'];
                                  margins[2] = e.target.value;
                                  updateField(selectedField.id, {
                                    styling: { ...selectedField.styling, margin: margins.join(' ') }
                                  });
                                }}
                                placeholder="0px"
                              />
                            </div>
                          </div>

                          <div>
                            <Label className="text-xs">Background Color</Label>
                            <Input
                              type="color"
                              value={selectedField.styling?.backgroundColor || '#ffffff'}
                              onChange={(e) => updateField(selectedField.id, {
                                styling: { ...selectedField.styling, backgroundColor: e.target.value }
                              })}
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Text Color</Label>
                            <Input
                              type="color"
                              value={selectedField.styling?.color || '#000000'}
                              onChange={(e) => updateField(selectedField.id, {
                                styling: { ...selectedField.styling, color: e.target.value }
                              })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <Settings className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      <p>Select a field to edit its properties</p>
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="document" className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-4">Document Settings</h3>
                    
                    <div className="space-y-3">
                      <div>
                        <Label>Template Name</Label>
                        <Input
                          value={editingTemplate.name}
                          onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                        />
                      </div>
                      
                      <div>
                        <Label>Description</Label>
                        <Textarea
                          value={editingTemplate.description}
                          onChange={(e) => setEditingTemplate({ ...editingTemplate, description: e.target.value })}
                          rows={3}
                        />
                      </div>
                      
                      <div>
                        <Label>Type</Label>
                        <Select
                          value={editingTemplate.type}
                          onValueChange={(value) => setEditingTemplate({ ...editingTemplate, type: value as any })}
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
                      
                      <div>
                        <Label>Font Family</Label>
                        <Select
                          value={editingTemplate.styling?.fontFamily || 'Times New Roman, serif'}
                          onValueChange={(value) => setEditingTemplate({
                            ...editingTemplate,
                            styling: { ...editingTemplate.styling, fontFamily: value }
                          })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Times New Roman, serif">Times New Roman</SelectItem>
                            <SelectItem value="Arial, sans-serif">Arial</SelectItem>
                            <SelectItem value="Helvetica, sans-serif">Helvetica</SelectItem>
                            <SelectItem value="Georgia, serif">Georgia</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisualFormBuilder;
