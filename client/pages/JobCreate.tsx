import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Checkbox } from '../components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  FileText,
  User,
  Building,
  MapPin,
  DollarSign,
  Clock,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface AddressVerification {
  original: string;
  suggested: string;
  verified: boolean;
  components: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

interface MailingOptions {
  timing: 'successful' | 'unsuccessful' | 'always';
  method: 'first_class' | 'certified';
}

interface WitnessOptions {
  amount: number;
  description: string;
}

interface ServiceDetails {
  clientType: 'law_firm' | 'business' | 'individual';
  documents: File[];
  documentAnalysis?: {
    caseInfo: any;
    extractedData: any;
    processingComplete: boolean;
  };
  partyToServe: {
    name: string;
    address: string;
    addressVerification?: AddressVerification;
    specialHandling: string;
    physicalDescription: string;
  };
  serviceSpeed: 'standard' | 'rush';
  additionalServices: {
    skiptracing: boolean;
    mailing: boolean;
    mailingOptions?: MailingOptions;
    witnessFee: boolean;
    witnessOptions?: WitnessOptions;
    eFileReturn: boolean;
  };
  digitalServices: {
    doorHangerNotice: boolean;
    emailDigitalService: boolean;
  };
}

interface ContactInfo {
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone: string;
  mailingAddress: string;
}

interface PricingBreakdown {
  subtotal: number;
  rushDelivery: number;
  additionalServices: number;
  total: number;
}

const JobCreate = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedServices, setExpandedServices] = useState<{[key: string]: boolean}>({});
  const [isAnalyzingDocuments, setIsAnalyzingDocuments] = useState(false);
  const [parties, setParties] = useState<Array<{
    id: string;
    name: string;
    address: string;
    specialHandling: string;
    physicalDescription: string;
    serviceOptions: {
      speed: 'standard' | 'rush';
      skiptracing: boolean;
      mailing: boolean;
      mailingOptions: {
        timing: 'successful' | 'unsuccessful' | 'always';
        method: 'first_class' | 'certified';
      };
      witnessFee: boolean;
      witnessOptions: {
        amount: number;
        description: string;
      };
      eFileReturn: boolean;
      digitalServices: {
        doorHangerNotice: boolean;
        emailDigitalService: boolean;
      };
    };
  }>>([{
    id: '1',
    name: '',
    address: '',
    specialHandling: '',
    physicalDescription: '',
    serviceOptions: {
      speed: 'standard',
      skiptracing: false,
      mailing: false,
      mailingOptions: {
        timing: 'successful',
        method: 'first_class'
      },
      witnessFee: false,
      witnessOptions: {
        amount: 0,
        description: ''
      },
      eFileReturn: false,
      digitalServices: {
        doorHangerNotice: false,
        emailDigitalService: false
      }
    }
  }]);
  const [activePartyIndex, setActivePartyIndex] = useState(0);

  // Form state
  const [serviceDetails, setServiceDetails] = useState<ServiceDetails>({
    clientType: 'law_firm',
    documents: [],
    partyToServe: {
      name: '',
      address: '',
      specialHandling: '',
      physicalDescription: ''
    },
    serviceSpeed: 'standard',
    additionalServices: {
      skiptracing: false,
      mailing: false,
      mailingOptions: {
        timing: 'successful',
        method: 'first_class'
      },
      witnessFee: false,
      witnessOptions: {
        amount: 0,
        description: ''
      },
      eFileReturn: false
    },
    digitalServices: {
      doorHangerNotice: false,
      emailDigitalService: false
    }
  });

  const [contactInfo, setContactInfo] = useState<ContactInfo>({
    firstName: user?.name.split(' ')[0] || '',
    lastName: user?.name.split(' ').slice(1).join(' ') || '',
    company: user?.company || '',
    email: user?.email || '',
    phone: '',
    mailingAddress: ''
  });

  const [pricing, setPricing] = useState<PricingBreakdown>({
    subtotal: 95.00,
    rushDelivery: 0,
    additionalServices: 0,
    total: 95.00
  });

  // Calculate pricing based on selections
  const calculatePricing = () => {
    let subtotal = 95.00; // Base service fee
    let rushDelivery = serviceDetails.serviceSpeed === 'rush' ? 50.00 : 0;
    let additionalServices = 0;

    if (serviceDetails.additionalServices.skiptracing) additionalServices += 25.00;

    if (serviceDetails.additionalServices.mailing) {
      const mailingFee = serviceDetails.additionalServices.mailingOptions?.method === 'certified' ? 25.00 : 5.00;
      additionalServices += mailingFee;
    }

    if (serviceDetails.additionalServices.witnessFee) {
      const witnessFee = serviceDetails.additionalServices.witnessOptions?.amount || 0;
      additionalServices += witnessFee;
    }

    if (serviceDetails.additionalServices.eFileReturn) additionalServices += 10.00;

    const total = subtotal + rushDelivery + additionalServices;

    setPricing({ subtotal, rushDelivery, additionalServices, total });
  };

  // Address autocomplete functionality
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleAddressSearch = async (query: string) => {
    if (query.length < 3) {
      setAddressSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      // Extract any numbers from the beginning of the query
      const numbers = query.match(/^\d+/)?.[0] || '';
      const restOfQuery = query.replace(/^\d+\s*/, '').trim();

      // Mock Google Places API - replace with actual implementation
      const streetTypes = ['Street', 'Avenue', 'Boulevard', 'Drive', 'Road', 'Lane', 'Court', 'Circle', 'Way', 'Place'];
      const cities = [
        // California
        { name: 'Los Angeles', state: 'CA', zip: '90210' },
        { name: 'San Francisco', state: 'CA', zip: '94102' },
        { name: 'San Diego', state: 'CA', zip: '92101' },
        { name: 'Sacramento', state: 'CA', zip: '95814' },
        // New York
        { name: 'New York', state: 'NY', zip: '10001' },
        { name: 'Brooklyn', state: 'NY', zip: '11201' },
        { name: 'Albany', state: 'NY', zip: '12207' },
        { name: 'Buffalo', state: 'NY', zip: '14202' },
        // Texas
        { name: 'Houston', state: 'TX', zip: '77002' },
        { name: 'Dallas', state: 'TX', zip: '75201' },
        { name: 'Austin', state: 'TX', zip: '73301' },
        { name: 'San Antonio', state: 'TX', zip: '78205' },
        // Florida
        { name: 'Miami', state: 'FL', zip: '33101' },
        { name: 'Orlando', state: 'FL', zip: '32801' },
        { name: 'Tampa', state: 'FL', zip: '33602' },
        { name: 'Jacksonville', state: 'FL', zip: '32202' },
        // Illinois
        { name: 'Chicago', state: 'IL', zip: '60601' },
        { name: 'Springfield', state: 'IL', zip: '62701' },
        { name: 'Rockford', state: 'IL', zip: '61101' },
        // Pennsylvania
        { name: 'Philadelphia', state: 'PA', zip: '19101' },
        { name: 'Pittsburgh', state: 'PA', zip: '15201' },
        { name: 'Harrisburg', state: 'PA', zip: '17101' },
        // Georgia
        { name: 'Atlanta', state: 'GA', zip: '30309' },
        { name: 'Savannah', state: 'GA', zip: '31401' },
        { name: 'Columbus', state: 'GA', zip: '31901' },
        // Ohio
        { name: 'Columbus', state: 'OH', zip: '43215' },
        { name: 'Cleveland', state: 'OH', zip: '44113' },
        { name: 'Cincinnati', state: 'OH', zip: '45202' },
        // Michigan
        { name: 'Detroit', state: 'MI', zip: '48226' },
        { name: 'Grand Rapids', state: 'MI', zip: '49503' },
        // Washington
        { name: 'Seattle', state: 'WA', zip: '98101' },
        { name: 'Spokane', state: 'WA', zip: '99201' },
        // Other major cities
        { name: 'Phoenix', state: 'AZ', zip: '85003' },
        { name: 'Denver', state: 'CO', zip: '80202' },
        { name: 'Las Vegas', state: 'NV', zip: '89101' },
        { name: 'Portland', state: 'OR', zip: '97201' },
        { name: 'Boston', state: 'MA', zip: '02101' },
        { name: 'Nashville', state: 'TN', zip: '37201' },
        { name: 'Charlotte', state: 'NC', zip: '28202' }
      ];

      const mockSuggestions: string[] = [];

      // If query starts with numbers, provide specific address suggestions
      if (numbers) {
        streetTypes.forEach(type => {
          cities.forEach(city => {
            if (restOfQuery) {
              // Suggest streets that match the partial name
              if (type.toLowerCase().includes(restOfQuery.toLowerCase()) ||
                  restOfQuery.toLowerCase().includes(type.toLowerCase().substring(0, 3))) {
                mockSuggestions.push(`${numbers} ${restOfQuery} ${type}, ${city.name}, ${city.state} ${city.zip}`);
              }
            } else {
              // Just number provided, suggest various street types
              if (mockSuggestions.length < 5) {
                mockSuggestions.push(`${numbers} Main ${type}, ${city.name}, ${city.state} ${city.zip}`);
              }
            }
          });
        });
      } else {
        // No numbers, suggest street names
        const streetNames = ['Main', 'Oak', 'Pine', 'Maple', 'Cedar', 'Elm', 'Park', 'First', 'Second', 'Third'];
        streetNames.forEach(streetName => {
          if (streetName.toLowerCase().includes(restOfQuery.toLowerCase()) || !restOfQuery) {
            cities.forEach((city, cityIndex) => {
              if (mockSuggestions.length < 6) {
                const streetType = streetTypes[cityIndex % streetTypes.length];
                mockSuggestions.push(`${streetName} ${streetType}, ${city.name}, ${city.state} ${city.zip}`);
              }
            });
          }
        });
      }

      // Limit to 5 suggestions and ensure they're relevant
      const filteredSuggestions = mockSuggestions
        .filter(suggestion =>
          suggestion.toLowerCase().includes(query.toLowerCase().split(' ')[0]) ||
          query.toLowerCase().split(' ').some(word =>
            word.length > 2 && suggestion.toLowerCase().includes(word)
          )
        )
        .slice(0, 5);

      setAddressSuggestions(filteredSuggestions);
      setShowSuggestions(filteredSuggestions.length > 0);
    } catch (error) {
      console.error('Failed to fetch address suggestions:', error);
    }
  };

  const selectAddress = (address: string) => {
    setServiceDetails(prev => ({
      ...prev,
      partyToServe: { ...prev.partyToServe, address }
    }));
    setShowSuggestions(false);
    setAddressSuggestions([]);
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('[data-address-autocomplete]')) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Party management functions
  const addParty = () => {
    const newParty = {
      id: Date.now().toString(),
      name: '',
      address: '',
      specialHandling: '',
      physicalDescription: '',
      serviceOptions: {
        speed: 'standard' as const,
        skiptracing: false,
        mailing: false,
        mailingOptions: {
          timing: 'successful' as const,
          method: 'first_class' as const
        },
        witnessFee: false,
        witnessOptions: {
          amount: 0,
          description: ''
        },
        eFileReturn: false,
        digitalServices: {
          doorHangerNotice: false,
          emailDigitalService: false
        }
      }
    };
    setParties(prev => [...prev, newParty]);
    setActivePartyIndex(parties.length);
  };

  const updateParty = (index: number, field: string, value: string) => {
    setParties(prev => prev.map((party, i) =>
      i === index ? { ...party, [field]: value } : party
    ));
  };

  const updatePartyServiceOption = (index: number, optionPath: string, value: any) => {
    setParties(prev => prev.map((party, i) => {
      if (i === index) {
        const updatedParty = { ...party };
        // Handle nested paths like 'mailingOptions.timing' or 'witnessOptions.amount'
        if (optionPath.includes('.')) {
          const [parent, child] = optionPath.split('.');
          updatedParty.serviceOptions = {
            ...updatedParty.serviceOptions,
            [parent]: {
              ...updatedParty.serviceOptions[parent as keyof typeof updatedParty.serviceOptions],
              [child]: value
            }
          };
        } else {
          updatedParty.serviceOptions = {
            ...updatedParty.serviceOptions,
            [optionPath]: value
          };
        }
        return updatedParty;
      }
      return party;
    }));
  };

  const removeParty = (index: number) => {
    if (parties.length > 1) {
      setParties(prev => prev.filter((_, i) => i !== index));
      if (activePartyIndex >= parties.length - 1) {
        setActivePartyIndex(Math.max(0, activePartyIndex - 1));
      }
    }
  };

  // AI Document Analysis
  const analyzeDocument = async (file: File) => {
    setIsAnalyzingDocuments(true);
    try {
      // Mock AI analysis - replace with actual AI service
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing

      const mockAnalysis = {
        caseInfo: {
          caseNumber: 'CV-2024-001234',
          court: 'Superior Court of California',
          plaintiff: 'John Smith',
          defendant: 'Jane Doe'
        },
        extractedData: {
          partyName: 'Jane Doe',
          address: '123 Main Street, Los Angeles, CA 90210'
        },
        processingComplete: true
      };

      setServiceDetails(prev => ({
        ...prev,
        documentAnalysis: mockAnalysis,
        partyToServe: {
          ...prev.partyToServe,
          name: mockAnalysis.extractedData.partyName,
          address: mockAnalysis.extractedData.address
        }
      }));

      toast.success('Document analyzed! Case information extracted.');
    } catch (error) {
      toast.error('Failed to analyze document');
    } finally {
      setIsAnalyzingDocuments(false);
    }
  };

  // File upload handler with AI analysis
  const handleFileUpload = async (files: FileList | null) => {
    if (files) {
      const newFiles = Array.from(files);
      setServiceDetails(prev => ({
        ...prev,
        documents: [...prev.documents, ...newFiles]
      }));

      // Analyze the first document for case information
      if (newFiles.length > 0) {
        await analyzeDocument(newFiles[0]);
      }
    }
  };

  // Step navigation
  const nextStep = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Submit job
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Validate required fields
      if (serviceDetails.documents.length === 0) {
        toast.error('Please upload at least one document to proceed');
        setCurrentStep(1);
        return;
      }

      if (!contactInfo.firstName || !contactInfo.lastName || !contactInfo.email || !contactInfo.phone) {
        toast.error('Please fill in all required contact information');
        setCurrentStep(2);
        return;
      }

      // Validate all parties have required information
      const invalidParties = parties.filter(party => !party.name || !party.address);
      if (invalidParties.length > 0) {
        toast.error('Please provide name and address for all parties to serve');
        setCurrentStep(1);
        return;
      }

      // Check if client exists if not logged in
      if (!user) {
        const clientCheckResponse = await fetch(`/api/servemanager/companies?clientEmail=${encodeURIComponent(contactInfo.email)}`);
        const clientData = await clientCheckResponse.json();

        if (clientData.success && clientData.companies && clientData.companies.length > 0) {
          toast.error('An account with this email already exists. Please sign in to continue.');
          navigate('/login');
          return;
        }
      }

      // Create separate jobs for each party
      const jobPromises = parties.map(async (party, index) => {
        const jobData = {
          client_company: {
            name: contactInfo.company,
            email: contactInfo.email,
            phone: contactInfo.phone
          },
          client_contact: {
            first_name: contactInfo.firstName,
            last_name: contactInfo.lastName,
            email: contactInfo.email,
            phone: contactInfo.phone
          },
          recipient: {
            name: party.name,
            address: party.address
          },
          addresses: [{
            address1: party.address,
            city: '', // Parse from address
            state: '', // Parse from address
            postal_code: '' // Parse from address
          }],
          job_type_id: 1, // Standard service
          priority: serviceDetails.serviceSpeed === 'rush' ? 'rush' : 'routine',
          special_instructions: party.specialHandling,
          physical_description: party.physicalDescription,
          due_date: new Date(Date.now() + (serviceDetails.serviceSpeed === 'rush' ? 1 : 7) * 24 * 60 * 60 * 1000).toISOString(),
          invoice: {
            total: pricing.total.toString(),
            line_items: [
              { description: 'Process Service', amount: pricing.subtotal },
              ...(pricing.rushDelivery > 0 ? [{ description: 'Rush Service', amount: pricing.rushDelivery }] : []),
              ...(pricing.additionalServices > 0 ? [{ description: 'Additional Services', amount: pricing.additionalServices }] : [])
            ]
          },
          // Additional service flags
          skiptracing_authorized: serviceDetails.additionalServices.skiptracing,
          mailing_required: serviceDetails.additionalServices.mailing,
          witness_fee_required: serviceDetails.additionalServices.witnessFee,
          efile_return: serviceDetails.additionalServices.eFileReturn,
          // Documents shared across all jobs
          documents: serviceDetails.documents
        };

        console.log(`Submitting job ${index + 1} to ServeManager:`, jobData);

        const response = await fetch('/api/servemanager/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(jobData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || `Failed to create job for ${party.name}`);
        }

        return result;
      });

      const results = await Promise.all(jobPromises);

      toast.success(`${parties.length} service request${parties.length > 1 ? 's' : ''} created successfully!`);
      navigate(user?.role === 'admin' ? '/admin/jobs' : '/jobs');
    } catch (error) {
      console.error('Failed to create job:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create service request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update pricing when service details change
  useEffect(() => {
    calculatePricing();
  }, [serviceDetails]);

  // Step indicator
  const StepIndicator = () => (
    <div className="flex items-center justify-center space-x-4 mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div className={`
            w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
            ${currentStep >= step 
              ? 'bg-blue-600 text-white' 
              : 'bg-slate-200 text-slate-600'
            }
          `}>
            {step}
          </div>
          {step < 3 && (
            <div className={`
              w-16 h-0.5 mx-2
              ${currentStep > step ? 'bg-blue-600' : 'bg-slate-200'}
            `} />
          )}
        </div>
      ))}
    </div>
  );

  // Step titles
  const stepTitles = {
    1: 'Service Details',
    2: 'Contact Information', 
    3: 'Place Order'
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-slate-900">Create New Service Order</h1>
          <p className="text-slate-600">Complete the form below to place your service request</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main form */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <StepIndicator />
                <CardTitle className="text-center">
                  {currentStep}. {stepTitles[currentStep as keyof typeof stepTitles]}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Step 1: Service Details */}
                {currentStep === 1 && (
                  <div className="space-y-6">


                    {/* Document Upload */}
                    <div>
                      <Label className="text-base font-medium">
                        Please upload your service documents *
                        <span className="text-red-500 ml-1">Required</span>
                      </Label>
                      <div className={`mt-2 border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                        serviceDetails.documents.length === 0
                          ? 'border-red-300 bg-red-50'
                          : 'border-green-300 bg-green-50'
                      }`}>
                        <Upload className={`h-8 w-8 mx-auto mb-2 ${
                          serviceDetails.documents.length === 0 ? 'text-red-400' : 'text-green-400'
                        }`} />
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
                        {serviceDetails.documents.length === 0 && (
                          <p className="text-sm text-red-600 mt-2">At least one document is required to proceed</p>
                        )}
                      </div>

                      {isAnalyzingDocuments && (
                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center">
                            <RefreshCw className="h-4 w-4 animate-spin mr-2 text-blue-600" />
                            <span className="text-sm text-blue-800">Analyzing document with AI...</span>
                          </div>
                        </div>
                      )}

                      {serviceDetails.documentAnalysis?.processingComplete && (
                        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                          <h4 className="font-medium text-green-800 mb-2">✓ Document Analysis Complete</h4>
                          <div className="text-sm text-green-700 space-y-1">
                            <p><strong>Case:</strong> {serviceDetails.documentAnalysis.caseInfo.caseNumber}</p>
                            <p><strong>Court:</strong> {serviceDetails.documentAnalysis.caseInfo.court}</p>
                            <p><strong>Party extracted:</strong> {serviceDetails.documentAnalysis.extractedData.partyName}</p>
                          </div>
                        </div>
                      )}

                      {serviceDetails.documents.length > 0 && (
                        <div className="mt-4 space-y-2">
                          {serviceDetails.documents.map((file, index) => (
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
                                onClick={() => {
                                  setServiceDetails(prev => ({
                                    ...prev,
                                    documents: prev.documents.filter((_, i) => i !== index)
                                  }));
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Party to Serve */}
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-4">
                        <Label className="text-base font-medium">
                          Parties to Serve
                          {parties.length > 1 && (
                            <span className="ml-2 text-sm font-normal text-slate-500">
                              (Managing {parties.length} parties)
                            </span>
                          )}
                        </Label>
                        {parties.length > 1 && (
                          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                            {parties.map((party, index) => (
                              <Button
                                key={index}
                                type="button"
                                variant={activePartyIndex === index ? "default" : "ghost"}
                                size="sm"
                                onClick={() => setActivePartyIndex(index)}
                                className={`px-3 py-1 text-xs min-w-[60px] ${
                                  activePartyIndex === index
                                    ? 'bg-white shadow-sm'
                                    : 'hover:bg-white/50'
                                }`}
                              >
                                Party {index + 1}
                                {party.name && (
                                  <span className="ml-1 text-[10px] opacity-75">
                                    {party.name.slice(0, 8)}...
                                  </span>
                                )}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="partyName">Name of Individual or Business</Label>
                          <Input
                            id="partyName"
                            value={parties[activePartyIndex]?.name || ''}
                            onChange={(e) => updateParty(activePartyIndex, 'name', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="partyAddress">Address to Serve Documents</Label>
                          <div className="relative" data-address-autocomplete>
                            <Input
                              id="partyAddress"
                              value={parties[activePartyIndex]?.address || ''}
                              onChange={(e) => {
                                const value = e.target.value;
                                updateParty(activePartyIndex, 'address', value);
                                handleAddressSearch(value);
                              }}
                              onFocus={() => {
                                const address = parties[activePartyIndex]?.address || '';
                                if (address.length >= 3) {
                                  handleAddressSearch(address);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setShowSuggestions(false);
                                }
                              }}
                              placeholder="Start typing address for suggestions..."
                              className="pr-10"
                            />
                            <MapPin className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />

                            {showSuggestions && addressSuggestions.length > 0 && (
                              <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-auto">
                                {addressSuggestions.map((suggestion, index) => (
                                  <button
                                    key={index}
                                    type="button"
                                    className="w-full px-4 py-3 text-left text-sm hover:bg-blue-50 focus:bg-blue-50 focus:outline-none border-b border-slate-100 last:border-b-0 transition-colors"
                                    onClick={() => {
                                      updateParty(activePartyIndex, 'address', suggestion);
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
                            )}
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="specialHandling">Special Handling / Requirements</Label>
                          <Textarea
                            id="specialHandling"
                            value={parties[activePartyIndex]?.specialHandling || ''}
                            onChange={(e) => updateParty(activePartyIndex, 'specialHandling', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="physicalDescription">Physical Description / Helpful Notes</Label>
                          <Textarea
                            id="physicalDescription"
                            value={parties[activePartyIndex]?.physicalDescription || ''}
                            onChange={(e) => updateParty(activePartyIndex, 'physicalDescription', e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Service Options for this Party */}
                      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <Label className="text-base font-medium mb-4 block">Service Options for {parties[activePartyIndex]?.name || `Party ${activePartyIndex + 1}`}</Label>

                        {/* Speed of Service */}
                        <div className="mb-6">
                          <Label className="text-sm font-medium mb-3 block">Speed of Service</Label>
                          <RadioGroup
                            value={parties[activePartyIndex]?.serviceOptions.speed || 'standard'}
                            onValueChange={(value: 'standard' | 'rush') =>
                              updatePartyServiceOption(activePartyIndex, 'speed', value)
                            }
                            className="grid grid-cols-2 gap-4"
                          >
                            <div className="flex items-center space-x-2 p-3 border rounded-lg bg-white">
                              <RadioGroupItem value="standard" id={`standard-${activePartyIndex}`} />
                              <Label htmlFor={`standard-${activePartyIndex}`} className="flex items-center">
                                <Clock className="h-4 w-4 mr-2" />
                                Standard
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2 p-3 border rounded-lg bg-white">
                              <RadioGroupItem value="rush" id={`rush-${activePartyIndex}`} />
                              <Label htmlFor={`rush-${activePartyIndex}`} className="flex items-center text-red-600">
                                <Clock className="h-4 w-4 mr-2" />
                                Rush (+$50)
                              </Label>
                            </div>
                          </RadioGroup>
                        </div>

                        {/* Additional Services */}
                        <div className="space-y-4">
                          <Label className="text-sm font-medium">Additional Services</Label>

                          {/* Skiptracing */}
                          <div className="flex items-start space-x-3 p-3 border rounded-lg bg-white">
                            <Checkbox
                              id={`skiptracing-${activePartyIndex}`}
                              checked={parties[activePartyIndex]?.serviceOptions.skiptracing || false}
                              onCheckedChange={(checked) =>
                                updatePartyServiceOption(activePartyIndex, 'skiptracing', !!checked)
                              }
                            />
                            <div className="flex-1">
                              <Label htmlFor={`skiptracing-${activePartyIndex}`} className="font-medium">Skiptracing (+$25)</Label>
                              <p className="text-sm text-slate-600">
                                Authorizes automatic skiptracing in the event of a bad address.
                              </p>
                            </div>
                          </div>

                          {/* Mailing */}
                          <div className="border rounded-lg bg-white">
                            <div className="flex items-start space-x-3 p-3">
                              <Checkbox
                                id={`mailing-${activePartyIndex}`}
                                checked={parties[activePartyIndex]?.serviceOptions.mailing || false}
                                onCheckedChange={(checked) =>
                                  updatePartyServiceOption(activePartyIndex, 'mailing', !!checked)
                                }
                              />
                              <div className="flex-1">
                                <Label htmlFor={`mailing-${activePartyIndex}`} className="font-medium">Mailing</Label>
                                <p className="text-sm text-slate-600">
                                  Ensure due diligence by adding mailing to your serve job.
                                </p>
                              </div>
                            </div>

                            {parties[activePartyIndex]?.serviceOptions.mailing && (
                              <div className="px-3 pb-3 border-t bg-slate-50">
                                <div className="pt-3 space-y-3">
                                  <div>
                                    <Label className="text-xs font-medium mb-2 block">When should we mail the documents?</Label>
                                    <RadioGroup
                                      value={parties[activePartyIndex]?.serviceOptions.mailingOptions.timing}
                                      onValueChange={(value: 'successful' | 'unsuccessful' | 'always') =>
                                        updatePartyServiceOption(activePartyIndex, 'mailingOptions.timing', value)
                                      }
                                      className="space-y-1"
                                    >
                                      <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="successful" id={`mail_successful-${activePartyIndex}`} />
                                        <Label htmlFor={`mail_successful-${activePartyIndex}`} className="text-xs">Mail on successful serve</Label>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="unsuccessful" id={`mail_unsuccessful-${activePartyIndex}`} />
                                        <Label htmlFor={`mail_unsuccessful-${activePartyIndex}`} className="text-xs">Mail on unsuccessful serve</Label>
                                      </div>
                                      <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="always" id={`mail_always-${activePartyIndex}`} />
                                        <Label htmlFor={`mail_always-${activePartyIndex}`} className="text-xs">Always mail regardless of result</Label>
                                      </div>
                                    </RadioGroup>
                                  </div>

                                  <div>
                                    <Label className="text-xs font-medium mb-2 block">Mailing Method:</Label>
                                    <RadioGroup
                                      value={parties[activePartyIndex]?.serviceOptions.mailingOptions.method}
                                      onValueChange={(value: 'first_class' | 'certified') =>
                                        updatePartyServiceOption(activePartyIndex, 'mailingOptions.method', value)
                                      }
                                      className="space-y-2"
                                    >
                                      <div className="flex items-center space-x-2 p-2 border rounded">
                                        <RadioGroupItem value="first_class" id={`first_class-${activePartyIndex}`} />
                                        <div className="flex-1">
                                          <Label htmlFor={`first_class-${activePartyIndex}`} className="font-medium text-xs">First Class $5</Label>
                                          <p className="text-xs text-slate-600">Economical delivery within 1-3 days</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center space-x-2 p-2 border rounded">
                                        <RadioGroupItem value="certified" id={`certified-${activePartyIndex}`} />
                                        <div className="flex-1">
                                          <Label htmlFor={`certified-${activePartyIndex}`} className="font-medium text-xs">Certified $25</Label>
                                          <p className="text-xs text-slate-600">Requires signature and provides tracking</p>
                                        </div>
                                      </div>
                                    </RadioGroup>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Witness Fee */}
                          <div className="border rounded-lg bg-white">
                            <div className="flex items-start space-x-3 p-3">
                              <Checkbox
                                id={`witnessFee-${activePartyIndex}`}
                                checked={parties[activePartyIndex]?.serviceOptions.witnessFee || false}
                                onCheckedChange={(checked) =>
                                  updatePartyServiceOption(activePartyIndex, 'witnessFee', !!checked)
                                }
                              />
                              <div className="flex-1">
                                <Label htmlFor={`witnessFee-${activePartyIndex}`} className="font-medium">Witness Fee</Label>
                                <p className="text-sm text-slate-600">
                                  Add a witness fee check along with your subpoena service.
                                </p>
                              </div>
                            </div>

                            {parties[activePartyIndex]?.serviceOptions.witnessFee && (
                              <div className="px-3 pb-3 border-t bg-slate-50">
                                <div className="pt-3 space-y-2">
                                  <div>
                                    <Label htmlFor={`witnessAmount-${activePartyIndex}`} className="text-xs font-medium">Enter amount:</Label>
                                    <div className="mt-1 relative">
                                      <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-slate-500 text-sm">$</span>
                                      <Input
                                        id={`witnessAmount-${activePartyIndex}`}
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={parties[activePartyIndex]?.serviceOptions.witnessOptions.amount || ''}
                                        onChange={(e) =>
                                          updatePartyServiceOption(activePartyIndex, 'witnessOptions.amount', parseFloat(e.target.value) || 0)
                                        }
                                        className="pl-6 text-sm"
                                        placeholder="Enter amount"
                                        size="sm"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* eFile Return */}
                          <div className="flex items-start space-x-3 p-3 border rounded-lg bg-white">
                            <Checkbox
                              id={`eFileReturn-${activePartyIndex}`}
                              checked={parties[activePartyIndex]?.serviceOptions.eFileReturn || false}
                              onCheckedChange={(checked) =>
                                updatePartyServiceOption(activePartyIndex, 'eFileReturn', !!checked)
                              }
                            />
                            <div className="flex-1">
                              <Label htmlFor={`eFileReturn-${activePartyIndex}`} className="font-medium">eFile Return of Service (+$10)</Label>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-4 pt-4 border-t">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            console.log('Adding new party, current parties:', parties);
                            addParty();
                          }}
                          className="bg-blue-50 hover:bg-blue-100 border-blue-200"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Another Party
                        </Button>

                        <div className="text-sm text-slate-600">
                          Party {activePartyIndex + 1} of {parties.length}
                        </div>

                        {parties.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => removeParty(activePartyIndex)}
                            className="text-red-600 hover:text-red-700 border-red-200"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove Party
                          </Button>
                        )}
                      </div>
                    </div>



                    {/* Additional Services */}
                    <div className="space-y-4">
                      {/* Skiptracing */}
                      <div className="flex items-start space-x-3 p-4 border rounded-lg">
                        <Checkbox
                          id="skiptracing"
                          checked={serviceDetails.additionalServices.skiptracing}
                          onCheckedChange={(checked) => 
                            setServiceDetails(prev => ({
                              ...prev,
                              additionalServices: { ...prev.additionalServices, skiptracing: !!checked }
                            }))
                          }
                        />
                        <div className="flex-1">
                          <Label htmlFor="skiptracing" className="font-medium">Skiptracing (+$25)</Label>
                          <p className="text-sm text-slate-600">
                            This option authorizes Allegiance Legal to run a $75 skiptracing automatically in the event of a bad address.
                          </p>
                        </div>
                      </div>

                      {/* Mailing */}
                      <div className="border rounded-lg">
                        <div className="flex items-start space-x-3 p-4">
                          <Checkbox
                            id="mailing"
                            checked={serviceDetails.additionalServices.mailing}
                            onCheckedChange={(checked) => {
                              setServiceDetails(prev => ({
                                ...prev,
                                additionalServices: { ...prev.additionalServices, mailing: !!checked }
                              }));
                              if (checked) {
                                setExpandedServices(prev => ({ ...prev, mailing: true }));
                              }
                            }}
                          />
                          <div className="flex-1">
                            <Label htmlFor="mailing" className="font-medium">Mailing</Label>
                            <p className="text-sm text-slate-600">
                              Ensure due diligence by adding mailing to your serve job.
                            </p>
                          </div>
                        </div>

                        {serviceDetails.additionalServices.mailing && (
                          <div className="px-4 pb-4 border-t bg-slate-50">
                            <div className="pt-4 space-y-4">
                              <div>
                                <Label className="text-sm font-medium mb-3 block">When should we mail the documents?</Label>
                                <RadioGroup
                                  value={serviceDetails.additionalServices.mailingOptions?.timing}
                                  onValueChange={(value: 'successful' | 'unsuccessful' | 'always') =>
                                    setServiceDetails(prev => ({
                                      ...prev,
                                      additionalServices: {
                                        ...prev.additionalServices,
                                        mailingOptions: {
                                          ...prev.additionalServices.mailingOptions!,
                                          timing: value
                                        }
                                      }
                                    }))
                                  }
                                  className="space-y-2"
                                >
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="successful" id="mail_successful" />
                                    <Label htmlFor="mail_successful" className="text-sm">Mail on successful serve</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="unsuccessful" id="mail_unsuccessful" />
                                    <Label htmlFor="mail_unsuccessful" className="text-sm">Mail on unsuccessful serve</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="always" id="mail_always" />
                                    <Label htmlFor="mail_always" className="text-sm">Always mail regardless of result</Label>
                                  </div>
                                </RadioGroup>
                              </div>

                              <div>
                                <Label className="text-sm font-medium mb-3 block">Mailing Method:</Label>
                                <RadioGroup
                                  value={serviceDetails.additionalServices.mailingOptions?.method}
                                  onValueChange={(value: 'first_class' | 'certified') =>
                                    setServiceDetails(prev => ({
                                      ...prev,
                                      additionalServices: {
                                        ...prev.additionalServices,
                                        mailingOptions: {
                                          ...prev.additionalServices.mailingOptions!,
                                          method: value
                                        }
                                      }
                                    }))
                                  }
                                  className="space-y-3"
                                >
                                  <div className="flex items-center space-x-2 p-3 border rounded">
                                    <RadioGroupItem value="first_class" id="first_class" />
                                    <div className="flex-1">
                                      <Label htmlFor="first_class" className="font-medium">First Class $5</Label>
                                      <p className="text-xs text-slate-600">This economical solution provides consistent delivery of key documents within an estimated 1 to 3 days</p>
                                    </div>
                                  </div>

                                  <div className="flex items-center space-x-2 p-3 border rounded">
                                    <RadioGroupItem value="certified" id="certified" />
                                    <div className="flex-1">
                                      <Label htmlFor="certified" className="font-medium">Certified $25</Label>
                                      <p className="text-xs text-slate-600">For maximum delivery assurance, certified mail is used to require the recipient's signature, deliver secure handling, and provide detailed tracking and proof of delivery.</p>
                                    </div>
                                  </div>
                                </RadioGroup>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Witness Fee */}
                      <div className="border rounded-lg">
                        <div className="flex items-start space-x-3 p-4">
                          <Checkbox
                            id="witnessFee"
                            checked={serviceDetails.additionalServices.witnessFee}
                            onCheckedChange={(checked) => {
                              setServiceDetails(prev => ({
                                ...prev,
                                additionalServices: { ...prev.additionalServices, witnessFee: !!checked }
                              }));
                              if (checked) {
                                setExpandedServices(prev => ({ ...prev, witnessFee: true }));
                              }
                            }}
                          />
                          <div className="flex-1">
                            <Label htmlFor="witnessFee" className="font-medium">Witness Fee</Label>
                            <p className="text-sm text-slate-600">
                              Add a witness fee check along with your subpoena service. Enter a specific amount.
                            </p>
                          </div>
                        </div>

                        {serviceDetails.additionalServices.witnessFee && (
                          <div className="px-4 pb-4 border-t bg-slate-50">
                            <div className="pt-4 space-y-3">
                              <div>
                                <Label htmlFor="witnessAmount" className="text-sm font-medium">Enter amount:</Label>
                                <div className="mt-1 relative">
                                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
                                  <Input
                                    id="witnessAmount"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={serviceDetails.additionalServices.witnessOptions?.amount || ''}
                                    onChange={(e) =>
                                      setServiceDetails(prev => ({
                                        ...prev,
                                        additionalServices: {
                                          ...prev.additionalServices,
                                          witnessOptions: {
                                            ...prev.additionalServices.witnessOptions!,
                                            amount: parseFloat(e.target.value) || 0
                                          }
                                        }
                                      }))
                                    }
                                    className="pl-8"
                                    placeholder="Enter amount"
                                  />
                                </div>
                              </div>
                              <div>
                                <Label htmlFor="witnessDescription" className="text-sm font-medium">Description (optional):</Label>
                                <Textarea
                                  id="witnessDescription"
                                  value={serviceDetails.additionalServices.witnessOptions?.description || ''}
                                  onChange={(e) =>
                                    setServiceDetails(prev => ({
                                      ...prev,
                                      additionalServices: {
                                        ...prev.additionalServices,
                                        witnessOptions: {
                                          ...prev.additionalServices.witnessOptions!,
                                          description: e.target.value
                                        }
                                      }
                                    }))
                                  }
                                  placeholder="Additional details about the witness fee..."
                                  rows={2}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* eFile Return */}
                      <div className="flex items-start space-x-3 p-4 border rounded-lg">
                        <Checkbox
                          id="eFileReturn"
                          checked={serviceDetails.additionalServices.eFileReturn}
                          onCheckedChange={(checked) => 
                            setServiceDetails(prev => ({
                              ...prev,
                              additionalServices: { ...prev.additionalServices, eFileReturn: !!checked }
                            }))
                          }
                        />
                        <div className="flex-1">
                          <Label htmlFor="eFileReturn" className="font-medium">eFile Return of Service (+$10)</Label>
                        </div>
                      </div>
                    </div>

                    {/* Digital Services */}
                    <div>
                      <Label className="text-base font-medium mb-4 block">Digital Service</Label>
                      <div className="space-y-4">
                        <div className="flex items-start space-x-3 p-4 border rounded-lg">
                          <Checkbox
                            id="doorHangerNotice"
                            checked={serviceDetails.digitalServices.doorHangerNotice}
                            onCheckedChange={(checked) => 
                              setServiceDetails(prev => ({
                                ...prev,
                                digitalServices: { ...prev.digitalServices, doorHangerNotice: !!checked }
                              }))
                            }
                          />
                          <div className="flex-1">
                            <Label htmlFor="doorHangerNotice" className="font-medium">Door Hanger Notice</Label>
                            <p className="text-sm text-slate-600">
                              When traditional service attempts are made but the party is not reached, Allegiance Legal Solutions offers a Digital Service of Process alternative.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start space-x-3 p-4 border rounded-lg">
                          <Checkbox
                            id="emailDigitalService"
                            checked={serviceDetails.digitalServices.emailDigitalService}
                            onCheckedChange={(checked) => 
                              setServiceDetails(prev => ({
                                ...prev,
                                digitalServices: { ...prev.digitalServices, emailDigitalService: !!checked }
                              }))
                            }
                          />
                          <div className="flex-1">
                            <Label htmlFor="emailDigitalService" className="font-medium">Email Digital Service</Label>
                            <p className="text-sm text-slate-600">
                              Continued litigation requires time-sensitive service completion. Allegiance Legal Solutions offers an Email Digital Service alternative.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>


                  </div>
                )}

                {/* Step 2: Contact Information */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div>
                      <Label className="text-base font-medium mb-4 block">How can we contact you?</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="firstName">First Name *</Label>
                          <Input
                            id="firstName"
                            value={contactInfo.firstName}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, firstName: e.target.value }))}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName">Last Name *</Label>
                          <Input
                            id="lastName"
                            value={contactInfo.lastName}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, lastName: e.target.value }))}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="company">Company or firm</Label>
                          <Input
                            id="company"
                            value={contactInfo.company}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, company: e.target.value }))}
                            placeholder="Enter your company or firm name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="phone">Phone Number *</Label>
                          <Input
                            id="phone"
                            type="tel"
                            value={contactInfo.phone}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="(555) 000-0000"
                            required
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label htmlFor="email">Email Address *</Label>
                          <Input
                            id="email"
                            type="email"
                            value={contactInfo.email}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, email: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label htmlFor="mailingAddress">Mailing Address *</Label>
                          <Input
                            id="mailingAddress"
                            value={contactInfo.mailingAddress}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, mailingAddress: e.target.value }))}
                            placeholder="Full mailing address for legal documents"
                            required
                          />
                          <p className="text-sm text-slate-500 mt-1">Required for mailing legal documents</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Place Order */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium mb-4">Place Your Order</h3>
                      
                      <div className="space-y-4">
                        <div>
                          <Label className="font-medium">Service Documents</Label>
                          <p className="text-sm text-slate-600">
                            We serve your documents in compliance with the applicable rules of civil procedure for the court listed in your judgment.
                          </p>
                        </div>

                        <div>
                          <Label className="font-medium">Service Attempts</Label>
                          <p className="text-sm text-slate-600">
                            Allegiance Legal Solutions process servers will typically make 3 to 5 delivery attempts per week. The first attempt is usually made within 48 hours of receiving your documents. Allegiance will notify you of the likelihood of successful delivery.
                          </p>
                        </div>

                        <div>
                          <Label className="font-medium">After Service is Complete</Label>
                          <p className="text-sm text-slate-600">
                            When service is complete you will receive a signed proof of service via email. Available supplies are downloaded online and secure mailing Allegiance Legal Solutions will electronically upload them to the proper courthouse, when available.
                          </p>
                        </div>

                        <div>
                          <Label className="font-medium">Pricing Information</Label>
                          <p className="text-sm text-slate-600">
                            Pricing is calculated per address, per individual, and per case.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation buttons */}
                <div className="flex justify-between pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={prevStep}
                    disabled={currentStep === 1}
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Previous
                  </Button>

                  {currentStep < 3 ? (
                    <Button onClick={nextStep}>
                      Next Step
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : (
                    <Button 
                      onClick={handleSubmit} 
                      disabled={isSubmitting}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isSubmitting ? 'Placing Order...' : 'Place Order'}
                    </Button>
                  )}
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
                    <span>Process Service</span>
                    <span>${pricing.subtotal.toFixed(2)}</span>
                  </div>

                  {serviceDetails.serviceSpeed === 'rush' && (
                    <div className="flex justify-between text-sm text-orange-600">
                      <span>Rush Service</span>
                      <span>+${pricing.rushDelivery.toFixed(2)}</span>
                    </div>
                  )}

                  {serviceDetails.additionalServices.skiptracing && (
                    <div className="flex justify-between text-sm">
                      <span>Skiptracing</span>
                      <span>+$25.00</span>
                    </div>
                  )}

                  {serviceDetails.additionalServices.mailing && (
                    <div className="flex justify-between text-sm">
                      <span>
                        Mailing ({serviceDetails.additionalServices.mailingOptions?.method === 'certified' ? 'Certified' : 'First Class'})
                      </span>
                      <span>+${serviceDetails.additionalServices.mailingOptions?.method === 'certified' ? '25.00' : '5.00'}</span>
                    </div>
                  )}

                  {serviceDetails.additionalServices.witnessFee && serviceDetails.additionalServices.witnessOptions?.amount && serviceDetails.additionalServices.witnessOptions.amount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Witness Fee</span>
                      <span>+${serviceDetails.additionalServices.witnessOptions.amount.toFixed(2)}</span>
                    </div>
                  )}

                  {serviceDetails.additionalServices.eFileReturn && (
                    <div className="flex justify-between text-sm">
                      <span>eFile Return</span>
                      <span>+$10.00</span>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between font-medium text-lg">
                  <span>Total:</span>
                  <span className="text-blue-600">${pricing.total.toFixed(2)}</span>
                </div>

                {serviceDetails.documents.length > 0 && (
                  <div className="pt-2 border-t">
                    <p className="text-xs text-green-600 mb-2">✓ {serviceDetails.documents.length} document(s) uploaded</p>
                  </div>
                )}

                {serviceDetails.documentAnalysis?.processingComplete && (
                  <div className="pt-2">
                    <p className="text-xs text-blue-600">🤖 AI Analysis Complete</p>
                    <p className="text-xs text-slate-500">Case info auto-extracted</p>
                  </div>
                )}

                <p className="text-xs text-slate-500">
                  Rates may vary in certain geographical or rural locations.
                  AI document analysis helps ensure accurate case setup.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobCreate;
