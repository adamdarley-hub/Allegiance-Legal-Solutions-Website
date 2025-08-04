import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  User,
  Building2,
  MapPin,
  UserCog,
  MessageSquare,
  Paperclip,
  Upload,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Search,
  Calendar,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import RadarAddressAutocomplete from '../components/RadarAddressAutocomplete';
import { getNextJobNumber } from '../utils/jobNumbering';

interface Client {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
}

interface Court {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
}

interface JobFormData {
  // Basic Info
  jobType: string;
  priority: 'standard' | 'rush' | 'urgent';
  deadline: string;
  
  // Client
  client: Client | null;
  clientJobNumber: string;
  
  // Court & Case
  court: Court | null;
  caseNumber: string;
  caseName: string;
  judge: string;
  
  // Documents
  documents: File[];
  
  // Recipients
  recipients: Array<{
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    relationship: string;
    notes: string;
  }>;
  
  // Service Details
  serverId: string;
  serviceInstructions: string;
  specialInstructions: string;
  
  // Attachments
  attachments: File[];
}

const JobCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentSection, setCurrentSection] = useState(0);

  // Detect if we're in workspace mode
  const isWorkspace = location.pathname.startsWith('/workspace');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if current user is a client (not workspace owner)
  const isClientUser = user?.role === 'client';
  
  // Data for autocomplete
  const [clients, setClients] = useState<Client[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [sortedServers, setSortedServers] = useState<any[]>([]);
  const [serverDistances, setServerDistances] = useState<Record<string, number>>({});
  const [loadingDistances, setLoadingDistances] = useState(false);
  
  // Search states
  const [clientSearch, setClientSearch] = useState('');
  const [courtSearch, setCourtSearch] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showCourtDropdown, setShowCourtDropdown] = useState(false);

  // Modal states
  const [showClientModal, setShowClientModal] = useState(false);
  const [showCourtModal, setShowCourtModal] = useState(false);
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
  // Radar address data structures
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
  const [courtModalData, setCourtModalData] = useState({
    courtName: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    county: ''
  });
  
  const [formData, setFormData] = useState<JobFormData>({
    jobType: 'standard-service',
    priority: 'standard',
    deadline: '',
    client: null,
    clientJobNumber: '',
    court: null,
    caseNumber: '',
    caseName: '',
    judge: '',
    documents: [],
    recipients: [{
      id: '1',
      name: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      relationship: 'defendant',
      notes: ''
    }],
    serverId: '',
    serviceInstructions: '',
    specialInstructions: '',
    attachments: []
  });

  const sections = [
    {
      title: 'Client',
      description: 'Select client for this service job',
      icon: User,
      fields: ['client']
    },
    {
      title: 'Documents',
      description: 'Upload documents to be served',
      icon: Upload,
      fields: ['documents']
    },
    {
      title: 'Case Details',
      description: 'Case information (AI-extracted from documents)',
      icon: FileText,
      fields: ['court', 'caseNumber', 'jobType', 'priority', 'deadline']
    },
    {
      title: 'Recipients',
      description: 'Add people to be served',
      icon: MapPin,
      fields: ['recipients']
    },
    {
      title: 'Service Details',
      description: 'Assignment and instructions',
      icon: UserCog,
      fields: ['serverId', 'serviceInstructions']
    }
  ];

  // Calculate deadline based on business days, excluding Sundays if configured
  const calculateDeadline = (daysFromNow: number, excludeSundays: boolean = true) => {
    const today = new Date();
    let deadline = new Date(today);
    let daysAdded = 0;

    while (daysAdded < daysFromNow) {
      deadline.setDate(deadline.getDate() + 1);
      // If excludeSundays is true, skip Sundays (day 0)
      if (!(excludeSundays && deadline.getDay() === 0)) {
        daysAdded++;
      }
    }

    return deadline.toISOString().split('T')[0];
  };

  // Load data and set default deadline
  useEffect(() => {
    // If user is a client, auto-populate their information
    if (isClientUser && user) {
      const clientInfo: Client = {
        id: user.id,
        name: user.company || user.name,
        contactName: user.name,
        email: user.email,
        phone: '',
        address: ''
      };
      setFormData(prev => ({ ...prev, client: clientInfo }));
      setClientSearch(clientInfo.name);
    } else {
      // Only load all clients for workspace owners
      loadClients();
    }

    loadCourts();
    loadServers();

    // Set default deadline (5 business days, excluding Sundays)
    const defaultDeadline = calculateDeadline(5, true);
    setFormData(prev => ({ ...prev, deadline: defaultDeadline }));

    // Auto-generate job number
    generateJobNumber();
  }, [isClientUser, user]);

  const generateJobNumber = async () => {
    try {
      const jobNumber = await getNextJobNumber();
      setFormData(prev => ({ ...prev, clientJobNumber: jobNumber }));
    } catch (error) {
      console.error('Failed to generate job number:', error);
      // Fallback to timestamp-based number
      setFormData(prev => ({ ...prev, clientJobNumber: `JOB-${Date.now()}` }));
    }
  };

  const loadClients = async () => {
    try {
      // Only workspace owners should see all clients
      if (isClientUser) {
        return; // Clients don't need to load other clients
      }

      const response = await fetch('/api/clients');
      if (response.ok) {
        const data = await response.json();
        setClients(data.clients || []);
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
      }
    } catch (error) {
      console.error('Failed to load courts:', error);
    }
  };

  const loadServers = async () => {
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/servers?workspaceId=${workspaceId}`);
      if (response.ok) {
        const data = await response.json();
        setServers(data.servers || []);
      }
    } catch (error) {
      console.error('Failed to load servers:', error);
    }
  };

  // Calculate distances from service address to all servers
  const calculateServerDistances = async () => {
    if (!formData.recipients[0]?.address || servers.length === 0) return;

    setLoadingDistances(true);
    const serviceAddress = `${formData.recipients[0].address}, ${formData.recipients[0].city}, ${formData.recipients[0].state} ${formData.recipients[0].zipCode}`;

    try {
      // In a real implementation, you'd use Google Maps Distance Matrix API
      // For now, we'll simulate geographic distance calculation
      const distances: Record<string, number> = {};
      const serversWithDistances = [];

      for (const server of servers) {
        // Skip blacklisted servers
        if (server.workStatus === 'blacklisted') {
          distances[server.id] = 999999; // Very high distance to push to bottom
          continue;
        }

        const serverAddress = `${server.address || ''}, ${server.city}, ${server.state} ${server.zipCode}`;

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 100));

        // Mock distance calculation (in real app, use Google Maps API)
        const mockDistance = Math.random() * 50 + 5; // 5-55 miles
        distances[server.id] = mockDistance;

        serversWithDistances.push({
          ...server,
          distance: mockDistance,
          isAvailable: server.workStatus !== 'blacklisted'
        });
      }

      // Sort servers by: preferred first, then by distance, blacklisted last
      const sorted = serversWithDistances.sort((a, b) => {
        // Blacklisted servers go to end
        if (a.workStatus === 'blacklisted' && b.workStatus !== 'blacklisted') return 1;
        if (b.workStatus === 'blacklisted' && a.workStatus !== 'blacklisted') return -1;

        // Preferred servers go first
        if (a.workStatus === 'preferred' && b.workStatus !== 'preferred') return -1;
        if (b.workStatus === 'preferred' && a.workStatus !== 'preferred') return 1;

        // Then sort by distance
        return a.distance - b.distance;
      });

      setServerDistances(distances);
      setSortedServers(sorted);

    } catch (error) {
      console.error('Failed to calculate distances:', error);
      toast.error('Failed to calculate server distances');
    } finally {
      setLoadingDistances(false);
    }
  };

  // Trigger distance calculation when we reach Service Details step and have recipient data
  useEffect(() => {
    if (currentSection === 4 && formData.recipients[0]?.address && servers.length > 0) {
      calculateServerDistances();
    }
  }, [currentSection, formData.recipients, servers]);

  const openClientModal = (name: string) => {
    const nameParts = name.split(' ');
    setClientModalData({
      firstName: nameParts[0] || '',
      lastName: nameParts.slice(1).join(' ') || '',
      companyName: name,
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zipCode: ''
    });
    setShowClientDropdown(false);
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
          setFormData(prev => ({ ...prev, client: data.client }));
          setClientSearch(data.client.name);
          setShowClientModal(false);
          toast.success('New client created successfully!');
        } else {
          throw new Error(data.error || 'Failed to create client');
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create client');
      }
    } catch (error) {
      console.error('Failed to create client:', error);
      toast.error(`Failed to create client: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Handle address selection from Radar autocomplete
  const handleClientAddressSelect = (addressData: RadarAddressData) => {
    // Update clientModalData with the new address info
    setClientModalData(prev => ({
      ...prev,
      address: `${addressData.streetNumber || ''} ${addressData.streetName || ''}`.trim() || addressData.formattedAddress,
      city: addressData.city || '',
      state: addressData.state || '',
      zipCode: addressData.zipCode || ''
    }));
  };

  // Handle address selection for recipients
  const handleRecipientAddressSelect = (recipientId: string, addressData: RadarAddressData) => {
    // Update the recipient with the new address info
    setFormData(prev => ({
      ...prev,
      recipients: prev.recipients.map(r =>
        r.id === recipientId ? {
          ...r,
          address: `${addressData.streetNumber || ''} ${addressData.streetName || ''}`.trim() || addressData.formattedAddress,
          city: addressData.city || '',
          state: addressData.state || '',
          zipCode: addressData.zipCode || ''
        } : r
      )
    }));
  };

  const openCourtModal = (name: string) => {
    setCourtModalData({
      courtName: name,
      address: '',
      city: '',
      state: '',
      zipCode: '',
      county: ''
    });
    setShowCourtDropdown(false);
    setShowCourtModal(true);
  };

  const createCourtFromModal = async () => {
    try {
      const newCourt = {
        courtName: courtModalData.courtName,
        address: courtModalData.address || '',
        cityStateZip: courtModalData.city || courtModalData.state || courtModalData.zipCode
          ? `${courtModalData.city}, ${courtModalData.state} ${courtModalData.zipCode}`.replace(/^,\s*/, '').replace(/,\s*,/g, ',').trim()
          : '',
        county: courtModalData.county || ''
      };

      const response = await fetch('/api/courts/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCourt)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCourts(prev => [...prev, data.court]);
          setFormData(prev => ({ ...prev, court: data.court }));
          setCourtSearch(data.court.courtName);
          setShowCourtModal(false);
          toast.success('New court created successfully!');
        } else {
          throw new Error(data.error || 'Failed to create court');
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create court');
      }
    } catch (error) {
      console.error('Failed to create court:', error);
      toast.error(`Failed to create court: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleFileUpload = (files: FileList | null, type: 'documents' | 'attachments') => {
    if (!files) return;
    
    const newFiles = Array.from(files);
    setFormData(prev => ({
      ...prev,
      [type]: [...prev[type], ...newFiles]
    }));
  };

  const removeFile = (index: number, type: 'documents' | 'attachments') => {
    setFormData(prev => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index)
    }));
  };

  const addRecipient = () => {
    const newRecipient = {
      id: Date.now().toString(),
      name: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      relationship: 'defendant',
      notes: ''
    };

    setFormData(prev => ({
      ...prev,
      recipients: [...prev.recipients, newRecipient]
    }));
  };

  const removeRecipient = (id: string) => {
    if (formData.recipients.length > 1) {
      setFormData(prev => ({
        ...prev,
        recipients: prev.recipients.filter(r => r.id !== id)
      }));
    }
  };

  const updateRecipient = (id: string, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      recipients: prev.recipients.map(r => 
        r.id === id ? { ...r, [field]: value } : r
      )
    }));
  };

  const isCurrentSectionValid = () => {
    const section = sections[currentSection];
    
    switch (section.title) {
      case 'Client':
        return formData.client;
      case 'Documents':
        return formData.documents.length > 0;
      case 'Case Details':
        return formData.jobType && formData.priority && formData.caseNumber;
      case 'Recipients':
        return formData.recipients.every(r => r.name && r.address);
      case 'Service Details':
        return true; // Optional
      default:
        return true;
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // First, upload any documents
      const uploadedDocuments = [];

      if (formData.documents.length > 0) {
        for (const file of formData.documents) {
          const formDataUpload = new FormData();
          formDataUpload.append('document', file);
          formDataUpload.append('jobId', `job_${Date.now()}`);
          formDataUpload.append('documentType', 'service-document');

          try {
            const uploadResponse = await fetch('/api/documents/upload', {
              method: 'POST',
              body: formDataUpload
            });

            if (uploadResponse.ok) {
              const uploadData = await uploadResponse.json();
              if (uploadData.success) {
                uploadedDocuments.push({
                  id: uploadData.document.id,
                  name: uploadData.document.name,
                  title: uploadData.document.name,
                  external_url: uploadData.document.url,
                  size: uploadData.document.size,
                  type: uploadData.document.type,
                  received_at: uploadData.document.uploadedAt,
                  upload: {
                    links: {
                      download_url: uploadData.document.url
                    }
                  }
                });
              }
            }
          } catch (uploadError) {
            console.error('Failed to upload document:', file.name, uploadError);
            // Continue with other documents even if one fails
          }
        }
      }

      // Map form data to match server expectations
      const primaryRecipient = formData.recipients[0];

      const jobData = {
        id: `job_${Date.now()}`,
        clientJobNumber: formData.clientJobNumber,
        serviceType: formData.jobType,
        priority: formData.priority,
        status: 'pending',

        // Map client data
        client: formData.client ? {
          name: formData.client.name,
          contactName: formData.client.contactName,
          email: formData.client.email,
          phone: formData.client.phone
        } : null,

        // Map primary recipient data (server expects single recipient)
        recipient: primaryRecipient ? {
          name: primaryRecipient.name,
          address: `${primaryRecipient.address}, ${primaryRecipient.city}, ${primaryRecipient.state} ${primaryRecipient.zipCode}`.trim(),
          relationship: primaryRecipient.relationship
        } : null,

        // Map court data
        court: formData.court ? {
          name: formData.court.courtName || formData.court.name,
          address: formData.court.address
        } : null,

        caseNumber: formData.caseNumber,
        caseName: formData.caseName,
        judge: formData.judge,
        deadline: formData.deadline,

        // Instructions
        instructions: formData.serviceInstructions,
        specialInstructions: formData.specialInstructions,

        // Documents to be served (uploaded documents)
        documents: uploadedDocuments,

        // Additional recipients (if any)
        additionalRecipients: formData.recipients.slice(1),

        createdBy: user?.id,
        createdAt: new Date().toISOString()
      };

      console.log('Sending job data:', JSON.stringify(jobData, null, 2));

      const response = await fetch('/api/jobs/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Job creation response:', result);
        toast.success('Service job created successfully!');
        navigate(`${isWorkspace ? '/workspace' : ''}/jobs`);
      } else {
        const errorData = await response.text();
        console.error('Job creation failed with status:', response.status, errorData);
        throw new Error(`Failed to create job: ${response.status} ${errorData}`);
      }
    } catch (error) {
      console.error('Job creation failed:', error);
      toast.error(`Job creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    client.contactName.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const filteredCourts = courts.filter(court =>
    (court.courtName || court.name || '').toLowerCase().includes(courtSearch.toLowerCase())
  );

  const renderSection = () => {
    const section = sections[currentSection];
    
    switch (section.title) {
      case 'Client':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              {/* Client Selection - Different for clients vs workspace owners */}
              <div className="relative">
                <Label htmlFor="client">Client *</Label>
                {isClientUser ? (
                  // For client users - show their info, no selection needed
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <User className="h-4 w-4 text-blue-600" />
                      <div>
                        <p className="font-medium text-blue-900">{user?.company || user?.name}</p>
                        <p className="text-sm text-blue-700">{user?.email}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  // For workspace owners - show client selection
                  <div className="relative">
                    <Input
                      id="client"
                      value={clientSearch}
                      onChange={(e) => {
                        setClientSearch(e.target.value);
                        setShowClientDropdown(true);
                      }}
                      onFocus={() => setShowClientDropdown(true)}
                      placeholder="Search clients or type to create new..."
                      className="pr-10"
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  </div>
                )}

                {/* Only show dropdown for workspace owners */}
                {!isClientUser && showClientDropdown && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                    {filteredClients.length > 0 ? (
                      filteredClients.map(client => (
                        <button
                          key={client.id}
                          className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b last:border-b-0"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, client }));
                            setClientSearch(client.name);
                            setShowClientDropdown(false);
                          }}
                        >
                          <div className="font-medium">{client.name}</div>
                          <div className="text-sm text-slate-600">{client.contactName}</div>
                        </button>
                      ))
                    ) : clientSearch.length > 2 ? (
                      <button
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 text-blue-600"
                        onClick={() => openClientModal(clientSearch)}
                      >
                        <Plus className="h-4 w-4 inline mr-2" />
                        Create new client: "{clientSearch}"
                      </button>
                    ) : (
                      <div className="px-3 py-2 text-slate-500">Type to search clients...</div>
                    )}
                  </div>
                )}

                {formData.client && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
                    <div className="flex items-center text-green-800">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      {formData.client.name}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="clientJobNumber">Job Number</Label>
                <div className="flex space-x-2">
                  <Input
                    id="clientJobNumber"
                    value={formData.clientJobNumber}
                    onChange={(e) => setFormData(prev => ({ ...prev, clientJobNumber: e.target.value }))}
                    placeholder="Auto-generated job number"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={generateJobNumber}
                    className="px-3"
                    title="Generate new job number"
                  >
                    <Clock className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Auto-generated based on workspace settings. Click refresh to generate a new number.
                </p>
              </div>
            </div>

            {/* Note about workflow */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <FileText className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                <div>
                  <h3 className="font-medium text-blue-900">Streamlined Workflow</h3>
                  <p className="text-sm text-blue-700 mt-1">
                    Select your client first, then upload documents. Our AI will analyze the documents to extract case details and pre-fill information in the next step.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
        
      case 'Case Details':
        return (
          <div className="space-y-6">
            {/* AI Analysis Note */}
            {formData.documents.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-green-900">AI Document Analysis</h3>
                    <p className="text-sm text-green-700 mt-1">
                      We've analyzed your uploaded documents. Please review and confirm the extracted case details below.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label htmlFor="jobType">Service Type *</Label>
                <Select
                  value={formData.jobType}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, jobType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select service type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard-service">Standard Service</SelectItem>
                    <SelectItem value="subpoena">Subpoena Service</SelectItem>
                    <SelectItem value="citation">Citation Service</SelectItem>
                    <SelectItem value="notice">Notice Service</SelectItem>
                    <SelectItem value="special">Special Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="priority">Priority *</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: 'standard' | 'rush' | 'urgent') =>
                    setFormData(prev => ({ ...prev, priority: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-green-600" />
                        Standard (3-5 days)
                      </div>
                    </SelectItem>
                    <SelectItem value="rush">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-orange-600" />
                        Rush (1-2 days) +$50
                      </div>
                    </SelectItem>
                    <SelectItem value="urgent">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-red-600" />
                        Urgent (Same day) +$100
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="deadline">Service Deadline</Label>
              <Input
                id="deadline"
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData(prev => ({ ...prev, deadline: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Court Search */}
            <div className="relative">
              <Label htmlFor="court">Court *</Label>
              <div className="relative">
                <Input
                  id="court"
                  value={courtSearch}
                  onChange={(e) => {
                    setCourtSearch(e.target.value);
                    setShowCourtDropdown(true);
                  }}
                  onFocus={() => setShowCourtDropdown(true)}
                  placeholder="Search courts or type to create new..."
                  className="pr-10"
                />
                <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>

              {showCourtDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                  {filteredCourts.length > 0 ? (
                    filteredCourts.map(court => (
                      <button
                        key={court.id}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b last:border-b-0"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, court }));
                          setCourtSearch(court.courtName || court.name);
                          setShowCourtDropdown(false);
                        }}
                      >
                        <div className="font-medium">{court.courtName || court.name}</div>
                        <div className="text-sm text-slate-600">{court.address}</div>
                      </button>
                    ))
                  ) : courtSearch.length > 2 ? (
                    <button
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 text-blue-600"
                      onClick={() => openCourtModal(courtSearch)}
                    >
                      <Plus className="h-4 w-4 inline mr-2" />
                      Create new court: "{courtSearch}"
                    </button>
                  ) : (
                    <div className="px-3 py-2 text-slate-500">Type to search courts...</div>
                  )}
                </div>
              )}

              {formData.court && (
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
                  <div className="flex items-center text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    {formData.court.courtName || formData.court.name}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label htmlFor="caseNumber">Case Number *</Label>
                <Input
                  id="caseNumber"
                  value={formData.caseNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, caseNumber: e.target.value }))}
                  placeholder="Case or cause number"
                />
              </div>

              <div>
                <Label htmlFor="judge">Judge</Label>
                <Input
                  id="judge"
                  value={formData.judge}
                  onChange={(e) => setFormData(prev => ({ ...prev, judge: e.target.value }))}
                  placeholder="Presiding judge name"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="caseName">Case Name</Label>
              <Input
                id="caseName"
                value={formData.caseName}
                onChange={(e) => setFormData(prev => ({ ...prev, caseName: e.target.value }))}
                placeholder="Case style or caption"
              />
            </div>
          </div>
        );

      case 'Case Details':
        return (
          <div className="space-y-6">
            {/* AI Analysis Note */}
            {formData.documents.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-green-900">AI Document Analysis</h3>
                    <p className="text-sm text-green-700 mt-1">
                      We've analyzed your uploaded documents. Please review and confirm the extracted case details below.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label htmlFor="jobType">Service Type *</Label>
                <Select
                  value={formData.jobType}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, jobType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select service type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard-service">Standard Service</SelectItem>
                    <SelectItem value="subpoena">Subpoena Service</SelectItem>
                    <SelectItem value="citation">Citation Service</SelectItem>
                    <SelectItem value="notice">Notice Service</SelectItem>
                    <SelectItem value="special">Special Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="priority">Priority *</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: 'standard' | 'rush' | 'urgent') =>
                    setFormData(prev => ({ ...prev, priority: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-green-600" />
                        Standard (3-5 days)
                      </div>
                    </SelectItem>
                    <SelectItem value="rush">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-orange-600" />
                        Rush (1-2 days) +$50
                      </div>
                    </SelectItem>
                    <SelectItem value="urgent">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-red-600" />
                        Urgent (Same day) +$100
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="deadline">Service Deadline</Label>
              <Input
                id="deadline"
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData(prev => ({ ...prev, deadline: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Court Search */}
            <div className="relative">
              <Label htmlFor="court">Court *</Label>
              <div className="relative">
                <Input
                  id="court"
                  value={courtSearch}
                  onChange={(e) => {
                    setCourtSearch(e.target.value);
                    setShowCourtDropdown(true);
                  }}
                  onFocus={() => setShowCourtDropdown(true)}
                  placeholder="Search courts or type to create new..."
                  className="pr-10"
                />
                <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>

              {showCourtDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                  {filteredCourts.length > 0 ? (
                    filteredCourts.map(court => (
                      <button
                        key={court.id}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b last:border-b-0"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, court }));
                          setCourtSearch(court.courtName || court.name);
                          setShowCourtDropdown(false);
                        }}
                      >
                        <div className="font-medium">{court.courtName || court.name}</div>
                        <div className="text-sm text-slate-600">{court.address}</div>
                      </button>
                    ))
                  ) : courtSearch.length > 2 ? (
                    <button
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 text-blue-600"
                      onClick={() => openCourtModal(courtSearch)}
                    >
                      <Plus className="h-4 w-4 inline mr-2" />
                      Create new court: "{courtSearch}"
                    </button>
                  ) : (
                    <div className="px-3 py-2 text-slate-500">Type to search courts...</div>
                  )}
                </div>
              )}

              {formData.court && (
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
                  <div className="flex items-center text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    {formData.court.courtName || formData.court.name}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label htmlFor="caseNumber">Case Number *</Label>
                <Input
                  id="caseNumber"
                  value={formData.caseNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, caseNumber: e.target.value }))}
                  placeholder="Case or cause number"
                />
              </div>

              <div>
                <Label htmlFor="judge">Judge</Label>
                <Input
                  id="judge"
                  value={formData.judge}
                  onChange={(e) => setFormData(prev => ({ ...prev, judge: e.target.value }))}
                  placeholder="Presiding judge name"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="caseName">Case Name</Label>
              <Input
                id="caseName"
                value={formData.caseName}
                onChange={(e) => setFormData(prev => ({ ...prev, caseName: e.target.value }))}
                placeholder="Case style or caption"
              />
            </div>
            <div className="relative">
              <Label htmlFor="court">Court *</Label>
              <div className="relative">
                <Input
                  id="court"
                  value={courtSearch}
                  onChange={(e) => {
                    setCourtSearch(e.target.value);
                    setShowCourtDropdown(true);
                  }}
                  onFocus={() => setShowCourtDropdown(true)}
                  placeholder="Search courts or type to create new..."
                  className="pr-10"
                />
                <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
              
              {showCourtDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                  {filteredCourts.length > 0 ? (
                    filteredCourts.map(court => (
                      <button
                        key={court.id}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b last:border-b-0"
                        onClick={() => {
                          setFormData(prev => ({ ...prev, court }));
                          setCourtSearch(court.courtName || court.name);
                          setShowCourtDropdown(false);
                        }}
                      >
                        <div className="font-medium">{court.courtName || court.name}</div>
                        <div className="text-sm text-slate-600">{court.address}</div>
                      </button>
                    ))
                  ) : courtSearch.length > 2 ? (
                    <button
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 text-blue-600"
                      onClick={() => openCourtModal(courtSearch)}
                    >
                      <Plus className="h-4 w-4 inline mr-2" />
                      Create new court: "{courtSearch}"
                    </button>
                  ) : (
                    <div className="px-3 py-2 text-slate-500">Type to search courts...</div>
                  )}
                </div>
              )}
              
              {formData.court && (
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
                  <div className="flex items-center text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    {formData.court.courtName || formData.court.name}
                  </div>
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label htmlFor="caseNumber">Case Number *</Label>
                <Input
                  id="caseNumber"
                  value={formData.caseNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, caseNumber: e.target.value }))}
                  placeholder="Case or cause number"
                />
              </div>
              
              <div>
                <Label htmlFor="judge">Judge</Label>
                <Input
                  id="judge"
                  value={formData.judge}
                  onChange={(e) => setFormData(prev => ({ ...prev, judge: e.target.value }))}
                  placeholder="Presiding judge name"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="caseName">Case Name</Label>
              <Input
                id="caseName"
                value={formData.caseName}
                onChange={(e) => setFormData(prev => ({ ...prev, caseName: e.target.value }))}
                placeholder="Case style or caption"
              />
            </div>
          </div>
        );
        
      case 'Documents':
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <Upload className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                <div>
                  <h3 className="font-medium text-blue-900">AI-Powered Document Analysis</h3>
                  <p className="text-sm text-blue-700 mt-1">
                    Upload your documents and our AI will automatically extract case information, court details, and other relevant data to streamline the next steps.
                  </p>
                </div>
              </div>
            </div>
            <div>
              <Label className="text-base font-medium">Documents to Serve *</Label>
              <div className="mt-2 border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                <Upload className="h-10 w-10 mx-auto mb-4 text-slate-400" />
                <input
                  type="file"
                  multiple
                  onChange={(e) => handleFileUpload(e.target.files, 'documents')}
                  className="hidden"
                  id="document-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <Label htmlFor="document-upload" className="cursor-pointer">
                  <span className="text-lg font-medium text-blue-600">Upload Documents</span>
                  <p className="text-slate-600 mt-1">or drag and drop files here</p>
                  <p className="text-sm text-slate-500 mt-2">PDF, DOC, DOCX, JPG, PNG (max 10MB each)</p>
                </Label>
              </div>
              
              {formData.documents.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="font-medium text-slate-900">Uploaded Documents</h4>
                  {formData.documents.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-slate-50">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 mr-3 text-blue-600" />
                        <div>
                          <span className="font-medium">{file.name}</span>
                          <span className="text-sm text-slate-500 ml-2">
                            ({(file.size / 1024 / 1024).toFixed(1)} MB)
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index, 'documents')}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
        
      case 'Recipients':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-medium">People to Serve</h3>
                <p className="text-sm text-slate-600">Add all individuals or entities to be served</p>
              </div>
              <Button variant="outline" size="sm" onClick={addRecipient}>
                <Plus className="h-4 w-4 mr-2" />
                Add Recipient
              </Button>
            </div>
            
            {formData.recipients.map((recipient, index) => (
              <Card key={recipient.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Recipient {index + 1}</CardTitle>
                    {formData.recipients.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeRecipient(recipient.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <Label>Full Name *</Label>
                      <Input
                        value={recipient.name}
                        onChange={(e) => updateRecipient(recipient.id, 'name', e.target.value)}
                        placeholder="Individual or business name"
                      />
                    </div>
                    
                    <div className="col-span-2">
                      <Label>Street Address *</Label>
                      <RadarAddressAutocomplete
                        placeholder="Start typing street address..."
                        onAddressSelect={(addressData) => handleRecipientAddressSelect(recipient.id, addressData)}
                        defaultValue={recipient.address || ''}
                        required
                        allowManualEntry={true}
                      />
                    </div>

                    <div>
                      <Label>City *</Label>
                      <Input
                        value={recipient.city}
                        onChange={(e) => updateRecipient(recipient.id, 'city', e.target.value)}
                        placeholder="City"
                      />
                    </div>

                    <div>
                      <Label>State *</Label>
                      <Input
                        value={recipient.state}
                        onChange={(e) => updateRecipient(recipient.id, 'state', e.target.value)}
                        placeholder="State"
                      />
                    </div>

                    <div>
                      <Label>ZIP Code</Label>
                      <Input
                        value={recipient.zipCode}
                        onChange={(e) => updateRecipient(recipient.id, 'zipCode', e.target.value)}
                        placeholder="ZIP"
                      />
                    </div>
                    
                    <div>
                      <Label>Relationship</Label>
                      <Select
                        value={recipient.relationship}
                        onValueChange={(value) => updateRecipient(recipient.id, 'relationship', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="defendant">Defendant</SelectItem>
                          <SelectItem value="respondent">Respondent</SelectItem>
                          <SelectItem value="witness">Witness</SelectItem>
                          <SelectItem value="garnishee">Garnishee</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="col-span-2">
                      <Label>Notes</Label>
                      <Textarea
                        value={recipient.notes}
                        onChange={(e) => updateRecipient(recipient.id, 'notes', e.target.value)}
                        placeholder="Special instructions, descriptions, best times to serve..."
                        rows={2}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        );
        
      case 'Service Details':
        const serviceAddress = formData.recipients[0] ?
          `${formData.recipients[0].address}, ${formData.recipients[0].city}, ${formData.recipients[0].state} ${formData.recipients[0].zipCode}` :
          'No service address specified';

        return (
          <div className="space-y-6">
            {/* Service Address Display */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Service Address
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{serviceAddress}</p>
              </CardContent>
            </Card>

            {/* Process Server Selection */}
            <div>
              <Label htmlFor="server" className="flex items-center gap-2">
                <UserCog className="h-4 w-4" />
                Process Server
                {loadingDistances && (
                  <span className="text-xs text-muted-foreground">(Calculating distances...)</span>
                )}
              </Label>

              {sortedServers.length > 0 ? (
                <div className="space-y-3 mt-2">
                  <Select
                    value={formData.serverId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, serverId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose server (ordered by proximity)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">🎯 Auto-Assign Closest Available</SelectItem>
                      {sortedServers.map(server => {
                        const distance = serverDistances[server.id];
                        const statusIcon = server.workStatus === 'preferred' ? '✅' :
                                         server.workStatus === 'blacklisted' ? '🚫' : '⚪';
                        const distanceText = distance < 999 ? `${distance.toFixed(1)} mi` : 'N/A';

                        return (
                          <SelectItem
                            key={server.id}
                            value={server.id}
                            disabled={server.workStatus === 'blacklisted'}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="flex items-center gap-2">
                                <span>{statusIcon}</span>
                                <span>{server.name}</span>
                                {server.workStatus === 'blacklisted' && (
                                  <Badge variant="destructive" className="text-xs">Blacklisted</Badge>
                                )}
                                {server.workStatus === 'preferred' && (
                                  <Badge variant="default" className="text-xs bg-green-100 text-green-800">Preferred</Badge>
                                )}
                              </span>
                              <span className="text-muted-foreground text-sm">{distanceText}</span>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>

                  {/* Server Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="bg-green-50 p-3 rounded-lg">
                      <div className="font-medium text-green-800">✅ Preferred</div>
                      <div className="text-green-600">
                        {sortedServers.filter(s => s.workStatus === 'preferred').length} available
                      </div>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <div className="font-medium text-blue-800">⚪ Available</div>
                      <div className="text-blue-600">
                        {sortedServers.filter(s => s.workStatus !== 'blacklisted').length} total
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="font-medium text-gray-800">📍 Closest</div>
                      <div className="text-gray-600">
                        {sortedServers.find(s => s.workStatus !== 'blacklisted')?.distance?.toFixed(1) || 'N/A'} mi away
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <Select
                  value={formData.serverId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, serverId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Auto-assign or choose server" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto-Assign Best Available</SelectItem>
                    {servers.map(server => (
                      <SelectItem key={server.id} value={server.id}>
                        {server.name} - {server.serviceAreas || 'General Area'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div>
              <Label htmlFor="serviceInstructions">Service Instructions</Label>
              <Textarea
                id="serviceInstructions"
                value={formData.serviceInstructions}
                onChange={(e) => setFormData(prev => ({ ...prev, serviceInstructions: e.target.value }))}
                placeholder="Special instructions for the process server..."
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="specialInstructions">Additional Notes</Label>
              <Textarea
                id="specialInstructions"
                value={formData.specialInstructions}
                onChange={(e) => setFormData(prev => ({ ...prev, specialInstructions: e.target.value }))}
                placeholder="Any other important information..."
                rows={3}
              />
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Jobs
          </Button>
          <h1 className="text-3xl font-bold text-slate-900">Create Service Job</h1>
          <p className="text-slate-600 mt-2">Fill out the sections below to create a new service request</p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {sections.map((section, index) => {
              const Icon = section.icon;
              const isActive = index === currentSection;
              const isCompleted = index < currentSection;
              
              return (
                <div key={index} className="flex items-center flex-1">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    isActive 
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : isCompleted
                      ? 'bg-green-600 border-green-600 text-white'
                      : 'bg-white border-slate-300 text-slate-400'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <Icon className="h-5 w-5" />
                    )}
                  </div>
                  <div className="ml-3 flex-1">
                    <p className={`text-sm font-medium ${
                      isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-slate-500'
                    }`}>
                      {section.title}
                    </p>
                    <p className="text-xs text-slate-500">{section.description}</p>
                  </div>
                  {index < sections.length - 1 && (
                    <div className={`h-0.5 w-8 mx-4 ${
                      isCompleted ? 'bg-green-600' : 'bg-slate-300'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              {(() => {
                const Icon = sections[currentSection].icon;
                return <Icon className="h-5 w-5 mr-2" />;
              })()}
              {sections[currentSection].title}
            </CardTitle>
            <CardDescription>{sections[currentSection].description}</CardDescription>
          </CardHeader>
          <CardContent>
            {renderSection()}
            
            {/* Navigation */}
            <div className="flex justify-between items-center mt-8 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentSection(prev => Math.max(0, prev - 1))}
                disabled={currentSection === 0}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
              
              <div className="flex items-center gap-2">
                {!isCurrentSectionValid() && (
                  <div className="flex items-center text-red-600 text-sm mr-4">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Complete required fields to continue
                  </div>
                )}
                
                {currentSection < sections.length - 1 ? (
                  <Button
                    onClick={() => setCurrentSection(prev => prev + 1)}
                    disabled={!isCurrentSectionValid()}
                  >
                    Next
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting || !isCurrentSectionValid()}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isSubmitting ? 'Creating Job...' : 'Create Service Job'}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Client Creation Modal */}
      <Dialog open={showClientModal} onOpenChange={(open) => {
        setShowClientModal(open);
        if (!open) {
          // Reset form data when closing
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

      {/* Court Creation Modal */}
      <Dialog open={showCourtModal} onOpenChange={setShowCourtModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Court</DialogTitle>
            <DialogDescription>
              Add a new court to your database
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="courtName">Court Name *</Label>
              <Input
                id="courtName"
                value={courtModalData.courtName}
                onChange={(e) => setCourtModalData(prev => ({...prev, courtName: e.target.value}))}
                placeholder="District Court of Travis County"
              />
            </div>
            <div>
              <Label htmlFor="courtAddress">Address</Label>
              <Input
                id="courtAddress"
                value={courtModalData.address}
                onChange={(e) => setCourtModalData(prev => ({...prev, address: e.target.value}))}
                placeholder="1000 Guadalupe St"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="courtCity">City</Label>
                <Input
                  id="courtCity"
                  value={courtModalData.city}
                  onChange={(e) => setCourtModalData(prev => ({...prev, city: e.target.value}))}
                  placeholder="Austin"
                />
              </div>
              <div>
                <Label htmlFor="courtState">State</Label>
                <Input
                  id="courtState"
                  value={courtModalData.state}
                  onChange={(e) => setCourtModalData(prev => ({...prev, state: e.target.value}))}
                  placeholder="TX"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="courtZipCode">ZIP Code</Label>
                <Input
                  id="courtZipCode"
                  value={courtModalData.zipCode}
                  onChange={(e) => setCourtModalData(prev => ({...prev, zipCode: e.target.value}))}
                  placeholder="78701"
                />
              </div>
              <div>
                <Label htmlFor="courtCounty">County</Label>
                <Input
                  id="courtCounty"
                  value={courtModalData.county}
                  onChange={(e) => setCourtModalData(prev => ({...prev, county: e.target.value}))}
                  placeholder="Travis"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setShowCourtModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={createCourtFromModal}
              disabled={!courtModalData.courtName}
            >
              Create Court
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JobCreate;
