import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Badge } from '../../components/ui/badge';
import { Separator } from '../../components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import {
  ArrowLeft,
  Upload,
  FileText,
  User,
  Building,
  MapPin,
  Calendar,
  Clock,
  Plus,
  Trash2,
  Save,
  AlertCircle,
  CheckCircle,
  Search,
  Briefcase,
  FileCheck,
  Users,
  Package,
  Settings,
  CreditCard
} from 'lucide-react';
import { toast } from 'sonner';
import { useApi } from '../../contexts/ApiContext';

// Job Type Options (from ServeManager interface)
const JOB_TYPES = [
  'ALS Standard',
  'Summons & Complaint',
  'Subpoena',
  'Service',
  'Notice',
  'Citation',
  'Writ',
  'Garnishment',
  'Eviction',
  'Other'
];

// Priority Options
const PRIORITY_OPTIONS = [
  'Standard Priority',
  'High Priority', 
  'Rush Priority',
  'Emergency'
];

// Service Instructions Templates
const SERVICE_INSTRUCTION_TEMPLATES = [
  'Standard Service Instructions',
  'Routine Service Instructions',
  'Very Attempt Twice',
  'Custom Instructions'
];

interface Document {
  id: string;
  file?: File;
  title: string;
  type: string;
  required: boolean;
}

interface ClientCompany {
  id?: string;
  companyName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  clientJobNo?: string;
}

interface CourtCase {
  caseNumber: string;
  plaintiff: string;
  defendant: string;
  dateFiled: string;
  courtDate?: string;
}

interface CourtLocation {
  id?: string;
  courtName: string;
  address: string;
  cityStateZip: string;
  county: string;
}

interface Recipient {
  type: 'individual' | 'organization';
  partyToServe: string;
  emailAddress?: string;
  phoneNumber?: string;
  age?: number;
  gender?: string;
  ethnicity?: string;
  weight?: string;
  height?: string;
  hair?: string;
  eyes?: string;
  relationship?: string;
  otherDetails?: string;
}

interface ServiceAddress {
  locationLabel: string;
  address: string;
  cityStateZip: string;
  county: string;
  isPrimary: boolean;
}

interface ProcessServer {
  type: 'employee' | 'contractor';
  employeeId?: string;
  rate?: string;
}

interface ServiceInstructions {
  attemptDue: string;
  dueDate: string;
  priority: string;
  instructions: string;
}

interface JobFormData {
  jobType: string;
  documents: Document[];
  clientCompany: ClientCompany;
  courtCase: CourtCase;
  courtLocation: CourtLocation;
  recipient: Recipient;
  serviceAddresses: ServiceAddress[];
  processServer: ProcessServer;
  serviceInstructions: ServiceInstructions;
}

