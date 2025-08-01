import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Checkbox } from '../components/ui/checkbox';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Alert, AlertDescription } from '../components/ui/alert';
import {
  ArrowLeft,
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  Trash2,
  Plus,
  User,
  MapPin,
  Building,
  Mail,
  Phone
} from 'lucide-react';
import { toast } from 'sonner';

interface ClientInfo {
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  mailingAddress: string;
}

interface PartyInfo {
  id: string;
  name: string;
  address: string;
  description: string;
  instructions: string;
}

interface ServiceOptions {
  rush: boolean;
  skiptracing: boolean;
  eFileReturn: boolean;
}

const OrderCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [documents, setDocuments] = useState<File[]>([]);
  
  // Client Information
  const [clientInfo, setClientInfo] = useState<ClientInfo>({
    firstName: user?.name.split(' ')[0] || '',
    lastName: user?.name.split(' ').slice(1).join(' ') || '',
    companyName: user?.company || '',
    email: user?.email || '',
    phone: '',
    mailingAddress: ''
  });

  // Parties to Serve
  const [parties, setParties] = useState<PartyInfo[]>([{
    id: '1',
    name: '',
    address: '',
    description: '',
    instructions: ''
  }]);

  // Service Options
  const [serviceOptions, setServiceOptions] = useState<ServiceOptions>({
    rush: false,
    skiptracing: false,
    eFileReturn: false
  });

  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate documents
    if (documents.length === 0) {
      newErrors.documents = 'At least one document is required';
    }

    // Validate client info
    if (!clientInfo.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!clientInfo.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!clientInfo.email.trim()) newErrors.email = 'Email is required';
    if (clientInfo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientInfo.email)) {
      newErrors.email = 'Valid email is required';
    }
    if (!clientInfo.phone.trim()) newErrors.phone = 'Phone is required';
    if (!clientInfo.mailingAddress.trim()) newErrors.mailingAddress = 'Mailing address is required';

    // Validate parties
    parties.forEach((party, index) => {
      if (!party.name.trim()) {
        newErrors[`party_${index}_name`] = `Party ${index + 1} name is required`;
      }
      if (!party.address.trim()) {
        newErrors[`party_${index}_address`] = `Party ${index + 1} address is required`;
      } else {
        // Validate address format
        const addressParts = party.address.split(',');
        const hasZip = /\b\d{5}(?:-\d{4})?\b/.test(party.address);
        if (addressParts.length < 3 || !hasZip) {
          newErrors[`party_${index}_address`] = `Party ${index + 1} needs complete address (Street, City, State ZIP)`;
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const parseAddress = (fullAddress: string) => {
    const parts = fullAddress.split(',').map(p => p.trim());
    
    // Extract ZIP code
    const zipMatch = fullAddress.match(/\b(\d{5}(?:-\d{4})?)\b/);
    const zipCode = zipMatch ? zipMatch[1] : '';
    
    // Basic parsing - adjust based on format
    const street = parts[0] || '';
    const city = parts[1] || '';
    const stateZip = parts[2] || '';
    
    // Extract state from stateZip
    const stateMatch = stateZip.match(/^([A-Za-z\s]+)/);
    const state = stateMatch ? stateMatch[1].trim() : '';
    
    // Convert state names to abbreviations
    const stateAbbreviations: { [key: string]: string } = {
      'texas': 'TX', 'california': 'CA', 'new york': 'NY', 'florida': 'FL',
      'illinois': 'IL', 'pennsylvania': 'PA', 'ohio': 'OH', 'georgia': 'GA'
    };
    
    const normalizedState = stateAbbreviations[state.toLowerCase()] || state.toUpperCase();
    
    return {
      address1: street,
      city: city,
      state: normalizedState || 'TX',
      postal_code: zipCode || '00000'
    };
  };

  const handleFileUpload = (files: FileList | null) => {
    if (files) {
      const newFiles = Array.from(files);
      setDocuments(prev => [...prev, ...newFiles]);
      if (errors.documents) {
        setErrors(prev => ({ ...prev, documents: '' }));
      }
    }
  };

  const removeDocument = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const addParty = () => {
    const newParty: PartyInfo = {
      id: Date.now().toString(),
      name: '',
      address: '',
      description: '',
      instructions: ''
    };
    setParties(prev => [...prev, newParty]);
  };

  const updateParty = (index: number, field: keyof PartyInfo, value: string) => {
    setParties(prev => prev.map((party, i) => 
      i === index ? { ...party, [field]: value } : party
    ));
    
    // Clear error when user starts typing
    const errorKey = `party_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: '' }));
    }
  };

  const removeParty = (index: number) => {
    if (parties.length > 1) {
      setParties(prev => prev.filter((_, i) => i !== index));
    }
  };

  const calculateTotal = () => {
    let total = 0;
    
    parties.forEach(() => {
      total += 95; // Base fee per party
      if (serviceOptions.rush) total += 50;
      if (serviceOptions.skiptracing) total += 25;
      if (serviceOptions.eFileReturn) total += 10;
    });
    
    return total;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please correct the errors in the form');
      return;
    }

    setIsSubmitting(true);
    
    try {
      console.log('Starting order submission...');
      
      // Step 1: Check API configuration
      const configResponse = await fetch('/api/servemanager/config');
      const configData = await configResponse.json();
      
      if (!configData.success || !configData.config.hasServeManagerKey) {
        throw new Error('ServeManager API key not configured. Please contact admin.');
      }

      // Step 2: Check if client exists
      console.log('Checking if client exists...');
      const clientCheckResponse = await fetch(`/api/servemanager/companies?clientEmail=${encodeURIComponent(clientInfo.email)}`);
      const clientCheckData = await clientCheckResponse.json();
      
      let clientCompanyId = null;
      
      if (clientCheckData.success && clientCheckData.companies && clientCheckData.companies.length > 0) {
        // Client exists
        clientCompanyId = clientCheckData.companies[0].id;
        console.log('Using existing client company:', clientCompanyId);
      } else {
        // Step 3: Create new client company
        console.log('Creating new client company...');
        const companyData = {
          data: {
            type: "company",
            attributes: {
              name: clientInfo.companyName || `${clientInfo.firstName} ${clientInfo.lastName}`,
              email: clientInfo.email,
              phone: clientInfo.phone,
              contact_attributes: {
                first_name: clientInfo.firstName,
                last_name: clientInfo.lastName,
                email: clientInfo.email,
                phone: clientInfo.phone
              }
            }
          }
        };

        const companyResponse = await fetch('/api/servemanager/companies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(companyData)
        });

        if (!companyResponse.ok) {
          const errorText = await companyResponse.text();
          throw new Error(`Failed to create client company: ${errorText}`);
        }

        const companyResult = await companyResponse.json();
        clientCompanyId = companyResult.data?.id || companyResult.id;
        console.log('Created new client company:', clientCompanyId);
      }

      if (!clientCompanyId) {
        throw new Error('Failed to get or create client company ID');
      }

      // Step 4: Create jobs for each party
      const results = [];
      
      for (let i = 0; i < parties.length; i++) {
        const party = parties[i];
        const addressComponents = parseAddress(party.address);
        
        // Calculate due date
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + (serviceOptions.rush ? 3 : 7));
        const formattedDueDate = dueDate.toISOString().split('T')[0];
        
        const jobData = {
          data: {
            type: "job",
            attributes: {
              client_company_id: clientCompanyId,
              client_job_number: `WEB-${Date.now()}-${i + 1}`,
              due_date: formattedDueDate,
              service_instructions: party.instructions || "Standard service during business hours",
              rush: serviceOptions.rush,
              recipient_attributes: {
                name: party.name,
                description: party.description || "No description provided"
              },
              addresses_attributes: [
                {
                  ...addressComponents,
                  primary: true
                }
              ]
            }
          }
        };

        console.log(`Creating job ${i + 1} for ${party.name}:`, jobData);

        console.log(`Submitting job ${i + 1} to ServeManager API...`);
        console.log('Job data being sent:', JSON.stringify(jobData, null, 2));

        const jobResponse = await fetch('/api/servemanager/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(jobData)
        });

        console.log(`Job ${i + 1} response status:`, jobResponse.status, jobResponse.statusText);

        if (!jobResponse.ok) {
          let errorDetails = '';
          try {
            const errorData = await jobResponse.json();
            console.error(`Job ${i + 1} error response:`, errorData);

            // Extract detailed error information
            if (errorData.error) {
              errorDetails = errorData.error;
            } else if (errorData.serveManagerError) {
              // Handle nested ServeManager errors
              const smError = errorData.serveManagerError;
              if (smError.errors && Array.isArray(smError.errors)) {
                const validationErrors = smError.errors.map(err => {
                  if (err.source && err.source.pointer) {
                    return `${err.source.pointer}: ${err.detail || err.title}`;
                  }
                  return err.detail || err.title || JSON.stringify(err);
                }).join('; ');
                errorDetails = `ServeManager validation errors: ${validationErrors}`;
              } else if (smError.error) {
                errorDetails = smError.error;
              } else {
                errorDetails = JSON.stringify(smError);
              }
            } else {
              errorDetails = JSON.stringify(errorData);
            }
          } catch (parseError) {
            console.error('Failed to parse error response:', parseError);
            errorDetails = await jobResponse.text().catch(() => `HTTP ${jobResponse.status} ${jobResponse.statusText}`);
          }

          console.error(`Failed to create job ${i + 1} for ${party.name}:`, {
            status: jobResponse.status,
            statusText: jobResponse.statusText,
            errorDetails,
            jobData,
            addressComponents: parseAddress(party.address)
          });

          throw new Error(`Failed to create job for ${party.name}: ${errorDetails}`);
        }

        const jobResult = await jobResponse.json();
        results.push(jobResult);
        console.log(`Job ${i + 1} created successfully:`, jobResult);
      }

      toast.success(`Successfully created ${parties.length} job${parties.length > 1 ? 's' : ''} in ServeManager!`);
      
      // Navigate to jobs page
      setTimeout(() => {
        navigate(user?.role === 'admin' ? '/admin/jobs' : '/jobs');
      }, 1500);

    } catch (error) {
      console.error('Order submission failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-slate-900">Create Service Order</h1>
          <p className="text-slate-600">Complete the form below to place your service request</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Document Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Service Documents
                </CardTitle>
                <CardDescription>
                  Upload the legal documents to be served
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                  errors.documents ? 'border-red-300 bg-red-50' : 'border-slate-300 hover:border-slate-400'
                }`}>
                  <Upload className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                  <input
                    type="file"
                    multiple
                    onChange={(e) => handleFileUpload(e.target.files)}
                    className="hidden"
                    id="document-upload"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  <Label htmlFor="document-upload" className="cursor-pointer">
                    <span className="text-blue-600 underline">Choose files</span> or drag & drop
                  </Label>
                  <p className="text-sm text-slate-500 mt-1">PDF, DOC, DOCX, JPG, PNG up to 10MB each</p>
                  {errors.documents && (
                    <p className="text-sm text-red-600 mt-2">{errors.documents}</p>
                  )}
                </div>

                {documents.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {documents.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-slate-100 rounded border">
                        <div className="flex items-center">
                          <FileText className="h-4 w-4 mr-2 text-blue-600" />
                          <span className="text-sm font-medium">{file.name}</span>
                          <span className="text-xs text-slate-500 ml-2">
                            ({(file.size / 1024 / 1024).toFixed(1)} MB)
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeDocument(index)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Client Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Client Information
                </CardTitle>
                <CardDescription>
                  Contact information for this order
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input
                      id="firstName"
                      value={clientInfo.firstName}
                      onChange={(e) => {
                        setClientInfo(prev => ({ ...prev, firstName: e.target.value }));
                        if (errors.firstName) setErrors(prev => ({ ...prev, firstName: '' }));
                      }}
                      className={errors.firstName ? 'border-red-300' : ''}
                      placeholder="Enter first name"
                    />
                    {errors.firstName && <p className="text-sm text-red-600 mt-1">{errors.firstName}</p>}
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input
                      id="lastName"
                      value={clientInfo.lastName}
                      onChange={(e) => {
                        setClientInfo(prev => ({ ...prev, lastName: e.target.value }));
                        if (errors.lastName) setErrors(prev => ({ ...prev, lastName: '' }));
                      }}
                      className={errors.lastName ? 'border-red-300' : ''}
                      placeholder="Enter last name"
                    />
                    {errors.lastName && <p className="text-sm text-red-600 mt-1">{errors.lastName}</p>}
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={clientInfo.companyName}
                    onChange={(e) => setClientInfo(prev => ({ ...prev, companyName: e.target.value }))}
                    placeholder="Enter company or firm name"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={clientInfo.email}
                      onChange={(e) => {
                        setClientInfo(prev => ({ ...prev, email: e.target.value }));
                        if (errors.email) setErrors(prev => ({ ...prev, email: '' }));
                      }}
                      className={errors.email ? 'border-red-300' : ''}
                      placeholder="your.email@company.com"
                    />
                    {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email}</p>}
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={clientInfo.phone}
                      onChange={(e) => {
                        setClientInfo(prev => ({ ...prev, phone: e.target.value }));
                        if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                      }}
                      className={errors.phone ? 'border-red-300' : ''}
                      placeholder="(555) 123-4567"
                    />
                    {errors.phone && <p className="text-sm text-red-600 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div>
                  <Label htmlFor="mailingAddress">Mailing Address *</Label>
                  <Input
                    id="mailingAddress"
                    value={clientInfo.mailingAddress}
                    onChange={(e) => {
                      setClientInfo(prev => ({ ...prev, mailingAddress: e.target.value }));
                      if (errors.mailingAddress) setErrors(prev => ({ ...prev, mailingAddress: '' }));
                    }}
                    className={errors.mailingAddress ? 'border-red-300' : ''}
                    placeholder="123 Main St, Austin, TX 78701"
                  />
                  {errors.mailingAddress && <p className="text-sm text-red-600 mt-1">{errors.mailingAddress}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Parties to Serve */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2" />
                  Parties to Serve
                </CardTitle>
                <CardDescription>
                  Add the individuals or businesses to be served
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {parties.map((party, index) => (
                  <div key={party.id} className="p-4 border border-slate-200 rounded-lg">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium">Party {index + 1}</h4>
                      {parties.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeParty(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label>Name of Individual or Business *</Label>
                        <Input
                          value={party.name}
                          onChange={(e) => updateParty(index, 'name', e.target.value)}
                          className={errors[`party_${index}_name`] ? 'border-red-300' : ''}
                          placeholder="Enter full name or business name"
                        />
                        {errors[`party_${index}_name`] && (
                          <p className="text-sm text-red-600 mt-1">{errors[`party_${index}_name`]}</p>
                        )}
                      </div>

                      <div>
                        <Label>Service Address *</Label>
                        <Input
                          value={party.address}
                          onChange={(e) => updateParty(index, 'address', e.target.value)}
                          className={errors[`party_${index}_address`] ? 'border-red-300' : ''}
                          placeholder="123 Main Street, Austin, TX 78701"
                        />
                        {errors[`party_${index}_address`] && (
                          <p className="text-sm text-red-600 mt-1">{errors[`party_${index}_address`]}</p>
                        )}
                        <p className="text-xs text-slate-500 mt-1">Include street, city, state, and ZIP code</p>
                      </div>

                      <div>
                        <Label>Physical Description</Label>
                        <Textarea
                          value={party.description}
                          onChange={(e) => updateParty(index, 'description', e.target.value)}
                          placeholder="Physical description or identifying information"
                          rows={2}
                        />
                      </div>

                      <div>
                        <Label>Special Instructions</Label>
                        <Textarea
                          value={party.instructions}
                          onChange={(e) => updateParty(index, 'instructions', e.target.value)}
                          placeholder="Any special handling or service instructions"
                          rows={2}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  onClick={addParty}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Another Party
                </Button>
              </CardContent>
            </Card>

            {/* Service Options */}
            <Card>
              <CardHeader>
                <CardTitle>Service Options</CardTitle>
                <CardDescription>
                  Select additional services for this order
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="rush"
                    checked={serviceOptions.rush}
                    onCheckedChange={(checked) => 
                      setServiceOptions(prev => ({ ...prev, rush: !!checked }))
                    }
                  />
                  <div>
                    <Label htmlFor="rush" className="font-medium">Rush Service (+$50 per party)</Label>
                    <p className="text-sm text-slate-600">Expedited service within 3 business days</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="skiptracing"
                    checked={serviceOptions.skiptracing}
                    onCheckedChange={(checked) => 
                      setServiceOptions(prev => ({ ...prev, skiptracing: !!checked }))
                    }
                  />
                  <div>
                    <Label htmlFor="skiptracing" className="font-medium">Skiptracing (+$25 per party)</Label>
                    <p className="text-sm text-slate-600">Locate correct address if current address is invalid</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="eFileReturn"
                    checked={serviceOptions.eFileReturn}
                    onCheckedChange={(checked) => 
                      setServiceOptions(prev => ({ ...prev, eFileReturn: !!checked }))
                    }
                  />
                  <div>
                    <Label htmlFor="eFileReturn" className="font-medium">eFile Return of Service (+$10 per party)</Label>
                    <p className="text-sm text-slate-600">Electronic filing of completed service documents</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Process Service ({parties.length} part{parties.length === 1 ? 'y' : 'ies'})</span>
                    <span>${(parties.length * 95).toFixed(2)}</span>
                  </div>

                  {serviceOptions.rush && (
                    <div className="flex justify-between text-sm text-orange-600">
                      <span>Rush Service</span>
                      <span>+${(parties.length * 50).toFixed(2)}</span>
                    </div>
                  )}

                  {serviceOptions.skiptracing && (
                    <div className="flex justify-between text-sm">
                      <span>Skiptracing</span>
                      <span>+${(parties.length * 25).toFixed(2)}</span>
                    </div>
                  )}

                  {serviceOptions.eFileReturn && (
                    <div className="flex justify-between text-sm">
                      <span>eFile Return</span>
                      <span>+${(parties.length * 10).toFixed(2)}</span>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between font-medium text-lg">
                  <span>Total:</span>
                  <span className="text-blue-600">${calculateTotal().toFixed(2)}</span>
                </div>

                {/* Status Indicators */}
                <div className="space-y-2 pt-4 border-t">
                  <div className={`flex items-center text-sm ${documents.length > 0 ? 'text-green-600' : 'text-slate-500'}`}>
                    {documents.length > 0 ? (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    ) : (
                      <div className="h-4 w-4 border border-slate-300 rounded-full mr-2" />
                    )}
                    Documents ({documents.length})
                  </div>
                  
                  <div className={`flex items-center text-sm ${
                    clientInfo.firstName && clientInfo.lastName && clientInfo.email && clientInfo.phone && clientInfo.mailingAddress 
                      ? 'text-green-600' : 'text-slate-500'
                  }`}>
                    {clientInfo.firstName && clientInfo.lastName && clientInfo.email && clientInfo.phone && clientInfo.mailingAddress ? (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    ) : (
                      <div className="h-4 w-4 border border-slate-300 rounded-full mr-2" />
                    )}
                    Client Info
                  </div>
                  
                  <div className={`flex items-center text-sm ${
                    parties.every(p => p.name.trim() && p.address.trim()) ? 'text-green-600' : 'text-slate-500'
                  }`}>
                    {parties.every(p => p.name.trim() && p.address.trim()) ? (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    ) : (
                      <div className="h-4 w-4 border border-slate-300 rounded-full mr-2" />
                    )}
                    Parties ({parties.length})
                  </div>
                </div>

                <Button 
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="w-full mt-6"
                  size="lg"
                >
                  {isSubmitting ? 'Creating Order...' : 'Place Order'}
                </Button>

                <p className="text-xs text-slate-500 text-center">
                  Order will be submitted to ServeManager for processing
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderCreate;
