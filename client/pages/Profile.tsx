import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Separator } from '../components/ui/separator';
import {
  User,
  Mail,
  Building,
  Phone,
  MapPin,
  Shield,
  Bell,
  Settings,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface CompanyData {
  id: number;
  name: string;
  website: string;
  company_type: string;
  private_note?: string;
  phone_numbers: Array<{
    id: number;
    label: string;
    number: string;
  }>;
  email_addresses: Array<{
    id: number;
    label: string;
    email: string;
  }>;
  addresses: Array<{
    id: number;
    label: string;
    address1: string;
    address2?: string;
    city: string;
    state: string;
    postal_code: string;
    county?: string;
    primary: boolean;
  }>;
  contacts: Array<{
    id: number;
    first_name: string;
    last_name: string;
    title?: string;
    email: string;
    phone: string;
    license_number?: string;
    license_expiration?: string;
    primary: boolean;
  }>;
}

const Profile = () => {
  const { user } = useAuth();
  const [companyData, setCompanyData] = useState<CompanyData | null>(null);
  const [currentContact, setCurrentContact] = useState<CompanyData['contacts'][0] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRequestInProgress, setIsRequestInProgress] = useState(false);

  const createFallbackCompanyData = (): CompanyData => {
    const firstName = user?.name?.split(' ')[0] || 'User';
    const lastName = user?.name?.split(' ').slice(1).join(' ') || '';

    return {
      id: user?.id || 'user-profile',
      name: user?.company || `${firstName} ${lastName}`.trim() || 'Your Profile',
      website: '',
      company_type: user?.role === 'client' ? 'Client Profile' : 'Law Firm',
      private_note: 'Profile data from local user information',
      phone_numbers: [],
      email_addresses: [{
        id: 1,
        label: 'Primary Email',
        email: user?.email || ''
      }],
      addresses: [],
      contacts: [{
        id: 1,
        first_name: firstName,
        last_name: lastName,
        title: user?.role === 'client' ? 'Client' : 'User',
        email: user?.email || '',
        phone: '',
        primary: true
      }]
    };
  };

  const fetchCompanyData = async () => {
    // Prevent multiple simultaneous requests
    if (isRequestInProgress) {
      console.log('Request already in progress, skipping');
      return;
    }

    try {
      setIsRequestInProgress(true);

      // For client users, first try to use local fallback data
      if (user?.role === 'client') {
        console.log('Using local user data for client profile');
        const fallbackData = createFallbackCompanyData();
        setCompanyData(fallbackData);
        setCurrentContact(fallbackData.contacts[0]);
        return;
      }

      // For workspace owners, try ServeManager API with fallback
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`/api/servemanager/companies?clientEmail=${encodeURIComponent(user?.email || '')}`, {
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        }
      });

      clearTimeout(timeoutId);

      // Check if response is ok before trying to read body
      if (!response.ok) {
        // If API fails, use fallback data
        console.log('ServeManager API failed, using fallback data');
        const fallbackData = createFallbackCompanyData();
        setCompanyData(fallbackData);
        setCurrentContact(fallbackData.contacts[0]);
        return;
      }

      // Read the response body only once
      const data = await response.json();

      if (data.success && data.companies && data.companies.length > 0) {
        const company = data.companies[0];
        setCompanyData(company);

        // Find the current user's contact in the company
        const userContact = company.contacts?.find((contact: any) =>
          contact.email.toLowerCase() === user?.email.toLowerCase()
        );

        if (userContact) {
          setCurrentContact(userContact);
        } else {
          const primaryContact = company.contacts?.find((contact: any) => contact.primary);
          setCurrentContact(primaryContact || company.contacts?.[0] || null);
        }
      } else {
        // If no company data found, use fallback
        console.log('No company data found, using fallback');
        const fallbackData = createFallbackCompanyData();
        setCompanyData(fallbackData);
        setCurrentContact(fallbackData.contacts[0]);
      }
    } catch (error) {
      console.error('Failed to fetch company data, using fallback:', error);

      // Always use fallback data if there's any error
      const fallbackData = createFallbackCompanyData();
      setCompanyData(fallbackData);
      setCurrentContact(fallbackData.contacts[0]);

      // Only set error for non-client users
      if (user?.role !== 'client') {
        if (error instanceof DOMException && error.name === 'AbortError') {
          setError('Request timed out - using cached profile data');
        } else if (error instanceof Error && error.message.includes('API key not configured')) {
          setError('External API not configured - using local profile data');
        } else {
          setError('Using local profile data - external API unavailable');
        }
      }
    } finally {
      setIsRequestInProgress(false);
    }
  };

  useEffect(() => {
    const loadProfileData = async () => {
      setLoading(true);
      setError(null);
      await fetchCompanyData();
      setLoading(false);
    };

    if (user?.email) {
      loadProfileData();
    }
  }, [user?.email]);

  const handleRefresh = async () => {
    if (isRequestInProgress) {
      return; // Prevent multiple refresh calls
    }

    setError(null);
    await fetchCompanyData();

    // Always show success since we have fallback data
    toast.success('Profile data refreshed');
  };

  if (!user) return null;

  const primaryAddress = companyData?.addresses?.find(addr => addr.primary) || companyData?.addresses?.[0];
  const primaryPhone = companyData?.phone_numbers?.find(phone => phone.label === 'Office') || companyData?.phone_numbers?.[0];
  const primaryEmail = companyData?.email_addresses?.find(email => email.label === 'Work') || companyData?.email_addresses?.[0];

  const displayName = currentContact ? `${currentContact.first_name} ${currentContact.last_name}` : user.name;
  const displayEmail = user.email; // Always use the logged-in user's email
  const displayPhone = currentContact?.phone || primaryPhone?.number || '';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-sm text-slate-600">Loading profile data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {currentContact?.first_name || user.name.split(' ')[0]}!
          </h1>
          <p className="text-slate-600">
            {displayName} ({displayEmail}) {currentContact?.license_number ? `- License: ${currentContact.license_number}` : ''}
          </p>
          {companyData?.name && (
            <p className="text-sm text-slate-500">
              {companyData.name} {companyData.company_type ? `(${companyData.company_type})` : ''}
            </p>
          )}
        </div>
        <Button variant="outline" onClick={handleRefresh} size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Status Messages */}
      {error && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-blue-800">Profile Information</h3>
                <p className="text-sm text-blue-700 mt-1">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {user?.role === 'client' && !error && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-green-800">Profile Ready</h3>
                <p className="text-sm text-green-700 mt-1">Your profile information is displayed below.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Overview */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center text-center space-y-4">
              <Avatar className="h-20 w-20">
                <AvatarFallback className="bg-blue-100 text-blue-700 text-lg">
                  {displayName?.split(' ').map(n => n[0]).join('') || 'U'}
                </AvatarFallback>
              </Avatar>

              <div>
                <h3 className="font-medium text-lg">{displayName}</h3>
                <p className="text-slate-600">{displayEmail}</p>
                <p className="text-sm text-slate-500">{companyData?.name || user.company}</p>
                {currentContact?.title && (
                  <p className="text-xs text-slate-500">Title: {currentContact.title}</p>
                )}
                {currentContact?.license_number && (
                  <p className="text-xs text-slate-500">License: {currentContact.license_number}</p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  <Shield className="h-3 w-3 mr-1" />
                  {currentContact?.primary ? 'Primary Contact' : 'Contact'}
                </Badge>
                {companyData?.company_type && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700">
                    {companyData.company_type}
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              Update your personal and company information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" defaultValue={currentContact?.first_name || user.name.split(' ')[0] || ''} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" defaultValue={currentContact?.last_name || user.name.split(' ').slice(1).join(' ') || ''} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" defaultValue={displayEmail} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" type="tel" defaultValue={displayPhone} placeholder="(555) 123-4567" />
            </div>

            {currentContact?.title && (
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" defaultValue={currentContact.title} />
              </div>
            )}

            {currentContact?.license_number && (
              <div className="space-y-2">
                <Label htmlFor="license">License Number</Label>
                <Input id="license" defaultValue={currentContact.license_number} readOnly className="bg-slate-50" />
              </div>
            )}

            {currentContact?.license_expiration && (
              <div className="space-y-2">
                <Label htmlFor="licenseExpiration">License Expiration</Label>
                <Input id="licenseExpiration" defaultValue={currentContact.license_expiration} readOnly className="bg-slate-50" />
              </div>
            )}

            <Separator />

            <div className="space-y-4">
              <h3 className="font-medium flex items-center">
                <Building className="h-4 w-4 mr-2" />
                Company Information
              </h3>

              <div className="space-y-2">
                <Label htmlFor="company">Company Name</Label>
                <Input id="company" defaultValue={companyData?.name || user.company} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyType">Company Type</Label>
                <Input id="companyType" defaultValue={companyData?.company_type || ''} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyEmail">Company Email</Label>
                <Input id="companyEmail" type="email" defaultValue={primaryEmail?.email || ''} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input id="website" defaultValue={companyData?.website || ''} placeholder="www.example.com" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyPhone">Company Phone</Label>
                <Input id="companyPhone" type="tel" defaultValue={primaryPhone?.number || ''} placeholder="(555) 123-4567" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  defaultValue={primaryAddress ? `${primaryAddress.address1}${primaryAddress.address2 ? ', ' + primaryAddress.address2 : ''}` : ''}
                  placeholder="123 Main St, Suite 100"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" defaultValue={primaryAddress?.city || ''} placeholder="Anytown" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input id="state" defaultValue={primaryAddress?.state || ''} placeholder="ST" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input id="zip" defaultValue={primaryAddress?.postal_code || ''} placeholder="12345" />
                </div>
              </div>

              {primaryAddress?.county && (
                <div className="space-y-2">
                  <Label htmlFor="county">County</Label>
                  <Input id="county" defaultValue={primaryAddress.county} readOnly className="bg-slate-50" />
                </div>
              )}

              {companyData?.private_note && (
                <div className="space-y-2">
                  <Label htmlFor="notes">Company Notes</Label>
                  <Input id="notes" defaultValue={companyData.private_note} readOnly className="bg-slate-50" />
                </div>
              )}
            </div>
            
            <div className="flex justify-end">
              <Button>Save Changes</Button>
            </div>
          </CardContent>
        </Card>

        {/* Account Settings */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="h-5 w-5 mr-2" />
              Account Settings
            </CardTitle>
            <CardDescription>
              Manage your account preferences and security settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Notification Preferences */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center">
                  <Bell className="h-4 w-4 mr-2" />
                  Notification Preferences
                </h4>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Email Notifications</p>
                      <p className="text-xs text-slate-500">Receive updates about your jobs via email</p>
                    </div>
                    <Button variant="outline" size="sm">Configure</Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">SMS Alerts</p>
                      <p className="text-xs text-slate-500">Get urgent notifications via text message</p>
                    </div>
                    <Button variant="outline" size="sm">Configure</Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Invoice Reminders</p>
                      <p className="text-xs text-slate-500">Automatic payment reminders</p>
                    </div>
                    <Button variant="outline" size="sm">Configure</Button>
                  </div>
                </div>
              </div>

              {/* Security Settings */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center">
                  <Shield className="h-4 w-4 mr-2" />
                  Security & Privacy
                </h4>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Change Password</p>
                      <p className="text-xs text-slate-500">Update your account password</p>
                    </div>
                    <Button variant="outline" size="sm">Update</Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Two-Factor Authentication</p>
                      <p className="text-xs text-slate-500">Add an extra layer of security</p>
                    </div>
                    <Badge variant="outline" className="text-amber-600">Not Enabled</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">API Access</p>
                      <p className="text-xs text-slate-500">Manage API keys and access tokens</p>
                    </div>
                    <Button variant="outline" size="sm">Manage</Button>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
