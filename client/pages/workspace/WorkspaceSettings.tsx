import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Switch } from '../../components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import { Separator } from '../../components/ui/separator';
import { Progress } from '../../components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import {
  Building,
  Palette,
  Upload,
  Mail,
  Phone,
  Globe,
  MapPin,
  DollarSign,
  Bell,
  Shield,
  Database,
  Users,
  Settings,
  Crown,
  Eye,
  Save,
  RefreshCw,
  Clock,
  Scale,
  CreditCard,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import WorkspacePricing from '../../components/WorkspacePricing';
import WorkspaceProducts from '../../components/WorkspaceProducts';
import WorkspaceCategories from '../../components/WorkspaceCategories';
import WorkspaceJobTypes from '../../components/WorkspaceJobTypes';
import VisualFormBuilder from '../../components/VisualFormBuilder';

const WorkspaceSettings = () => {
  const [workspaceInfo, setWorkspaceInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [basicInfo, setBasicInfo] = useState({
    firmName: '',
    ownerName: '',
    ownerEmail: '',
    businessAddress: '',
    businessPhone: '',
    businessWebsite: '',
    businessLicense: ''
  });

  const [branding, setBranding] = useState({
    logoUrl: '',
    clientLogoUrl: '', // Separate logo for client-facing interfaces
    primaryColor: '#3b82f6',
    secondaryColor: '#60a5fa',
    sidebarColor: '#0f172a',
    fontFamily: 'Inter'
  });

  const [clientBranding, setClientBranding] = useState({
    backgroundColor: '#ffffff',
    textColor: '#1f2937',
    logoBackgroundColor: '#ffffff',
    fontFamily: 'Inter',
    loginBackgroundColor: '#f8fafc'
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    smsNotifications: false,
    jobUpdates: true,
    hiveAlerts: true,
    clientNotifications: true,
    serverNotifications: true
  });

  const [features, setFeatures] = useState({
    allowHiveJobs: true,
    autoAssignJobs: true,
    requireClientApproval: false,
    enableGpsTracking: false,
    enableTwoFactorAuth: false,
    allowClientPortal: true
  });

  const [serviceDefaults, setServiceDefaults] = useState({
    defaultServiceDeadlineDays: 5,
    excludeSundays: true,
    defaultPriority: 'standard',
    defaultServiceType: 'standard-service'
  });

  const [jobNumbering, setJobNumbering] = useState({
    prefix: 'PS',
    startingNumber: 1000,
    currentNumber: 1000,
    numberLength: 4, // minimum digits (pads with zeros)
    format: 'prefix-number', // prefix-number, number-prefix, number-only
    separator: '-'
  });

  const [customDomain, setCustomDomain] = useState({
    domain: '',
    isVerified: false,
    verificationStatus: 'pending', // pending, verified, failed
    dnsRecords: null
  });

  const [domainCheck, setDomainCheck] = useState({
    isChecking: false,
    isAvailable: null,
    lastChecked: null
  });

  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  useEffect(() => {
    loadWorkspaceSettings();
  }, []);

  const loadWorkspaceSettings = async () => {
    try {
      setLoading(true);
      const workspaceId = localStorage.getItem('workspaceId');
      
      const response = await fetch(`/api/workspaces/${workspaceId}`);
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          const workspace = result.workspace;
          setWorkspaceInfo(workspace);
          
          // Populate form states
          setBasicInfo({
            firmName: workspace.firmName || '',
            ownerName: workspace.ownerName || '',
            ownerEmail: workspace.ownerEmail || '',
            businessAddress: workspace.businessAddress || '',
            businessPhone: workspace.businessPhone || '',
            businessWebsite: workspace.businessWebsite || '',
            businessLicense: workspace.businessLicense || ''
          });

          setBranding({
            logoUrl: workspace.logoUrl || '',
            clientLogoUrl: workspace.clientLogoUrl || '',
            primaryColor: workspace.primaryColor || '#3b82f6',
            secondaryColor: workspace.secondaryColor || '#60a5fa',
            sidebarColor: workspace.sidebarColor || '#0f172a',
            fontFamily: workspace.fontFamily || 'Inter'
          });

          setClientBranding({
            backgroundColor: workspace.clientBackgroundColor || '#ffffff',
            textColor: workspace.clientTextColor || '#1f2937',
            logoBackgroundColor: workspace.clientLogoBackgroundColor || '#ffffff',
            fontFamily: workspace.clientFontFamily || 'Inter',
            loginBackgroundColor: workspace.clientLoginBackgroundColor || '#f8fafc'
          });

          setNotifications({
            emailNotifications: workspace.emailNotifications !== false,
            smsNotifications: workspace.smsNotifications || false,
            jobUpdates: workspace.jobUpdates !== false,
            hiveAlerts: workspace.hiveAlerts !== false,
            clientNotifications: workspace.clientNotifications !== false,
            serverNotifications: workspace.serverNotifications !== false
          });

          setFeatures({
            allowHiveJobs: workspace.allowHiveJobs !== false,
            autoAssignJobs: workspace.autoAssignJobs !== false,
            requireClientApproval: workspace.requireClientApproval || false,
            enableGpsTracking: workspace.enableGpsTracking || false,
            enableTwoFactorAuth: workspace.enableTwoFactorAuth || false,
            allowClientPortal: workspace.allowClientPortal !== false
          });

          setServiceDefaults({
            defaultServiceDeadlineDays: workspace.defaultServiceDeadlineDays || 5,
            excludeSundays: workspace.excludeSundays !== false,
            defaultPriority: workspace.defaultPriority || 'standard',
            defaultServiceType: workspace.defaultServiceType || 'standard-service'
          });

          setJobNumbering({
            prefix: workspace.jobNumberPrefix || 'PS',
            startingNumber: workspace.jobNumberStarting || 1000,
            currentNumber: workspace.jobNumberCurrent || workspace.jobNumberStarting || 1000,
            numberLength: workspace.jobNumberLength || 4,
            format: workspace.jobNumberFormat || 'prefix-number',
            separator: workspace.jobNumberSeparator || '-'
          });

          setCustomDomain({
            domain: workspace.customDomain || '',
            isVerified: workspace.customDomainVerified || false,
            verificationStatus: workspace.customDomainStatus || 'pending',
            dnsRecords: workspace.customDomainDnsRecords || null
          });
        }
      }
    } catch (error) {
      console.error('Failed to load workspace settings:', error);
      toast.error('Failed to load workspace settings');
    } finally {
      setLoading(false);
    }
  };

  const saveWorkspaceSettings = async () => {
    try {
      setSaving(true);
      const workspaceId = localStorage.getItem('workspaceId');
      console.log('Saving workspace settings for ID:', workspaceId);
      
      const updatedWorkspace = {
        ...basicInfo,
        ...branding,
        ...notifications,
        ...features,
        ...serviceDefaults,
        // Client branding fields
        clientBackgroundColor: clientBranding.backgroundColor,
        clientTextColor: clientBranding.textColor,
        clientLogoBackgroundColor: clientBranding.logoBackgroundColor,
        clientFontFamily: clientBranding.fontFamily,
        clientLoginBackgroundColor: clientBranding.loginBackgroundColor,
        // Job numbering
        jobNumberPrefix: jobNumbering.prefix,
        jobNumberStarting: jobNumbering.startingNumber,
        jobNumberCurrent: jobNumbering.currentNumber,
        jobNumberLength: jobNumbering.numberLength,
        jobNumberFormat: jobNumbering.format,
        jobNumberSeparator: jobNumbering.separator,
        // Custom domain
        customDomain: customDomain.domain,
        customDomainVerified: customDomain.isVerified,
        customDomainStatus: customDomain.verificationStatus,
        customDomainDnsRecords: customDomain.dnsRecords
      };

      const response = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedWorkspace)
      });

      console.log('Workspace update response status:', response.status);
      console.log('Workspace update response ok:', response.ok);

      if (response.ok) {
        const result = await response.json();
        console.log('Workspace update result:', result);
        if (result.success) {
          toast.success('Workspace settings saved successfully!');
          setWorkspaceInfo(result.workspace);
          
          // Trigger a page refresh to apply theme changes
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        } else {
          throw new Error(result.error || 'Failed to save settings');
        }
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      console.error('Failed to save workspace settings:', error);
      toast.error('Failed to save workspace settings');
    } finally {
      setSaving(false);
    }
  };

  const fontOptions = [
    { value: 'Inter', label: 'Inter (Default)' },
    { value: 'Roboto', label: 'Roboto' },
    { value: 'Open Sans', label: 'Open Sans' },
    { value: 'Lato', label: 'Lato' },
    { value: 'Source Sans Pro', label: 'Source Sans Pro' },
    { value: 'Poppins', label: 'Poppins' },
    { value: 'Montserrat', label: 'Montserrat' },
    { value: 'Georgia', label: 'Georgia (Serif)' },
    { value: 'Times New Roman', label: 'Times New Roman (Serif)' }
  ];

  // Domain validation and checking
  const validateDomain = (domain: string) => {
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    return domainRegex.test(domain);
  };

  const checkDomainAvailability = async (domain: string) => {
    if (!validateDomain(domain)) {
      toast.error('Please enter a valid domain name (e.g., yourfirm.com)');
      return;
    }

    setDomainCheck({ isChecking: true, isAvailable: null, lastChecked: null });

    try {
      const response = await fetch('/api/workspaces/check-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain })
      });

      const result = await response.json();

      if (response.ok) {
        setDomainCheck({
          isChecking: false,
          isAvailable: result.available,
          lastChecked: new Date().toISOString()
        });

        if (result.available) {
          toast.success(`${domain} is available!`);
        } else {
          toast.error(`${domain} is already taken`);
        }
      } else {
        throw new Error(result.error || 'Failed to check domain');
      }
    } catch (error) {
      console.error('Domain check failed:', error);
      toast.error('Failed to check domain availability');
      setDomainCheck({ isChecking: false, isAvailable: null, lastChecked: null });
    }
  };

  const setupCustomDomain = async () => {
    if (!validateDomain(customDomain.domain)) {
      toast.error('Please enter a valid domain name');
      return;
    }

    if (domainCheck.isAvailable === false) {
      toast.error('This domain is not available');
      return;
    }

    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/workspaces/${workspaceId}/setup-domain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: customDomain.domain })
      });

      const result = await response.json();

      if (response.ok) {
        setCustomDomain(prev => ({
          ...prev,
          verificationStatus: 'pending',
          dnsRecords: result.dnsRecords
        }));
        toast.success('Domain setup initiated! Please configure your DNS records.');
      } else {
        throw new Error(result.error || 'Failed to setup domain');
      }
    } catch (error) {
      console.error('Domain setup failed:', error);
      toast.error('Failed to setup custom domain');
    }
  };

  const verifyCustomDomain = async () => {
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/workspaces/${workspaceId}/verify-domain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: customDomain.domain })
      });

      const result = await response.json();

      if (response.ok) {
        setCustomDomain(prev => ({
          ...prev,
          isVerified: result.verified,
          verificationStatus: result.verified ? 'verified' : 'failed'
        }));

        if (result.verified) {
          toast.success('Domain verified successfully!');
        } else {
          toast.error('Domain verification failed. Please check your DNS settings.');
        }
      } else {
        throw new Error(result.error || 'Failed to verify domain');
      }
    } catch (error) {
      console.error('Domain verification failed:', error);
      toast.error('Failed to verify custom domain');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Loading workspace settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My Account</h1>
          <p className="text-slate-600">Manage your account settings, pricing, and preferences</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" onClick={loadWorkspaceSettings} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={saveWorkspaceSettings} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Settings Tabs */}
      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList className="grid w-full grid-cols-10">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="branding">Branding</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="service">Service</TabsTrigger>
          <TabsTrigger value="jobnumbers">Job Numbers</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="jobtypes">Job Types</TabsTrigger>
          <TabsTrigger value="forms">Visual Forms</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        {/* Basic Information */}
        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Building className="h-5 w-5 mr-2" />
                Company Information
              </CardTitle>
              <CardDescription>
                Update your process service firm's basic information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Firm Name</Label>
                  <Input
                    value={basicInfo.firmName}
                    onChange={(e) => setBasicInfo(prev => ({ ...prev, firmName: e.target.value }))}
                    placeholder="Your Process Service Firm"
                  />
                </div>
                <div>
                  <Label>Owner Name</Label>
                  <Input
                    value={basicInfo.ownerName}
                    onChange={(e) => setBasicInfo(prev => ({ ...prev, ownerName: e.target.value }))}
                    placeholder="John Smith"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    value={basicInfo.ownerEmail}
                    onChange={(e) => setBasicInfo(prev => ({ ...prev, ownerEmail: e.target.value }))}
                    placeholder="owner@firm.com"
                  />
                </div>
                <div>
                  <Label>Business Phone</Label>
                  <Input
                    value={basicInfo.businessPhone}
                    onChange={(e) => setBasicInfo(prev => ({ ...prev, businessPhone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              <div>
                <Label>Business Address</Label>
                <Textarea
                  value={basicInfo.businessAddress}
                  onChange={(e) => setBasicInfo(prev => ({ ...prev, businessAddress: e.target.value }))}
                  placeholder="123 Main Street, Austin, TX 78701"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Website</Label>
                  <Input
                    value={basicInfo.businessWebsite}
                    onChange={(e) => setBasicInfo(prev => ({ ...prev, businessWebsite: e.target.value }))}
                    placeholder="https://yourfirm.com"
                  />
                </div>
                <div>
                  <Label>License Number</Label>
                  <Input
                    value={basicInfo.businessLicense}
                    onChange={(e) => setBasicInfo(prev => ({ ...prev, businessLicense: e.target.value }))}
                    placeholder="License #123456"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Custom Domain */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Globe className="h-5 w-5 mr-2" />
                Custom Domain
              </CardTitle>
              <CardDescription>
                Set up your own domain for professional branding (e.g., yourfirm.com)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Globe className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900">Professional Custom Domain</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Use your own domain (like yourfirm.com) instead of the default subdomain.
                      Perfect for white-labeling and professional client interactions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label>Your Custom Domain</Label>
                  <div className="flex space-x-2 mt-1">
                    <Input
                      value={customDomain.domain}
                      onChange={(e) => {
                        setCustomDomain(prev => ({ ...prev, domain: e.target.value }));
                        // Reset domain check when domain changes
                        setDomainCheck({ isChecking: false, isAvailable: null, lastChecked: null });
                      }}
                      placeholder="yourfirm.com"
                      className="flex-1"
                      disabled={customDomain.isVerified}
                    />
                    <Button
                      variant="outline"
                      onClick={() => checkDomainAvailability(customDomain.domain)}
                      disabled={!customDomain.domain || domainCheck.isChecking || customDomain.isVerified}
                    >
                      {domainCheck.isChecking ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Checking...
                        </>
                      ) : (
                        'Check Availability'
                      )}
                    </Button>
                  </div>

                  {/* Domain Immutability Warning */}
                  {customDomain.isVerified && (
                    <div className="mt-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                        <span className="text-amber-800 font-medium">
                          Custom domain is locked once verified
                        </span>
                      </div>
                      <p className="text-xs text-amber-700 mt-1">
                        Domain changes require platform admin approval for security and branding integrity.
                      </p>
                    </div>
                  )}

                  {/* Domain Check Results */}
                  {domainCheck.lastChecked && !customDomain.isVerified && (
                    <div className={`mt-2 p-3 rounded-lg ${
                      domainCheck.isAvailable
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-red-50 border border-red-200'
                    }`}>
                      <div className="flex items-center space-x-2">
                        {domainCheck.isAvailable ? (
                          <>
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-green-800 font-medium">
                              {customDomain.domain} is available!
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            <span className="text-red-800 font-medium">
                              {customDomain.domain} is already taken
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Domain Status */}
                {customDomain.domain && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${
                          customDomain.verificationStatus === 'verified' ? 'bg-green-500' :
                          customDomain.verificationStatus === 'pending' ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`}></div>
                        <div>
                          <p className="font-medium text-slate-900">
                            Status: {customDomain.verificationStatus === 'verified' ? 'Verified' :
                                    customDomain.verificationStatus === 'pending' ? 'Pending Verification' :
                                    'Setup Required'}
                          </p>
                          <p className="text-sm text-slate-600">
                            {customDomain.verificationStatus === 'verified'
                              ? `${customDomain.domain} is live and working!`
                              : customDomain.verificationStatus === 'pending'
                              ? 'Waiting for DNS configuration'
                              : 'Domain needs to be configured'
                            }
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {customDomain.verificationStatus === 'pending' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={verifyCustomDomain}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Verify Now
                          </Button>
                        )}
                        {domainCheck.isAvailable && customDomain.verificationStatus !== 'verified' && (
                          <Button
                            size="sm"
                            onClick={setupCustomDomain}
                            disabled={!domainCheck.isAvailable}
                          >
                            <Settings className="h-4 w-4 mr-2" />
                            Setup Domain
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* DNS Records (shown when domain is being set up) */}
                    {customDomain.dnsRecords && customDomain.verificationStatus === 'pending' && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <h4 className="font-medium text-yellow-900 mb-3">
                          DNS Configuration Required
                        </h4>
                        <p className="text-sm text-yellow-800 mb-3">
                          Add these DNS records to your domain provider (GoDaddy, Cloudflare, etc.):
                        </p>
                        <div className="bg-white rounded border p-3 font-mono text-sm">
                          <div className="grid grid-cols-4 gap-4 text-xs font-semibold text-gray-600 mb-2">
                            <span>Type</span>
                            <span>Name</span>
                            <span>Value</span>
                            <span>TTL</span>
                          </div>
                          {customDomain.dnsRecords && Object.entries(customDomain.dnsRecords).map(([key, record]: [string, any]) => (
                            <div key={key} className="grid grid-cols-4 gap-4 py-1 border-t text-xs">
                              <span className="font-semibold">{record.type}</span>
                              <span>{record.name}</span>
                              <span className="break-all">{record.value}</span>
                              <span>{record.ttl || '3600'}</span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-yellow-700 mt-2">
                          DNS changes can take up to 48 hours to propagate. Click "Verify Now" once you've added these records.
                        </p>
                      </div>
                    )}

                    {/* Success State */}
                    {customDomain.verificationStatus === 'verified' && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <Globe className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-green-900">Domain Active!</h4>
                            <p className="text-sm text-green-700">
                              Your custom domain <strong>{customDomain.domain}</strong> is now live.
                              Clients can access your portal at your branded URL.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Benefits */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Benefits of Custom Domains</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• Professional branded client portal</li>
                    <li>• Improved trust and credibility</li>
                    <li>• White-label your service offering</li>
                    <li>• Better SEO and marketing opportunities</li>
                    <li>• Custom email addresses (contact@yourfirm.com)</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Branding & Appearance */}
        <TabsContent value="branding" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Palette className="h-5 w-5 mr-2" />
                Branding & Appearance
              </CardTitle>
              <CardDescription>
                Customize the look and feel of your workspace
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Admin Interface Logo Upload */}
              <div>
                <Label>Admin Interface Logo</Label>
                <p className="text-xs text-slate-500 mb-2">
                  Logo displayed in your workspace admin interface (sidebar)
                </p>
                <div className="flex items-center space-x-4 mt-2">
                  {branding.logoUrl ? (
                    <div className="relative inline-block">
                      <img
                        src={branding.logoUrl}
                        alt="Logo"
                        className="max-h-24 max-w-32 object-contain border rounded bg-white p-2"
                        style={{ minHeight: '60px', minWidth: '80px' }}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute -top-2 -right-2 h-6 w-6 p-0"
                        onClick={() => setBranding(prev => ({ ...prev, logoUrl: '' }))}
                      >
                        ×
                      </Button>
                    </div>
                  ) : (
                    <div className="h-16 w-16 border-2 border-dashed border-slate-300 rounded flex items-center justify-center">
                      <Upload className="h-6 w-6 text-slate-400" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div>
                      <input
                        type="file"
                        id="logo-upload"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            // Create a data URL for preview
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              setBranding(prev => ({ ...prev, logoUrl: event.target?.result as string }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <Button
                        variant="outline"
                        onClick={() => document.getElementById('logo-upload')?.click()}
                        className="w-full"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Logo
                      </Button>
                    </div>
                    <div className="relative">
                      <Input
                        value={branding.logoUrl.startsWith('data:') ? '' : branding.logoUrl}
                        onChange={(e) => setBranding(prev => ({ ...prev, logoUrl: e.target.value }))}
                        placeholder="Or enter logo URL: https://your-logo.com/logo.png"
                        className="text-sm"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Upload an image file or enter a URL to your logo (PNG, JPG, SVG)
                    </p>
                  </div>
                </div>
              </div>

              {/* Client Interface Logo Upload */}
              <div>
                <Label>Client Portal Logo</Label>
                <p className="text-xs text-slate-500 mb-2">
                  Logo displayed to clients on their login portal and dashboard
                </p>
                <div className="flex items-center space-x-4 mt-2">
                  {branding.clientLogoUrl ? (
                    <div className="relative inline-block">
                      <img
                        src={branding.clientLogoUrl}
                        alt="Client Logo"
                        className="max-h-24 max-w-32 object-contain border rounded bg-white p-2"
                        style={{ minHeight: '60px', minWidth: '80px' }}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute -top-2 -right-2 h-6 w-6 p-0"
                        onClick={() => setBranding(prev => ({ ...prev, clientLogoUrl: '' }))}
                      >
                        ×
                      </Button>
                    </div>
                  ) : (
                    <div className="h-16 w-16 border-2 border-dashed border-slate-300 rounded flex items-center justify-center">
                      <Upload className="h-6 w-6 text-slate-400" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <div>
                      <input
                        type="file"
                        id="client-logo-upload"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            // Create a data URL for preview
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              setBranding(prev => ({ ...prev, clientLogoUrl: event.target?.result as string }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <Button
                        variant="outline"
                        onClick={() => document.getElementById('client-logo-upload')?.click()}
                        className="w-full"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Client Logo
                      </Button>
                    </div>
                    <div className="relative">
                      <Input
                        value={branding.clientLogoUrl.startsWith('data:') ? '' : branding.clientLogoUrl}
                        onChange={(e) => setBranding(prev => ({ ...prev, clientLogoUrl: e.target.value }))}
                        placeholder="Or enter client logo URL: https://your-logo.com/client-logo.png"
                        className="text-sm"
                      />
                    </div>
                    <p className="text-xs text-slate-500">
                      Separate logo for client-facing interfaces. Should work well on light backgrounds.
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Color Scheme */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label>Primary Color</Label>
                  <div className="flex items-center space-x-2 mt-2">
                    <input
                      type="color"
                      value={branding.primaryColor}
                      onChange={(e) => setBranding(prev => ({ ...prev, primaryColor: e.target.value }))}
                      className="w-12 h-10 border rounded cursor-pointer"
                    />
                    <Input
                      value={branding.primaryColor}
                      onChange={(e) => setBranding(prev => ({ ...prev, primaryColor: e.target.value }))}
                      placeholder="#3b82f6"
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Main brand color for buttons, links, etc.</p>
                </div>

                <div>
                  <Label>Secondary Color</Label>
                  <div className="flex items-center space-x-2 mt-2">
                    <input
                      type="color"
                      value={branding.secondaryColor}
                      onChange={(e) => setBranding(prev => ({ ...prev, secondaryColor: e.target.value }))}
                      className="w-12 h-10 border rounded cursor-pointer"
                    />
                    <Input
                      value={branding.secondaryColor}
                      onChange={(e) => setBranding(prev => ({ ...prev, secondaryColor: e.target.value }))}
                      placeholder="#60a5fa"
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Accent color for highlights and hover states</p>
                </div>
              </div>

              <Separator />

              {/* Typography */}
              <div>
                <Label>Font Family</Label>
                <Select value={branding.fontFamily} onValueChange={(value) => setBranding(prev => ({ ...prev, fontFamily: value }))}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {fontOptions.map(font => (
                      <SelectItem key={font.value} value={font.value}>
                        <span style={{ fontFamily: font.value }}>{font.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-1">Choose the font family for your workspace</p>
              </div>

              {/* Sidebar Color */}
              <div>
                <Label>Sidebar Color</Label>
                <div className="flex items-center space-x-2 mt-2">
                  <input
                    type="color"
                    value={branding.sidebarColor}
                    onChange={(e) => setBranding(prev => ({ ...prev, sidebarColor: e.target.value }))}
                    className="w-12 h-10 border rounded cursor-pointer"
                  />
                  <Input
                    value={branding.sidebarColor}
                    onChange={(e) => setBranding(prev => ({ ...prev, sidebarColor: e.target.value }))}
                    placeholder="#0f172a"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">Background color for the navigation sidebar</p>
              </div>

              <Separator />

              {/* Client Portal Theming */}
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Client Portal Theming</Label>
                  <p className="text-xs text-slate-500 mt-1">Customize how your client-facing login portal and dashboard appear</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Client Background Color</Label>
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="color"
                        value={clientBranding.backgroundColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, backgroundColor: e.target.value }))}
                        className="w-12 h-10 border rounded cursor-pointer"
                      />
                      <Input
                        value={clientBranding.backgroundColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, backgroundColor: e.target.value }))}
                        placeholder="#ffffff"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Main background color for client portal</p>
                  </div>

                  <div>
                    <Label>Client Text Color</Label>
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="color"
                        value={clientBranding.textColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, textColor: e.target.value }))}
                        className="w-12 h-10 border rounded cursor-pointer"
                      />
                      <Input
                        value={clientBranding.textColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, textColor: e.target.value }))}
                        placeholder="#1f2937"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Primary text color for client portal</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Login Background Color</Label>
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="color"
                        value={clientBranding.loginBackgroundColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, loginBackgroundColor: e.target.value }))}
                        className="w-12 h-10 border rounded cursor-pointer"
                      />
                      <Input
                        value={clientBranding.loginBackgroundColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, loginBackgroundColor: e.target.value }))}
                        placeholder="#f8fafc"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Background color for client login page</p>
                  </div>

                  <div>
                    <Label>Logo Background Color</Label>
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="color"
                        value={clientBranding.logoBackgroundColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, logoBackgroundColor: e.target.value }))}
                        className="w-12 h-10 border rounded cursor-pointer"
                      />
                      <Input
                        value={clientBranding.logoBackgroundColor}
                        onChange={(e) => setClientBranding(prev => ({ ...prev, logoBackgroundColor: e.target.value }))}
                        placeholder="#ffffff"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Background color around client logo</p>
                  </div>
                </div>

                <div>
                  <Label>Client Portal Font Family</Label>
                  <Select value={clientBranding.fontFamily} onValueChange={(value) => setClientBranding(prev => ({ ...prev, fontFamily: value }))}>
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {fontOptions.map(font => (
                        <SelectItem key={font.value} value={font.value}>
                          <span style={{ fontFamily: font.value }}>{font.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">Font family for client-facing interfaces</p>
                </div>
              </div>

              {/* Preview */}
              <div className="space-y-4">
                <Label>Preview</Label>

                {/* Admin Interface Preview */}
                <div>
                  <h4 className="text-sm font-medium text-slate-700 mb-2">Admin Interface</h4>
                  <div
                    className="border rounded-lg p-4"
                    style={{
                      backgroundColor: branding.primaryColor + '10',
                      fontFamily: branding.fontFamily
                    }}
                  >
                    <div className="flex items-center space-x-3">
                      {branding.logoUrl && (
                        <img src={branding.logoUrl} alt="Admin Logo" className="h-8 w-auto object-contain" />
                      )}
                      <div>
                        <h4 style={{ color: branding.primaryColor }} className="font-medium">
                          {basicInfo.firmName || 'Your Firm Name'}
                        </h4>
                        <p className="text-sm text-slate-600">Admin interface with your branding</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div
                        className="inline-block px-3 py-1 rounded text-white text-sm"
                        style={{ backgroundColor: branding.primaryColor }}
                      >
                        Admin Button
                      </div>
                    </div>
                  </div>
                </div>

                {/* Client Portal Preview */}
                <div>
                  <h4 className="text-sm font-medium text-slate-700 mb-2">Client Portal</h4>
                  <div
                    className="border rounded-lg p-4"
                    style={{
                      backgroundColor: clientBranding.backgroundColor,
                      fontFamily: clientBranding.fontFamily,
                      color: clientBranding.textColor
                    }}
                  >
                    <div className="flex items-center space-x-3">
                      {branding.clientLogoUrl ? (
                        <div
                          className="p-2 rounded"
                          style={{ backgroundColor: clientBranding.logoBackgroundColor }}
                        >
                          <img src={branding.clientLogoUrl} alt="Client Logo" className="h-8 w-auto object-contain" />
                        </div>
                      ) : (
                        <div
                          className="w-8 h-8 rounded"
                          style={{ backgroundColor: branding.primaryColor }}
                        ></div>
                      )}
                      <div>
                        <h4 className="font-medium" style={{ color: clientBranding.textColor }}>
                          {basicInfo.firmName || 'Your Firm Name'}
                        </h4>
                        <p className="text-sm opacity-70">Client portal with custom branding</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div
                        className="inline-block px-3 py-1 rounded text-white text-sm"
                        style={{ backgroundColor: branding.primaryColor }}
                      >
                        Client Button
                      </div>
                    </div>
                  </div>
                </div>

                {/* Client Portal Actions */}
                <div className="mt-6 pt-4 border-t space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Dialog open={previewModalOpen} onOpenChange={setPreviewModalOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="lg">
                          <Eye className="h-4 w-4 mr-2" />
                          Preview Portal
                        </Button>
                      </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Client Portal Preview</DialogTitle>
                        <DialogDescription>
                          This is how your clients will see the login portal with your current branding settings.
                        </DialogDescription>
                      </DialogHeader>

                      {/* Client Portal Preview */}
                      <div
                        className="w-full h-[600px] border rounded-lg overflow-hidden"
                        style={{
                          backgroundColor: clientBranding.loginBackgroundColor,
                          fontFamily: clientBranding.fontFamily
                        }}
                      >
                        <div className="h-full flex items-center justify-center p-8">
                          <div
                            className="w-full max-w-md border rounded-lg shadow-lg p-6"
                            style={{ backgroundColor: clientBranding.backgroundColor }}
                          >
                            {/* Header */}
                            <div className="text-center mb-6">
                              <div className="flex justify-center mb-4">
                                {branding.clientLogoUrl ? (
                                  <div
                                    className="p-3 rounded-lg"
                                    style={{ backgroundColor: clientBranding.logoBackgroundColor }}
                                  >
                                    <img
                                      src={branding.clientLogoUrl}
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
                                      {basicInfo.firmName || 'Your Firm'}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <h2
                                className="text-2xl font-bold mb-2"
                                style={{ color: clientBranding.textColor }}
                              >
                                Client Portal
                              </h2>
                              <p
                                className="text-sm opacity-70"
                                style={{ color: clientBranding.textColor }}
                              >
                                Sign in to view your cases and documents
                              </p>
                            </div>

                            {/* Login Form Preview */}
                            <div className="space-y-4">
                              <div>
                                <label
                                  className="block text-sm font-medium mb-1"
                                  style={{ color: clientBranding.textColor }}
                                >
                                  Email
                                </label>
                                <div
                                  className="w-full px-3 py-2 border rounded text-sm"
                                  style={{
                                    borderColor: `${clientBranding.textColor}20`,
                                    backgroundColor: clientBranding.backgroundColor,
                                    color: clientBranding.textColor
                                  }}
                                >
                                  client@example.com
                                </div>
                              </div>

                              <div>
                                <label
                                  className="block text-sm font-medium mb-1"
                                  style={{ color: clientBranding.textColor }}
                                >
                                  Password
                                </label>
                                <div
                                  className="w-full px-3 py-2 border rounded text-sm"
                                  style={{
                                    borderColor: `${clientBranding.textColor}20`,
                                    backgroundColor: clientBranding.backgroundColor,
                                    color: clientBranding.textColor
                                  }}
                                >
                                  ••••••••
                                </div>
                              </div>

                              <div
                                className="w-full py-2 px-4 rounded font-medium text-center text-white cursor-pointer"
                                style={{ backgroundColor: branding.primaryColor }}
                              >
                                Sign In
                              </div>
                            </div>

                            {/* Footer */}
                            <div className="mt-6 text-center">
                              <p
                                className="text-xs opacity-60"
                                style={{ color: clientBranding.textColor }}
                              >
                                Need help? Contact {basicInfo.firmName || 'us'} for assistance
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-start space-x-3">
                          <Eye className="h-5 w-5 text-blue-600 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-blue-900">Preview Notes</h4>
                            <p className="text-sm text-blue-700 mt-1">
                              This preview shows how your client portal login page will appear with your current branding settings.
                              Changes to logos, colors, and fonts will be reflected here in real-time.
                            </p>
                          </div>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Button
                    size="lg"
                    onClick={() => {
                      // Clear current user and redirect to login with client mode
                      localStorage.setItem('loginAsWorkspaceOwner', 'false');
                      localStorage.removeItem('user');
                      localStorage.removeItem('authToken');
                      window.location.href = '/login?client=true';
                    }}
                  >
                    <Globe className="h-4 w-4 mr-2" />
                    Launch Client Portal
                  </Button>
                  </div>

                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
                    <strong>Launch Portal:</strong> Opens the actual client portal in a new window with your branding applied.
                    Use test credentials: <code className="bg-blue-100 px-1 rounded">client@test.com</code> / <code className="bg-blue-100 px-1 rounded">password</code>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features */}
        <TabsContent value="features" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="h-5 w-5 mr-2" />
                Workspace Features
              </CardTitle>
              <CardDescription>
                Enable or disable specific features for your workspace
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                {
                  key: 'allowHiveJobs',
                  title: 'Enable Hive Jobs',
                  description: 'Allow broadcasting jobs to the process server marketplace',
                  icon: Globe
                },
                {
                  key: 'autoAssignJobs',
                  title: 'Auto-Assign Jobs',
                  description: 'Automatically assign jobs to available process servers',
                  icon: Users
                },
                {
                  key: 'requireClientApproval',
                  title: 'Require Client Approval',
                  description: 'Clients must approve jobs before processing',
                  icon: Shield
                },
                {
                  key: 'enableGpsTracking',
                  title: 'GPS Tracking',
                  description: 'Track process server locations during service attempts',
                  icon: MapPin
                },
                {
                  key: 'enableTwoFactorAuth',
                  title: 'Two-Factor Authentication',
                  description: 'Require 2FA for all workspace users',
                  icon: Shield
                },
                {
                  key: 'allowClientPortal',
                  title: 'Client Portal Access',
                  description: 'Allow clients to access their own portal to view jobs',
                  icon: Eye
                }
              ].map((feature) => (
                <div key={feature.key} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <feature.icon className="h-5 w-5 text-slate-500" />
                    <div>
                      <h4 className="font-medium">{feature.title}</h4>
                      <p className="text-sm text-slate-600">{feature.description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={features[feature.key as keyof typeof features]}
                    onCheckedChange={(checked) => setFeatures(prev => ({ ...prev, [feature.key]: checked }))}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Service Defaults */}
        <TabsContent value="service" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="h-5 w-5 mr-2" />
                Service Defaults
              </CardTitle>
              <CardDescription>
                Configure default settings for new service jobs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="defaultDeadlineDays">Default Service Deadline (Days)</Label>
                  <Input
                    id="defaultDeadlineDays"
                    type="number"
                    min="1"
                    max="30"
                    value={serviceDefaults.defaultServiceDeadlineDays}
                    onChange={(e) => setServiceDefaults(prev => ({
                      ...prev,
                      defaultServiceDeadlineDays: parseInt(e.target.value) || 5
                    }))}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Number of days from job creation to auto-fill deadline
                  </p>
                </div>

                <div>
                  <Label htmlFor="defaultPriority">Default Priority</Label>
                  <Select
                    value={serviceDefaults.defaultPriority}
                    onValueChange={(value) => setServiceDefaults(prev => ({ ...prev, defaultPriority: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard (3-5 days)</SelectItem>
                      <SelectItem value="rush">Rush (1-2 days)</SelectItem>
                      <SelectItem value="urgent">Urgent (Same day)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="defaultServiceType">Default Service Type</Label>
                  <Select
                    value={serviceDefaults.defaultServiceType}
                    onValueChange={(value) => setServiceDefaults(prev => ({ ...prev, defaultServiceType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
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

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Exclude Sundays</Label>
                    <p className="text-xs text-slate-500">
                      Skip Sundays when calculating deadline dates
                    </p>
                  </div>
                  <Switch
                    checked={serviceDefaults.excludeSundays}
                    onCheckedChange={(checked) => setServiceDefaults(prev => ({ ...prev, excludeSundays: checked }))}
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <Settings className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-blue-900">Deadline Calculation</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      When creating new jobs, the deadline will be automatically set to {serviceDefaults.defaultServiceDeadlineDays} business days from today
                      {serviceDefaults.excludeSundays ? ', excluding Sundays' : ''}.
                      Example: Job created today would have deadline of{' '}
                      <strong>
                        {(() => {
                          const today = new Date();
                          let deadline = new Date(today);
                          let daysAdded = 0;
                          while (daysAdded < serviceDefaults.defaultServiceDeadlineDays) {
                            deadline.setDate(deadline.getDate() + 1);
                            if (!(serviceDefaults.excludeSundays && deadline.getDay() === 0)) {
                              daysAdded++;
                            }
                          }
                          return deadline.toLocaleDateString();
                        })()}
                      </strong>
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Job Numbering */}
        <TabsContent value="jobnumbers" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Database className="h-5 w-5 mr-2" />
                Job Numbering Configuration
              </CardTitle>
              <CardDescription>
                Configure how job numbers are generated for your workspace
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="jobPrefix">Job Number Prefix</Label>
                  <Input
                    id="jobPrefix"
                    value={jobNumbering.prefix}
                    onChange={(e) => setJobNumbering(prev => ({ ...prev, prefix: e.target.value.toUpperCase() }))}
                    placeholder="PS"
                    maxLength={10}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Letters/numbers to appear before the job number (e.g., PS, CASE, JOB)
                  </p>
                </div>

                <div>
                  <Label htmlFor="startingNumber">Starting Number</Label>
                  <Input
                    id="startingNumber"
                    type="number"
                    min="1"
                    value={jobNumbering.startingNumber}
                    onChange={(e) => setJobNumbering(prev => ({
                      ...prev,
                      startingNumber: parseInt(e.target.value) || 1,
                      currentNumber: Math.max(parseInt(e.target.value) || 1, prev.currentNumber)
                    }))}
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    The first job number to start with
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="numberLength">Minimum Number Length</Label>
                  <Select
                    value={jobNumbering.numberLength.toString()}
                    onValueChange={(value) => setJobNumbering(prev => ({ ...prev, numberLength: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">3 digits (001, 002, ...)</SelectItem>
                      <SelectItem value="4">4 digits (0001, 0002, ...)</SelectItem>
                      <SelectItem value="5">5 digits (00001, 00002, ...)</SelectItem>
                      <SelectItem value="6">6 digits (000001, 000002, ...)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="jobFormat">Number Format</Label>
                  <Select
                    value={jobNumbering.format}
                    onValueChange={(value) => setJobNumbering(prev => ({ ...prev, format: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="prefix-number">Prefix-Number (PS-1001)</SelectItem>
                      <SelectItem value="number-prefix">Number-Prefix (1001-PS)</SelectItem>
                      <SelectItem value="number-only">Number Only (1001)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {jobNumbering.format !== 'number-only' && (
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="separator">Separator</Label>
                    <Select
                      value={jobNumbering.separator}
                      onValueChange={(value) => setJobNumbering(prev => ({ ...prev, separator: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="-">Dash (-)</SelectItem>
                        <SelectItem value="_">Underscore (_)</SelectItem>
                        <SelectItem value=".">Period (.)</SelectItem>
                        <SelectItem value="none">No Separator</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Current Number</Label>
                    <div className="text-sm text-slate-600 bg-slate-50 p-2 rounded border">
                      Next job will be: <strong>{jobNumbering.currentNumber}</strong>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <Eye className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-blue-900">Preview</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Next job number will be: <strong className="text-lg">
                        {(() => {
                          const separator = jobNumbering.separator === 'none' ? '' : jobNumbering.separator;
                          const paddedNumber = jobNumbering.currentNumber.toString().padStart(jobNumbering.numberLength, '0');

                          if (jobNumbering.format === 'prefix-number') {
                            return `${jobNumbering.prefix}${separator}${paddedNumber}`;
                          } else if (jobNumbering.format === 'number-prefix') {
                            return `${paddedNumber}${separator}${jobNumbering.prefix}`;
                          } else {
                            return paddedNumber;
                          }
                        })()}
                      </strong>
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start">
                  <Settings className="h-5 w-5 text-amber-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-amber-900">Important Notes</h3>
                    <ul className="text-sm text-amber-700 mt-1 space-y-1">
                      <li>• Changing the starting number only affects new jobs</li>
                      <li>• Current number tracks the next job number to assign</li>
                      <li>• Job numbers are automatically incremented for each new job</li>
                      <li>• Format changes apply immediately to new jobs</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pricing */}
        <TabsContent value="pricing" className="space-y-6">
          <WorkspacePricing />
        </TabsContent>

        {/* Categories */}
        <TabsContent value="categories" className="space-y-6">
          <WorkspaceCategories />
        </TabsContent>

        {/* Job Types */}
        <TabsContent value="jobtypes" className="space-y-6">
          <WorkspaceJobTypes />
        </TabsContent>

        {/* Visual Form Builder */}
        <TabsContent value="forms" className="h-[calc(100vh-200px)]">
          <VisualFormBuilder />
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                Notification Preferences
              </CardTitle>
              <CardDescription>
                Configure how and when you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                {
                  key: 'emailNotifications',
                  title: 'Email Notifications',
                  description: 'Receive notifications via email',
                  icon: Mail
                },
                {
                  key: 'smsNotifications',
                  title: 'SMS Notifications',
                  description: 'Receive notifications via text message',
                  icon: Phone
                },
                {
                  key: 'jobUpdates',
                  title: 'Job Updates',
                  description: 'Get notified when job status changes',
                  icon: RefreshCw
                },
                {
                  key: 'hiveAlerts',
                  title: 'Hive Alerts',
                  description: 'Notifications about Hive job broadcasts and bids',
                  icon: Globe
                },
                {
                  key: 'clientNotifications',
                  title: 'Client Notifications',
                  description: 'Notifications about client activities',
                  icon: Users
                },
                {
                  key: 'serverNotifications',
                  title: 'Server Notifications',
                  description: 'Notifications about process server activities',
                  icon: Users
                }
              ].map((notification) => (
                <div key={notification.key} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <notification.icon className="h-5 w-5 text-slate-500" />
                    <div>
                      <h4 className="font-medium">{notification.title}</h4>
                      <p className="text-sm text-slate-600">{notification.description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications[notification.key as keyof typeof notifications]}
                    onCheckedChange={(checked) => setNotifications(prev => ({ ...prev, [notification.key]: checked }))}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Billing */}
        <TabsContent value="billing" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Subscription Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Crown className="h-5 w-5 mr-2" />
                  Subscription
                </CardTitle>
                <CardDescription>
                  Your current plan and usage
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {workspaceInfo && (
                  <>
                    <div>
                      <Label className="text-sm font-medium">Plan Name</Label>
                      <div className="mt-1 p-3 bg-slate-50 rounded-lg border">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-lg">
                            {workspaceInfo.subscriptionPlanId === 'trial' ? 'Free Trial' : '75 Jobs Monthly'}
                          </span>
                          <Badge variant={workspaceInfo.subscriptionStatus === 'active' ? 'default' : 'secondary'}>
                            {workspaceInfo.subscriptionStatus}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium">Job Usage</Label>
                      <div className="mt-1 p-3 bg-slate-50 rounded-lg border">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-slate-600">Used 23 of 75 jobs this month</span>
                          <span className="text-sm font-medium">31%</span>
                        </div>
                        <Progress value={31} className="h-2" />
                      </div>
                    </div>

                    <div className="pt-2">
                      <Button className="w-full" variant="outline">
                        <Crown className="h-4 w-4 mr-2" />
                        Change Plan
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Payment Info Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="h-5 w-5 mr-2" />
                  Payment Information
                </CardTitle>
                <CardDescription>
                  Billing details and status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {workspaceInfo && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-slate-500">Product Name</Label>
                        <p className="font-medium">Process Server Pro</p>
                      </div>
                      <div>
                        <Label className="text-xs text-slate-500">Billing Status</Label>
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-sm font-medium text-green-700">Active</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-slate-500">Balance Due</Label>
                        <p className="font-medium">$0.00</p>
                      </div>
                      <div>
                        <Label className="text-xs text-slate-500">Next Billing Date</Label>
                        <p className="text-sm">
                          {workspaceInfo.subscriptionEndDate 
                            ? new Date(workspaceInfo.subscriptionEndDate).toLocaleDateString()
                            : 'Not scheduled'
                          }
                        </p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs text-slate-500">Billing Email</Label>
                      <p className="text-sm">{basicInfo.ownerEmail || 'Not set'}</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Card on File Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="h-5 w-5 mr-2" />
                  Card on File
                </CardTitle>
                <CardDescription>
                  Payment method information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500">Name on Card</Label>
                    <p className="font-medium">{basicInfo.ownerName || 'Not available'}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Card Number</Label>
                    <p className="text-sm font-mono">Master XXXX-XXXX-XXXX-3775</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500">Expiration Date</Label>
                    <p className="text-sm">12/25</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Billing ZIP</Label>
                    <p className="text-sm">78701</p>
                  </div>
                </div>

                <div className="pt-2">
                  <Button className="w-full" variant="outline">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Update Card
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Jobs Created History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2" />
                  Jobs Created History
                </CardTitle>
                <CardDescription>
                  Monthly breakdown of job creation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { month: '2024-01', jobs: 23 },
                    { month: '2023-12', jobs: 41 },
                    { month: '2023-11', jobs: 35 },
                    { month: '2023-10', jobs: 28 },
                    { month: '2023-09', jobs: 32 },
                    { month: '2023-08', jobs: 19 }
                  ].map(({ month, jobs }) => (
                    <div key={month} className="flex items-center justify-between py-2 border-b border-slate-100">
                      <span className="text-sm font-medium">{month}</span>
                      <span className="text-sm text-slate-600">{jobs} Jobs</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Trial Upgrade Notice */}
          {workspaceInfo?.subscriptionStatus === 'trial' && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <AlertCircle className="h-5 w-5 text-blue-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-blue-900 mb-2">Trial Period Active</h3>
                    <p className="text-sm text-blue-700 mb-4">
                      Your free trial expires on {new Date(workspaceInfo.subscriptionEndDate).toLocaleDateString()}. 
                      Upgrade now to continue using all features and avoid service interruption.
                    </p>
                    <div className="flex space-x-3">
                      <Button className="bg-blue-600 hover:bg-blue-700">
                        <Crown className="h-4 w-4 mr-2" />
                        Upgrade Now
                      </Button>
                      <Button variant="outline" className="border-blue-300 text-blue-700 hover:bg-blue-100">
                        View Plans
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WorkspaceSettings;
