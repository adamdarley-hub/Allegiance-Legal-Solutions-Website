import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Alert, AlertDescription } from './ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import JobStatusManager from './JobStatusManager';
import { type JobStatus } from './JobStatusManager';
import {
  User,
  Building,
  FileText,
  MapPin,
  Users,
  Upload,
  Calendar,
  DollarSign,
  Shield,
  AlertTriangle,
  Info,
  Save,
  Send,
  RefreshCw,
  Edit,
  Clock,
  CheckCircle,
  Eye,
  Settings,
  Lightbulb,
  Plus,
  Building2,
  UserCog,
  Paperclip
} from 'lucide-react';
import { toast } from 'sonner';
import SmartCourtInput from './SmartCourtInput';
import { type CourtInfo } from '../services/courtService';
import RadarAddressAutocomplete from './RadarAddressAutocomplete';
import EnhancedServerAssignment from './EnhancedServerAssignment';

interface Recipient {
  // Core Information
  partyToServe: string;
  businessName?: string;
  agentForService?: string; // Only shown when isBusinessAddress is true

  // Address Information (Radar.io enabled)
  address: string;
  city: string;
  state: string;
  zipCode: string;
  county?: string; // Added for Radar integration
  apartment?: string;

  // Service Details
  serviceInstructions?: string;
  specialNeedsAccessNotes?: string;
  isBusinessAddress: boolean;

  // Contact & Access
  contactNumber?: string;
  gateCode?: string;
}

interface Document {
  id?: string;
  title: string;
  file?: File;
  receivedDate: string;
  receivedTime: string;
}

interface JobFormData {
  // Basic Information
  jobNumber: string;
  jobType: string;
  serviceType: string; // Now customizable per user
  priority: string; // Now customizable per user
  deadline: string;
  status: JobStatus;

  // Client Information
  clientId: string;
  referenceNumber: string; // Renamed from clientJobNumber

  // Court & Case Information
  court: CourtInfo | null;
  caseNumber: string;
  plaintiff: string; // Replaced caseName
  defendant: string; // Replaced caseName
  judge: string;
  hearingDate?: string;
  filingDeadline?: string;

  // Single Recipient
  recipient: Recipient;

  // Service Details
  serviceInstructions: string;
  specialInstructions: string;

  // Documents & Uploads
  documents: Document[];

  // Case Manager (renamed from Administrative)
  caseManager: string; // Defaults to logged-in user
  internalNotes: string;

  // Metadata
  createdBy: string;
  createdAt: string;
  lastModified: string;
  lastModifiedBy: string;
}

interface AdminJobCreateProps {
  initialData?: Partial<JobFormData>;
  mode?: 'create' | 'edit';
  jobId?: string;
}

