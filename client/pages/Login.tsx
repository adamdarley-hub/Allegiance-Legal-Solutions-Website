import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { Scale, Building, User, Mail, Phone } from 'lucide-react';

const Login = () => {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration state - Enhanced for ServeManager integration
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regTitle, setRegTitle] = useState('');

  // Company information
  const [regCompanyName, setRegCompanyName] = useState('');
  const [regCompanyAddress, setRegCompanyAddress] = useState('');
  const [regCompanyPhone, setRegCompanyPhone] = useState('');
  const [regCompanyWebsite, setRegCompanyWebsite] = useState('');

  const [isRegistering, setIsRegistering] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Auto-format website URL
  const formatWebsiteUrl = (input: string): string => {
    if (!input.trim()) return input;

    let url = input.trim().toLowerCase();

    // Remove any existing protocol
    url = url.replace(/^https?:\/\//, '');
    url = url.replace(/^www\./, '');

    // Just return the clean domain - we'll add https:// when needed
    return url;
  };

  // Get display URL for validation
  const getFullWebsiteUrl = (input: string): string => {
    if (!input.trim()) return '';
    const cleanUrl = formatWebsiteUrl(input);
    return `https://${cleanUrl}`;
  };

  const { user, login, isLoading } = useAuth();

  if (user) {
    // Redirect based on user role
    const redirectPath = user.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    return <Navigate to={redirectPath} replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!loginEmail || !loginPassword) {
      toast.error('Please fill in all fields');
      return;
    }

    const success = await login(loginEmail, loginPassword);
    if (success) {
      const isAdmin = loginEmail.toLowerCase().includes('admin') || loginEmail.toLowerCase().startsWith('admin@');
      toast.success(`Welcome back! Logging in as ${isAdmin ? 'Admin' : 'Client'}`);
    } else {
      toast.error('Login failed. Please try again.');
    }
  };

  const validateRegistrationForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields validation
    if (!regFirstName.trim()) newErrors.firstName = 'First name is required';
    if (!regLastName.trim()) newErrors.lastName = 'Last name is required';
    if (!regEmail.trim()) newErrors.email = 'Email is required';
    if (!regPhone.trim()) newErrors.phone = 'Phone number is required';
    if (!regCompanyName.trim()) newErrors.companyName = 'Company name is required';
    if (!regCompanyAddress.trim()) newErrors.companyAddress = 'Company address is required';
    if (!regPassword) newErrors.password = 'Password is required';
    if (!regConfirmPassword) newErrors.confirmPassword = 'Password confirmation is required';

    // Email format validation
    if (regEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone format validation (basic US phone number)
    if (regPhone && !/^[\d\s\(\)\-\.\+]+$/.test(regPhone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    // Password validation
    if (regPassword && regPassword.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (regPassword !== regConfirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Address validation - more flexible
    if (regCompanyAddress && regCompanyAddress.trim()) {
      const addressParts = regCompanyAddress.split(/[,\s]+/).filter(part => part.length > 0);
      const hasNumbers = /\d/.test(regCompanyAddress);
      const hasState = /\b[A-Z]{2}\b|\b(texas|california|florida|new york|illinois)\b/i.test(regCompanyAddress);
      const hasZip = /\b\d{5}(-\d{4})?\b/.test(regCompanyAddress);

      if (!hasNumbers) {
        newErrors.companyAddress = 'Please include a street number';
      } else if (!hasState) {
        newErrors.companyAddress = 'Please include state (e.g., TX, Texas)';
      } else if (!hasZip && addressParts.length < 4) {
        newErrors.companyAddress = 'Please include city and state/ZIP (e.g., "123 Main St Austin TX" or "123 Main St, Austin, TX 78701")';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateRegistrationForm()) {
      toast.error('Please correct the errors in the form');
      return;
    }

    setIsRegistering(true);

    try {
      // Step 1: Check if API key is configured
      console.log('Checking ServeManager API configuration...');

      const configResponse = await fetch('/api/servemanager/config');
      console.log('Config response status:', configResponse.status, configResponse.statusText);

      if (!configResponse.ok) {
        console.error('Failed to fetch API configuration:', configResponse.status, configResponse.statusText);
        toast.error('Failed to check API configuration. Please contact administrator.');
        return;
      }

      const configData = await configResponse.json();
      console.log('API configuration response:', JSON.stringify(configData, null, 2));

      if (!configData.success) {
        console.error('API configuration request failed:', JSON.stringify(configData, null, 2));
        toast.error('ServeManager API configuration error. Please contact administrator.');
        return;
      }

      if (!configData.config?.hasServeManagerKey) {
        console.error('ServeManager API key not configured:', JSON.stringify(configData, null, 2));
        toast.error('ServeManager API key not configured. Please contact administrator to set up the API key.');
        return;
      }

      console.log('API configuration OK, proceeding with registration...');

      // Step 2: Check if company already exists
      console.log('Checking if company already exists...');
      const existingCompanyResponse = await fetch(`/api/servemanager/companies?clientEmail=${encodeURIComponent(regEmail)}`);
      const existingCompanyData = await existingCompanyResponse.json();

      if (existingCompanyData.success && existingCompanyData.companies && existingCompanyData.companies.length > 0) {
        toast.error('A company with this email already exists. Please use a different email or contact support.');
        return;
      }

      // Step 3: Create company in ServeManager
      console.log('Creating company in ServeManager...');

      // Parse the address into components
      const parseAddress = (fullAddress: string) => {
        const parts = fullAddress.split(/[,\s]+/).filter(part => part.length > 0);
        let address1 = '';
        let city = '';
        let state = '';
        let postal_code = '';

        // Extract ZIP code first
        const zipMatch = fullAddress.match(/\b(\d{5}(?:-\d{4})?)\b/);
        if (zipMatch) {
          postal_code = zipMatch[1];
        }

        // Remove ZIP from address for easier parsing
        const addressWithoutZip = fullAddress.replace(/\b\d{5}(?:-\d{4})?\b/, '').trim();
        const cleanParts = addressWithoutZip.split(/[,]+/).map(p => p.trim()).filter(p => p.length > 0);

        if (cleanParts.length >= 3) {
          // Format: "123 Main St, Austin, TX"
          address1 = cleanParts[0];
          city = cleanParts[1];
          state = cleanParts[2];
        } else if (cleanParts.length === 2) {
          // Format: "123 Main St Austin TX" (split by spaces)
          const spaceParts = cleanParts[1].split(/\s+/);
          address1 = cleanParts[0];
          if (spaceParts.length >= 2) {
            state = spaceParts[spaceParts.length - 1]; // Last part is state
            city = spaceParts.slice(0, -1).join(' '); // Everything else is city
          } else {
            city = cleanParts[1];
          }
        } else {
          // Try to parse from space-separated parts
          const spaceParts = fullAddress.replace(/\b\d{5}(?:-\d{4})?\b/, '').trim().split(/\s+/);
          if (spaceParts.length >= 4) {
            // Assume first 2-3 parts are address, last 2 are city/state
            address1 = spaceParts.slice(0, -2).join(' ');
            city = spaceParts[spaceParts.length - 2];
            state = spaceParts[spaceParts.length - 1];
          } else {
            address1 = fullAddress;
          }
        }

        // Clean up state (convert to uppercase if it's an abbreviation)
        if (state && state.length === 2) {
          state = state.toUpperCase();
        }

        return { address1, city, state, postal_code };
      };

      const addressComponents = parseAddress(regCompanyAddress.trim());
      console.log('Parsed address components:', addressComponents);

      // Try JSON API format with attributes structure
      const companyData = {
        data: {
          type: "company",
          attributes: {
            name: regCompanyName.trim(),
            website: regCompanyWebsite.trim() ? getFullWebsiteUrl(regCompanyWebsite) : '',
            company_type: "Law Firm",
            phone_numbers_attributes: [
              {
                label: "Office",
                number: regCompanyPhone.trim() || regPhone.trim()
              }
            ],
            email_addresses_attributes: [
              {
                label: "Work",
                email: regEmail.trim().toLowerCase()
              }
            ],
            addresses_attributes: [
              {
                label: "Corporate",
                address1: addressComponents.address1 || regCompanyAddress.trim(),
                address2: "",
                city: addressComponents.city || "Unknown",
                state: addressComponents.state || "TX",
                postal_code: addressComponents.postal_code || "00000",
                primary: true
              }
            ],
            contacts_attributes: [
              {
                first_name: regFirstName.trim(),
                last_name: regLastName.trim(),
                title: regTitle.trim() || "Primary Contact",
                email: regEmail.trim().toLowerCase(),
                phone: regPhone.trim(),
                primary: true
              }
            ]
          }
        }
      };

      console.log('Sending company data to ServeManager:', JSON.stringify(companyData, null, 2));

      const companyResponse = await fetch('/api/servemanager/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(companyData)
      });

      console.log('Company creation response status:', companyResponse.status, companyResponse.statusText);

      if (!companyResponse.ok) {
        let errorDetails = '';
        let responseText = '';

        try {
          // Clone the response so we can read it multiple times if needed
          const responseClone = companyResponse.clone();
          responseText = await responseClone.text();
          console.log('Raw error response:', responseText);

          if (responseText.trim()) {
            try {
              // Try to parse as JSON
              const errorData = JSON.parse(responseText);
              console.error('Company creation error response:', JSON.stringify(errorData, null, 2));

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
            } catch (jsonParseError) {
              console.error('Response is not valid JSON:', jsonParseError);
              errorDetails = responseText;
            }
          } else {
            errorDetails = `HTTP ${companyResponse.status} ${companyResponse.statusText}`;
          }
        } catch (readError) {
          console.error('Failed to read error response:', readError);
          errorDetails = `HTTP ${companyResponse.status} ${companyResponse.statusText}`;
        }

        console.error('Failed to create company:', JSON.stringify({
          status: companyResponse.status,
          statusText: companyResponse.statusText,
          errorDetails,
          responseText,
          companyData
        }, null, 2));

        throw new Error(`Failed to create company in ServeManager: ${errorDetails}`);
      }

      const companyResult = await companyResponse.json();
      console.log('Company created successfully:', JSON.stringify(companyResult, null, 2));

      // Check if the address and contacts were actually created
      if (companyResult.data) {
        const company = companyResult.data;
        console.log('Company addresses:', company.addresses?.length || 0);
        console.log('Company contacts:', company.contacts?.length || 0);
        console.log('Company email addresses:', company.email_addresses?.length || 0);
        console.log('Company phone numbers:', company.phone_numbers?.length || 0);

        if (!company.addresses || company.addresses.length === 0) {
          console.warn('WARNING: No addresses were created for the company');
        }
        if (!company.contacts || company.contacts.length === 0) {
          console.warn('WARNING: No contacts were created for the company');
        }
        if (!company.email_addresses || company.email_addresses.length === 0) {
          console.warn('WARNING: No email addresses were created for the company');
        }
      }

      toast.success('Account and company created successfully! You can now sign in.');

      // Clear form and switch to login
      setRegFirstName('');
      setRegLastName('');
      setRegEmail('');
      setRegPhone('');
      setRegTitle('');
      setRegCompanyName('');
      setRegCompanyAddress('');
      setRegCompanyPhone('');
      setRegCompanyWebsite('');
      setRegPassword('');
      setRegConfirmPassword('');
      setErrors({});

      // Pre-fill login form
      setLoginEmail(regEmail);

    } catch (error) {
      console.error('Registration failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create account. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-8">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="flex items-center space-x-2">
              <Scale className="h-8 w-8 text-blue-600" />
              <span className="text-2xl font-bold text-slate-900">ServeManager</span>
            </div>
          </div>
          <CardTitle className="text-2xl">Client Portal</CardTitle>
          <CardDescription>
            Access your process service tracking dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Create Account</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-4 mt-6">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="Enter your email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>

              <div className="mt-4 space-y-3">
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800 font-medium">Client Access</p>
                  <p className="text-xs text-blue-700 mt-1">
                    Use any email address to log in as a client
                  </p>
                  <p className="text-xs text-blue-700">
                    Examples: john@smithlaw.com, client@lawfirm.org
                  </p>
                  <p className="text-xs text-blue-700">
                    Password: any password works
                  </p>
                </div>
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm text-purple-800 font-medium">Admin Access</p>
                  <p className="text-xs text-purple-700 mt-1">
                    Email: admin@servemanager.com
                  </p>
                  <p className="text-xs text-purple-700">
                    Password: any password works
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="register" className="space-y-4 mt-6">
              <form onSubmit={handleRegister} className="space-y-4">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">Personal Information</h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="reg-first-name">First Name *</Label>
                      <Input
                        id="reg-first-name"
                        type="text"
                        placeholder="John"
                        value={regFirstName}
                        onChange={(e) => {
                          setRegFirstName(e.target.value);
                          if (errors.firstName) setErrors(prev => ({ ...prev, firstName: '' }));
                        }}
                        className={errors.firstName ? 'border-red-300' : ''}
                        required
                      />
                      {errors.firstName && <p className="text-xs text-red-600">{errors.firstName}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-last-name">Last Name *</Label>
                      <Input
                        id="reg-last-name"
                        type="text"
                        placeholder="Smith"
                        value={regLastName}
                        onChange={(e) => {
                          setRegLastName(e.target.value);
                          if (errors.lastName) setErrors(prev => ({ ...prev, lastName: '' }));
                        }}
                        className={errors.lastName ? 'border-red-300' : ''}
                        required
                      />
                      {errors.lastName && <p className="text-xs text-red-600">{errors.lastName}</p>}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email Address *</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="john.smith@lawfirm.com"
                      value={regEmail}
                      onChange={(e) => {
                        setRegEmail(e.target.value);
                        if (errors.email) setErrors(prev => ({ ...prev, email: '' }));
                      }}
                      className={errors.email ? 'border-red-300' : ''}
                      required
                    />
                    {errors.email && <p className="text-xs text-red-600">{errors.email}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="reg-phone">Phone Number *</Label>
                      <Input
                        id="reg-phone"
                        type="tel"
                        placeholder="(555) 123-4567"
                        value={regPhone}
                        onChange={(e) => {
                          setRegPhone(e.target.value);
                          if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                        }}
                        className={errors.phone ? 'border-red-300' : ''}
                        required
                      />
                      {errors.phone && <p className="text-xs text-red-600">{errors.phone}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-title">Job Title</Label>
                      <Input
                        id="reg-title"
                        type="text"
                        placeholder="Attorney, Paralegal, etc."
                        value={regTitle}
                        onChange={(e) => setRegTitle(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Company Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">Company Information</h4>

                  <div className="space-y-2">
                    <Label htmlFor="reg-company-name">Company Name *</Label>
                    <Input
                      id="reg-company-name"
                      type="text"
                      placeholder="Smith & Associates Law Firm"
                      value={regCompanyName}
                      onChange={(e) => {
                        setRegCompanyName(e.target.value);
                        if (errors.companyName) setErrors(prev => ({ ...prev, companyName: '' }));
                      }}
                      className={errors.companyName ? 'border-red-300' : ''}
                      required
                    />
                    {errors.companyName && <p className="text-xs text-red-600">{errors.companyName}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-company-address">Company Address *</Label>
                    <Input
                      id="reg-company-address"
                      type="text"
                      placeholder="123 Main Street Austin TX 78701"
                      value={regCompanyAddress}
                      onChange={(e) => {
                        setRegCompanyAddress(e.target.value);
                        if (errors.companyAddress) setErrors(prev => ({ ...prev, companyAddress: '' }));
                      }}
                      className={errors.companyAddress ? 'border-red-300' : ''}
                      required
                    />
                    {errors.companyAddress && <p className="text-xs text-red-600">{errors.companyAddress}</p>}
                    <p className="text-xs text-slate-500">
                      Examples: "123 Main St Austin TX" or "123 Main Street, Austin, TX 78701"
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="reg-company-phone">Company Phone</Label>
                      <Input
                        id="reg-company-phone"
                        type="tel"
                        placeholder="(555) 987-6543"
                        value={regCompanyPhone}
                        onChange={(e) => setRegCompanyPhone(e.target.value)}
                      />
                      <p className="text-xs text-slate-500">Leave blank to use personal phone</p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-company-website">Website</Label>
                      <Input
                        id="reg-company-website"
                        type="text"
                        placeholder="lawfirm.com (no www or https needed)"
                        value={regCompanyWebsite}
                        onChange={(e) => setRegCompanyWebsite(formatWebsiteUrl(e.target.value))}
                      />
                      {regCompanyWebsite && (
                        <p className="text-xs text-slate-500">
                          Will be saved as: {getFullWebsiteUrl(regCompanyWebsite)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Security */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">Account Security</h4>

                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Password *</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={regPassword}
                      onChange={(e) => {
                        setRegPassword(e.target.value);
                        if (errors.password) setErrors(prev => ({ ...prev, password: '' }));
                      }}
                      className={errors.password ? 'border-red-300' : ''}
                      required
                    />
                    {errors.password && <p className="text-xs text-red-600">{errors.password}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-confirm-password">Confirm Password *</Label>
                    <Input
                      id="reg-confirm-password"
                      type="password"
                      placeholder="Confirm your password"
                      value={regConfirmPassword}
                      onChange={(e) => {
                        setRegConfirmPassword(e.target.value);
                        if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' }));
                      }}
                      className={errors.confirmPassword ? 'border-red-300' : ''}
                      required
                    />
                    {errors.confirmPassword && <p className="text-xs text-red-600">{errors.confirmPassword}</p>}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isRegistering}
                  size="lg"
                >
                  {isRegistering ? 'Creating Account...' : 'Create Account & Company'}
                </Button>

                <p className="text-xs text-slate-500 text-center">
                  This will create your personal account and register your company with ServeManager
                </p>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 text-center text-sm text-slate-600">
            Need help with your account?{' '}
            <a href="#" className="text-blue-600 hover:underline">
              Contact Support
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
