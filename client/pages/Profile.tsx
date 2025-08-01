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
  AlertCircle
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

  const fetchAccountData = async () => {
    try {
      const response = await fetch('/api/servemanager/account');
      const data = await response.json();

      if (data.success && data.account) {
        setAccountData(data.account);
      } else {
        throw new Error(data.error || 'Failed to fetch account data');
      }
    } catch (error) {
      console.error('Failed to fetch account data:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch account data');
    }
  };

  const fetchEmployeeData = async () => {
    try {
      const response = await fetch('/api/servemanager/employees');
      const data = await response.json();

      if (data.success && data.employees) {
        // Find current user's employee data by email
        const currentEmployee = data.employees.find((emp: EmployeeData) =>
          emp.email.toLowerCase() === user?.email.toLowerCase()
        );

        if (currentEmployee) {
          setEmployeeData(currentEmployee);
        }
        // Don't fall back to any other employee data - only show if exact match found
      } else {
        throw new Error(data.error || 'Failed to fetch employee data');
      }
    } catch (error) {
      console.error('Failed to fetch employee data:', error);
      // Don't set error for employee data - it's optional
    }
  };

  useEffect(() => {
    const loadProfileData = async () => {
      setLoading(true);
      setError(null);

      await Promise.all([
        fetchAccountData(),
        fetchEmployeeData()
      ]);

      setLoading(false);
    };

    loadProfileData();
  }, [user?.email]);

  const handleRefresh = async () => {
    await fetchAccountData();
    await fetchEmployeeData();
    toast.success('Profile data refreshed');
  };

  if (!user) return null;

  const primaryAddress = accountData?.addresses?.find(addr => addr.primary) || accountData?.addresses?.[0];
  const displayName = employeeData ? `${employeeData.first_name} ${employeeData.last_name}` : user.name;
  const displayEmail = user.email; // Always use the logged-in user's email
  const displayPhone = employeeData?.phone || ''; // Only use employee phone if found, don't fall back to account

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
            Welcome back, {employeeData?.first_name || user.name.split(' ')[0]}!
          </h1>
          <p className="text-slate-600">
            {displayName} ({displayEmail}) {employeeData?.license_number ? `- License: ${employeeData.license_number}` : ''}
          </p>
          {accountData?.company_name && (
            <p className="text-sm text-slate-500">
              Company: {accountData.company_name}
            </p>
          )}
        </div>
        <Button variant="outline" onClick={handleRefresh} size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-medium text-red-800">Failed to load profile data</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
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
                <p className="text-sm text-slate-500">{accountData?.company_name || user.company}</p>
                {employeeData?.license_number && (
                  <p className="text-xs text-slate-500">License: {employeeData.license_number}</p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  <Shield className="h-3 w-3 mr-1" />
                  {employeeData?.permission || 'Verified'}
                </Badge>
                {accountData && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700">
                    Jobs: {accountData.month_job_count}/{accountData.monthly_jobs_quota}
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
                <Input id="firstName" defaultValue={employeeData?.first_name || user.name.split(' ')[0] || ''} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" defaultValue={employeeData?.last_name || user.name.split(' ').slice(1).join(' ') || ''} />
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

            {employeeData?.license_number && (
              <div className="space-y-2">
                <Label htmlFor="license">License Number</Label>
                <Input id="license" defaultValue={employeeData.license_number} readOnly className="bg-slate-50" />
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
                <Input id="company" defaultValue={accountData?.company_name || user.company} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyEmail">Company Email</Label>
                <Input id="companyEmail" type="email" defaultValue={accountData?.email || ''} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input id="website" defaultValue={accountData?.website || ''} placeholder="www.example.com" />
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

              {accountData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="monthlyQuota">Monthly Jobs Quota</Label>
                    <Input id="monthlyQuota" defaultValue={accountData.monthly_jobs_quota.toString()} readOnly className="bg-slate-50" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currentJobs">Current Month Jobs</Label>
                    <Input id="currentJobs" defaultValue={accountData.month_job_count.toString()} readOnly className="bg-slate-50" />
                  </div>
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
