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
  AlertCircle,
  Zap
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

  // Auto-populate contact info from ServeManager
  useEffect(() => {
    const fetchUserCompanyData = async () => {
      if (!user?.email) return;

      try {
        const response = await fetch(`/api/servemanager/companies?clientEmail=${encodeURIComponent(user.email)}`);
        const data = await response.json();

        if (data.success && data.companies && data.companies.length > 0) {
          const company = data.companies[0];

          // Find the current user's contact in the company
          const userContact = company.contacts?.find((contact: any) =>
            contact.email.toLowerCase() === user.email.toLowerCase()
          );

          if (userContact) {
            // Get the primary address
            const primaryAddress = company.addresses?.find((addr: any) => addr.primary) || company.addresses?.[0];
            let addressString = '';
            if (primaryAddress) {
              const parts = [
                primaryAddress.address1,
                primaryAddress.city,
                primaryAddress.state,
                primaryAddress.postal_code
              ].filter(part => part && part.trim());
              addressString = parts.join(', ');
            }

            setContactInfo({
              firstName: userContact.first_name || user.name.split(' ')[0] || '',
              lastName: userContact.last_name || user.name.split(' ').slice(1).join(' ') || '',
              company: company.name || user.company || '',
              email: userContact.email || user.email || '',
              phone: userContact.phone || '',
              mailingAddress: addressString
            });
          }
        }
      } catch (error) {
        console.error('Failed to fetch user company data for auto-population:', error);
        // Keep default values if fetch fails
      }
    };

    fetchUserCompanyData();
  }, [user]);

  const [pricing, setPricing] = useState<PricingBreakdown>({
    subtotal: 95.00,
    rushDelivery: 0,
    additionalServices: 0,
    total: 95.00
  });

  // Hierarchical ZIP code pricing zones (should match AdminPricing configuration)
  const pricingZones = [
    // State-level zones
    {
      id: 'ca-state',
      name: 'California (Statewide)',
      parentZoneId: undefined,
      stateCode: 'CA',
      zipCodes: [] as string[],
      zipRanges: ['90000-96199'],
      baseFee: 110.00,
      rushFee: 60.00,
      skiptraceFee: 30.00,
      mailingFee: 18.00,
      witnessFee: 120.00,
      efileFee: 12.00
    },
    {
      id: 'tx-state',
      name: 'Texas (Statewide)',
      parentZoneId: undefined,
      stateCode: 'TX',
      zipCodes: [] as string[],
      zipRanges: ['73301-88595'],
      baseFee: 95.00,
      rushFee: 50.00,
      skiptraceFee: 25.00,
      mailingFee: 15.00,
      witnessFee: 100.00,
      efileFee: 10.00
    },
    // Regional zones within California (higher priority than state)
    {
      id: 'ca-la-metro',
      name: 'Los Angeles Metro',
      parentZoneId: 'ca-state',
      stateCode: 'CA',
      zipCodes: ['90210', '90028', '90069', '90024', '90212'],
      baseFee: 125.00,
      rushFee: 70.00,
      skiptraceFee: 35.00,
      mailingFee: 20.00,
      witnessFee: 130.00,
      efileFee: 15.00
    },
    {
      id: 'ca-sf-bay',
      name: 'San Francisco Bay Area',
      parentZoneId: 'ca-state',
      stateCode: 'CA',
      zipCodes: ['94102', '94114', '94133', '94105', '95112'],
      baseFee: 130.00,
      rushFee: 75.00,
      skiptraceFee: 40.00,
      mailingFee: 22.00,
      witnessFee: 140.00,
      efileFee: 18.00
    },
    // Regional zones within Texas
    {
      id: 'tx-austin',
      name: 'Austin Metro',
      parentZoneId: 'tx-state',
      stateCode: 'TX',
      zipCodes: ['78701', '78704', '78705', '78717'],
      baseFee: 105.00,
      rushFee: 55.00,
      skiptraceFee: 28.00,
      mailingFee: 17.00,
      witnessFee: 110.00,
      efileFee: 12.00
    },
    {
      id: 'tx-rural',
      name: 'Texas Rural Areas',
      parentZoneId: 'tx-state',
      stateCode: 'TX',
      zipCodes: ['78758', '78738', '78620', '78645'],
      baseFee: 140.00,
      rushFee: 80.00,
      skiptraceFee: 40.00,
      mailingFee: 25.00,
      witnessFee: 160.00,
      efileFee: 20.00
    }
  ];

  // Default pricing for ZIP codes not in any zone (should match AdminPricing default)
  const defaultPricing = {
    baseFee: 95.00,
    rushFee: 50.00,
    skiptraceFee: 25.00,
    mailingFee: 15.00,
    witnessFee: 100.00,
    efileFee: 10.00
  };

  // Extract ZIP code and state from address
  const extractAddressInfo = (address: string): { zipCode: string | null; state: string | null } => {
    const zipMatch = address.match(/\b\d{5}(-\d{4})?\b/);
    const stateMatch = address.match(/,\s*([A-Z]{2})\s*\d{5}/);

    return {
      zipCode: zipMatch ? zipMatch[0].split('-')[0] : null,
      state: stateMatch ? stateMatch[1] : null
    };
  };

  // Check if ZIP code is in range
  const isZipInRange = (zipCode: string, ranges: string[]): boolean => {
    const zip = parseInt(zipCode);
    return ranges.some(range => {
      const [start, end] = range.split('-').map(Number);
      return zip >= start && zip <= end;
    });
  };

  // Get pricing for a ZIP code with hierarchical lookup
  const getPricingForZipCode = (zipCode: string | null, state: string | null) => {
    if (!zipCode) return defaultPricing;

    // First, look for specific ZIP code matches (most specific)
    const specificZone = pricingZones.find(zone =>
      zone.zipCodes.includes(zipCode)
    );
    if (specificZone) return specificZone;

    // Then, look for state-level zones with ZIP ranges
    const stateZone = pricingZones.find(zone =>
      zone.stateCode === state &&
      zone.zipRanges &&
      isZipInRange(zipCode, zone.zipRanges)
    );
    if (stateZone) return stateZone;

    // Default fallback
    return defaultPricing;
  };

  // Calculate pricing based on selections for all parties
  const calculatePricing = () => {
    let totalSubtotal = 0;
    let totalRushDelivery = 0;
    let totalAdditionalServices = 0;

    parties.forEach(party => {
      // Extract ZIP code and state from party address
      const { zipCode, state } = extractAddressInfo(party.address);
      const pricing = getPricingForZipCode(zipCode, state);

      // Base service fee per party (based on ZIP code zone)
      totalSubtotal += pricing.baseFee;

      // Rush delivery per party (based on ZIP code zone)
      if (party.serviceOptions.speed === 'rush') {
        totalRushDelivery += pricing.rushFee;
      }

      // Additional services per party (based on ZIP code zone)
      if (party.serviceOptions.skiptracing) {
        totalAdditionalServices += pricing.skiptraceFee;
      }

      if (party.serviceOptions.mailing) {
        const mailingFee = party.serviceOptions.mailingOptions.method === 'certified'
          ? pricing.mailingFee + 10.00 // Add certified mail premium
          : pricing.mailingFee;
        totalAdditionalServices += mailingFee;
      }

      if (party.serviceOptions.witnessFee) {
        const witnessFee = party.serviceOptions.witnessOptions.amount || pricing.witnessFee;
        totalAdditionalServices += witnessFee;
      }

      if (party.serviceOptions.eFileReturn) {
        totalAdditionalServices += pricing.efileFee;
      }
    });

    const total = totalSubtotal + totalRushDelivery + totalAdditionalServices;

    setPricing({
      subtotal: totalSubtotal,
      rushDelivery: totalRushDelivery,
      additionalServices: totalAdditionalServices,
      total
    });
  };

  // Address autocomplete functionality
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Debounce address search to improve performance
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  const handleAddressSearch = (query: string) => {
    // Clear existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    if (query.length < 3) {
      setAddressSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    // Debounce the API call by 300ms
    const timeout = setTimeout(async () => {
      try {
        // Primary API: Nominatim (OpenStreetMap) - reliable and free
        const encodedQuery = encodeURIComponent(query);

        // Use a simple timeout without AbortController to avoid abort errors
        const nominatimResponse = await Promise.race([
          fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&countrycodes=us&q=${encodedQuery}`, {
            headers: { 'User-Agent': 'ServeManager Address Autocomplete' }
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), 3000)
          )
        ]) as Response;

        if (nominatimResponse.ok) {
          const data = await nominatimResponse.json();
          const suggestions = data.map((item: any) => {
            const addr = item.address || {};
            const parts = [];

            // Build address in standard US format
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
          return;
        }
      } catch (error) {
        console.log('Nominatim API failed, trying fallback...');
      }

      // Fallback: geocode.xyz (simpler, faster response)
      try {
        const encodedQuery = encodeURIComponent(query);
        const geocodeResponse = await Promise.race([
          fetch(`https://geocode.xyz/${encodedQuery}?json=1&region=US&limit=6`),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), 3000)
          )
        ]) as Response;

        if (geocodeResponse.ok) {
          const data = await geocodeResponse.json();
          if (data.suggestions && Array.isArray(data.suggestions)) {
            const suggestions = data.suggestions
              .map((item: any) => item.text || item)
              .filter(addr => addr && typeof addr === 'string')
              .slice(0, 6);
            setAddressSuggestions(suggestions);
            setShowSuggestions(suggestions.length > 0);
            return;
          }
        }
      } catch (error) {
        console.log('Geocode.xyz also failed');
      }

      // Final fallback: show user they can continue typing
      setAddressSuggestions([`Continue typing "${query}" - address validation temporarily unavailable`]);
      setShowSuggestions(true);
    }, 300);

    setSearchTimeout(timeout);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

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

  // Step navigation with validation
  const nextStep = () => {
    if (currentStep === 1) {
      // Validate step 1: documents and parties
      if (serviceDetails.documents.length === 0) {
        toast.error('Please upload at least one document before proceeding');
        return;
      }

      const incompleteParties = parties.filter(party => !party.name?.trim() || !party.address?.trim());
      if (incompleteParties.length > 0) {
        toast.error('Please complete name and address for all parties before proceeding');
        return;
      }

      // Validate address format
      const invalidAddresses = parties.filter(party => {
        if (!party.address?.trim()) return false;
        const addressParts = party.address.split(',');
        const hasZip = /\b\d{5}(?:-\d{4})?\b/.test(party.address);
        return addressParts.length < 2 || !hasZip;
      });

      if (invalidAddresses.length > 0) {
        toast.error('Please ensure all addresses include city, state, and ZIP code (e.g., "123 Main St, Austin, TX 78701")');
        return;
      }
    }

    if (currentStep === 2) {
      // Validate step 2: contact information
      const missingFields = [];
      if (!contactInfo.firstName?.trim()) missingFields.push('First Name');
      if (!contactInfo.lastName?.trim()) missingFields.push('Last Name');
      if (!contactInfo.email?.trim()) missingFields.push('Email');
      if (!contactInfo.phone?.trim()) missingFields.push('Phone');
      if (!contactInfo.mailingAddress?.trim()) missingFields.push('Mailing Address');

      if (missingFields.length > 0) {
        toast.error(`Please complete these required fields: ${missingFields.join(', ')}`);
        return;
      }

      // Validate email format
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo.email)) {
        toast.error('Please enter a valid email address');
        return;
      }

      // Validate phone format
      if (contactInfo.phone.replace(/\D/g, '').length < 10) {
        toast.error('Please enter a valid phone number (at least 10 digits)');
        return;
      }
    }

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
      // Enhanced validation for all required fields
      if (serviceDetails.documents.length === 0) {
        toast.error('Please upload at least one document to proceed');
        setCurrentStep(1);
        return;
      }

      // Validate contact information with specific field checks
      const missingContactFields = [];
      if (!contactInfo.firstName?.trim()) missingContactFields.push('First Name');
      if (!contactInfo.lastName?.trim()) missingContactFields.push('Last Name');
      if (!contactInfo.email?.trim()) missingContactFields.push('Email');
      if (!contactInfo.phone?.trim()) missingContactFields.push('Phone');
      if (!contactInfo.mailingAddress?.trim()) missingContactFields.push('Mailing Address');

      if (missingContactFields.length > 0) {
        toast.error(`Please complete these required contact fields: ${missingContactFields.join(', ')}`);
        setCurrentStep(2);
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contactInfo.email)) {
        toast.error('Please enter a valid email address');
        setCurrentStep(2);
        return;
      }

      // Validate phone format (basic US phone number)
      const phoneRegex = /^[\d\s\(\)\-\.\+]+$/;
      if (!phoneRegex.test(contactInfo.phone) || contactInfo.phone.replace(/\D/g, '').length < 10) {
        toast.error('Please enter a valid phone number (at least 10 digits)');
        setCurrentStep(2);
        return;
      }

      // Enhanced validation for all parties
      const invalidParties = [];
      parties.forEach((party, index) => {
        const issues = [];
        if (!party.name?.trim()) issues.push('name');
        if (!party.address?.trim()) issues.push('address');

        // Validate address format (must contain city and state)
        if (party.address?.trim()) {
          const addressParts = party.address.split(',');
          if (addressParts.length < 2) {
            issues.push('complete address (must include city and state)');
          }

          // Check for ZIP code
          const hasZip = /\b\d{5}(?:-\d{4})?\b/.test(party.address);
          if (!hasZip) {
            issues.push('ZIP code in address');
          }
        }

        if (issues.length > 0) {
          invalidParties.push(`Party ${index + 1}: missing ${issues.join(', ')}`);
        }
      });

      if (invalidParties.length > 0) {
        toast.error(`Please complete the following:\n${invalidParties.join('\n')}`);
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

      // Test API connection first
      console.log('Testing ServeManager API connection before job creation...');
      const configResponse = await fetch('/api/servemanager/config');
      const configData = await configResponse.json();

      if (!configData.success || !configData.config.hasServeManagerKey) {
        toast.error('ServeManager API key not configured. Please go to Admin → Settings and configure your API key.');
        return;
      }

      // Test the API key by trying to connect
      console.log('Testing API key validity...');
      const testResponse = await fetch('/api/servemanager/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: 'USE_SAVED', baseUrl: 'https://www.servemanager.com/api' })
      });

      const testResult = await testResponse.json();
      if (!testResult.success) {
        toast.error(`API key test failed: ${testResult.error}. Please check your API key in Admin Settings.`);
        return;
      }

      console.log('API key test passed, proceeding with job creation...');

      // Create separate jobs for each party sequentially to avoid body stream conflicts
      const results = [];
      for (let index = 0; index < parties.length; index++) {
        const party = parties[index];
        // Enhanced address parsing with better validation
        const addressParts = party.address.split(',').map(part => part.trim());

        // Ensure we have at least street, city, state
        if (addressParts.length < 2) {
          throw new Error(`Invalid address format for ${party.name}. Address must include street, city, and state separated by commas.`);
        }

        const streetAddress = addressParts[0];
        const cityPart = addressParts[1];
        const stateZipPart = addressParts[2] || addressParts[1]; // If no third part, state might be in city part

        // Extract state and ZIP from the last part
        let state = '';
        let zipCode = '';

        // Look for patterns like "TX 78758", "Texas 78758", "78758", etc.
        const stateZipMatch = stateZipPart.match(/^(.+?)\s+(\d{5}(?:-\d{4})?)$/) ||
                             stateZipPart.match(/^(\d{5}(?:-\d{4})?)$/) ||
                             stateZipPart.match(/^([A-Za-z\s]+)\s+(\d{5}(?:-\d{4})?)$/);

        if (stateZipMatch) {
          if (stateZipMatch[2]) {
            // Format: "State ZIP"
            state = stateZipMatch[1].trim();
            zipCode = stateZipMatch[2];
          } else {
            // Format: "ZIP" only
            zipCode = stateZipMatch[1];
            // Try to extract state from city part
            const cityStateMatch = cityPart.match(/^(.+?)\s+([A-Z]{2})$/);
            if (cityStateMatch) {
              state = cityStateMatch[2];
            }
          }
        } else {
          // No ZIP found, treat as state only
          state = stateZipPart;
        }

        // If no ZIP found yet, search the entire address
        if (!zipCode) {
          const zipMatches = party.address.match(/\b(\d{5}(?:-\d{4})?)\b/g);
          if (zipMatches) {
            // Take the last ZIP code found (most likely to be correct)
            zipCode = zipMatches[zipMatches.length - 1];
          }
        }

        // Convert full state names to abbreviations
        const stateAbbreviations: {[key: string]: string} = {
          'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR', 'california': 'CA',
          'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE', 'florida': 'FL', 'georgia': 'GA',
          'hawaii': 'HI', 'idaho': 'ID', 'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA',
          'kansas': 'KS', 'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
          'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS', 'missouri': 'MO',
          'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
          'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH',
          'oklahoma': 'OK', 'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
          'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT', 'vermont': 'VT',
          'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV', 'wisconsin': 'WI', 'wyoming': 'WY'
        };

        const stateKey = state.toLowerCase().trim();
        if (stateAbbreviations[stateKey]) {
          state = stateAbbreviations[stateKey];
        } else if (state.length > 2) {
          // If state is not recognized and longer than 2 chars, default to TX
          console.warn(`Unrecognized state name: ${state}, defaulting to TX`);
          state = 'TX';
        }

        // Validate required components
        if (!streetAddress?.trim()) {
          throw new Error(`Missing street address for ${party.name}`);
        }
        if (!cityPart?.trim()) {
          throw new Error(`Missing city for ${party.name}`);
        }
        if (!state?.trim()) {
          throw new Error(`Missing state for ${party.name}`);
        }
        if (!zipCode?.trim()) {
          throw new Error(`Missing ZIP code for ${party.name}`);
        }

        // Validate ZIP code format
        if (!/^\d{5}(-\d{4})?$/.test(zipCode)) {
          throw new Error(`Invalid ZIP code format for ${party.name}: ${zipCode}`);
        }

        console.log('Address parsing result:', {
          original: party.address,
          parsed: {
            street: streetAddress,
            city: cityPart,
            state: state,
            zip: zipCode
          }
        });

        // Use validated components to build job data with all required fields
        const currentDate = new Date();
        const dueDateObj = new Date(currentDate);
        dueDateObj.setDate(currentDate.getDate() + (party.serviceOptions.speed === 'rush' ? 3 : 7));
        const dueDate = dueDateObj.toISOString().split('T')[0]; // Format: YYYY-MM-DD

        const jobData = {
          "type": "job",
          "userEmail": user?.email, // Add logged in user's email for company association
          "client_job_number": `WEB-${Date.now()}-${index + 1}`,
          "due_date": dueDate,
          "service_instructions": party.specialHandling?.trim() || "Standard service during business hours",
          "rush": party.serviceOptions.speed === 'rush',
          "recipient_attributes": {
            "name": party.name.trim(),
            "description": party.physicalDescription?.trim() || "No physical description provided"
          },
          "addresses_attributes": [
            {
              "address1": streetAddress.trim(),
              "city": cityPart.trim(),
              "state": state.trim(),
              "postal_code": zipCode.trim(),
              "primary": true
            }
          ],

          // Include client contact info for automatic company creation
          "client_contact_attributes": {
            "first_name": contactInfo.firstName.trim(),
            "last_name": contactInfo.lastName.trim(),
            "company_name": (contactInfo.company?.trim() || `${contactInfo.firstName.trim()} ${contactInfo.lastName.trim()}`),
            "email": contactInfo.email.trim().toLowerCase(),
            "phone": contactInfo.phone.trim(),
            "mailing_address": contactInfo.mailingAddress.trim()
          }
        };

        console.log(`Submitting job ${index + 1} to ServeManager:`, jobData);

        const response = await fetch('/api/servemanager/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(jobData)
        });

        if (!response.ok) {
          let errorMessage = `Failed to create job for ${party.name}`;
          let errorDetails = '';
          try {
            const errorResult = await response.json();

            // Extract the actual ServeManager error if it's nested
            if (errorResult.error && typeof errorResult.error === 'string') {
              errorMessage = errorResult.error;
            } else if (errorResult.serveManagerError) {
              // Handle nested ServeManager errors with better formatting
              const smError = errorResult.serveManagerError;
              if (smError.errors && Array.isArray(smError.errors)) {
                const validationErrors = smError.errors.map(err => {
                  if (err.source && err.source.pointer) {
                    return `${err.source.pointer}: ${err.detail || err.title}`;
                  }
                  return err.detail || err.title || JSON.stringify(err);
                }).join('; ');
                errorMessage = `ServeManager validation errors: ${validationErrors}`;
              } else if (smError.error) {
                errorMessage = `ServeManager error: ${smError.error}`;
              } else {
                errorMessage = `ServeManager error: ${JSON.stringify(smError)}`;
              }
            }

            errorDetails = JSON.stringify(errorResult, null, 2);

            // Provide specific guidance for common API configuration issues
            if (response.status === 400 && errorMessage.includes('API key not configured')) {
              errorMessage = 'ServeManager API key not configured. Please go to Admin → Settings to configure your API key before creating jobs.';
            } else if (response.status === 401 && errorMessage.includes('Authentication failed')) {
              errorMessage = 'ServeManager API key is invalid. Please verify your API key in Admin → Settings.';
            } else if (response.status === 400 && errorMessage.includes('Missing required fields')) {
              errorMessage = 'Required information is missing. Please ensure all party names and addresses are complete.';
            } else if (response.status === 400 && errorMessage.includes('validation errors')) {
              // Keep the detailed validation error message as-is
              errorMessage = errorMessage;
            }
          } catch (parseError) {
            // If we can't parse error response, use status text
            errorMessage = `${errorMessage}: ${response.status} ${response.statusText}`;
            try {
              errorDetails = await response.text();
            } catch {
              errorDetails = 'No response body';
            }

            // Provide guidance for common HTTP status codes even without JSON response
            if (response.status === 400) {
              errorMessage = 'Invalid request format. Please check that all required fields are completed correctly.';
            } else if (response.status === 401) {
              errorMessage = 'Authentication failed. Please verify your ServeManager API key in Admin → Settings.';
            } else if (response.status === 404) {
              errorMessage = 'ServeManager API endpoint not found. Please check your API configuration in Admin → Settings.';
            }
          }

          console.error('Job creation failed with details:', {
            status: response.status,
            statusText: response.statusText,
            errorMessage,
            errorDetails: typeof errorDetails === 'string' ? errorDetails : JSON.stringify(errorDetails, null, 2),
            jobDataSent: JSON.stringify(jobData, null, 2)
          });

          // Also log in a format that won't show [object Object]
          console.error('Error details (formatted):', JSON.stringify({
            status: response.status,
            statusText: response.statusText,
            errorMessage,
            errorDetails,
            jobDataSent: jobData
          }, null, 2));
          throw new Error(errorMessage);
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error || `Failed to create job for ${party.name}`);
        }

        // Upload documents using the uploads endpoint if job creation was successful
        console.log('Checking document upload conditions:', {
          hasJobId: !!result.data?.id,
          jobId: result.data?.id,
          documentsLength: serviceDetails.documents.length,
          documentsArray: serviceDetails.documents
        });

        if (result.data?.id && serviceDetails.documents.length > 0) {
          console.log(`Uploading ${serviceDetails.documents.length} documents to job ${result.data.id}...`);

          try {
            // Create attachments for the job
            const uploadsPayload = {
              data: {
                type: "document_to_be_served",
                visibility: ["client", "server"],
                attachments_attributes: serviceDetails.documents.map((file, docIndex) => ({
                  title: file.name || `Document ${docIndex + 1}`,
                  file_name: file.name,
                  upload_type: "document_to_be_served",
                  affidavit: false,
                  signed: false,
                  received_at: new Date().toISOString()
                }))
              }
            };

            console.log('Creating document attachments:', uploadsPayload);

            const uploadsResponse = await fetch(`/api/servemanager/jobs/${result.data.id}/uploads`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(uploadsPayload)
            });

            if (!uploadsResponse.ok) {
              const uploadsError = await uploadsResponse.text();
              console.error('Failed to create document attachments:', uploadsError);
              throw new Error(`Failed to create document attachments: ${uploadsResponse.status} ${uploadsResponse.statusText}`);
            }

            const uploadsResult = await uploadsResponse.json();
            console.log('Document attachments created:', uploadsResult);

            // Now upload the actual files to the put_urls
            if (uploadsResult.data && Array.isArray(uploadsResult.data)) {
              for (let docIndex = 0; docIndex < serviceDetails.documents.length; docIndex++) {
                const file = serviceDetails.documents[docIndex];
                const attachmentData = uploadsResult.data[docIndex];

                if (attachmentData?.upload?.links?.put_url) {
                  try {
                    console.log(`Uploading file ${file.name} to ServeManager...`);

                    const fileUploadResponse = await fetch(attachmentData.upload.links.put_url, {
                      method: 'PUT',
                      body: file,
                      headers: {
                        'Content-Type': file.type || 'application/octet-stream'
                      }
                    });

                    if (!fileUploadResponse.ok) {
                      console.error(`Failed to upload file ${file.name}:`, fileUploadResponse.status, fileUploadResponse.statusText);
                      throw new Error(`Failed to upload file ${file.name}`);
                    }

                    console.log(`Successfully uploaded file ${file.name}`);
                  } catch (uploadError) {
                    console.error(`Error uploading file ${file.name}:`, uploadError);
                    throw new Error(`Failed to upload file ${file.name}: ${uploadError}`);
                  }
                } else {
                  console.warn(`No put_url found for document ${file.name}`);
                }
              }
            }
          } catch (documentError) {
            console.error('Error during document upload process:', documentError);
            // Don't fail the entire job creation if document upload fails
            toast.error(`Job created but document upload failed: ${documentError}`);
          }
        }

        results.push(result);
      }

      toast.success(`${parties.length} service request${parties.length > 1 ? 's' : ''} created successfully!`);
      navigate(user?.role === 'admin' ? '/admin/jobs' : '/jobs');
    } catch (error) {
      console.error('Failed to create job:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create service request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update pricing when parties or their service options change
  useEffect(() => {
    calculatePricing();
  }, [parties]);

  // Check if step is complete
  const isStepComplete = (step: number) => {
    if (step === 1) {
      return serviceDetails.documents.length > 0 &&
             parties.every(party => party.name?.trim() && party.address?.trim() &&
             party.address.split(',').length >= 2 && /\b\d{5}(?:-\d{4})?\b/.test(party.address));
    }
    if (step === 2) {
      return contactInfo.firstName?.trim() && contactInfo.lastName?.trim() &&
             contactInfo.email?.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo.email) &&
             contactInfo.phone?.trim() && contactInfo.phone.replace(/\D/g, '').length >= 10 &&
             contactInfo.mailingAddress?.trim();
    }
    return false;
  };

  // Step indicator
  const StepIndicator = () => (
    <div className="flex items-center justify-center space-x-4 mb-8">
      {[1, 2, 3].map((step) => {
        const isComplete = isStepComplete(step);
        const isCurrent = currentStep === step;
        const isPast = currentStep > step;

        return (
          <div key={step} className="flex items-center">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium relative
              ${isCurrent
                ? 'bg-blue-600 text-white'
                : isPast && isComplete
                ? 'bg-green-600 text-white'
                : isPast
                ? 'bg-yellow-500 text-white'
                : 'bg-slate-200 text-slate-600'
              }
            `}>
              {isPast && isComplete ? (
                <CheckCircle className="h-5 w-5" />
              ) : isPast && !isComplete ? (
                <AlertCircle className="h-5 w-5" />
              ) : (
                step
              )}
            </div>
            {step < 3 && (
              <div className={`
                w-16 h-0.5 mx-2
                ${isPast && isComplete ? 'bg-green-600' : isPast ? 'bg-yellow-500' : 'bg-slate-200'}
              `} />
            )}
          </div>
        );
      })}
    </div>
  );

  // Step titles
  const stepTitles = {
    1: 'Service Details',
    2: 'Contact Information',
    3: 'Place Order'
  };

  // Validation summary component
  const ValidationSummary = () => {
    const issues = [];

    // Check documents
    if (serviceDetails.documents.length === 0) {
      issues.push('Upload at least one document');
    }

    // Check contact info
    if (!contactInfo.firstName?.trim()) issues.push('Enter first name');
    if (!contactInfo.lastName?.trim()) issues.push('Enter last name');
    if (!contactInfo.email?.trim()) issues.push('Enter email address');
    if (contactInfo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo.email)) {
      issues.push('Enter valid email address');
    }
    if (!contactInfo.phone?.trim()) issues.push('Enter phone number');
    if (contactInfo.phone && contactInfo.phone.replace(/\D/g, '').length < 10) {
      issues.push('Enter valid phone number (10+ digits)');
    }
    if (!contactInfo.mailingAddress?.trim()) issues.push('Enter mailing address');

    // Check parties
    parties.forEach((party, index) => {
      if (!party.name?.trim()) issues.push(`Enter name for Party ${index + 1}`);
      if (!party.address?.trim()) issues.push(`Enter address for Party ${index + 1}`);
      if (party.address?.trim()) {
        const addressParts = party.address.split(',');
        if (addressParts.length < 2) {
          issues.push(`Complete address for Party ${index + 1} (must include city and state)`);
        }
        const hasZip = /\b\d{5}(?:-\d{4})?\b/.test(party.address);
        if (!hasZip) {
          issues.push(`Include ZIP code in address for Party ${index + 1}`);
        }
      }
    });

    if (issues.length === 0) return null;

    return (
      <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-start">
          <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h4 className="text-red-800 font-medium mb-2">Please complete the following to proceed:</h4>
            <ul className="text-sm text-red-700 space-y-1">
              {issues.map((issue, index) => (
                <li key={index} className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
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
                {/* API Configuration Warning */}
                <div className="mt-4">
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="text-sm">
                        <p className="text-amber-800 font-medium">API Configuration Required</p>
                        <p className="text-amber-700 mt-1">
                          Before creating jobs, ensure your ServeManager API key is configured in{' '}
                          <button
                            onClick={() => window.open('/admin/settings', '_blank')}
                            className="underline hover:no-underline font-medium"
                          >
                            Admin → Settings
                          </button>
                          . This allows jobs to be submitted to ServeManager automatically.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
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
                          <Label htmlFor="partyName">Name of Individual or Business *</Label>
                          <Input
                            id="partyName"
                            value={parties[activePartyIndex]?.name || ''}
                            onChange={(e) => updateParty(activePartyIndex, 'name', e.target.value)}
                            placeholder="Enter full name or business name"
                            required
                            className={!parties[activePartyIndex]?.name?.trim() ? 'border-red-300 bg-red-50' : ''}
                          />
                          {!parties[activePartyIndex]?.name?.trim() && (
                            <p className="text-sm text-red-600 mt-1">Party name is required</p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="partyAddress">Address to Serve Documents *</Label>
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
                              placeholder="Street, City, State ZIP (e.g., 123 Main St, Austin, TX 78701)"
                              required
                              className={`pr-10 ${!parties[activePartyIndex]?.address?.trim() ? 'border-red-300 bg-red-50' : ''}`}
                            />
                            <MapPin className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                            {!parties[activePartyIndex]?.address?.trim() && (
                              <p className="text-sm text-red-600 mt-1">Complete address with city, state, and ZIP code is required</p>
                            )}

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
                              <Label htmlFor={`rush-${activePartyIndex}`} className="flex items-center text-blue-600">
                                <Zap className="h-4 w-4 mr-2" />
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
                            className={!contactInfo.firstName?.trim() ? 'border-red-300 bg-red-50' : ''}
                            placeholder="Enter your first name"
                          />
                          {!contactInfo.firstName?.trim() && (
                            <p className="text-sm text-red-600 mt-1">First name is required</p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="lastName">Last Name *</Label>
                          <Input
                            id="lastName"
                            value={contactInfo.lastName}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, lastName: e.target.value }))}
                            required
                            className={!contactInfo.lastName?.trim() ? 'border-red-300 bg-red-50' : ''}
                            placeholder="Enter your last name"
                          />
                          {!contactInfo.lastName?.trim() && (
                            <p className="text-sm text-red-600 mt-1">Last name is required</p>
                          )}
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
                            placeholder="(555) 123-4567 - Enter 10+ digits"
                            required
                            className={!contactInfo.phone?.trim() || (contactInfo.phone && contactInfo.phone.replace(/\D/g, '').length < 10) ? 'border-red-300 bg-red-50' : ''}
                          />
                          {(!contactInfo.phone?.trim() || (contactInfo.phone && contactInfo.phone.replace(/\D/g, '').length < 10)) && (
                            <p className="text-sm text-red-600 mt-1">Valid phone number (at least 10 digits) is required</p>
                          )}
                        </div>
                        <div className="md:col-span-2">
                          <Label htmlFor="email">Email Address *</Label>
                          <Input
                            id="email"
                            type="email"
                            value={contactInfo.email}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, email: e.target.value }))}
                            required
                            placeholder="your.email@company.com"
                            className={!contactInfo.email?.trim() || (contactInfo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo.email)) ? 'border-red-300 bg-red-50' : ''}
                          />
                          {(!contactInfo.email?.trim() || (contactInfo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo.email))) && (
                            <p className="text-sm text-red-600 mt-1">Valid email address is required</p>
                          )}
                        </div>
                        <div className="md:col-span-2">
                          <Label htmlFor="mailingAddress">Mailing Address *</Label>
                          <Input
                            id="mailingAddress"
                            value={contactInfo.mailingAddress}
                            onChange={(e) => setContactInfo(prev => ({ ...prev, mailingAddress: e.target.value }))}
                            placeholder="Full mailing address (street, city, state, ZIP)"
                            required
                            className={!contactInfo.mailingAddress?.trim() ? 'border-red-300 bg-red-50' : ''}
                          />
                          {!contactInfo.mailingAddress?.trim() && (
                            <p className="text-sm text-red-600 mt-1">Mailing address is required for legal document delivery</p>
                          )}
                          <p className="text-sm text-slate-500 mt-1">Complete address including city, state, and ZIP code</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Place Order */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <ValidationSummary />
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

                {/* Progress Summary */}
                <div className="mt-6 p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-4">
                      <div className={`flex items-center ${serviceDetails.documents.length > 0 ? 'text-green-600' : 'text-slate-500'}`}>
                        {serviceDetails.documents.length > 0 ? (
                          <CheckCircle className="h-4 w-4 mr-1" />
                        ) : (
                          <div className="h-4 w-4 border border-slate-300 rounded-full mr-1" />
                        )}
                        Documents ({serviceDetails.documents.length})
                      </div>
                      <div className={`flex items-center ${parties.every(p => p.name?.trim() && p.address?.trim()) ? 'text-green-600' : 'text-slate-500'}`}>
                        {parties.every(p => p.name?.trim() && p.address?.trim()) ? (
                          <CheckCircle className="h-4 w-4 mr-1" />
                        ) : (
                          <div className="h-4 w-4 border border-slate-300 rounded-full mr-1" />
                        )}
                        Parties ({parties.length})
                      </div>
                      <div className={`flex items-center ${isStepComplete(2) ? 'text-green-600' : 'text-slate-500'}`}>
                        {isStepComplete(2) ? (
                          <CheckCircle className="h-4 w-4 mr-1" />
                        ) : (
                          <div className="h-4 w-4 border border-slate-300 rounded-full mr-1" />
                        )}
                        Contact Info
                      </div>
                    </div>
                    <div className="text-slate-600">
                      Step {currentStep} of 3
                    </div>
                  </div>
                </div>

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
                      disabled={isSubmitting || !isStepComplete(1) || !isStepComplete(2)}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300"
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
                  <div className="flex justify-between text-sm font-medium">
                    <span>Process Service ({parties.length} part{parties.length === 1 ? 'y' : 'ies'})</span>
                    <span>${pricing.subtotal.toFixed(2)}</span>
                  </div>

                  {pricing.rushDelivery > 0 && (
                    <div className="flex justify-between text-sm text-orange-600">
                      <span>Rush Service</span>
                      <span>+${pricing.rushDelivery.toFixed(2)}</span>
                    </div>
                  )}

                  {pricing.additionalServices > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Additional Services</span>
                      <span>+${pricing.additionalServices.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* Per-party breakdown */}
                {parties.length > 1 && (
                  <div className="pt-2 border-t">
                    <div className="text-xs text-slate-600 mb-2">Per-party breakdown:</div>
                    {parties.map((party, index) => {
                      const partyTotal = 95 +
                        (party.serviceOptions.speed === 'rush' ? 50 : 0) +
                        (party.serviceOptions.skiptracing ? 25 : 0) +
                        (party.serviceOptions.mailing ? (party.serviceOptions.mailingOptions.method === 'certified' ? 25 : 5) : 0) +
                        (party.serviceOptions.witnessFee ? party.serviceOptions.witnessOptions.amount : 0) +
                        (party.serviceOptions.eFileReturn ? 10 : 0);

                      return (
                        <div key={party.id} className="flex justify-between text-xs text-slate-600">
                          <span>Party {index + 1}: {party.name || 'Unnamed'}</span>
                          <span>${partyTotal.toFixed(2)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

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
                  Each party will be created as a separate job with individual service options.
                  Pricing shown is for all parties combined.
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