const AdminJobCreate = () => {
  const navigate = useNavigate();
  const { clients, servers, courts, refreshClients, refreshServers, refreshCourts } = useApi();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('jobType');
  
  // Address suggestions state
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  // Dialog states for inline creation
  const [showClientDialog, setShowClientDialog] = useState(false);
  const [showCourtDialog, setShowCourtDialog] = useState(false);
  const [newClient, setNewClient] = useState<ClientCompany>({
    companyName: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: ''
  });
  const [newCourt, setNewCourt] = useState<CourtLocation>({
    courtName: '',
    address: '',
    cityStateZip: '',
    county: ''
  });

  const [formData, setFormData] = useState<JobFormData>({
    jobType: '',
    documents: [],
    clientCompany: {
      companyName: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      clientJobNo: ''
    },
    courtCase: {
      caseNumber: '',
      plaintiff: '',
      defendant: '',
      dateFiled: '',
      courtDate: ''
    },
    courtLocation: {
      courtName: '',
      address: '',
      cityStateZip: '',
      county: ''
    },
    recipient: {
      type: 'individual',
      partyToServe: '',
      emailAddress: '',
      phoneNumber: '',
      age: undefined,
      gender: '',
      ethnicity: '',
      weight: '',
      height: '',
      hair: '',
      eyes: '',
      relationship: '',
      otherDetails: ''
    },
    serviceAddresses: [{
      locationLabel: '',
      address: '',
      cityStateZip: '',
      county: '',
      isPrimary: true
    }],
    processServer: {
      type: 'employee',
      employeeId: '',
      rate: ''
    },
    serviceInstructions: {
      attemptDue: '',
      dueDate: '',
      priority: 'Standard Priority',
      instructions: ''
    }
  });

  // Load data on component mount
  useEffect(() => {
    refreshClients();
    refreshServers();
    refreshCourts();
  }, [refreshClients, refreshServers, refreshCourts]);

  // Address search functionality
  const handleAddressSearch = (query: string) => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    if (query.length < 3) {
      setAddressSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        const encodedQuery = encodeURIComponent(query);
        const response = await Promise.race([
          fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&countrycodes=us&q=${encodedQuery}`, {
            headers: { 'User-Agent': 'ServeManager Address Autocomplete' }
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), 3000)
          )
        ]) as Response;

        if (response.ok) {
          const data = await response.json();
          const suggestions = data.map((item: any) => {
            const addr = item.address || {};
            const parts = [];

            if (addr.house_number && addr.road) {
              parts.push(`${addr.house_number} ${addr.road}`);
            } else if (addr.road) {
              parts.push(addr.road);
            }

            if (addr.city || addr.town || addr.village) {
              parts.push(addr.city || addr.town || addr.village);
            }

            if (addr.state) {
              parts.push(addr.state);
            }

            if (addr.postcode) {
              parts.push(addr.postcode);
            }

            return parts.length > 1 ? parts.join(', ') : null;
          }).filter(addr => addr).slice(0, 6);

          setAddressSuggestions(suggestions);
          setShowSuggestions(suggestions.length > 0);
        }
      } catch (error) {
        console.log('Address search failed:', error);
        setAddressSuggestions([`Continue typing "${query}" - address validation temporarily unavailable`]);
        setShowSuggestions(true);
      }
    }, 300);

    setSearchTimeout(timeout);
  };

  // Helper function to update nested form data
  const updateFormData = (section: keyof JobFormData, field: string, value: any) => {
    if (section === 'jobType' && field === 'value') {
      // Special case for job type
      setFormData(prev => ({
        ...prev,
        jobType: value
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      }));
    }
  };

  // Document handling
  const addDocument = () => {
    const newDoc: Document = {
      id: Date.now().toString(),
      title: '',
      type: 'Document to be Served',
      required: true
    };
    setFormData(prev => ({
      ...prev,
      documents: [...prev.documents, newDoc]
    }));
  };

  const updateDocument = (id: string, field: keyof Document, value: any) => {
    setFormData(prev => ({
      ...prev,
      documents: prev.documents.map(doc => 
        doc.id === id ? { ...doc, [field]: value } : doc
      )
    }));
  };

  const removeDocument = (id: string) => {
    setFormData(prev => ({
      ...prev,
      documents: prev.documents.filter(doc => doc.id !== id)
    }));
  };

  const handleFileUpload = (id: string, files: FileList | null) => {
    if (files && files[0]) {
      updateDocument(id, 'file', files[0]);
      if (!formData.documents.find(doc => doc.id === id)?.title) {
        updateDocument(id, 'title', files[0].name);
      }
    }
  };

  // Service address handling
  const addServiceAddress = () => {
    const newAddress: ServiceAddress = {
      locationLabel: '',
      address: '',
      cityStateZip: '',
      county: '',
      isPrimary: false
    };
    setFormData(prev => ({
      ...prev,
      serviceAddresses: [...prev.serviceAddresses, newAddress]
    }));
  };

  const updateServiceAddress = (index: number, field: keyof ServiceAddress, value: any) => {
    setFormData(prev => ({
      ...prev,
      serviceAddresses: prev.serviceAddresses.map((addr, i) => 
        i === index ? { ...addr, [field]: value } : addr
      )
    }));
  };

  const removeServiceAddress = (index: number) => {
    if (formData.serviceAddresses.length > 1) {
      setFormData(prev => ({
        ...prev,
        serviceAddresses: prev.serviceAddresses.filter((_, i) => i !== index)
      }));
    }
  };

  // Client creation
  const handleCreateClient = async () => {
    try {
      if (!newClient.companyName || !newClient.firstName || !newClient.lastName || !newClient.email) {
        toast.error('Please fill in all required fields');
        return;
      }

      const response = await fetch('/api/clients/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newClient.companyName,
          email: newClient.email,
          contactName: `${newClient.firstName} ${newClient.lastName}`,
          phone: newClient.phone,
          address: ''
        })
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('Client created successfully');
        setFormData(prev => ({
          ...prev,
          clientCompany: {
            ...newClient,
            id: result.client.id
          }
        }));
        setShowClientDialog(false);
        setNewClient({
          companyName: '',
          firstName: '',
          lastName: '',
          email: '',
          phone: ''
        });
        refreshClients();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to create client');
      }
    } catch (error) {
      toast.error('Failed to create client');
    }
  };

  // Court location creation
  const handleCreateCourt = async () => {
    try {
      if (!newCourt.courtName || !newCourt.address || !newCourt.cityStateZip) {
        toast.error('Please fill in all required fields');
        return;
      }

      const response = await fetch('/api/courts/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCourt)
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('Court location created successfully');
        setFormData(prev => ({
          ...prev,
          courtLocation: {
            ...result.court
          }
        }));
        setShowCourtDialog(false);
        setNewCourt({
          courtName: '',
          address: '',
          cityStateZip: '',
          county: ''
        });
        refreshCourts();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to create court location');
      }
    } catch (error) {
      toast.error('Failed to create court location');
    }
  };

  // Form submission
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Validation
      if (!formData.jobType) {
        toast.error('Please select a job type');
        setActiveSection('jobType');
        return;
      }

      if (formData.documents.length === 0) {
        toast.error('Please add at least one document');
        setActiveSection('documents');
        return;
      }

      if (!formData.clientCompany.companyName || !formData.clientCompany.email) {
        toast.error('Please complete client company information');
        setActiveSection('clientCompany');
        return;
      }

      if (!formData.recipient.partyToServe) {
        toast.error('Please specify the party to serve');
        setActiveSection('recipient');
        return;
      }

      if (formData.serviceAddresses.some(addr => !addr.address || !addr.cityStateZip)) {
        toast.error('Please complete all service addresses');
        setActiveSection('serviceAddresses');
        return;
      }

      // Create job data for local API
      const jobData = {
        type: formData.jobType,
        clientId: formData.clientCompany.id,
        clientJobNumber: formData.clientCompany.clientJobNo || `ADM-${Date.now()}`,
        caseNumber: formData.courtCase.caseNumber,
        plaintiff: formData.courtCase.plaintiff,
        defendant: formData.courtCase.defendant,
        dueDate: formData.serviceInstructions.dueDate,
        priority: formData.serviceInstructions.priority.toLowerCase().replace(' priority', ''),
        serviceInstructions: formData.serviceInstructions.instructions,
        recipient: {
          name: formData.recipient.partyToServe,
          email: formData.recipient.emailAddress,
          phone: formData.recipient.phoneNumber,
          description: formData.recipient.otherDetails
        },
        address: formData.serviceAddresses[0].address + ', ' + formData.serviceAddresses[0].cityStateZip,
        serverId: formData.processServer.employeeId,
        amount: 95.00, // Default amount
        documents: formData.documents.map(doc => ({
          title: doc.title,
          type: doc.type,
          required: doc.required
        }))
      };

      // Create the job
      const response = await fetch('/api/jobs/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData)
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('Job created successfully');
        navigate('/admin/jobs');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to create job');
      }
    } catch (error) {
      toast.error('Failed to create job');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Navigation sections
  const sections = [
    { id: 'jobType', label: 'Job Type', icon: Briefcase },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'clientCompany', label: 'Client Company', icon: Building },
    { id: 'courtCase', label: 'Court Case', icon: FileCheck },
    { id: 'courtLocation', label: 'Court Location', icon: MapPin },
    { id: 'recipient', label: 'Recipient(s)', icon: Users },
    { id: 'serviceAddresses', label: 'Service Addresses', icon: MapPin },
    { id: 'processServer', label: 'Process Server', icon: User },
    { id: 'serviceInstructions', label: 'Instructions & Status', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate('/admin/jobs')} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Jobs
          </Button>
          <h1 className="text-3xl font-bold text-slate-900">Create New Job</h1>
          <p className="text-slate-600">Complete job creation form for administrative purposes</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Navigation Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="text-lg">Job Sections</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <nav className="space-y-1">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    const isActive = activeSection === section.id;
                    
                    return (
                      <button
                        key={section.id}
                        onClick={() => setActiveSection(section.id)}
                        className={`w-full flex items-center px-4 py-3 text-left text-sm font-medium rounded-none border-r-2 transition-colors ${
                          isActive
                            ? 'bg-blue-50 text-blue-700 border-blue-500'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-transparent'
                        }`}
                      >
                        <Icon className={`h-4 w-4 mr-3 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                        {section.label}
                      </button>
                    );
                  })}
                </nav>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="space-y-6">
              
              {/* Job Type Section */}
              {activeSection === 'jobType' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Briefcase className="h-5 w-5 mr-2" />
                      Job Type
                    </CardTitle>
                    <CardDescription>Select the type of service to be performed</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="jobType">Type *</Label>
                        <Select 
                          value={formData.jobType} 
                          onValueChange={(value) => updateFormData('jobType' as any, 'value', value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select job type" />
                          </SelectTrigger>
                          <SelectContent>
                            {JOB_TYPES.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {formData.jobType && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <h4 className="font-medium text-blue-800 mb-2">Selected: {formData.jobType}</h4>
                          <p className="text-sm text-blue-700">
                            {formData.jobType === 'ALS Standard' && 'Standard process service with all legal documents'}
                            {formData.jobType === 'Summons & Complaint' && 'Serve summons and complaint documents'}
                            {formData.jobType === 'Subpoena' && 'Serve subpoena to witness or party'}
                            {formData.jobType === 'Service' && 'General service of legal documents'}
                            {formData.jobType === 'Notice' && 'Serve legal notice or notification'}
                            {!['ALS Standard', 'Summons & Complaint', 'Subpoena', 'Service', 'Notice'].includes(formData.jobType) && 'Custom service type'}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Documents Section */}
              {activeSection === 'documents' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <FileText className="h-5 w-5 mr-2" />
                      Documents to be Served
                    </CardTitle>
                    <CardDescription>Upload and manage documents for this job</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {formData.documents.map((document, index) => (
                        <div key={document.id} className="p-4 border rounded-lg space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">Document {index + 1}</h4>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeDocument(document.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label>Document Title *</Label>
                              <Input
                                value={document.title}
                                onChange={(e) => updateDocument(document.id, 'title', e.target.value)}
                                placeholder="Enter document title"
                              />
                            </div>
                            <div>
                              <Label>Document Type</Label>
                              <Select 
                                value={document.type} 
                                onValueChange={(value) => updateDocument(document.id, 'type', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Document to be Served">Document to be Served</SelectItem>
                                  <SelectItem value="Summons">Summons</SelectItem>
                                  <SelectItem value="Complaint">Complaint</SelectItem>
                                  <SelectItem value="Subpoena">Subpoena</SelectItem>
                                  <SelectItem value="Notice">Notice</SelectItem>
                                  <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div>
                            <Label>Upload File</Label>
                            <div className="mt-2 border-2 border-dashed border-slate-300 rounded-lg p-4 text-center">
                              <Upload className="h-6 w-6 mx-auto mb-2 text-slate-400" />
                              <input
                                type="file"
                                onChange={(e) => handleFileUpload(document.id, e.target.files)}
                                className="hidden"
                                id={`file-${document.id}`}
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                              />
                              <Label htmlFor={`file-${document.id}`} className="cursor-pointer">
                                <span className="text-blue-600 underline">Choose file</span> or drag & drop
                              </Label>
                              {document.file && (
                                <p className="text-sm text-green-600 mt-2">��� {document.file.name}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <Checkbox
                              checked={document.required}
                              onCheckedChange={(checked) => updateDocument(document.id, 'required', !!checked)}
                            />
                            <Label className="text-sm">Required document</Label>
                          </div>
                        </div>
                      ))}

                      <Button onClick={addDocument} variant="outline" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Another Document
                      </Button>

                      {formData.documents.length === 0 && (
                        <div className="text-center py-8 text-slate-500">
                          <FileText className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                          <p>No documents added yet. Click "Add Another Document" to start.</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Client Company Section */}
              {activeSection === 'clientCompany' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Building className="h-5 w-5 mr-2" />
                        Client Company
                      </div>
                      <Dialog open={showClientDialog} onOpenChange={setShowClientDialog}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            New Company
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create New Client Company</DialogTitle>
                            <DialogDescription>
                              Add a new client company to the system
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label>Company Name *</Label>
                              <Input
                                value={newClient.companyName}
                                onChange={(e) => setNewClient(prev => ({ ...prev, companyName: e.target.value }))}
                                placeholder="Enter company name"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Label>First Name *</Label>
                                <Input
                                  value={newClient.firstName}
                                  onChange={(e) => setNewClient(prev => ({ ...prev, firstName: e.target.value }))}
                                  placeholder="First name"
                                />
                              </div>
                              <div>
                                <Label>Last Name *</Label>
                                <Input
                                  value={newClient.lastName}
                                  onChange={(e) => setNewClient(prev => ({ ...prev, lastName: e.target.value }))}
                                  placeholder="Last name"
                                />
                              </div>
                            </div>
                            <div>
                              <Label>Email *</Label>
                              <Input
                                type="email"
                                value={newClient.email}
                                onChange={(e) => setNewClient(prev => ({ ...prev, email: e.target.value }))}
                                placeholder="email@company.com"
                              />
                            </div>
                            <div>
                              <Label>Phone</Label>
                              <Input
                                value={newClient.phone}
                                onChange={(e) => setNewClient(prev => ({ ...prev, phone: e.target.value }))}
                                placeholder="(555) 123-4567"
                              />
                            </div>
                            <div className="flex justify-end space-x-2">
                              <Button variant="outline" onClick={() => setShowClientDialog(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleCreateClient}>
                                Create Company
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </CardTitle>
                    <CardDescription>Select or create client company information</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label>Select Existing Company</Label>
                        <Select 
                          value={formData.clientCompany.id || ''} 
                          onValueChange={(value) => {
                            const client = clients.find(c => c.id === value);
                            if (client) {
                              setFormData(prev => ({
                                ...prev,
                                clientCompany: {
                                  id: client.id,
                                  companyName: client.name,
                                  firstName: client.contactName.split(' ')[0] || '',
                                  lastName: client.contactName.split(' ').slice(1).join(' ') || '',
                                  email: client.email,
                                  phone: client.phone || '',
                                  clientJobNo: formData.clientCompany.clientJobNo
                                }
                              }));
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choose from existing companies" />
                          </SelectTrigger>
                          <SelectContent>
                            {clients.map(client => (
                              <SelectItem key={client.id} value={client.id}>
                                {client.name} ({client.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <Separator />

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Company Name *</Label>
                          <Input
                            value={formData.clientCompany.companyName}
                            onChange={(e) => updateFormData('clientCompany', 'companyName', e.target.value)}
                            placeholder="Enter company name"
                          />
                        </div>
                        <div>
                          <Label>Client Job No</Label>
                          <Input
                            value={formData.clientCompany.clientJobNo}
                            onChange={(e) => updateFormData('clientCompany', 'clientJobNo', e.target.value)}
                            placeholder="Optional client reference"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>First Name *</Label>
                          <Input
                            value={formData.clientCompany.firstName}
                            onChange={(e) => updateFormData('clientCompany', 'firstName', e.target.value)}
                            placeholder="Contact first name"
                          />
                        </div>
                        <div>
                          <Label>Last Name *</Label>
                          <Input
                            value={formData.clientCompany.lastName}
                            onChange={(e) => updateFormData('clientCompany', 'lastName', e.target.value)}
                            placeholder="Contact last name"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Email *</Label>
                          <Input
                            type="email"
                            value={formData.clientCompany.email}
                            onChange={(e) => updateFormData('clientCompany', 'email', e.target.value)}
                            placeholder="contact@company.com"
                          />
                        </div>
                        <div>
                          <Label>Phone</Label>
                          <Input
                            value={formData.clientCompany.phone}
                            onChange={(e) => updateFormData('clientCompany', 'phone', e.target.value)}
                            placeholder="(555) 123-4567"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Court Case Section */}
              {activeSection === 'courtCase' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <FileCheck className="h-5 w-5 mr-2" />
                      Court Case
                    </CardTitle>
                    <CardDescription>Enter court case information</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label>Case Number</Label>
                        <Input
                          value={formData.courtCase.caseNumber}
                          onChange={(e) => updateFormData('courtCase', 'caseNumber', e.target.value)}
                          placeholder="Enter case number"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Plaintiff(s)</Label>
                          <Input
                            value={formData.courtCase.plaintiff}
                            onChange={(e) => updateFormData('courtCase', 'plaintiff', e.target.value)}
                            placeholder="Plaintiff name(s)"
                          />
                        </div>
                        <div>
                          <Label>Defendant(s)</Label>
                          <Input
                            value={formData.courtCase.defendant}
                            onChange={(e) => updateFormData('courtCase', 'defendant', e.target.value)}
                            placeholder="Defendant name(s)"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Date Filed</Label>
                          <Input
                            type="date"
                            value={formData.courtCase.dateFiled}
                            onChange={(e) => updateFormData('courtCase', 'dateFiled', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Court Date</Label>
                          <Input
                            type="date"
                            value={formData.courtCase.courtDate}
                            onChange={(e) => updateFormData('courtCase', 'courtDate', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Court Location Section */}
              {activeSection === 'courtLocation' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center">
                        <MapPin className="h-5 w-5 mr-2" />
                        Court Location
                      </div>
                      <Dialog open={showCourtDialog} onOpenChange={setShowCourtDialog}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            New Court
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Add New Court Location</DialogTitle>
                            <DialogDescription>
                              Add a new court location to the system
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label>Court Name *</Label>
                              <Input
                                value={newCourt.courtName}
                                onChange={(e) => setNewCourt(prev => ({ ...prev, courtName: e.target.value }))}
                                placeholder="Enter court name"
                              />
                            </div>
                            <div>
                              <Label>Address *</Label>
                              <Input
                                value={newCourt.address}
                                onChange={(e) => setNewCourt(prev => ({ ...prev, address: e.target.value }))}
                                placeholder="Street address"
                              />
                            </div>
                            <div>
                              <Label>City, State, ZIP *</Label>
                              <Input
                                value={newCourt.cityStateZip}
                                onChange={(e) => setNewCourt(prev => ({ ...prev, cityStateZip: e.target.value }))}
                                placeholder="City, State ZIP"
                              />
                            </div>
                            <div>
                              <Label>County</Label>
                              <Input
                                value={newCourt.county}
                                onChange={(e) => setNewCourt(prev => ({ ...prev, county: e.target.value }))}
                                placeholder="County name"
                              />
                            </div>
                            <div className="flex justify-end space-x-2">
                              <Button variant="outline" onClick={() => setShowCourtDialog(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleCreateCourt}>
                                Add Court
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </CardTitle>
                    <CardDescription>Specify court location information</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label>Court Name</Label>
                        <Input
                          value={formData.courtLocation.courtName}
                          onChange={(e) => updateFormData('courtLocation', 'courtName', e.target.value)}
                          placeholder="Enter court name"
                        />
                      </div>

                      <div>
                        <Label>Address</Label>
                        <Input
                          value={formData.courtLocation.address}
                          onChange={(e) => {
                            updateFormData('courtLocation', 'address', e.target.value);
                            handleAddressSearch(e.target.value);
                          }}
                          placeholder="Court address"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>City, State, ZIP</Label>
                          <Input
                            value={formData.courtLocation.cityStateZip}
                            onChange={(e) => updateFormData('courtLocation', 'cityStateZip', e.target.value)}
                            placeholder="City, State ZIP"
                          />
                        </div>
                        <div>
                          <Label>County</Label>
                          <Input
                            value={formData.courtLocation.county}
                            onChange={(e) => updateFormData('courtLocation', 'county', e.target.value)}
                            placeholder="County name"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recipient Section */}
              {activeSection === 'recipient' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Users className="h-5 w-5 mr-2" />
                      Recipient(s)
                    </CardTitle>
                    <CardDescription>Information about the party to be served</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label>Party Type</Label>
                        <RadioGroup
                          value={formData.recipient.type}
                          onValueChange={(value: 'individual' | 'organization') => 
                            updateFormData('recipient', 'type', value)
                          }
                          className="flex space-x-6"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="individual" id="individual" />
                            <Label htmlFor="individual">Individual</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="organization" id="organization" />
                            <Label htmlFor="organization">Organization</Label>
                          </div>
                        </RadioGroup>
                      </div>

                      <div>
                        <Label>Party to Serve *</Label>
                        <Input
                          value={formData.recipient.partyToServe}
                          onChange={(e) => updateFormData('recipient', 'partyToServe', e.target.value)}
                          placeholder="Enter name of person or organization to serve"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Email Address</Label>
                          <Input
                            type="email"
                            value={formData.recipient.emailAddress}
                            onChange={(e) => updateFormData('recipient', 'emailAddress', e.target.value)}
                            placeholder="email@example.com"
                          />
                        </div>
                        <div>
                          <Label>Phone Number</Label>
                          <Input
                            value={formData.recipient.phoneNumber}
                            onChange={(e) => updateFormData('recipient', 'phoneNumber', e.target.value)}
                            placeholder="(555) 123-4567"
                          />
                        </div>
                      </div>

                      {formData.recipient.type === 'individual' && (
                        <>
                          <div className="grid grid-cols-4 gap-4">
                            <div>
                              <Label>Age</Label>
                              <Input
                                type="number"
                                value={formData.recipient.age || ''}
                                onChange={(e) => updateFormData('recipient', 'age', e.target.value ? parseInt(e.target.value) : undefined)}
                                placeholder="Age"
                              />
                            </div>
                            <div>
                              <Label>Gender</Label>
                              <Select 
                                value={formData.recipient.gender} 
                                onValueChange={(value) => updateFormData('recipient', 'gender', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="male">Male</SelectItem>
                                  <SelectItem value="female">Female</SelectItem>
                                  <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label>Weight</Label>
                              <Input
                                value={formData.recipient.weight}
                                onChange={(e) => updateFormData('recipient', 'weight', e.target.value)}
                                placeholder="Weight"
                              />
                            </div>
                            <div>
                              <Label>Height</Label>
                              <Input
                                value={formData.recipient.height}
                                onChange={(e) => updateFormData('recipient', 'height', e.target.value)}
                                placeholder="Height"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <Label>Hair</Label>
                              <Input
                                value={formData.recipient.hair}
                                onChange={(e) => updateFormData('recipient', 'hair', e.target.value)}
                                placeholder="Hair color/style"
                              />
                            </div>
                            <div>
                              <Label>Eyes</Label>
                              <Input
                                value={formData.recipient.eyes}
                                onChange={(e) => updateFormData('recipient', 'eyes', e.target.value)}
                                placeholder="Eye color"
                              />
                            </div>
                            <div>
                              <Label>Relationship</Label>
                              <Input
                                value={formData.recipient.relationship}
                                onChange={(e) => updateFormData('recipient', 'relationship', e.target.value)}
                                placeholder="Relationship to case"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div>
                        <Label>Other Details (appearance, vehicle, etc.)</Label>
                        <Textarea
                          value={formData.recipient.otherDetails}
                          onChange={(e) => updateFormData('recipient', 'otherDetails', e.target.value)}
                          placeholder="Additional identifying information..."
                          rows={3}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Service Addresses Section */}
              {activeSection === 'serviceAddresses' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MapPin className="h-5 w-5 mr-2" />
                      Service Addresses
                    </CardTitle>
                    <CardDescription>Locations where the recipient can be found</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {formData.serviceAddresses.map((address, index) => (
                        <div key={index} className="p-4 border rounded-lg space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">
                              Address {index + 1} {address.isPrimary && <Badge variant="secondary">Primary</Badge>}
                            </h4>
                            {formData.serviceAddresses.length > 1 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeServiceAddress(index)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>

                          <div>
                            <Label>Location (label)</Label>
                            <Select 
                              value={address.locationLabel} 
                              onValueChange={(value) => updateServiceAddress(index, 'locationLabel', value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select location type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="blank">-- Blank --</SelectItem>
                                <SelectItem value="home">Home</SelectItem>
                                <SelectItem value="work">Work</SelectItem>
                                <SelectItem value="business">Business</SelectItem>
                                <SelectItem value="residence">Residence</SelectItem>
                                <SelectItem value="office">Office</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Address *</Label>
                            <Input
                              value={address.address}
                              onChange={(e) => {
                                updateServiceAddress(index, 'address', e.target.value);
                                handleAddressSearch(e.target.value);
                              }}
                              placeholder="Street address"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label>City, State, ZIP *</Label>
                              <Input
                                value={address.cityStateZip}
                                onChange={(e) => updateServiceAddress(index, 'cityStateZip', e.target.value)}
                                placeholder="City, State ZIP"
                              />
                            </div>
                            <div>
                              <Label>County</Label>
                              <Input
                                value={address.county}
                                onChange={(e) => updateServiceAddress(index, 'county', e.target.value)}
                                placeholder="County name"
                              />
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <Checkbox
                              checked={address.isPrimary}
                              onCheckedChange={(checked) => {
                                // If setting as primary, unset others
                                if (checked) {
                                  setFormData(prev => ({
                                    ...prev,
                                    serviceAddresses: prev.serviceAddresses.map((addr, i) => ({
                                      ...addr,
                                      isPrimary: i === index
                                    }))
                                  }));
                                }
                              }}
                            />
                            <Label className="text-sm">Primary address</Label>
                          </div>
                        </div>
                      ))}

                      <Button onClick={addServiceAddress} variant="outline" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Another Address
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Process Server Section */}
              {activeSection === 'processServer' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <User className="h-5 w-5 mr-2" />
                      Process Server
                    </CardTitle>
                    <CardDescription>Assign a process server to this job</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label>Server Type</Label>
                        <RadioGroup
                          value={formData.processServer.type}
                          onValueChange={(value: 'employee' | 'contractor') => 
                            updateFormData('processServer', 'type', value)
                          }
                          className="flex space-x-6"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="employee" id="employee" />
                            <Label htmlFor="employee">Employee</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="contractor" id="contractor" />
                            <Label htmlFor="contractor">Contractor (company)</Label>
                          </div>
                        </RadioGroup>
                      </div>

                      <div>
                        <Label>Select Process Server</Label>
                        <Select 
                          value={formData.processServer.employeeId} 
                          onValueChange={(value) => updateFormData('processServer', 'employeeId', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choose process server" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">-- Select Server --</SelectItem>
                            {servers.map(server => (
                              <SelectItem key={server.id} value={server.id}>
                                {server.name} - {server.location || 'No location'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Rate for Job</Label>
                        <Select 
                          value={formData.processServer.rate} 
                          onValueChange={(value) => updateFormData('processServer', 'rate', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select rate" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">Standard Rate</SelectItem>
                            <SelectItem value="rush">Rush Rate</SelectItem>
                            <SelectItem value="fixed">Fixed Rate</SelectItem>
                            <SelectItem value="custom">Custom Rate</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Service Instructions Section */}
              {activeSection === 'serviceInstructions' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Settings className="h-5 w-5 mr-2" />
                      Service Instructions & Status
                    </CardTitle>
                    <CardDescription>Set service requirements and deadlines</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Attempt Due</Label>
                          <Input
                            type="date"
                            value={formData.serviceInstructions.attemptDue}
                            onChange={(e) => updateFormData('serviceInstructions', 'attemptDue', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Due Date</Label>
                          <Input
                            type="date"
                            value={formData.serviceInstructions.dueDate}
                            onChange={(e) => updateFormData('serviceInstructions', 'dueDate', e.target.value)}
                          />
                        </div>
                      </div>

                      <div>
                        <Label>Priority</Label>
                        <Select 
                          value={formData.serviceInstructions.priority} 
                          onValueChange={(value) => updateFormData('serviceInstructions', 'priority', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PRIORITY_OPTIONS.map(priority => (
                              <SelectItem key={priority} value={priority}>{priority}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Service Instructions</Label>
                        <Textarea
                          value={formData.serviceInstructions.instructions}
                          onChange={(e) => updateFormData('serviceInstructions', 'instructions', e.target.value)}
                          placeholder="Enter specific instructions for the process server..."
                          rows={4}
                        />
                      </div>

                      <div>
                        <Label>Template Instructions</Label>
                        <Select 
                          value="" 
                          onValueChange={(value) => {
                            if (value === 'Standard Service Instructions') {
                              updateFormData('serviceInstructions', 'instructions', 'Standard service during business hours. Multiple attempts required if needed.');
                            } else if (value === 'Routine Service Instructions') {
                              updateFormData('serviceInstructions', 'instructions', 'Routine service instructions for legal documents.');
                            } else if (value === 'Very Attempt Twice') {
                              updateFormData('serviceInstructions', 'instructions', 'Very important - attempt service at least twice before returning.');
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Load template instructions" />
                          </SelectTrigger>
                          <SelectContent>
                            {SERVICE_INSTRUCTION_TEMPLATES.map(template => (
                              <SelectItem key={template} value={template}>{template}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Submit Actions */}
              <Card>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-slate-600">
                      Review all sections and click Save to create the job
                    </div>
                    <div className="flex space-x-2">
                      <Button variant="outline" onClick={() => navigate('/admin/jobs')}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleSubmit} 
                        disabled={isSubmitting}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {isSubmitting ? (
                          <>
                            <Clock className="h-4 w-4 mr-2 animate-spin" />
                            Creating Job...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            Save Job
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Address suggestions overlay */}
      {showSuggestions && addressSuggestions.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
            <div className="p-4 border-b">
              <h3 className="font-medium">Address Suggestions</h3>
            </div>
            <div className="max-h-60 overflow-auto">
              {addressSuggestions.map((suggestion, index) => (
                <button
                  key={index}
                  type="button"
                  className="w-full px-4 py-3 text-left text-sm hover:bg-blue-50 border-b border-slate-100 last:border-b-0"
                  onClick={() => {
                    // This would need to be implemented based on which field is being edited
                    setShowSuggestions(false);
                    setAddressSuggestions([]);
                  }}
                >
                  <div className="flex items-start">
                    <MapPin className="h-4 w-4 mr-3 text-slate-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-slate-900">{suggestion}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Click to select this address</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <div className="p-4 border-t">
              <Button variant="outline" size="sm" onClick={() => setShowSuggestions(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminJobCreate;
