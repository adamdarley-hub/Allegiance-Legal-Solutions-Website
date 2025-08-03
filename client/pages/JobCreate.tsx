import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
  ArrowLeft,
  FileText,
  User,
  Building,
  MapPin,
  UserCog,
  MessageSquare,
  Paperclip,
  Upload,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface JobStep {
  id: string;
  label: string;
  icon: any;
  completed: boolean;
}

interface JobFormData {
  jobType: {
    type: string;
    category: string;
  };
  documents: File[];
  clientInfo: {
    company: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    clientJobNo: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  courtInfo: {
    courtName: string;
    courtAddress: string;
    caseNumber: string;
    judge: string;
    deadline: string;
  };
  recipients: Array<{
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    relationship: string;
  }>;
  server: {
    serverId: string;
    serverName: string;
    instructions: string;
  };
  specialInstructions: string;
  attachments: File[];
}

const JobCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState('jobType');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const steps: JobStep[] = [
    { id: 'jobType', label: 'Job Type', icon: Building, completed: false },
    { id: 'documents', label: 'Documents', icon: FileText, completed: false },
    { id: 'clientInfo', label: 'Client Info', icon: User, completed: false },
    { id: 'courtInfo', label: 'Court Info', icon: Building, completed: false },
    { id: 'recipients', label: 'Recipients', icon: User, completed: false },
    { id: 'addresses', label: 'Addresses', icon: MapPin, completed: false },
    { id: 'server', label: 'Server', icon: UserCog, completed: false },
    { id: 'instructions', label: 'Instructions', icon: MessageSquare, completed: false },
    { id: 'attachments', label: 'Attachments', icon: Paperclip, completed: false }
  ];

