import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  width: 'full' | 'eleven' | 'ten' | 'nine' | 'eight' | 'seven' | 'half' | 'five' | 'third' | 'quarter' | 'two' | 'one';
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
  const [showFieldLibrary, setShowFieldLibrary] = useState(true);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Drag/resize states (unused but kept to prevent errors)
  const isDragging = false;
  const isResizing = false;
  const draggedFieldId = null;
  const setIsDragging = () => {};
  const setIsResizing = () => {};
  const setDraggedFieldId = () => {};
  const dragStartPos = { x: 0, y: 0 };
  const setDragStartPos = () => {};
  const resizeStartSize = { width: 0, height: 0 };
  const setResizeStartSize = () => {};

  // Undo/Redo history
  const [history, setHistory] = useState<FormTemplate[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    fieldId: string;
  } | null>(null);

  // Clipboard for copy/paste
  const [clipboard, setClipboard] = useState<FormField | null>(null);

  // Local state for field properties to prevent losing focus
  const [localFieldValues, setLocalFieldValues] = useState<{
    label: string;
    content: string;
    fontSize: string;
    fontWeight: string;
    textAlign: string;
    backgroundColor: string;
    color: string;
  }>({
    label: '',
    content: '',
    fontSize: '12px',
    fontWeight: 'normal',
    textAlign: 'left',
    backgroundColor: '#ffffff',
    color: '#000000'
  });

  // Debounced update function
  const debouncedUpdateField = useRef<NodeJS.Timeout | null>(null);

  const editorRef = useRef<HTMLDivElement>(null);

  // Drag and resize handlers
  const handleMouseDown = (e: React.MouseEvent, fieldId: string, action: 'drag' | 'resize') => {
    e.preventDefault();
    e.stopPropagation();

    console.log('MouseDown triggered:', { fieldId, action, clientX: e.clientX, clientY: e.clientY });

    setSelectedFieldId(fieldId);
    setDragStartPos({ x: e.clientX, y: e.clientY });

    if (action === 'drag') {
      setIsDragging(true);
      setDraggedFieldId(fieldId);
      console.log('🚀 Starting DRAG for field:', fieldId, 'at position:', e.clientX, e.clientY);

      // Ensure field has absolute positioning when we start dragging
      const field = editingTemplate?.fields.find(f => f.id === fieldId);
      if (field && !field.position?.absolute) {
        console.log('Converting field to absolute positioning');
        updateField(fieldId, {
          position: {
            x: 0,
            y: 0,
            absolute: true
          }
        });
      }
    } else if (action === 'resize') {
      console.log('🚨 RESIZE ACTION STARTING for field:', fieldId);

      setIsResizing(true);
      const field = editingTemplate?.fields.find(f => f.id === fieldId);
      if (field) {
        // Start with simple fallback size
        let currentWidth = 200;
        let currentHeight = 50;

        // Try to get actual element size
        const element = document.querySelector(`[data-field-id="${fieldId}"]`) as HTMLElement;
        if (element) {
          const rect = element.getBoundingClientRect();
          currentWidth = rect.width;
          currentHeight = rect.height;
          console.log('📐 Got actual element size:', { width: currentWidth, height: currentHeight });
        } else {
          console.log('📐 Element not found, using fallback size');
        }

        setResizeStartSize({ width: currentWidth, height: currentHeight });
        console.log('��� RESIZE INITIALIZED - Field:', fieldId, 'Size:', currentWidth, 'x', currentHeight);
        console.log('🔧 State set - isDragging:', isDragging, 'isResizing: true, draggedFieldId:', draggedFieldId);
      }
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging && draggedFieldId && editingTemplate) {
      e.preventDefault();
      const deltaX = e.clientX - dragStartPos.x;
      const deltaY = e.clientY - dragStartPos.y;

      const field = editingTemplate.fields.find(f => f.id === draggedFieldId);
      const currentX = field?.position?.x || 0;
      const currentY = field?.position?.y || 0;

      const newX = currentX + deltaX;
      const newY = Math.max(0, currentY + deltaY); // Prevent negative Y

      console.log('���� DRAGGING IN PROGRESS:', {
        deltaX, deltaY, newX, newY,
        fieldId: draggedFieldId,
        currentPos: { x: currentX, y: currentY },
        mousePos: { x: e.clientX, y: e.clientY }
      });

      // Force absolute positioning for dragged elements
      updateField(draggedFieldId, {
        position: {
          x: newX,
          y: newY,
          absolute: true
        }
      });

      setDragStartPos({ x: e.clientX, y: e.clientY });
    }

    if (isResizing && selectedFieldId && editingTemplate) {
      e.preventDefault();
      const deltaX = e.clientX - dragStartPos.x;
      const deltaY = e.clientY - dragStartPos.y;
      const newWidth = Math.max(100, resizeStartSize.width + deltaX);
      const newHeight = Math.max(30, resizeStartSize.height + deltaY);

      console.log('🚨 RESIZE MOUSE MOVE!!! ', {
        isResizing, selectedFieldId,
        deltaX, deltaY, newWidth, newHeight,
        startSize: resizeStartSize,
        mousePos: { x: e.clientX, y: e.clientY },
        dragStart: dragStartPos
      });

      const currentField = editingTemplate.fields.find(f => f.id === selectedFieldId);
      if (currentField) {
        console.log('�� UPDATING FIELD SIZE!!! Field:', selectedFieldId, 'New width:', newWidth);

        updateField(selectedFieldId, {
          styling: {
            ...currentField?.styling,
            width: `${newWidth}px`,
            height: `${newHeight}px`
          }
        });
      }

      setDragStartPos({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    console.log('🚨 MOUSE UP!!! State:', { isDragging, isResizing, draggedFieldId, selectedFieldId });

    if (isDragging) {
      console.log('�� Finished dragging');
      if (editingTemplate) {
        saveToHistory(editingTemplate);
      }
    }
    if (isResizing) {
      console.log('✅ Finished RESIZING!!!');
      if (editingTemplate) {
        saveToHistory(editingTemplate);
      }
    }
    setIsDragging(false);
    setIsResizing(false);
    setDraggedFieldId(null);
  };

  useEffect(() => {
    if (isDragging || isResizing) {
      console.log('🎯 Adding mouse event listeners for drag/resize', { isDragging, isResizing, draggedFieldId });
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);

      return () => {
        console.log('🧹 Cleaning up mouse event listeners');
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, draggedFieldId, selectedFieldId]);

  // Keyboard shortcuts for undo/redo and copy/paste/delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't interfere with typing in input fields or content editable elements
      const target = e.target as HTMLElement;
      const isInputElement = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true';

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
        } else if (e.key === 'c' && selectedFieldId && !isInputElement) {
          // Only copy objects when not in text editing mode
          e.preventDefault();
          copyField();
        } else if (e.key === 'v' && clipboard && !isInputElement) {
          // Only paste objects when not in text editing mode
          e.preventDefault();
          pasteField();
        } else if (e.key === 'x' && selectedFieldId && !isInputElement) {
          // Only cut objects when not in text editing mode
          e.preventDefault();
          cutField();
        }
      } else if (e.key === 'Delete' && selectedFieldId && !isInputElement) {
        // Only delete objects when not in text editing mode
        e.preventDefault();
        deleteField();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history, selectedFieldId, clipboard]);

  // Copy/paste/delete functions
  const copyField = () => {
    if (!selectedFieldId || !editingTemplate) return;
    const field = editingTemplate.fields.find(f => f.id === selectedFieldId);
    if (field) {
      setClipboard(JSON.parse(JSON.stringify(field)));
      toast.success('Field copied to clipboard');
    }
  };

  const cutField = () => {
    copyField();
    deleteField();
  };

  const pasteField = () => {
    if (!clipboard || !editingTemplate) return;
    const newField = {
      ...clipboard,
      id: Date.now().toString(),
      order: editingTemplate.fields.length + 1,
      position: clipboard.position ? {
        ...clipboard.position,
        x: clipboard.position.x + 20, // Offset slightly
        y: clipboard.position.y + 20
      } : undefined
    };

    const updatedTemplate = {
      ...editingTemplate,
      fields: [...editingTemplate.fields, newField]
    };

    setEditingTemplate(updatedTemplate);
    setSelectedFieldId(newField.id);
    saveToHistory(updatedTemplate);
    toast.success('Field pasted');
  };

  const deleteField = () => {
    if (!selectedFieldId || !editingTemplate) return;
    const updatedTemplate = {
      ...editingTemplate,
      fields: editingTemplate.fields.filter(f => f.id !== selectedFieldId)
    };

    setEditingTemplate(updatedTemplate);
    setSelectedFieldId(null);
    saveToHistory(updatedTemplate);
    toast.success('Field deleted');
  };

  // Right-click context menu
  const handleContextMenu = (e: React.MouseEvent, fieldId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedFieldId(fieldId);
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      fieldId
    });
  };

  // Close context menu when clicking elsewhere
  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Sync local field values when selected field changes
  useEffect(() => {
    const selectedField = editingTemplate?.fields.find(f => f.id === selectedFieldId);
    if (selectedField) {
      // Clean HTML tags from content for editing
      const cleanContent = selectedField.content ?
        selectedField.content.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>') : '';

      setLocalFieldValues({
        label: selectedField.label || '',
        content: cleanContent,
        fontSize: selectedField.styling?.fontSize || '12px',
        fontWeight: selectedField.styling?.fontWeight || 'normal',
        textAlign: selectedField.styling?.textAlign || 'left',
        backgroundColor: selectedField.styling?.backgroundColor || '#ffffff',
        color: selectedField.styling?.color || '#000000'
      });
    }
  }, [selectedFieldId]);

  // Debounced field update function
  const updateFieldDebounced = (fieldId: string, updates: Partial<FormField>) => {
    if (debouncedUpdateField.current) {
      clearTimeout(debouncedUpdateField.current);
    }

    debouncedUpdateField.current = setTimeout(() => {
      updateField(fieldId, updates);
    }, 500); // 500ms delay
  };

  // Save to history when template changes
  const saveToHistory = (template: FormTemplate) => {
    if (!template) return;

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(template))); // Deep copy

    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  // Undo function
  const undo = () => {
    if (historyIndex > 0) {
      const previousTemplate = history[historyIndex - 1];
      setEditingTemplate(previousTemplate);
      setHistoryIndex(historyIndex - 1);
    }
  };

  // Redo function
  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextTemplate = history[historyIndex + 1];
      setEditingTemplate(nextTemplate);
      setHistoryIndex(historyIndex + 1);
    }
  };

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
    { value: 'paragraph', label: 'Text/Paragraph', icon: FileText, category: 'Layout' },
    { value: 'text', label: 'Text Input', icon: Type, category: 'Input' },
    { value: 'number', label: 'Number Input', icon: Hash, category: 'Input' },
    { value: 'date', label: 'Date Input', icon: Calendar, category: 'Input' },
    { value: 'textarea', label: 'Text Area', icon: FileText, category: 'Input' },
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
      // Realistic templates matching actual legal documents
      const mockTemplates: FormTemplate[] = [
        {
          id: 'texas-affidavit-realistic',
          name: 'Texas Affidavit of Service (Realistic)',
          description: 'Professional Texas affidavit matching actual court documents',
          type: 'affidavit',
          category: 'Texas',
          isActive: true,
          isDefault: true,
          fields: [
            {
              id: '1',
              type: 'paragraph',
              label: 'Case Number',
              content: 'CAUSE NO. {{job.caseNumber}}',
              required: false,
              width: 'full',
              order: 1,
              styling: {
                fontSize: '12px',
                fontWeight: 'bold',
                textAlign: 'center',
                margin: '20px 0',
                backgroundColor: '#f8f9fa'
              }
            },
            {
              id: '2',
              type: 'paragraph',
              label: 'Court Header Left',
              content: '{{client.name}}',
              required: false,
              width: 'half',
              order: 2,
              styling: {
                fontSize: '11px',
                fontWeight: 'normal',
                textAlign: 'left',
                margin: '10px 0',
                float: 'left'
              }
            },
            {
              id: '3',
              type: 'paragraph',
              label: 'Section Symbol',
              content: '§',
              required: false,
              width: 'quarter',
              order: 3,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '10px 0',
                float: 'left'
              }
            },
            {
              id: '4',
              type: 'paragraph',
              label: 'Court Header Right',
              content: '{{court.name}}',
              required: false,
              width: 'quarter',
              order: 4,
              styling: {
                fontSize: '11px',
                fontWeight: 'normal',
                textAlign: 'right',
                margin: '10px 0',
                float: 'right'
              }
            },
            {
              id: '5',
              type: 'paragraph',
              label: 'Plaintiff Label',
              content: 'Plaintiff,',
              required: false,
              width: 'half',
              order: 5,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '6',
              type: 'paragraph',
              label: 'Section Symbol 2',
              content: '§',
              required: false,
              width: 'quarter',
              order: 6,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '7',
              type: 'paragraph',
              label: 'VS Label',
              content: 'VS.',
              required: false,
              width: 'half',
              order: 7,
              styling: {
                fontSize: '11px',
                fontWeight: 'bold',
                textAlign: 'left',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '8',
              type: 'paragraph',
              label: 'Section Symbol 3',
              content: '§<br>§',
              required: false,
              width: 'quarter',
              order: 8,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '9',
              type: 'paragraph',
              label: 'Judicial District',
              content: '{{court.district}}',
              required: false,
              width: 'quarter',
              order: 9,
              styling: {
                fontSize: '11px',
                textAlign: 'right',
                margin: '5px 0',
                float: 'right'
              }
            },
            {
              id: '10',
              type: 'paragraph',
              label: 'Defendant Name',
              content: '{{recipient.name}}',
              required: false,
              width: 'half',
              order: 10,
              styling: {
                fontSize: '11px',
                fontWeight: 'normal',
                textAlign: 'left',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '11',
              type: 'paragraph',
              label: 'Section Symbol 4',
              content: '§',
              required: false,
              width: 'quarter',
              order: 11,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '12',
              type: 'paragraph',
              label: 'Court Location',
              content: 'AT {{court.city}}',
              required: false,
              width: 'quarter',
              order: 12,
              styling: {
                fontSize: '11px',
                textAlign: 'right',
                margin: '5px 0',
                float: 'right'
              }
            },
            {
              id: '13',
              type: 'paragraph',
              label: 'Defendant Label',
              content: 'Defendant.',
              required: false,
              width: 'half',
              order: 13,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '14',
              type: 'paragraph',
              label: 'Section Symbol 5',
              content: '§',
              required: false,
              width: 'quarter',
              order: 14,
              styling: {
                fontSize: '11px',
                textAlign: 'center',
                margin: '5px 0',
                float: 'left'
              }
            },
            {
              id: '15',
              type: 'heading',
              label: 'Affidavit Title',
              content: 'AFFIDAVIT OF SERVICE',
              required: false,
              width: 'full',
              order: 15,
              styling: {
                fontSize: '12px',
                fontWeight: 'bold',
                textAlign: 'center',
                margin: '20px 0',
                textDecoration: 'underline'
              }
            },
            {
              id: '16',
              type: 'paragraph',
              label: 'Service Statement',
              content: '"The following came to hand on {{service.dateReceived}}, {{job.documentType}}, and was executed at {{service.serviceLocation}} within the county of {{service.county}} at {{service.timeOfService}} on {{service.dateOfService}}, by delivering a true copy to the within named',
              required: false,
              width: 'full',
              order: 16,
              styling: {
                fontSize: '11px',
                lineHeight: '1.4',
                margin: '15px 0',
                textAlign: 'justify'
              }
            },
            {
              id: '17',
              type: 'paragraph',
              label: 'Recipient Name Highlighted',
              content: '{{recipient.name}}',
              required: false,
              width: 'full',
              order: 17,
              styling: {
                fontSize: '11px',
                fontWeight: 'bold',
                textAlign: 'center',
                margin: '10px 0',
                backgroundColor: '#e3f2fd',
                padding: '8px',
                border: '1px solid #bbdefb'
              }
            },
            {
              id: '18',
              type: 'paragraph',
              label: 'Service Method',
              content: 'in person, having first endorsed the date of delivery on same.',
              required: false,
              width: 'full',
              order: 18,
              styling: {
                fontSize: '11px',
                margin: '15px 0',
                textAlign: 'justify'
              }
            },
            {
              id: '19',
              type: 'paragraph',
              label: 'Competency Statement',
              content: 'I am a person over eighteen (18) years of age and I am competent to make this affidavit. I am a resident of the State of Texas. I am familiar with the Texas Rules of Civil Procedure as they apply to service of Process. I am not a party to this suit nor related or affiliated with any herein, and have no interest in the outcome of the suit. I have never been convicted of a felony or of a misdemeanor involving moral turpitude. I have personal knowledge of the facts stated herein and they are true and correct."',
              required: false,
              width: 'full',
              order: 19,
              styling: {
                fontSize: '11px',
                margin: '15px 0',
                textAlign: 'justify',
                lineHeight: '1.4'
              }
            },
            {
              id: '20',
              type: 'paragraph',
              label: 'Perjury Declaration',
              content: 'My name is {{server.name}}, my date of birth is {{server.dateOfBirth}}, and my address is {{server.address}}, and United States of America. I declare under penalty of perjury that the foregoing is true and correct.',
              required: false,
              width: 'full',
              order: 20,
              styling: {
                fontSize: '11px',
                margin: '15px 0',
                textAlign: 'justify',
                lineHeight: '1.4'
              }
            },
            {
              id: '21',
              type: 'paragraph',
              label: 'Execution Statement',
              content: 'Executed in {{service.county}} County, State of {{service.state}}, on {{service.executionDate}}.',
              required: false,
              width: 'full',
              order: 21,
              styling: {
                fontSize: '11px',
                margin: '20px 0',
                textAlign: 'justify'
              }
            },
            {
              id: '22',
              type: 'signature',
              label: 'Process Server Signature',
              required: true,
              width: 'half',
              order: 22,
              styling: {
                margin: '40px 0 20px 0',
                minHeight: '60px',
                borderBottom: '1px solid #000',
                textAlign: 'center'
              }
            },
            {
              id: '23',
              type: 'paragraph',
              label: 'Server Information',
              content: '{{server.name}}<br>Certification Number: {{server.certificationNumber}}<br>Certification Expiration: {{server.certificationExpiration}}',
              required: false,
              width: 'full',
              order: 23,
              styling: {
                fontSize: '10px',
                textAlign: 'center',
                margin: '10px 0',
                backgroundColor: '#f5f5f5',
                padding: '10px',
                border: '1px solid #ddd'
              }
            }
          ],
          styling: {
            fontFamily: 'Times New Roman, serif',
            fontSize: '11px',
            color: '#000000',
            backgroundColor: '#ffffff',
            pageSize: 'letter',
            margins: '1in'
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'blank-affidavit',
          name: 'Blank Template',
          description: 'Start with a blank template - add any fields you need',
          type: 'affidavit',
          category: 'Basic',
          isActive: true,
          isDefault: false,
          fields: [
            {
              id: '1',
              type: 'heading',
              label: 'Document Title',
              content: 'DOCUMENT TITLE',
              required: false,
              width: 'full',
              order: 1,
              styling: {
                fontSize: '16px',
                fontWeight: 'bold',
                textAlign: 'center',
                margin: '20px 0'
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

    console.log('📝 Updating field:', { fieldId, updates });

    const updatedTemplate = {
      ...editingTemplate,
      fields: editingTemplate.fields.map(field =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
    };

    setEditingTemplate(updatedTemplate);

    // Save to history for undo/redo functionality
    setTimeout(() => {
      saveToHistory(updatedTemplate);
    }, 300);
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
    if (!field || !field.type) {
      console.error('getFieldPreview called with invalid field:', field);
      return null;
    }
    const display = field.styling?.display || 'block';
    const isInline = display === 'inline';
    const isInlineBlock = display === 'inline-block';
    const float = field.styling?.float || 'none';
    const isCenter = field.styling?.textAlign === 'center' && field.styling?.display === 'inline-block' && field.styling?.margin === '2px auto';

    const baseClasses = isInline ? "relative" : "border rounded p-3 bg-white relative transition-all duration-200 hover:shadow-md";
    const selectedClasses = selectedFieldId === field.id ? "ring-2 ring-blue-500 shadow-lg" : "";
    const widthClasses = {
      full: float !== 'none' ? "max-w-full" : "w-full",           // 12/12 columns - 100%
      eleven: float !== 'none' ? "max-w-max" : "w-11/12",        // 11/12 columns - 91.7%
      ten: float !== 'none' ? "max-w-max" : "w-10/12",           // 10/12 columns - 83.3%
      nine: float !== 'none' ? "max-w-max" : "w-9/12",           // 9/12 columns - 75%
      eight: float !== 'none' ? "max-w-max" : "w-8/12",          // 8/12 columns - 66.7%
      seven: float !== 'none' ? "max-w-max" : "w-7/12",          // 7/12 columns - 58.3%
      half: float !== 'none' ? "max-w-max" : "w-6/12",           // 6/12 columns - 50%
      five: float !== 'none' ? "max-w-max" : "w-5/12",           // 5/12 columns - 41.7%
      third: float !== 'none' ? "max-w-max" : "w-4/12",          // 4/12 columns - 33.3%
      quarter: float !== 'none' ? "max-w-max" : "w-3/12",        // 3/12 columns - 25%
      two: float !== 'none' ? "max-w-max" : "w-2/12",            // 2/12 columns - 16.7%
      one: float !== 'none' ? "max-w-max" : "w-1/12"             // 1/12 columns - 8.3%
    };

    const fieldStyle = {
      fontSize: field.styling?.fontSize || '12px',
      fontWeight: field.styling?.fontWeight || 'normal',
      color: field.styling?.color || '#000000',
      backgroundColor: field.styling?.backgroundColor || 'transparent',
      textAlign: field.styling?.textAlign || 'left',
      padding: field.styling?.padding || (isInline ? '2px 4px' : '8px'),
      border: isInline ? 'none' : (field.styling?.border || '1px solid #d1d5db'),
      display: display,
      float: float !== 'none' ? float : undefined,
      verticalAlign: isInline ? 'baseline' : undefined,
      margin: field.styling?.margin || (isInline ? '0 2px' : float !== 'none' ? '2px 4px' : '4px 0'),
      clear: 'none', // Prevent unwanted clearing of floated elements
      position: field.styling?.position || 'static',
      left: field.styling?.left || 'auto',
      transform: field.styling?.transform || 'none',
      // Add width constraints and text wrapping for floated/flexed elements
      flex: float !== 'none' || isCenter ? (
        field.width === 'full' ? '1 1 45%' : // Full width gets 45% in flex
        field.width === 'half' ? '1 1 30%' : // Half width gets 30%
        field.width === 'third' ? '1 1 20%' : // Third width gets 20%
        field.width === 'quarter' ? '1 1 15%' : '1 1 auto' // Quarter gets 15%
      ) : undefined,
      maxWidth: float !== 'none' || isCenter ? (
        field.width === 'full' ? '45%' :
        field.width === 'half' ? '30%' :
        field.width === 'third' ? '20%' :
        field.width === 'quarter' ? '15%' : '30%'
      ) : undefined,
      minWidth: float !== 'none' || isCenter ? '10%' : undefined,
      wordWrap: 'break-word',
      overflowWrap: 'break-word',
      wordBreak: 'normal', // Don't break words unnecessarily
      whiteSpace: 'normal', // Allow text to wrap normally
      hyphens: 'auto' // Enable automatic hyphenation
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
      // Get text content and preserve line breaks, but clean up HTML
      const rawContent = e.target.innerHTML || '';
      const cleanContent = rawContent
        .replace(/<br\s*\/?>/gi, '\n') // Convert <br> tags to line breaks
        .replace(/<[^>]*>/g, '') // Remove all other HTML tags
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>') // Decode HTML entities
        .trim();

      console.log('Content changed:', { cleanContent, fieldId: field.id });
      updateField(field.id, { content: cleanContent });
      e.target.contentEditable = 'false';
    };

    switch (field.type) {
      case 'heading':
        return (
          <div
            data-field-id={field.id}
            className={`${field.position?.absolute ? '' : widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onDoubleClick={handleFieldDoubleClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
            style={{
              ...fieldStyle,
              position: field.position?.absolute ? 'absolute' : 'relative',
              left: field.position?.absolute ? `${field.position.x}px` : undefined,
              top: field.position?.absolute ? `${field.position.y}px` : undefined,
              width: field.position?.absolute ? (field.styling?.width || '200px') : fieldStyle.width,
              height: field.position?.absolute ? (field.styling?.height || 'auto') : fieldStyle.height,
              zIndex: field.position?.absolute ? 10 : 'auto',
              minWidth: field.position?.absolute ? '100px' : undefined,
              minHeight: field.position?.absolute ? '30px' : undefined
            }}
          >
            <h3
              style={{
                ...fieldStyle,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}
              onBlur={handleContentBlur}
              suppressContentEditableWarning={true}
              dangerouslySetInnerHTML={{
                __html: (field.content || 'Heading Text').replace(/\n/g, '<br>')
              }}
            />
            {renderFieldControls(field)}
          </div>
        );

      case 'paragraph':
        // Function to render content with merge fields highlighted like real documents
        const renderContentWithMergeFields = (content: string) => {
          if (!content) return 'Add your document content here. Click to edit this text or add merge fields.';

          // Clean content and convert line breaks to <br> tags
          const cleanContent = content
            .replace(/<[^>]*>/g, '') // Remove existing HTML tags
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>') // Decode HTML entities
            .replace(/\n/g, '<br>'); // Convert line breaks

          // Split content by merge field pattern and render with realistic highlighting
          const parts = cleanContent.split(/({{[^}]+}})/g);
          return parts.map((part, index) => {
            if (part.match(/{{[^}]+}}/)) {
              // Remove brackets and make it look like filled data
              const fieldName = part.replace(/[{}]/g, '');
              const sampleData = getSampleDataForField(fieldName);
              return (
                <span
                  key={index}
                  className="bg-blue-50 text-blue-900 px-1 border-b border-blue-300"
                  style={{
                    backgroundColor: '#e3f2fd',
                    borderBottom: '1px solid #1976d2',
                    fontWeight: 'normal'
                  }}
                  title={`Merge field: ${part}`}
                >
                  {sampleData}
                </span>
              );
            }
            // Handle content with line breaks
            return <span key={index} dangerouslySetInnerHTML={{ __html: part }} />;
          });
        };

        // Function to get sample data for merge fields to make preview realistic
        const getSampleDataForField = (fieldName: string): string => {
          const sampleData: Record<string, string> = {
            'job.caseNumber': 'UWY-CV25-6083771',
            'job.documentType': 'SUMMONS (DATED 3/3/25), PRESENTMENT OF ATTORNEY FOR MISCONDUCT, ORDER, ADA NOTICE MOTION FOR CONTINUANCE, ORDER REGARDING 03/11/2025 105:00 MOTION FOR CONTINUANCE',
            'client.name': 'OFFICE OF CHIEF DISCIPLINARY COUNSEL',
            'court.name': 'SUPERIOR COURT',
            'court.district': 'JUDICIAL DISTRICT OF WATERBURY',
            'court.city': 'WATERBURY',
            'recipient.name': 'MICHAEL JOHN-TRACY LARTIGUE',
            'service.dateReceived': 'Mar 20, 2025, 9:58 am',
            'service.serviceLocation': '3104 PORT ANNE WAY, LEANDER, TX 78641',
            'service.county': 'WILLIAMSON',
            'service.timeOfService': '06:29 PM',
            'service.dateOfService': 'Thu, Mar 20 2025',
            'service.state': 'Texas',
            'service.executionDate': 'March 20, 2025',
            'server.name': 'Adam Darley',
            'server.dateOfBirth': '05/01/1984',
            'server.address': '119 RAVELLO STREET, LIBERTY HILL, TX 78642',
            'server.certificationNumber': 'PSC-23492',
            'server.certificationExpiration': '11/30/2025'
          };

          return sampleData[fieldName] || `[${fieldName}]`;
        };

        if (isInline || isInlineBlock) {
          return (
            <span
              className={`${selectedClasses} cursor-pointer`}
              onClick={handleFieldClick}
              onDoubleClick={handleFieldDoubleClick}
              onContextMenu={(e) => handleContextMenu(e, field.id)}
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
              {renderFieldControls(field)}
            </span>
          );
        }
        return (
          <div
            data-field-id={field.id}
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onDoubleClick={handleFieldDoubleClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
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
                lineHeight: '1.5',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}
              onBlur={handleContentBlur}
              suppressContentEditableWarning={true}
            >
              {renderContentWithMergeFields(field.content || '')}
            </div>
{renderFieldControls(field)}
          </div>
        );

      case 'merge':
        if (isInline) {
          return (
            <span
              className={`cursor-pointer ${selectedClasses} bg-blue-100 text-blue-800 px-1 py-0.5 rounded`}
              onClick={handleFieldClick}
              onContextMenu={(e) => handleContextMenu(e, field.id)}
              style={fieldStyle}
            >
              {field.mergeField ? field.mergeField.replace(/[{}]/g, '') : 'merge.field'}
              {renderFieldControls(field)}
            </span>
          );
        }
        return (
          <div
            data-field-id={field.id}
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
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
{renderFieldControls(field)}
          </div>
        );

      case 'text':
      case 'number':
      case 'date':
        return (
          <div
            data-field-id={field.id}
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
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
{renderFieldControls(field)}
          </div>
        );

      case 'textarea':
        return (
          <div
            data-field-id={field.id}
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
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
{renderFieldControls(field)}
          </div>
        );

      case 'signature':
        return (
          <div
            data-field-id={field.id}
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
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
{renderFieldControls(field)}
          </div>
        );

      case 'table':
        return (
          <div
            data-field-id={field.id}
            className={`${widthClasses[field.width]} ${baseClasses} ${selectedClasses} cursor-pointer`}
            onClick={handleFieldClick}
            onContextMenu={(e) => handleContextMenu(e, field.id)}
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
{renderFieldControls(field)}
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

  // Simple selectedField lookup - avoiding memoization that might cause re-renders
  const selectedField = selectedFieldId ? editingTemplate?.fields.find(f => f.id === selectedFieldId) : null;

  // Helper function to render drag/resize controls - only visible when selected, no immediate copy/delete buttons
  const renderFieldControls = (field: FormField) => {
    if (selectedFieldId !== field.id) return null;

    return (
      <div className="absolute -inset-1 border-2 border-blue-500 rounded bg-blue-500/10 pointer-events-none">
        <div className="absolute -top-6 -left-1 bg-blue-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
          {field.label} • {field.width} width
        </div>
      </div>
    );
  };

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

  const FormBuilderContent = () => (
    <div className={isFullscreen ? "fixed inset-0 z-50 bg-white flex flex-col" : "h-full flex flex-col"}>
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
                // Initialize history for new template
                const newTemplate = {
                  id: '',
                  name: 'New Template',
                  description: '',
                  type: 'affidavit' as const,
                  isActive: true,
                  isDefault: false,
                  fields: [],
                  styling: {
                    fontFamily: 'Times New Roman, serif',
                    fontSize: '12px',
                    color: '#000000',
                    backgroundColor: '#ffffff',
                    pageSize: 'letter' as const,
                    margins: '1in'
                  },
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                };
                setHistory([JSON.parse(JSON.stringify(newTemplate))]);
                setHistoryIndex(0);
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
                        // Initialize history
                        setHistory([JSON.parse(JSON.stringify(template))]);
                        setHistoryIndex(0);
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
                    onClick={() => {
                      setEditingTemplate(null);
                      setIsFullscreen(false);
                    }}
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={undo}
                      disabled={historyIndex <= 0}
                      title="Undo (Ctrl+Z)"
                    >
                      <Undo className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={redo}
                      disabled={historyIndex >= history.length - 1}
                      title="Redo (Ctrl+Y)"
                    >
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
            <div className="flex-1 overflow-auto p-8 bg-gray-50" style={{ zoom: `${zoom}%` }}>
              <div
                className={`mx-auto bg-white shadow-xl border ${
                  previewMode === 'desktop' ? 'max-w-4xl' :
                  previewMode === 'tablet' ? 'max-w-2xl' :
                  'max-w-md'
                }`}
                style={{
                  minHeight: '11in',
                  width: previewMode === 'desktop' ? '8.5in' : 'auto',
                  fontFamily: editingTemplate.styling?.fontFamily || 'Times New Roman, serif',
                  fontSize: editingTemplate.styling?.fontSize || '11px',
                  color: editingTemplate.styling?.color || '#000000',
                  backgroundColor: editingTemplate.styling?.backgroundColor || '#ffffff',
                  lineHeight: '1.4',
                  padding: editingTemplate.styling?.margins || '1in'
                }}
                onClick={() => setSelectedFieldId(null)}
              >
                <div>
                  {/* All fields are editable - no hardcoded content */}
                  {editingTemplate?.fields && editingTemplate.fields.length > 0 ? (
                    <div className="min-h-96 relative" style={{ minHeight: '11in' }}>
                      {(() => {
                        const sortedFields = (editingTemplate?.fields || []).filter(f => f).sort((a, b) => (a?.order || 0) - (b?.order || 0));
                        const result: JSX.Element[] = [];
                        let currentFloatGroup: any[] = [];

                        sortedFields.forEach((field, index) => {
                          if (!field || !field.id || !field.type) {
                            console.warn('Invalid field encountered:', field);
                            return;
                          }
                          // Handle absolutely positioned fields separately
                          if (field.position?.absolute) {
                            // Flush any pending float group
                            if (currentFloatGroup.length > 0) {
                              // Determine justification based on field alignments
                              const hasLeft = currentFloatGroup.some(f => f.styling?.float === 'left');
                              const hasRight = currentFloatGroup.some(f => f.styling?.float === 'right');
                              const hasCenter = currentFloatGroup.some(f => f.styling?.textAlign === 'center' && f.styling?.display === 'inline-block');

                              let justifyContent = 'flex-start';
                              if (hasLeft && hasRight && hasCenter) {
                                justifyContent = 'space-between';
                              } else if (hasLeft && hasRight) {
                                justifyContent = 'space-between';
                              } else if (hasCenter) {
                                justifyContent = 'center';
                              }

                              result.push(
                                <div key={`float-group-${index}`} style={{
                                  display: 'flex',
                                  flexWrap: 'nowrap',
                                  alignItems: 'flex-start',
                                  justifyContent: justifyContent,
                                  marginBottom: '4px',
                                  width: '100%',
                                  minHeight: '1em'
                                }}>
                                  {currentFloatGroup
                                    .sort((a, b) => {
                                      const aFloat = a.styling?.float || 'none';
                                      const bFloat = b.styling?.float || 'none';
                                      const aCenter = a.styling?.textAlign === 'center' && a.styling?.display === 'inline-block';
                                      const bCenter = b.styling?.textAlign === 'center' && b.styling?.display === 'inline-block';

                                      if (aFloat === 'left') return -1;
                                      if (bFloat === 'left') return 1;
                                      if (aCenter) return bFloat === 'right' ? -1 : 0;
                                      if (bCenter) return aFloat === 'right' ? 1 : 0;
                                      if (aFloat === 'right') return 1;
                                      if (bFloat === 'right') return -1;
                                      return 0;
                                    })
                                    .map(f => <React.Fragment key={f.id}>{getFieldPreview(f)}</React.Fragment>)
                                  }
                                </div>
                              );
                              currentFloatGroup = [];
                            }
                            result.push(
                              <React.Fragment key={field.id}>
                                {getFieldPreview(field)}
                              </React.Fragment>
                            );
                            return;
                          }

                          const float = field.styling?.float || 'none';
                          const isCenter = field.styling?.textAlign === 'center' && field.styling?.display === 'inline-block';

                          // If this field is floated or centered, add to float group
                          if (float !== 'none' || isCenter) {
                            currentFloatGroup.push(field);
                          } else {
                            // This is a normal block field
                            // First, flush any pending float group
                            if (currentFloatGroup.length > 0) {
                              // Determine justification based on field alignments
                              const hasLeft = currentFloatGroup.some(f => f.styling?.float === 'left');
                              const hasRight = currentFloatGroup.some(f => f.styling?.float === 'right');
                              const hasCenter = currentFloatGroup.some(f => f.styling?.textAlign === 'center' && f.styling?.display === 'inline-block');

                              let justifyContent = 'flex-start';
                              if (hasLeft && hasRight && hasCenter) {
                                justifyContent = 'space-between';
                              } else if (hasLeft && hasRight) {
                                justifyContent = 'space-between';
                              } else if (hasCenter) {
                                justifyContent = 'center';
                              }

                              result.push(
                                <div key={`float-group-${index}`} style={{
                                  display: 'flex',
                                  flexWrap: 'nowrap',
                                  alignItems: 'flex-start',
                                  justifyContent: justifyContent,
                                  marginBottom: '4px',
                                  width: '100%',
                                  minHeight: '1em'
                                }}>
                                  {currentFloatGroup
                                    .sort((a, b) => {
                                      const aFloat = a.styling?.float || 'none';
                                      const bFloat = b.styling?.float || 'none';
                                      const aCenter = a.styling?.textAlign === 'center' && a.styling?.display === 'inline-block';
                                      const bCenter = b.styling?.textAlign === 'center' && b.styling?.display === 'inline-block';

                                      if (aFloat === 'left') return -1;
                                      if (bFloat === 'left') return 1;
                                      if (aCenter) return bFloat === 'right' ? -1 : 0;
                                      if (bCenter) return aFloat === 'right' ? 1 : 0;
                                      if (aFloat === 'right') return 1;
                                      if (bFloat === 'right') return -1;
                                      return 0;
                                    })
                                    .map(f => <React.Fragment key={f.id}>{getFieldPreview(f)}</React.Fragment>)
                                  }
                                </div>
                              );
                              currentFloatGroup = [];
                            }
                            // Then add the normal field
                            result.push(
                              <React.Fragment key={field.id}>
                                {getFieldPreview(field)}
                              </React.Fragment>
                            );
                          }
                        });

                        // Flush any remaining float group
                        if (currentFloatGroup.length > 0) {
                          // Determine justification based on field alignments
                          const hasLeft = currentFloatGroup.some(f => f.styling?.float === 'left');
                          const hasRight = currentFloatGroup.some(f => f.styling?.float === 'right');
                          const hasCenter = currentFloatGroup.some(f => f.styling?.textAlign === 'center' && f.styling?.display === 'inline-block');

                          let justifyContent = 'flex-start';
                          if (hasLeft && hasRight && hasCenter) {
                            justifyContent = 'space-between';
                          } else if (hasLeft && hasRight) {
                            justifyContent = 'space-between';
                          } else if (hasCenter) {
                            justifyContent = 'center';
                          }

                          result.push(
                            <div key="final-float-group" style={{
                              display: 'flex',
                              flexWrap: 'nowrap',
                              alignItems: 'flex-start',
                              justifyContent: justifyContent,
                              marginBottom: '4px',
                              width: '100%',
                              minHeight: '1em'
                            }}>
                              {currentFloatGroup
                                .sort((a, b) => {
                                  const aFloat = a.styling?.float || 'none';
                                  const bFloat = b.styling?.float || 'none';
                                  const aCenter = a.styling?.textAlign === 'center' && a.styling?.display === 'inline-block';
                                  const bCenter = b.styling?.textAlign === 'center' && b.styling?.display === 'inline-block';

                                  if (aFloat === 'left') return -1;
                                  if (bFloat === 'left') return 1;
                                  if (aCenter) return bFloat === 'right' ? -1 : 0;
                                  if (bCenter) return aFloat === 'right' ? 1 : 0;
                                  if (aFloat === 'right') return 1;
                                  if (bFloat === 'right') return -1;
                                  return 0;
                                })
                                .map(f => <React.Fragment key={f.id}>{getFieldPreview(f)}</React.Fragment>)
                              }
                            </div>
                          );
                        }

                        return result;
                      })()}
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
                          onClick={() => {
                            if (!editingTemplate) return;
                            const newField: FormField = {
                              id: Date.now().toString(),
                              type: 'paragraph',
                              label: 'Text with Data',
                              required: false,
                              width: 'full',
                              order: editingTemplate.fields.length + 1,
                              content: 'Service was completed on {{service.dateOfService}} for {{recipient.name}} at {{service.serviceLocation}}.'
                            };
                            setEditingTemplate({
                              ...editingTemplate,
                              fields: [...editingTemplate.fields, newField]
                            });
                            setSelectedFieldId(newField.id);
                          }}
                        >
                          <User className="h-4 w-4 mr-2" />
                          Add Text with Data
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => addField('signature')}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Add Signature
                        </Button>
                        <Button
                          onClick={() => setIsFullscreen(true)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Monitor className="h-4 w-4 mr-2" />
                          Open Fullscreen Editor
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
                  {selectedFieldId ? (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-lg font-medium mb-4">Field Properties</h3>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                          <p className="text-xs text-blue-800">
                            <strong>✅ New Column System:</strong> Select any field, then use the "Column Width" dropdown below to resize it instantly.
                            Choose from 1/12 (8.3%) to 12/12 (100%) width. Use "Layout Style" to control if fields appear on the same line or new lines.
                            <span className="block mt-1 font-medium">No more dragging needed - just click and select!</span>
                          </p>
                        </div>
                        
                        <div className="space-y-3">
                          <div>
                            <Label>Label</Label>
                            <Input
                              value={localFieldValues.label}
                              onChange={(e) => {
                                const newValue = e.target.value;
                                setLocalFieldValues(prev => ({ ...prev, label: newValue }));
                              }}
                              onBlur={() => {
                                // Only update template on blur to prevent focus loss
                                if (selectedFieldId) {
                                  updateField(selectedFieldId, { label: localFieldValues.label });
                                }
                              }}
                            />
                          </div>
                          
                          {(selectedField.type === 'heading' || selectedField.type === 'paragraph') && (
                            <div>
                              <Label>Content</Label>
                              <Textarea
                                value={localFieldValues.content}
                                onChange={(e) => {
                                  const newValue = e.target.value;
                                  setLocalFieldValues(prev => ({ ...prev, content: newValue }));
                                }}
                                onBlur={() => {
                                  // Only update template on blur to prevent focus loss
                                  if (selectedFieldId) {
                                    updateField(selectedFieldId, { content: localFieldValues.content });
                                  }
                                }}
                                rows={4}
                                placeholder="Add your document content here. Click to edit this text or add merge fields. {{job.status}}"
                              />
                              <div className="mt-2">
                                <Label className="text-xs">Insert Merge Field</Label>
                                <Select
                                  value=""
                                  onValueChange={(value) => {
                                    const currentContent = localFieldValues.content || '';
                                    const newContent = currentContent + value;
                                    setLocalFieldValues(prev => ({ ...prev, content: newContent }));
                                    if (selectedFieldId) {
                                      updateField(selectedFieldId, { content: newContent });
                                    }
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
                            <Label>Column Width (12-column grid)</Label>
                            <Select
                              value={selectedField.width}
                              onValueChange={(value) => updateField(selectedField.id, { width: value as any })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="full">12/12 - Full Width (100%)</SelectItem>
                                <SelectItem value="eleven">11/12 - Almost Full (91.7%)</SelectItem>
                                <SelectItem value="ten">10/12 - Five Sixths (83.3%)</SelectItem>
                                <SelectItem value="nine">9/12 - Three Quarters (75%)</SelectItem>
                                <SelectItem value="eight">8/12 - Two Thirds (66.7%)</SelectItem>
                                <SelectItem value="seven">7/12 - Just Over Half (58.3%)</SelectItem>
                                <SelectItem value="half">6/12 - Half Width (50%)</SelectItem>
                                <SelectItem value="five">5/12 - Just Under Half (41.7%)</SelectItem>
                                <SelectItem value="third">4/12 - One Third (33.3%)</SelectItem>
                                <SelectItem value="quarter">3/12 - Quarter Width (25%)</SelectItem>
                                <SelectItem value="two">2/12 - One Sixth (16.7%)</SelectItem>
                                <SelectItem value="one">1/12 - One Twelfth (8.3%)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Layout Style</Label>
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
                                <SelectItem value="block">Block - Full Line</SelectItem>
                                <SelectItem value="inline-block">Inline Block - Side by Side</SelectItem>
                                <SelectItem value="inline">Inline - Flow with Text</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Alignment</Label>
                            <Select
              value={
                selectedField.styling?.textAlign === 'center' && selectedField.styling?.display === 'inline-block' && selectedField.styling?.margin === '2px auto'
                  ? 'center'
                  : selectedField.styling?.float || 'none'
              }
                              onValueChange={(value) => {
                if (value === 'center') {
                  updateField(selectedField.id, {
                    styling: {
                      ...selectedField.styling,
                      float: 'none',
                      textAlign: 'center',
                      margin: '2px auto',
                      display: 'inline-block',
                      position: 'static',
                      left: 'auto',
                      transform: 'none',
                      width: 'auto',
                      maxWidth: '30%'
                    }
                  });
                } else {
                  updateField(selectedField.id, {
                    styling: {
                      ...selectedField.styling,
                      float: value as 'left' | 'right' | 'none',
                      margin: value === 'none' ? selectedField.styling?.margin : '2px 4px',
                      textAlign: value === 'none' ? selectedField.styling?.textAlign : 'left',
                      position: 'static',
                      left: 'auto',
                      transform: 'none'
                    }
                  });
                }
              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">Normal Flow</SelectItem>
                                <SelectItem value="left">Float Left</SelectItem>
                                <SelectItem value="center">Center (Block)</SelectItem>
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
                                value={localFieldValues.fontSize}
                                onChange={(e) => {
                                  setLocalFieldValues(prev => ({ ...prev, fontSize: e.target.value }));
                                }}
                                onBlur={() => {
                                  if (selectedFieldId) {
                                    updateField(selectedFieldId, {
                                      styling: { ...selectedField?.styling, fontSize: localFieldValues.fontSize }
                                    });
                                  }
                                }}
                                placeholder="12px"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Font Weight</Label>
                              <Select
                                value={localFieldValues.fontWeight}
                                onValueChange={(value) => {
                                  setLocalFieldValues(prev => ({ ...prev, fontWeight: value }));
                                  if (selectedFieldId) {
                                    updateField(selectedFieldId, {
                                      styling: { ...selectedField?.styling, fontWeight: value }
                                    });
                                  }
                                }}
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
                                variant={localFieldValues.textAlign === 'left' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => {
                                  setLocalFieldValues(prev => ({ ...prev, textAlign: 'left' }));
                                  if (selectedFieldId) {
                                    updateField(selectedFieldId, {
                                      styling: { ...selectedField?.styling, textAlign: 'left' }
                                    });
                                  }
                                }}
                              >
                                <AlignLeft className="h-3 w-3" />
                              </Button>
                              <Button
                                variant={localFieldValues.textAlign === 'center' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => {
                                  setLocalFieldValues(prev => ({ ...prev, textAlign: 'center' }));
                                  if (selectedFieldId) {
                                    updateField(selectedFieldId, {
                                      styling: { ...selectedField?.styling, textAlign: 'center' }
                                    });
                                  }
                                }}
                              >
                                <AlignCenter className="h-3 w-3" />
                              </Button>
                              <Button
                                variant={localFieldValues.textAlign === 'right' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => {
                                  setLocalFieldValues(prev => ({ ...prev, textAlign: 'right' }));
                                  if (selectedFieldId) {
                                    updateField(selectedFieldId, {
                                      styling: { ...selectedField?.styling, textAlign: 'right' }
                                    });
                                  }
                                }}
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



                          <div>
                            <Label className="text-xs">Background Color</Label>
                            <Input
                              type="color"
                              value={localFieldValues.backgroundColor}
                              onChange={(e) => {
                                setLocalFieldValues(prev => ({ ...prev, backgroundColor: e.target.value }));
                                if (selectedFieldId) {
                                  updateField(selectedFieldId, {
                                    styling: { ...selectedField?.styling, backgroundColor: e.target.value }
                                  });
                                }
                              }}
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Text Color</Label>
                            <Input
                              type="color"
                              value={localFieldValues.color}
                              onChange={(e) => {
                                setLocalFieldValues(prev => ({ ...prev, color: e.target.value }));
                                if (selectedFieldId) {
                                  updateField(selectedFieldId, {
                                    styling: { ...selectedField?.styling, color: e.target.value }
                                  });
                                }
                              }}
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

                      <div>
                        <Label className="text-sm font-medium mb-3 block">Document Margins (like MS Word)</Label>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                          <p className="text-xs text-blue-800">
                            <strong>Document-wide margins:</strong> These margins apply to the entire document, similar to page margins in Microsoft Word.
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs text-gray-600">Top</Label>
                            <Input
                              value={editingTemplate.styling?.margins?.split(' ')[0] || '1in'}
                              onChange={(e) => {
                                const margins = editingTemplate.styling?.margins?.split(' ') || ['1in', '1in', '1in', '1in'];
                                margins[0] = e.target.value;
                                setEditingTemplate({
                                  ...editingTemplate,
                                  styling: { ...editingTemplate.styling, margins: margins.join(' ') }
                                });
                              }}
                              placeholder="1in"
                              className="text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-gray-600">Right</Label>
                            <Input
                              value={editingTemplate.styling?.margins?.split(' ')[1] || '1in'}
                              onChange={(e) => {
                                const margins = editingTemplate.styling?.margins?.split(' ') || ['1in', '1in', '1in', '1in'];
                                margins[1] = e.target.value;
                                setEditingTemplate({
                                  ...editingTemplate,
                                  styling: { ...editingTemplate.styling, margins: margins.join(' ') }
                                });
                              }}
                              placeholder="1in"
                              className="text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-gray-600">Bottom</Label>
                            <Input
                              value={editingTemplate.styling?.margins?.split(' ')[2] || '1in'}
                              onChange={(e) => {
                                const margins = editingTemplate.styling?.margins?.split(' ') || ['1in', '1in', '1in', '1in'];
                                margins[2] = e.target.value;
                                setEditingTemplate({
                                  ...editingTemplate,
                                  styling: { ...editingTemplate.styling, margins: margins.join(' ') }
                                });
                              }}
                              placeholder="1in"
                              className="text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-gray-600">Left</Label>
                            <Input
                              value={editingTemplate.styling?.margins?.split(' ')[3] || '1in'}
                              onChange={(e) => {
                                const margins = editingTemplate.styling?.margins?.split(' ') || ['1in', '1in', '1in', '1in'];
                                margins[3] = e.target.value;
                                setEditingTemplate({
                                  ...editingTemplate,
                                  styling: { ...editingTemplate.styling, margins: margins.join(' ') }
                                });
                              }}
                              placeholder="1in"
                              className="text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label>Page Size</Label>
                        <Select
                          value={editingTemplate.styling?.pageSize || 'letter'}
                          onValueChange={(value) => setEditingTemplate({
                            ...editingTemplate,
                            styling: { ...editingTemplate.styling, pageSize: value as 'letter' | 'a4' | 'legal' }
                          })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="letter">Letter (8.5" × 11")</SelectItem>
                            <SelectItem value="a4">A4 (210mm × 297mm)</SelectItem>
                            <SelectItem value="legal">Legal (8.5" × 14")</SelectItem>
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

  return (
    <>
      {/* Fullscreen toggle button */}
      {!isFullscreen && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium">Visual Form Builder</h3>
          <Button
            variant="outline"
            onClick={() => setIsFullscreen(true)}
            className="flex items-center space-x-2"
          >
            <Monitor className="h-4 w-4" />
            <span>Open Fullscreen Editor</span>
          </Button>
        </div>
      )}

      {/* Form Builder Content */}
      {isFullscreen ? (
        <div className="fixed inset-0 z-50 bg-white">
          {/* Fullscreen header */}
          <div className="border-b bg-gray-50 px-6 py-3 flex items-center justify-between">
            <h2 className="text-xl font-bold">Visual Form Builder - Fullscreen Mode</h2>
            <Button
              variant="outline"
              onClick={() => setIsFullscreen(false)}
              className="flex items-center space-x-2"
            >
              <span>Exit Fullscreen</span>
              <span className="text-lg">×</span>
            </Button>
          </div>
          <div className="flex-1 overflow-hidden">
            <FormBuilderContent />
          </div>
        </div>
      ) : (
        <div className="h-96 border rounded-lg overflow-hidden">
          <FormBuilderContent />
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed bg-white border rounded shadow-lg py-2 z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
            onClick={() => {
              copyField();
              setContextMenu(null);
            }}
          >
            Copy (Ctrl+C)
          </button>
          <button
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
            onClick={() => {
              cutField();
              setContextMenu(null);
            }}
          >
            Cut (Ctrl+X)
          </button>
          {clipboard && (
            <button
              className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
              onClick={() => {
                pasteField();
                setContextMenu(null);
              }}
            >
              Paste (Ctrl+V)
            </button>
          )}
          <button
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
            onClick={() => {
              duplicateField(contextMenu.fieldId);
              setContextMenu(null);
            }}
          >
            Duplicate
          </button>
          <hr className="my-1" />
          <button
            className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-red-600"
            onClick={() => {
              deleteField();
              setContextMenu(null);
            }}
          >
            Delete (Del)
          </button>
        </div>
      )}
    </>
  );
};

export default VisualFormBuilder;
