import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { Scale, Building, User, Mail, Phone } from 'lucide-react';
import { logAuditEvent } from '../utils/soc2Security';

const Login = () => {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isClientLogin, setIsClientLogin] = useState(false);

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

  // Client branding state
  const [clientBranding, setClientBranding] = useState({
    logoUrl: '',
    backgroundColor: '#ffffff',
    textColor: '#1f2937',
    logoBackgroundColor: '#ffffff',
    fontFamily: 'Inter',
    loginBackgroundColor: '#f8fafc'
  });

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

  // Load client branding on component mount
  useEffect(() => {
    const loadClientBranding = async () => {
      try {
        // Try to detect workspace from URL or subdomain
        const subdomain = window.location.hostname.split('.')[0];
        if (subdomain && subdomain !== 'localhost' && subdomain !== 'www') {
          const response = await fetch(`/api/workspaces/by-subdomain/${subdomain}`);
          if (response.ok) {
            const result = await response.json();
            if (result.success && result.workspace) {
              const workspace = result.workspace;
              setClientBranding({
                logoUrl: workspace.clientLogoUrl || workspace.logoUrl || '',
                backgroundColor: workspace.clientBackgroundColor || '#ffffff',
                textColor: workspace.clientTextColor || '#1f2937',
                logoBackgroundColor: workspace.clientLogoBackgroundColor || '#ffffff',
                fontFamily: workspace.clientFontFamily || 'Inter',
                loginBackgroundColor: workspace.clientLoginBackgroundColor || '#f8fafc'
              });
            }
          }
        }
      } catch (error) {
        console.error('Failed to load client branding:', error);
      }
    };

    loadClientBranding();
  }, []);

  if (user) {
    // Redirect based on user role
    let redirectPath = '/dashboard'; // Default for clients

    if (user.role === 'admin') {
      redirectPath = '/admin/dashboard'; // Platform admin
    } else if (user.role === 'client') {
      redirectPath = '/dashboard'; // Client portal
    } else {
      // Check if user has workspace management permissions (workspace owner/admin)
      const workspaceId = localStorage.getItem('workspaceId');
      if (workspaceId && user.permissions.includes('manage_workspace_settings')) {
        redirectPath = '/workspace/dashboard'; // Workspace management interface
      }
    }

    return <Navigate to={redirectPath} replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Log login attempt
    await logAuditEvent({
      eventType: 'login_attempt',
      userId: loginEmail || 'unknown',
      userRole: 'unknown',
      resource: '/login',
      action: 'authentication',
      details: {
        email: loginEmail,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
      }
    });

    if (!loginEmail || !loginPassword) {
      // Log validation failure
      await logAuditEvent({
        eventType: 'login_validation_failed',
        userId: loginEmail || 'unknown',
        userRole: 'unknown',
        resource: '/login',
        action: 'validation_error',
        details: {
          missingFields: [!loginEmail && 'email', !loginPassword && 'password'].filter(Boolean)
        }
      });

      toast.error('Please fill in all fields');
      return;
    }

    // If client login is checked, create a mock client user
    if (isClientLogin) {
      const mockClientUser = {
        id: 'client-test',
        email: loginEmail,
        name: 'Test Client',
        role: 'client',
        company: 'Test Law Firm',
        permissions: ['view_jobs', 'create_job', 'view_invoices']
      };

      localStorage.setItem('user', JSON.stringify(mockClientUser));
      localStorage.setItem('authToken', 'test-client-token');

      await logAuditEvent({
        eventType: 'login_success',
        userId: loginEmail,
        userRole: 'client',
        resource: '/login',
        action: 'authentication_success',
        details: {
          loginTime: new Date().toISOString(),
          userType: 'client'
        }
      });

      toast.success('Welcome to your client portal!');
      window.location.href = '/dashboard';
      return;
    }

    const success = await login(loginEmail, loginPassword);
    if (success) {
      const isAdmin = loginEmail.toLowerCase().includes('admin') || loginEmail.toLowerCase().startsWith('admin@');

      // Log successful login
      await logAuditEvent({
        eventType: 'login_success',
        userId: loginEmail,
        userRole: isAdmin ? 'admin' : 'workspace_owner',
        resource: '/login',
        action: 'authentication_success',
        details: {
          loginTime: new Date().toISOString(),
          userType: isAdmin ? 'admin' : 'workspace_owner'
        }
      });

      toast.success(`Welcome back! Logging in as ${isAdmin ? 'Admin' : 'Business Owner'}`);
    } else {
      // Log failed login
      await logAuditEvent({
        eventType: 'login_failed',
        userId: loginEmail,
        userRole: 'unknown',
        resource: '/login',
        action: 'authentication_failed',
        details: {
          email: loginEmail,
          failureTime: new Date().toISOString(),
          reason: 'invalid_credentials'
        }
      });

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
      console.log('Starting workspace registration...');

      // Check availability first
      const availabilityResponse = await fetch(
        `/api/register/check-availability?email=${encodeURIComponent(regEmail)}&firmName=${encodeURIComponent(regCompanyName)}`
      );

      if (availabilityResponse.ok) {
        const availabilityData = await availabilityResponse.json();
        if (!availabilityData.availability.emailAvailable) {
          toast.error('An account with this email already exists. Please use a different email or sign in instead.');
          return;
        }
        if (!availabilityData.availability.firmNameAvailable) {
          toast.error(`A firm named "${regCompanyName}" already exists. Please choose a different name.`);
          return;
        }
      }

      // Register the workspace
      const registrationData = {
        firmName: regCompanyName.trim(),
        ownerName: `${regFirstName.trim()} ${regLastName.trim()}`,
        ownerEmail: regEmail.trim().toLowerCase(),
        ownerPhone: regPhone.trim(),
        businessAddress: regCompanyAddress.trim(),
        businessPhone: regCompanyPhone.trim(),
        businessWebsite: regCompanyWebsite.trim() ? getFullWebsiteUrl(regCompanyWebsite) : '',
        password: regPassword
      };

      console.log('Submitting workspace registration:', {
        firmName: registrationData.firmName,
        ownerEmail: registrationData.ownerEmail
      });

      const registrationResponse = await fetch('/api/register/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationData)
      });

      if (!registrationResponse.ok) {
        const errorData = await registrationResponse.json();
        throw new Error(errorData.error || 'Failed to create workspace');
      }

      const result = await registrationResponse.json();
      console.log('Workspace registration successful:', result);

      // Show success message with trial information
      toast.success(
        `Welcome to ServeManager! Your workspace "${result.workspace.firmName}" has been created with a 14-day free trial.`,
        { duration: 6000 }
      );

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
      setLoginEmail(registrationData.ownerEmail);

      // Additional success info
      setTimeout(() => {
        toast.info('Your S3 storage bucket has been provisioned. You can now start uploading documents!', { duration: 5000 });
      }, 2000);

    } catch (error) {
      console.error('Registration failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create workspace. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-8"
      style={{
        backgroundColor: clientBranding.loginBackgroundColor,
        fontFamily: clientBranding.fontFamily
      }}
    >
      <Card
        className="w-full max-w-2xl"
        style={{ backgroundColor: clientBranding.backgroundColor }}
      >
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {clientBranding.logoUrl ? (
              <div
                className="p-3 rounded-lg"
                style={{ backgroundColor: clientBranding.logoBackgroundColor }}
              >
                <img
                  src={clientBranding.logoUrl}
                  alt="Company Logo"
                  className="h-12 w-auto object-contain"
                />
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Scale className="h-8 w-8 text-blue-600" />
                <span
                  className="text-2xl font-bold"
                  style={{ color: clientBranding.textColor }}
                >
                  ServeManager
                </span>
              </div>
            )}
          </div>
          <CardTitle
            className="text-2xl"
            style={{ color: clientBranding.textColor }}
          >
            ServeManager Portal
          </CardTitle>
          <CardDescription style={{ color: `${clientBranding.textColor}80` }}>
            Sign in to your workspace or create a new process service firm account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Start Free Trial</TabsTrigger>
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
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="client-login"
                    checked={isClientLogin}
                    onChange={(e) => setIsClientLogin(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="client-login" className="text-sm">
                    I'm a client (not a business owner)
                  </Label>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? 'Signing In...' : (isClientLogin ? 'Sign In to Client Portal' : 'Sign In to Business Portal')}
                </Button>
              </form>

              <div className="mt-4 space-y-3">
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-800 font-medium">Client Portal Access</p>
                      <p className="text-xs text-green-700 mt-1">
                        For clients to check their case status and documents
                      </p>
                      <p className="text-xs text-green-700">
                        Example: client@lawfirm.com (contact your attorney for credentials)
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        // Auto-login as test client and redirect to client dashboard
                        const mockClientUser = {
                          id: 'client-test',
                          email: 'client@test.com',
                          name: 'Test Client',
                          role: 'client',
                          company: 'Test Law Firm',
                          permissions: ['view_jobs', 'create_job', 'view_invoices']
                        };

                        localStorage.setItem('user', JSON.stringify(mockClientUser));
                        localStorage.setItem('authToken', 'test-client-token');
                        window.location.href = '/dashboard';
                      }}
                      className="bg-green-100 hover:bg-green-200 text-green-800 border-green-300"
                    >
                      Go to Client Portal
                    </Button>
                  </div>
                </div>
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800 font-medium">Law Firm / Process Service Business</p>
                  <p className="text-xs text-blue-700 mt-1">
                    For law firms and process service businesses to manage jobs
                  </p>
                  <p className="text-xs text-blue-700">
                    Example: owner@processservices.com (any password)
                  </p>
                </div>
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm text-purple-800 font-medium">Platform Admin</p>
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

                {/* Process Service Firm Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-slate-700 border-b pb-2">Process Service Firm Information</h4>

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
                  {isRegistering ? 'Setting Up Workspace...' : 'Start 14-Day Free Trial'}
                </Button>

                <p className="text-xs text-slate-500 text-center">
                  This will create your workspace, provision your S3 storage, and start your 14-day free trial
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