  const [formData, setFormData] = useState<JobFormData>({
    jobType: {
      type: '',
      category: ''
    },
    documents: [],
    clientInfo: {
      company: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      clientJobNo: '',
      address: '',
      city: '',
      state: '',
      zipCode: ''
    },
    courtInfo: {
      courtName: '',
      courtAddress: '',
      caseNumber: '',
      judge: '',
      deadline: ''
    },
    recipients: [{
      id: '1',
      name: '',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      relationship: ''
    }],
    server: {
      serverId: '',
      serverName: '',
      instructions: ''
    },
    specialInstructions: '',
    attachments: []
  });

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
      relationship: ''
    };
    setFormData(prev => ({
      ...prev,
      recipients: [...prev.recipients, newRecipient]
    }));
  };

  const removeRecipient = (id: string) => {
    setFormData(prev => ({
      ...prev,
      recipients: prev.recipients.filter(r => r.id !== id)
    }));
  };

  const updateRecipient = (id: string, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      recipients: prev.recipients.map(r => 
        r.id === id ? { ...r, [field]: value } : r
      )
    }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Validate required fields
      if (!formData.jobType.type || !formData.clientInfo.company || !formData.clientInfo.firstName) {
        toast.error('Please complete all required fields');
        return;
      }

      const jobData = {
        ...formData,
        createdBy: user?.id,
        createdAt: new Date().toISOString(),
        status: 'pending'
      };

      // Submit job
      const response = await fetch('/api/jobs/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData)
      });

      if (response.ok) {
        toast.success('Job created successfully!');
        navigate('/workspace/jobs');
      } else {
        throw new Error('Failed to create job');
      }
    } catch (error) {
      console.error('Job creation failed:', error);
      toast.error('Failed to create job');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'jobType':
        return (
          <div className="space-y-6">
            <div>
              <Label htmlFor="jobType">Type</Label>
              <Select
                value={formData.jobType.type}
                onValueChange={(value) => setFormData(prev => ({
                  ...prev,
                  jobType: { ...prev.jobType, type: value }
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="ALS Standard" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="als-standard">ALS Standard</SelectItem>
                  <SelectItem value="als-rush">ALS Rush</SelectItem>
                  <SelectItem value="subpoena">Subpoena Service</SelectItem>
                  <SelectItem value="citation">Citation Service</SelectItem>
                  <SelectItem value="special">Special Service</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-slate-600 mt-1">Manage under account settings</p>
            </div>
          </div>
        );

      case 'documents':
        return (
          <div className="space-y-6">
            <div>
              <Label className="text-base font-medium">Documents to Be Served</Label>
              <div className="mt-4 border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                <input
                  type="file"
                  multiple
                  onChange={(e) => handleFileUpload(e.target.files, 'documents')}
                  className="hidden"
                  id="document-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <Label htmlFor="document-upload" className="cursor-pointer">
                  <span className="text-blue-600 underline">Upload File</span> or drag and drop to upload
                </Label>
              </div>
              
              {formData.documents.length > 0 && (
                <div className="mt-4 space-y-2">
                  {formData.documents.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 border rounded">
                      <span className="text-sm">{file.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index, 'documents')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <Label>Received</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="--" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="fax">Fax</SelectItem>
                      <SelectItem value="mail">Mail</SelectItem>
                      <SelectItem value="hand-delivery">Hand Delivery</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Date/Time</Label>
                  <Input type="datetime-local" />
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <Button variant="outline" size="sm">Delete</Button>
                <Button variant="outline" size="sm">Add another document</Button>
              </div>
            </div>
          </div>
        );

      case 'clientInfo':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Client Company</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="company">Company *</Label>
                <Input
                  id="company"
                  value={formData.clientInfo.company}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    clientInfo: { ...prev.clientInfo, company: e.target.value }
                  }))}
                  className="bg-slate-100"
                />
              </div>
              <div>
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={formData.clientInfo.firstName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    clientInfo: { ...prev.clientInfo, firstName: e.target.value }
                  }))}
                  className="bg-slate-100"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={formData.clientInfo.lastName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    clientInfo: { ...prev.clientInfo, lastName: e.target.value }
                  }))}
                  className="bg-slate-100"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.clientInfo.email}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    clientInfo: { ...prev.clientInfo, email: e.target.value }
                  }))}
                  className="bg-slate-100"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.clientInfo.phone}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    clientInfo: { ...prev.clientInfo, phone: e.target.value }
                  }))}
                  className="bg-slate-100"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="clientJobNo">Client Job No.</Label>
                <Input
                  id="clientJobNo"
                  value={formData.clientInfo.clientJobNo}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    clientInfo: { ...prev.clientInfo, clientJobNo: e.target.value }
                  }))}
                  className="bg-slate-100"
                />
              </div>
            </div>
          </div>
        );

      case 'courtInfo':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Court Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="courtName">Court Name</Label>
                <Input
                  id="courtName"
                  value={formData.courtInfo.courtName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    courtInfo: { ...prev.courtInfo, courtName: e.target.value }
                  }))}
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="courtAddress">Court Address</Label>
                <Input
                  id="courtAddress"
                  value={formData.courtInfo.courtAddress}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    courtInfo: { ...prev.courtInfo, courtAddress: e.target.value }
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="caseNumber">Case Number</Label>
                <Input
                  id="caseNumber"
                  value={formData.courtInfo.caseNumber}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    courtInfo: { ...prev.courtInfo, caseNumber: e.target.value }
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="judge">Judge</Label>
                <Input
                  id="judge"
                  value={formData.courtInfo.judge}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    courtInfo: { ...prev.courtInfo, judge: e.target.value }
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="deadline">Service Deadline</Label>
                <Input
                  id="deadline"
                  type="date"
                  value={formData.courtInfo.deadline}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    courtInfo: { ...prev.courtInfo, deadline: e.target.value }
                  }))}
                />
              </div>
            </div>
          </div>
        );

      case 'recipients':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Recipients to Serve</h3>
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
                      />
                    </div>
                    <div className="col-span-2">
                      <Label>Address *</Label>
                      <Input
                        value={recipient.address}
                        onChange={(e) => updateRecipient(recipient.id, 'address', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>City *</Label>
                      <Input
                        value={recipient.city}
                        onChange={(e) => updateRecipient(recipient.id, 'city', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>State *</Label>
                      <Input
                        value={recipient.state}
                        onChange={(e) => updateRecipient(recipient.id, 'state', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>ZIP Code</Label>
                      <Input
                        value={recipient.zipCode}
                        onChange={(e) => updateRecipient(recipient.id, 'zipCode', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>Relationship</Label>
                      <Select
                        value={recipient.relationship}
                        onValueChange={(value) => updateRecipient(recipient.id, 'relationship', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select relationship" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="defendant">Defendant</SelectItem>
                          <SelectItem value="respondent">Respondent</SelectItem>
                          <SelectItem value="witness">Witness</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        );

      case 'addresses':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Service Addresses</h3>
            <p className="text-sm text-slate-600">
              Review and confirm all service addresses. Additional addresses can be added for each recipient.
            </p>
            {formData.recipients.map((recipient, index) => (
              <Card key={recipient.id}>
                <CardHeader>
                  <CardTitle className="text-base">{recipient.name || `Recipient ${index + 1}`}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm">
                    <p>{recipient.address}</p>
                    <p>{recipient.city}, {recipient.state} {recipient.zipCode}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        );

      case 'server':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Process Server Assignment</h3>
            <div>
              <Label htmlFor="server">Select Server</Label>
              <Select
                value={formData.server.serverId}
                onValueChange={(value) => setFormData(prev => ({
                  ...prev,
                  server: { ...prev.server, serverId: value }
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose process server" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-Assign Best Available</SelectItem>
                  <SelectItem value="server1">John Smith - Austin Area</SelectItem>
                  <SelectItem value="server2">Sarah Johnson - Dallas Area</SelectItem>
                  <SelectItem value="server3">Mike Wilson - Houston Area</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="serverInstructions">Special Instructions for Server</Label>
              <Textarea
                id="serverInstructions"
                value={formData.server.instructions}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  server: { ...prev.server, instructions: e.target.value }
                }))}
                placeholder="Any special instructions, best times to serve, gate codes, etc."
                rows={4}
              />
            </div>
          </div>
        );

      case 'instructions':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Special Instructions</h3>
            <div>
              <Label htmlFor="specialInstructions">Additional Instructions</Label>
              <Textarea
                id="specialInstructions"
                value={formData.specialInstructions}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  specialInstructions: e.target.value
                }))}
                placeholder="Any additional instructions, special handling requirements, deadline notes, etc."
                rows={6}
              />
            </div>
          </div>
        );

      case 'attachments':
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Additional Attachments</h3>
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 mx-auto mb-2 text-slate-400" />
              <input
                type="file"
                multiple
                onChange={(e) => handleFileUpload(e.target.files, 'attachments')}
                className="hidden"
                id="attachment-upload"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              />
              <Label htmlFor="attachment-upload" className="cursor-pointer">
                <span className="text-blue-600 underline">Upload Files</span> or drag and drop
              </Label>
              <p className="text-sm text-slate-500 mt-1">Supporting documents, forms, or reference materials</p>
            </div>
            
            {formData.attachments.length > 0 && (
              <div className="space-y-2">
                {formData.attachments.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <span className="text-sm">{file.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index, 'attachments')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-slate-900">Create New Service Job</h1>
          <p className="text-slate-600">Complete all sections to submit your service request</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Job Setup</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <nav className="space-y-1">
                  {steps.map((step) => {
                    const Icon = step.icon;
                    const isActive = currentStep === step.id;
                    const isCompleted = step.completed;
                    
                    return (
                      <button
                        key={step.id}
                        onClick={() => setCurrentStep(step.id)}
                        className={`w-full flex items-center px-4 py-3 text-sm font-medium border-b last:border-b-0 transition-colors ${
                          isActive
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'text-slate-600 hover:bg-slate-50 border-slate-100'
                        }`}
                      >
                        <Icon className={`h-4 w-4 mr-3 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span className="flex-1 text-left">{step.label}</span>
                        {isCompleted && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                      </button>
                    );
                  })}
                </nav>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>{steps.find(s => s.id === currentStep)?.label}</CardTitle>
                <CardDescription>
                  {currentStep === 'jobType' && "Select the type of service request"}
                  {currentStep === 'documents' && "Upload documents to be served"}
                  {currentStep === 'clientInfo' && "Enter client company information"}
                  {currentStep === 'courtInfo' && "Provide court and case details"}
                  {currentStep === 'recipients' && "Add recipients to be served"}
                  {currentStep === 'addresses' && "Confirm service addresses"}
                  {currentStep === 'server' && "Assign process server"}
                  {currentStep === 'instructions' && "Add special instructions"}
                  {currentStep === 'attachments' && "Upload additional files"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderStepContent()}
                
                <div className="flex justify-between mt-8 pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const currentIndex = steps.findIndex(s => s.id === currentStep);
                      if (currentIndex > 0) {
                        setCurrentStep(steps[currentIndex - 1].id);
                      }
                    }}
                    disabled={steps.findIndex(s => s.id === currentStep) === 0}
                  >
                    Previous
                  </Button>
                  
                  <div className="flex gap-2">
                    {steps.findIndex(s => s.id === currentStep) < steps.length - 1 ? (
                      <Button
                        onClick={() => {
                          const currentIndex = steps.findIndex(s => s.id === currentStep);
                          setCurrentStep(steps[currentIndex + 1].id);
                        }}
                      >
                        Next
                      </Button>
                    ) : (
                      <Button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {isSubmitting ? 'Creating Job...' : 'Create Job'}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobCreate;