interface RadarAddressData {
  streetNumber?: string;
  streetName?: string;
  city?: string;
  state?: string;
  county?: string;
  zipCode?: string;
  country?: string;
  formattedAddress: string;
  placeId?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

const AdminJobCreate: React.FC<AdminJobCreateProps> = ({
  initialData,
  mode = 'create',
  jobId
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState<JobFormData>({
    jobNumber: '',
    jobType: '',
    serviceType: 'process_service',
    priority: 'standard',
    deadline: '',
    status: 'draft',
    clientId: '',
    referenceNumber: '',
    court: null,
    caseNumber: '',
    plaintiff: '',
    defendant: '',
    judge: '',
    recipient: {
      partyToServe: '',
      businessName: '',
      agentForService: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      county: '',
      apartment: '',
      serviceInstructions: '',
      specialNeedsAccessNotes: '',
      isBusinessAddress: false,
      contactNumber: '',
      gateCode: ''
    },
    serviceInstructions: '',
    specialInstructions: '',
    documents: [],
    caseManager: user?.id || '',
    internalNotes: '',
    createdBy: user?.id || '',
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    lastModifiedBy: user?.id || '',
    ...initialData
  });

  // UI State
  const [isSaving, setIsSaving] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);
  
  // Client modal state
  const [showClientModal, setShowClientModal] = useState(false);
  const [clientModalData, setClientModalData] = useState({
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: ''
  });
  
  // Data for dropdowns
  const [clients, setClients] = useState<any[]>([]);
  const [courts, setCourts] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [jobTypes, setJobTypes] = useState<string[]>([]);
  const [serviceTypes, setServiceTypes] = useState<string[]>(['Process Service', 'Court Filing', 'Document Retrieval', 'Skip Trace']);
  const [priorities, setPriorities] = useState<string[]>(['Routine', 'Rush', 'Same-Day Rush']);
  const [caseManagers, setCaseManagers] = useState<any[]>([]);
  const [userSettings, setUserSettings] = useState({ defaultServiceDays: 7 });

  // Client search and selection
  const [clientSearch, setClientSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [filteredClients, setFilteredClients] = useState<any[]>([]);

  useEffect(() => {
    loadFormData();
    if (mode === 'create') {
      generateJobNumber();
      // Set default deadline based on user settings
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + userSettings.defaultServiceDays);
      updateFormData('deadline', defaultDate.toISOString().split('T')[0]);
    }
  }, []);

  // Close client dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.client-search-container')) {
        setShowClientDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (autoSave && hasUnsavedChanges && mode === 'edit') {
      const timer = setTimeout(handleAutoSave, 2000);
      return () => clearTimeout(timer);
    }
  }, [formData, autoSave, hasUnsavedChanges]);

  // Filter clients based on search
  useEffect(() => {
    if (!clientSearch) {
      setFilteredClients(clients);
      return;
    }

    const filtered = clients.filter(client =>
      client.name?.toLowerCase().includes(clientSearch.toLowerCase()) ||
      client.contactName?.toLowerCase().includes(clientSearch.toLowerCase()) ||
      client.email?.toLowerCase().includes(clientSearch.toLowerCase())
    );
    setFilteredClients(filtered);
  }, [clientSearch, clients]);

  const loadFormData = async () => {
    try {
      await Promise.all([
        loadClients(),
        loadCourts(),
        loadServers(),
        loadJobTypes()
      ]);
    } catch (error) {
      console.error('Failed to load form data:', error);
      toast.error('Failed to load form data');
    }
  };

  const loadClients = async () => {
    try {
      const response = await fetch('/api/clients');
      if (response.ok) {
        const data = await response.json();
        setClients(data.clients || []);
      } else {
        console.error('Failed to load clients:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to load clients:', error);
    }
  };

  const loadCourts = async () => {
    try {
      const response = await fetch('/api/courts');
      if (response.ok) {
        const data = await response.json();
        setCourts(data.courts || []);
      } else {
        console.error('Failed to load courts:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to load courts:', error);
    }
  };

  const loadServers = async () => {
    try {
      const response = await fetch('/api/servers');
      if (response.ok) {
        const data = await response.json();
        setServers(data.servers || []);
      } else {
        console.error('Failed to load servers:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to load servers:', error);
    }
  };

  const loadJobTypes = async () => {
    try {
      const response = await fetch('/api/job-types');
      if (response.ok) {
        const data = await response.json();
        setJobTypes(data.jobTypes?.map((jt: any) => jt.name) || []);
      } else {
        console.error('Failed to load job types:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to load job types:', error);
    }
  };

  const generateJobNumber = async () => {
    try {
      const { getNextJobNumber } = await import('../utils/jobNumbering');
      const jobNumber = await getNextJobNumber();
      setFormData(prev => ({ ...prev, jobNumber }));
    } catch (error) {
      console.error('Failed to generate job number:', error);
      toast.error('Failed to generate job number');
    }
  };

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      lastModified: new Date().toISOString(),
      lastModifiedBy: user?.id || ''
    }));
    setHasUnsavedChanges(true);
  };

  const updateRecipient = (field: keyof Recipient, value: any) => {
    setFormData(prev => ({
      ...prev,
      recipient: {
        ...prev.recipient,
        [field]: value
      },
      lastModified: new Date().toISOString(),
      lastModifiedBy: user?.id || ''
    }));
    setHasUnsavedChanges(true);
  };

  const handleAutoSave = async () => {
    if (mode === 'edit' && jobId) {
      await handleSave(true);
    }
  };

  const handleSave = async (isAutoSave = false) => {
    if (mode === 'create' && !validateForm()) {
      return;
    }

    setIsSaving(true);
    try {
      // Get workspaceId for job creation
      const workspaceId = localStorage.getItem('workspaceId');
      const endpoint = mode === 'create' ? `/api/jobs/create?workspaceId=${workspaceId}` : `/api/jobs/${jobId}`;
      const method = mode === 'create' ? 'POST' : 'PUT';

      // Format data for server compatibility
      const serverData = {
        ...formData,
        workspaceId,
        // Ensure recipient has a properly formatted address
        recipient: {
          ...formData.recipient,
          // Legacy field mapping for server compatibility
          name: formData.recipient.fullName,
          address: formData.recipient.address ||
            `${formData.recipient.city || ''}, ${formData.recipient.state || ''} ${formData.recipient.zipCode || ''}`.replace(/^,\s*/, '').replace(/,\s*,/g, ',').trim()
        }
      };
      
      // Final validation - ensure we have required data
      console.log('Sending job data:', {
        ...serverData,
        recipient: {
          name: serverData.recipient.name,
          address: serverData.recipient.address
        }
      });
      
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serverData)
      });

      if (response.ok) {
        const data = await response.json();
        setHasUnsavedChanges(false);
        
        if (isAutoSave) {
          setShowSaveIndicator(true);
          setTimeout(() => setShowSaveIndicator(false), 2000);
        } else {
          toast.success(`Job ${mode === 'create' ? 'created' : 'saved'} successfully`);
          if (mode === 'create') {
            navigate(`/workspace/jobs/${data.job.id}`);
          }
        }
      } else {
        // Get detailed error message from server
        let errorMessage = `Failed to ${mode} job`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
          console.error('Server error details:', errorData);
        } catch (parseError) {
          console.error('Could not parse error response:', parseError);
          // Don't try to read response.text() since the stream is already consumed
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error(`Failed to ${mode} job:`, error);
      if (!isAutoSave) {
        toast.error(`Failed to ${mode} job`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const validateForm = (): boolean => {
    const required = ['jobType', 'clientId', 'serviceType'];
    const missing = required.filter(field => !formData[field as keyof JobFormData]);
    
    if (missing.length > 0) {
      toast.error(`Please fill in required fields: ${missing.join(', ')}`);
      return false;
    }
    
    if (!formData.recipient.fullName) {
      toast.error('Recipient full name is required');
      return false;
    }
    
    return true;
  };

  const handleStatusChange = async (newStatus: JobStatus, reason: string, notes?: string) => {
    try {
      if (mode === 'edit' && jobId) {
        const response = await fetch(`/api/jobs/${jobId}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus, reason, notes })
        });

        if (response.ok) {
          updateFormData('status', newStatus);
          toast.success('Status updated successfully');
        } else {
          throw new Error('Failed to update status');
        }
      } else {
        updateFormData('status', newStatus);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      throw error;
    }
  };

  // Client selection and modal functions
  const selectClient = (client: any) => {
    setFormData(prev => ({ ...prev, clientId: client.id }));
    setClientSearch(client.name);
    setShowClientDropdown(false);
  };

  const handleClientSearchChange = (value: string) => {
    setClientSearch(value);
    setShowClientDropdown(true);
    // Clear selected client if search doesn't match
    if (formData.clientId && !clients.find(c => c.id === formData.clientId && c.name.toLowerCase().includes(value.toLowerCase()))) {
      setFormData(prev => ({ ...prev, clientId: '' }));
    }
  };

  const openClientModal = (prefillName?: string) => {
    if (prefillName) {
      const nameParts = prefillName.split(' ');
      setClientModalData(prev => ({
        ...prev,
        firstName: nameParts[0] || '',
        lastName: nameParts.slice(1).join(' ') || '',
        companyName: prefillName
      }));
    }
    setShowClientModal(true);
  };

  const createClientFromModal = async () => {
    try {
      const newClient = {
        id: `client_${Date.now()}`,
        workspaceId: localStorage.getItem('workspaceId'),
        name: clientModalData.companyName,
        contactName: `${clientModalData.firstName} ${clientModalData.lastName}`.trim(),
        firstName: clientModalData.firstName,
        lastName: clientModalData.lastName,
        email: clientModalData.email,
        phone: clientModalData.phone,
        address: `${clientModalData.address}, ${clientModalData.city}, ${clientModalData.state} ${clientModalData.zipCode}`.replace(/^,\s*/, '').replace(/,\s*,/g, ',').trim(),
        companyAddress: clientModalData.address,
        companyCity: clientModalData.city,
        companyState: clientModalData.state,
        companyZip: clientModalData.zipCode,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const response = await fetch('/api/clients/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newClient)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setClients(prev => [...prev, data.client]);
          setFormData(prev => ({ ...prev, clientId: data.client.id }));
          setShowClientModal(false);
          setClientModalData({
            firstName: '',
            lastName: '',
            companyName: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            zipCode: ''
          });
          toast.success('New client created successfully!');
        } else {
          throw new Error(data.error || 'Failed to create client');
        }
      } else {
        let errorMessage = 'Failed to create client';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch {
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Failed to create client:', error);
      toast.error(`Failed to create client: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleClientAddressSelect = (addressData: RadarAddressData) => {
    setClientModalData(prev => ({
      ...prev,
      address: `${addressData.streetNumber || ''} ${addressData.streetName || ''}`.trim() || addressData.formattedAddress,
      city: addressData.city || '',
      state: addressData.state || '',
      zipCode: addressData.zipCode || ''
    }));
  };

  const handleRecipientAddressSelect = (addressData: RadarAddressData) => {
    updateRecipient('address', `${addressData.streetNumber || ''} ${addressData.streetName || ''}`.trim() || addressData.formattedAddress);
    updateRecipient('city', addressData.city || '');
    updateRecipient('state', addressData.state || '');
    updateRecipient('zipCode', addressData.zipCode || '');
  };

  return (
    <div className="container mx-auto py-6 max-w-7xl">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-3 space-y-8">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">
                {mode === 'create' ? 'Create New Job' : `Edit Job #${formData.jobNumber}`}
              </h1>
              <p className="text-muted-foreground">
                {mode === 'create' 
                  ? 'Complete job details with full administrative controls'
                  : `Last modified ${new Date(formData.lastModified).toLocaleString()}`
                }
              </p>
            </div>
            
            <div className="flex items-center space-x-2">
              {mode === 'edit' && (
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="autosave"
                    checked={autoSave}
                    onCheckedChange={setAutoSave}
                  />
                  <Label htmlFor="autosave" className="text-sm">Auto-save</Label>
                  {showSaveIndicator && (
                    <Badge variant="secondary" className="text-xs">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Saved
                    </Badge>
                  )}
                </div>
              )}
              
              <Button variant="outline" onClick={() => handleSave()}>
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
              
              {mode === 'create' && (
                <Button onClick={() => handleSave()}>
                  <Send className="h-4 w-4 mr-2" />
                  Create Job
                </Button>
              )}
            </div>
          </div>

          {/* Auto-save indicator */}
          {hasUnsavedChanges && autoSave && mode === 'edit' && (
            <Alert>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <AlertDescription>Auto-saving changes...</AlertDescription>
            </Alert>
          )}

          {/* Status Management for Edit Mode */}
          {mode === 'edit' && (
            <JobStatusManager
              jobId={jobId!}
              currentStatus={formData.status}
              onStatusChange={handleStatusChange}
              userRole={user?.role || 'admin'}
            />
          )}

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Basic Information
                <Badge variant="secondary" className="ml-2 text-xs">Required</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="jobNumber">Job Number</Label>
                  <Input
                    id="jobNumber"
                    value={formData.jobNumber}
                    readOnly
                    placeholder="Auto-generated"
                    className="bg-gray-50"
                  />
                </div>
                
                <div>
                  <Label htmlFor="serviceType">Service Type *</Label>
                  <Select
                    value={formData.serviceType}
                    onValueChange={(value) => updateFormData('serviceType', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {serviceTypes.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="priority">Priority *</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => updateFormData('priority', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {priorities.map(priority => (
                        <SelectItem key={priority} value={priority}>{priority}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="jobType">Job Type *</Label>
                  <Select 
                    value={formData.jobType} 
                    onValueChange={(value) => updateFormData('jobType', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select job type" />
                    </SelectTrigger>
                    <SelectContent>
                      {jobTypes.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="deadline">Deadline *</Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => updateFormData('deadline', e.target.value)}
                    required
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Client Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                Client Information
                <Badge variant="secondary" className="ml-2 text-xs">Required</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative client-search-container">
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="clientSearch">Client *</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openClientModal()}
                    className="text-xs bg-blue-50 hover:bg-blue-100 border-blue-200"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add New Client
                  </Button>
                </div>

                <Input
                  id="clientSearch"
                  value={clientSearch}
                  onChange={(e) => handleClientSearchChange(e.target.value)}
                  onFocus={() => setShowClientDropdown(true)}
                  placeholder="Search clients or type new client name..."
                  className="w-full"
                />

                {showClientDropdown && clientSearch.length >= 3 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredClients.length > 0 ? (
                      filteredClients.map(client => (
                        <button
                          key={client.id}
                          onClick={() => selectClient(client)}
                          className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                        >
                          <div className="font-medium">{client.name}</div>
                          <div className="text-sm text-gray-500">{client.email}</div>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2">
                        <p className="text-sm text-gray-500 mb-2">No clients found for "{clientSearch}"</p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openClientModal(clientSearch)}
                          className="text-xs bg-green-50 hover:bg-green-100 border-green-200"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Create "{clientSearch}" as new client
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {showClientDropdown && clientSearch.length > 0 && clientSearch.length < 3 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg px-3 py-2">
                    <div className="text-sm text-gray-500">
                      Type at least 3 characters to search clients...
                    </div>
                  </div>
                )}

                {formData.clientId && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                    <div className="flex items-center justify-between">
                      <div className="text-sm">
                        <span className="font-medium text-green-800">Selected: </span>
                        <span className="text-green-700">
                          {clients.find(c => c.id === formData.clientId)?.name}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setFormData(prev => ({ ...prev, clientId: '' }));
                          setClientSearch('');
                        }}
                        className="text-green-600 hover:text-green-800 text-xs"
                      >
                        Change
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div>
                <Label htmlFor="referenceNumber">Reference Number</Label>
                <Input
                  id="referenceNumber"
                  value={formData.referenceNumber}
                  onChange={(e) => updateFormData('referenceNumber', e.target.value)}
                  placeholder="Client's reference number"
                />
              </div>
            </CardContent>
          </Card>

          {/* Court & Case Information */}
          {(['process_service', 'court_filing'].includes(formData.serviceType)) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building className="h-5 w-5 mr-2" />
                  Court & Case Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <SmartCourtInput
                  value={formData.court}
                  onChange={(court) => updateFormData('court', court)}
                  caseNumber={formData.caseNumber}
                  onCaseNumberChange={(caseNumber) => updateFormData('caseNumber', caseNumber)}
                  clientLocation={(() => {
                    const client = clients.find(c => c.id === formData.clientId);
                    return client ? {
                      city: client.city || client.businessCity,
                      state: client.state || client.businessState
                    } : undefined;
                  })()}
                />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="plaintiff">Plaintiff</Label>
                    <Input
                      id="plaintiff"
                      value={formData.plaintiff}
                      onChange={(e) => updateFormData('plaintiff', e.target.value)}
                      placeholder="Plaintiff name"
                    />
                  </div>

                  <div>
                    <Label htmlFor="defendant">Defendant</Label>
                    <Input
                      id="defendant"
                      value={formData.defendant}
                      onChange={(e) => updateFormData('defendant', e.target.value)}
                      placeholder="Defendant name"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="judge">Judge</Label>
                  <Input
                    id="judge"
                    value={formData.judge}
                    onChange={(e) => updateFormData('judge', e.target.value)}
                    placeholder="Presiding judge"
                  />
                </div>

                {formData.serviceType === 'court_filing\' && (\' && ( ( && (filing\' && (ng' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="hearingDate">Hearing Date</Label>
                      <Input
                        id="hearingDate"
                        type="date"
                        value={formData.hearingDate || ''}
                        onChange={(e) => updateFormData('hearingDate', e.target.value)}
                      />
                    </div>

                    <div>
                      <Label htmlFor="filingDeadline">Filing Deadline</Label>
                      <Input
                        id="filingDeadline"
                        type="date"
                        value={formData.filingDeadline || ''}
                        onChange={(e) => updateFormData('filingDeadline', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Recipient Information - Single Recipient Only */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Recipient Information
              </CardTitle>
              <CardDescription>
                Person to be served (one recipient per job)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Core Recipient Information */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="partyToServe">Party to Serve *</Label>
                    <Input
                      id="partyToServe"
                      value={formData.recipient.partyToServe}
                      onChange={(e) => updateRecipient('partyToServe', e.target.value)}
                      placeholder="Full legal name of person to be served"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recipientBusinessName">Business Name</Label>
                    <Input
                      id="recipientBusinessName"
                      value={formData.recipient.businessName || ''}
                      onChange={(e) => updateRecipient('businessName', e.target.value)}
                      placeholder="If serving at a business"
                    />
                  </div>
                </div>

                {formData.recipient.isBusinessAddress && (
                  <div>
                    <Label htmlFor="agentForService">Agent for Service</Label>
                    <Input
                      id="agentForService"
                      value={formData.recipient.agentForService || ''}
                      onChange={(e) => updateRecipient('agentForService', e.target.value)}
                      placeholder="Authorized agent for service"
                    />
                  </div>
                )}
              </div>

              <Separator />

              {/* Address Information */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Address Information</h4>

                <div>
                  <Label>Street Address *</Label>
                  <RadarAddressAutocomplete
                    placeholder="Start typing street address..."
                    onAddressSelect={handleRecipientAddressSelect}
                    defaultValue={formData.recipient.address || ''}
                    required
                    allowManualEntry={true}
                  />
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="recipientCity">City *</Label>
                    <Input
                      id="recipientCity"
                      value={formData.recipient.city}
                      onChange={(e) => updateRecipient('city', e.target.value)}
                      placeholder="City"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recipientState">State *</Label>
                    <Input
                      id="recipientState"
                      value={formData.recipient.state}
                      onChange={(e) => updateRecipient('state', e.target.value)}
                      placeholder="State"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recipientZip">ZIP Code</Label>
                    <Input
                      id="recipientZip"
                      value={formData.recipient.zipCode}
                      onChange={(e) => updateRecipient('zipCode', e.target.value)}
                      placeholder="ZIP"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recipientCounty">County</Label>
                    <Input
                      id="recipientCounty"
                      value={formData.recipient.county || ''}
                      onChange={(e) => updateRecipient('county', e.target.value)}
                      placeholder="County"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="recipientApartment">Apartment / Suite</Label>
                    <Input
                      id="recipientApartment"
                      value={formData.recipient.apartment || ''}
                      onChange={(e) => updateRecipient('apartment', e.target.value)}
                      placeholder="Apt, Suite, Unit"
                    />
                  </div>

                  <div className="flex items-center space-x-2 mt-6">
                    <Checkbox
                      id="isBusinessAddress"
                      checked={formData.recipient.isBusinessAddress}
                      onCheckedChange={(checked) => updateRecipient('isBusinessAddress', !!checked)}
                    />
                    <Label htmlFor="isBusinessAddress">Is this a business address?</Label>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Service Details */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900">Service Details</h4>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="recipientContactNumber">Contact Number</Label>
                    <Input
                      id="recipientContactNumber"
                      value={formData.recipient.contactNumber || ''}
                      onChange={(e) => updateRecipient('contactNumber', e.target.value)}
                      placeholder="(555) 123-4567"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recipientGateCode">Gate Code / Access Info</Label>
                    <Input
                      id="recipientGateCode"
                      value={formData.recipient.gateCode || ''}
                      onChange={(e) => updateRecipient('gateCode', e.target.value)}
                      placeholder="Gate codes, door instructions"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="serviceInstructions">Service Instructions</Label>
                  <Textarea
                    id="serviceInstructions"
                    value={formData.recipient.serviceInstructions || ''}
                    onChange={(e) => updateRecipient('serviceInstructions', e.target.value)}
                    placeholder="Special instructions, best times to serve, preferred approach..."
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="specialNeedsAccessNotes">Special Needs / Access Notes</Label>
                  <Textarea
                    id="specialNeedsAccessNotes"
                    value={formData.recipient.specialNeedsAccessNotes || ''}
                    onChange={(e) => updateRecipient('specialNeedsAccessNotes', e.target.value)}
                    placeholder="Any special accommodations, accessibility requirements, or important notes..."
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="riskLevel">Risk Level</Label>
                    <Select
                      value={formData.recipient.riskLevel}
                      onValueChange={(value) => updateRecipient('riskLevel', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="caution">Caution</SelectItem>
                        <SelectItem value="avoid">Avoid</SelectItem>
                        <SelectItem value="high_security">High Security</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="serviceMethod">Service Method Requested</Label>
                    <Select
                      value={formData.recipient.serviceMethod}
                      onValueChange={(value) => updateRecipient('serviceMethod', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="personal">Personal Service</SelectItem>
                        <SelectItem value="substitute">Substitute Service</SelectItem>
                        <SelectItem value="posted">Posted Service</SelectItem>
                        <SelectItem value="certified_mail">Certified Mail</SelectItem>
                        <SelectItem value="publication">Publication</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Service Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <UserCog className="h-5 w-5 mr-2" />
                Service Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="serverId">Assigned Server</Label>
                  <Select 
                    value={formData.serverId} 
                    onValueChange={(value) => updateFormData('serverId', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select server" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Auto-Assign Best Available</SelectItem>
                      {servers.map(server => (
                        <SelectItem key={server.id} value={server.id}>
                          {server.firstName} {server.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="attemptLimits">Attempt Limits</Label>
                  <Select 
                    value={formData.attemptLimits.toString()} 
                    onValueChange={(value) => updateFormData('attemptLimits', parseInt(value))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 Attempt</SelectItem>
                      <SelectItem value="2">2 Attempts</SelectItem>
                      <SelectItem value="3">3 Attempts</SelectItem>
                      <SelectItem value="5">5 Attempts</SelectItem>
                      <SelectItem value="10">10 Attempts</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="serviceInstructions">General Service Instructions</Label>
                <Textarea
                  id="serviceInstructions"
                  value={formData.serviceInstructions}
                  onChange={(e) => updateFormData('serviceInstructions', e.target.value)}
                  placeholder="General instructions for the process server"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="specialInstructions">Special Instructions</Label>
                <Textarea
                  id="specialInstructions"
                  value={formData.specialInstructions}
                  onChange={(e) => updateFormData('specialInstructions', e.target.value)}
                  placeholder="Any special handling requirements"
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="timeRestrictions">Time Restrictions</Label>
                <Input
                  id="timeRestrictions"
                  value={formData.timeRestrictions}
                  onChange={(e) => updateFormData('timeRestrictions', e.target.value)}
                  placeholder="e.g., Business hours only, no weekends"
                />
              </div>
            </CardContent>
          </Card>

          {/* Documents & Uploads */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Paperclip className="h-5 w-5 mr-2" />
                Documents & Uploads
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="requiresAffidavit"
                  checked={formData.requiresAffidavit}
                  onCheckedChange={(checked) => updateFormData('requiresAffidavit', !!checked)}
                />
                <Label htmlFor="requiresAffidavit">Requires Affidavit of Service</Label>
              </div>

              {formData.requiresAffidavit && (
                <div>
                  <Label htmlFor="affidavitType">Affidavit Type</Label>
                  <Select 
                    value={formData.affidavitType || ''} 
                    onValueChange={(value) => updateFormData('affidavitType', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select affidavit type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard Affidavit</SelectItem>
                      <SelectItem value="certified">Certified Affidavit</SelectItem>
                      <SelectItem value="notarized">Notarized Affidavit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="requiresReturn"
                  checked={formData.requiresReturn}
                  onCheckedChange={(checked) => updateFormData('requiresReturn', !!checked)}
                />
                <Label htmlFor="requiresReturn">Return Documents Required</Label>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-600">
                  Drag and drop files here, or click to browse
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  PDF, DOC, DOCX, JPG, PNG up to 10MB each
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Financial Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Financial Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="estimatedCost">Estimated Cost</Label>
                  <Input
                    id="estimatedCost"
                    type="number"
                    step="0.01"
                    value={formData.estimatedCost}
                    onChange={(e) => updateFormData('estimatedCost', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <Label htmlFor="rushFee">Rush Fee</Label>
                  <Input
                    id="rushFee"
                    type="number"
                    step="0.01"
                    value={formData.rushFee}
                    onChange={(e) => updateFormData('rushFee', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>

                <div className="flex items-end">
                  <div className="text-lg font-semibold">
                    Total: ${(formData.estimatedCost + formData.rushFee).toFixed(2)}
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="billingNotes">Billing Notes</Label>
                <Textarea
                  id="billingNotes"
                  value={formData.billingNotes}
                  onChange={(e) => updateFormData('billingNotes', e.target.value)}
                  placeholder="Special billing instructions or notes"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Administrative */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                Administrative
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="assignedTo">Assigned To</Label>
                  <Select 
                    value={formData.assignedTo} 
                    onValueChange={(value) => updateFormData('assignedTo', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select assignee" />
                    </SelectTrigger>
                    <SelectContent>
                      {servers.map(server => (
                        <SelectItem key={server.id} value={server.id}>
                          {server.firstName} {server.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center space-x-2 mt-8">
                  <Checkbox 
                    id="reviewRequired"
                    checked={formData.reviewRequired}
                    onCheckedChange={(checked) => updateFormData('reviewRequired', !!checked)}
                  />
                  <Label htmlFor="reviewRequired">Requires Review</Label>
                </div>
              </div>
              
              <div>
                <Label htmlFor="internalNotes">Internal Notes</Label>
                <Textarea
                  id="internalNotes"
                  value={formData.internalNotes}
                  onChange={(e) => updateFormData('internalNotes', e.target.value)}
                  placeholder="Internal notes (not visible to client)"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Section */}
          <div className="flex justify-end space-x-4 pt-6 border-t">
            <Button variant="outline" onClick={() => navigate('/workspace/jobs')}>
              Cancel
            </Button>
            <Button onClick={() => handleSave()} disabled={isSaving}>
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  {mode === 'create' ? 'Creating...' : 'Saving...'}
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  {mode === 'create' ? 'Submit Job' : 'Save Changes'}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-6">
          {/* Job Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Info className="h-4 w-4 mr-2" />
                Job Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-3">
              <div>
                <p className="font-medium">Client</p>
                <p className="text-muted-foreground">
                  {formData.clientId ? 
                    clients.find(c => c.id === formData.clientId)?.name || 'Selected' : 
                    'Not selected'
                  }
                </p>
              </div>
              
              <div>
                <p className="font-medium">Service Type</p>
                <p className="text-muted-foreground">
                  {formData.serviceType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </p>
              </div>

              <div>
                <p className="font-medium">Recipient</p>
                <p className="text-muted-foreground">
                  {formData.recipient.fullName || 'Not specified'}
                  {formData.recipient.businessName && (
                    <span className="block text-xs">at {formData.recipient.businessName}</span>
                  )}
                </p>
              </div>

              <div>
                <p className="font-medium">Service Address</p>
                <p className="text-muted-foreground">
                  {formData.recipient.address ?
                    `${formData.recipient.address}, ${formData.recipient.city}, ${formData.recipient.state}` :
                    'Not specified'
                  }
                  {formData.recipient.isBusinessAddress && (
                    <span className="block text-xs text-blue-600">Business Address</span>
                  )}
                </p>
              </div>

              <div>
                <p className="font-medium">Status</p>
                <Badge variant={formData.status === 'draft' ? 'secondary' : 'default'}>
                  {formData.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Badge>
              </div>

              {formData.estimatedCost > 0 && (
                <div>
                  <p className="font-medium">Estimated Cost</p>
                  <p className="text-muted-foreground">
                    ${(formData.estimatedCost + formData.rushFee).toFixed(2)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Audit Information */}
          {mode === 'edit' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center">
                  <Clock className="h-4 w-4 mr-2" />
                  Audit Trail
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <div>
                  <p className="font-medium">Created</p>
                  <p className="text-muted-foreground">
                    {new Date(formData.createdAt).toLocaleString()}
                  </p>
                  <p className="text-muted-foreground">by {formData.createdBy}</p>
                </div>
                
                <div>
                  <p className="font-medium">Last Modified</p>
                  <p className="text-muted-foreground">
                    {new Date(formData.lastModified).toLocaleString()}
                  </p>
                  <p className="text-muted-foreground">by {formData.lastModifiedBy}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Process Server Assignment */}
          <EnhancedServerAssignment
            job={{
              ...formData,
              id: jobId || `temp_${Date.now()}`,
              recipient: formData.recipient,
              assignedServer: formData.serverId ?
                servers.find(s => s.id === formData.serverId) : null
            }}
            onUpdate={() => {
              // Refresh servers list and update form data
              loadServers();
              if (mode === 'edit') {
                handleAutoSave();
              }
            }}
            mode="sidebar"
          />

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center">
                <Settings className="h-4 w-4 mr-2" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Eye className="h-4 w-4 mr-2" />
                Preview Job
              </Button>

              <Button variant="outline" size="sm" className="w-full justify-start">
                <Edit className="h-4 w-4 mr-2" />
                Duplicate Job
              </Button>

              <Button variant="outline" size="sm" className="w-full justify-start">
                <FileText className="h-4 w-4 mr-2" />
                Generate Quote
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Client Creation Modal */}
      <Dialog open={showClientModal} onOpenChange={(open) => {
        setShowClientModal(open);
        if (!open) {
          setClientModalData({
            firstName: '',
            lastName: '',
            companyName: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            zipCode: ''
          });
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Client</DialogTitle>
            <DialogDescription>
              Add a new attorney client to your workspace
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="clientFirstName">First Name *</Label>
              <Input
                id="clientFirstName"
                value={clientModalData.firstName}
                onChange={(e) => setClientModalData(prev => ({...prev, firstName: e.target.value}))}
                placeholder="Attorney first name"
              />
            </div>
            <div>
              <Label htmlFor="clientLastName">Last Name *</Label>
              <Input
                id="clientLastName"
                value={clientModalData.lastName}
                onChange={(e) => setClientModalData(prev => ({...prev, lastName: e.target.value}))}
                placeholder="Attorney last name"
              />
            </div>
            <div className="col-span-2">
              <Label htmlFor="clientCompanyName">Law Firm/Company Name *</Label>
              <Input
                id="clientCompanyName"
                value={clientModalData.companyName}
                onChange={(e) => setClientModalData(prev => ({...prev, companyName: e.target.value}))}
                placeholder="Law firm or company name"
              />
            </div>
            <div>
              <Label htmlFor="clientEmail">Email *</Label>
              <Input
                id="clientEmail"
                type="email"
                value={clientModalData.email}
                onChange={(e) => setClientModalData(prev => ({...prev, email: e.target.value}))}
                placeholder="attorney@lawfirm.com"
              />
            </div>
            <div>
              <Label htmlFor="clientPhone">Phone</Label>
              <Input
                id="clientPhone"
                value={clientModalData.phone}
                onChange={(e) => setClientModalData(prev => ({...prev, phone: e.target.value}))}
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="col-span-2">
              <RadarAddressAutocomplete
                label="Office Address"
                placeholder="Start typing office address..."
                onAddressSelect={handleClientAddressSelect}
                required
                allowManualEntry={true}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => {
              setShowClientModal(false);
              setClientModalData({
                firstName: '',
                lastName: '',
                companyName: '',
                email: '',
                phone: '',
                address: '',
                city: '',
                state: '',
                zipCode: ''
              });
            }}>
              Cancel
            </Button>
            <Button
              onClick={createClientFromModal}
              disabled={!clientModalData.firstName || !clientModalData.lastName || !clientModalData.companyName || !clientModalData.email}
            >
              Create Client
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminJobCreate;
