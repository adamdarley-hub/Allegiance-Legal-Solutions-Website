import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { Switch } from '../../components/ui/switch';
import { Badge } from '../../components/ui/badge';
import { Separator } from '../../components/ui/separator';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  User,
  MapPin,
  DollarSign,
  Shield,
  FileText,
  CreditCard,
  Car,
  CheckCircle,
  Upload,
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';
import { employeeService, type Employee, type CreateEmployeeData } from '../../services/employeeService';
import { getDefaultPermissions, type EmployeePermissions, type EmployeeAddress, type ServerPayable } from '../../../shared/types/employee';
import { useAuth } from '../../contexts/AuthContext';
import RadarAddressAutocomplete from '../../components/RadarAddressAutocomplete';

interface EmployeeFormProps {}

const WorkspaceEmployeeForm: React.FC<EmployeeFormProps> = () => {
  const navigate = useNavigate();
  const { employeeId } = useParams();
  const { user } = useAuth();
  const isEditing = !!employeeId;

  // Form state
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [employee, setEmployee] = useState<Employee | null>(null);
  
  // Basic Info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [timezone, setTimezone] = useState('America/Chicago');
  const [isDefaultServer, setIsDefaultServer] = useState(false);
  const [active, setActive] = useState(true);
  const [role, setRole] = useState<Employee['role']>('Limited');
  
  // Address
  const [address, setAddress] = useState<EmployeeAddress>({
    address: '',
    apartment: '',
    city: '',
    state: '',
    zipCode: '',
    county: '',
  });
  
  // Permissions
  const [permissions, setPermissions] = useState<EmployeePermissions>(getDefaultPermissions('Limited'));
  
  // Server Payables
  const [serverPayables, setServerPayables] = useState<ServerPayable[]>([]);
  
  // Credentials
  const [processServerLicense, setProcessServerLicense] = useState({
    type: '',
    state: '',
    county: '',
    licenseNumber: '',
    expirationDate: '',
    address: '',
    phone: '',
    email: '',
  });
  
  const [driversLicense, setDriversLicense] = useState({
    state: '',
    dlNumber: '',
    expirationDate: '',
  });
  
  const [vehicleInsurance, setVehicleInsurance] = useState({
    provider: '',
    policyNumber: '',
    expirationDate: '',
  });
  
  const [backgroundCheck, setBackgroundCheck] = useState({
    stateProvidedCheck: false,
    dateConducted: '',
  });
  
  const [w9Form, setW9Form] = useState({
    dateOfBirth: '',
    address: {
      address: '',
      apartment: '',
      city: '',
      state: '',
      zipCode: '',
      county: '',
    },
  });

  // Load employee data if editing
  useEffect(() => {
    if (isEditing && employeeId) {
      loadEmployee();
    }
  }, [isEditing, employeeId]);

  // Update permissions when role changes
  useEffect(() => {
    if (role !== 'Custom') {
      setPermissions(getDefaultPermissions(role));
    }
  }, [role]);

  const loadEmployee = async () => {
    try {
      setIsLoading(true);
      const employeeData = await employeeService.getEmployeeById(employeeId!);
      if (employeeData) {
        setEmployee(employeeData);
        // Populate form fields
        setFirstName(employeeData.firstName);
        setLastName(employeeData.lastName);
        setEmail(employeeData.email);
        setPhone(employeeData.phone || '');
        setTitle(employeeData.title || '');
        setDateOfBirth(employeeData.dateOfBirth || '');
        setTimezone(employeeData.timezone || 'America/Chicago');
        setIsDefaultServer(employeeData.isDefaultServer || false);
        setActive(employeeData.active);
        setRole(employeeData.role);
        setPermissions(employeeData.permissions);
        setAddress(employeeData.address || {
          address: '', apartment: '', city: '', state: '', zipCode: '', county: ''
        });
        setServerPayables(employeeData.serverPayables || []);
        
        // Populate credentials
        setProcessServerLicense(employeeData.processServerLicense || {
          type: '', state: '', county: '', licenseNumber: '', expirationDate: '', address: '', phone: '', email: ''
        });
        setDriversLicense(employeeData.driversLicense || {
          state: '', dlNumber: '', expirationDate: ''
        });
        setVehicleInsurance(employeeData.vehicleInsurance || {
          provider: '', policyNumber: '', expirationDate: ''
        });
        setBackgroundCheck(employeeData.backgroundCheck || {
          stateProvidedCheck: false, dateConducted: ''
        });
        setW9Form(employeeData.w9Form || {
          dateOfBirth: '', address: { address: '', apartment: '', city: '', state: '', zipCode: '', county: '' }
        });
      }
    } catch (error) {
      console.error('Error loading employee:', error);
      toast.error('Failed to load employee data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    // Validate required fields
    if (!firstName || !lastName || !email) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setIsSaving(true);
      const workspaceId = user?.workspaceId || 'demo-workspace';
      
      const employeeData: CreateEmployeeData = {
        firstName,
        lastName,
        email,
        phone,
        title,
        dateOfBirth,
        timezone,
        isDefaultServer,
        role,
        permissions,
        address: address.address ? address : undefined,
        serverPayables,
        processServerLicense: processServerLicense.licenseNumber ? processServerLicense : undefined,
        driversLicense: driversLicense.dlNumber ? driversLicense : undefined,
        vehicleInsurance: vehicleInsurance.provider ? vehicleInsurance : undefined,
        backgroundCheck: backgroundCheck.stateProvidedCheck || backgroundCheck.dateConducted ? backgroundCheck : undefined,
        w9Form: w9Form.dateOfBirth || w9Form.address.address ? w9Form : undefined,
        workspaceId,
      };

      if (isEditing) {
        await employeeService.updateEmployee(employeeId!, {
          ...employeeData,
          active,
        });
        toast.success('Employee updated successfully');
      } else {
        await employeeService.createEmployee(employeeData, user?.id || 'system');
        toast.success('Employee created successfully');
      }
      
      navigate('/workspace/employees');
    } catch (error) {
      console.error('Error saving employee:', error);
      toast.error(`Failed to ${isEditing ? 'update' : 'create'} employee`);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle address selection from Radar
  const handleAddressSelect = (addressData: any) => {
    setAddress({
      address: addressData.formattedAddress || `${addressData.streetNumber || ''} ${addressData.streetName || ''}`.trim(),
      apartment: address.apartment, // Keep existing apartment/suite
      city: addressData.city || '',
      state: addressData.state || '',
      zipCode: addressData.zipCode || '',
      county: addressData.county || '',
    });
  };

  // Add new payable
  const addPayable = () => {
    const newPayable: ServerPayable = {
      id: `pay_${Date.now()}`,
      rate: 0,
      label: '',
      isDefault: serverPayables.length === 0, // First one is default
    };
    setServerPayables([...serverPayables, newPayable]);
  };

  // Remove payable
  const removePayable = (id: string) => {
    setServerPayables(serverPayables.filter(p => p.id !== id));
  };

  // Update payable
  const updatePayable = (id: string, updates: Partial<ServerPayable>) => {
    setServerPayables(serverPayables.map(p => 
      p.id === id ? { ...p, ...updates } : p
    ));
  };

  // Set default payable
  const setDefaultPayable = (id: string) => {
    setServerPayables(serverPayables.map(p => ({
      ...p,
      isDefault: p.id === id
    })));
  };

  // Update permission
  const updatePermission = (key: keyof EmployeePermissions, value: boolean) => {
    setPermissions(prev => ({ ...prev, [key]: value }));
    // If any permission changes, set role to Custom
    if (role !== 'Custom') {
      setRole('Custom');
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2">Loading employee...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => navigate('/workspace/employees')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Employees
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {isEditing ? `Edit ${employee?.fullName}` : 'Add New Employee'}
            </h1>
            <p className="text-gray-600 mt-1">
              {isEditing ? 'Update employee information and permissions' : 'Create a new employee account'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={() => navigate('/workspace/employees')}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {isEditing ? 'Update' : 'Create'} Employee
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Form Tabs */}
      <Tabs defaultValue="info" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="info" className="flex items-center">
            <User className="h-4 w-4 mr-2" />
            Info
          </TabsTrigger>
          <TabsTrigger value="address" className="flex items-center">
            <MapPin className="h-4 w-4 mr-2" />
            Address
          </TabsTrigger>
          <TabsTrigger value="payables" className="flex items-center">
            <DollarSign className="h-4 w-4 mr-2" />
            Payables
          </TabsTrigger>
          <TabsTrigger value="permissions" className="flex items-center">
            <Shield className="h-4 w-4 mr-2" />
            Permissions
          </TabsTrigger>
          <TabsTrigger value="credentials" className="flex items-center">
            <FileText className="h-4 w-4 mr-2" />
            Credentials
          </TabsTrigger>
        </TabsList>

        {/* Basic Info Tab */}
        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Employee personal information and basic settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Enter first name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Enter last name"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="title">Job Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Case Manager, Process Server"
                  />
                </div>
                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="America/New_York">Eastern Time</SelectItem>
                      <SelectItem value="America/Chicago">Central Time</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="role">Role</Label>
                  <Select value={role} onValueChange={(value: Employee['role']) => setRole(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Owner">Owner</SelectItem>
                      <SelectItem value="Admin">Admin</SelectItem>
                      <SelectItem value="Limited">Limited</SelectItem>
                      <SelectItem value="Contact">Contact</SelectItem>
                      <SelectItem value="Custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="defaultServer">Set as Default Server</Label>
                    <p className="text-sm text-gray-500">
                      Automatically assign this employee to new jobs as the process server
                    </p>
                  </div>
                  <Switch
                    id="defaultServer"
                    checked={isDefaultServer}
                    onCheckedChange={setIsDefaultServer}
                  />
                </div>

                {isEditing && (
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="active">Active Employee</Label>
                      <p className="text-sm text-gray-500">
                        Inactive employees cannot be assigned to jobs or access the system
                      </p>
                    </div>
                    <Switch
                      id="active"
                      checked={active}
                      onCheckedChange={setActive}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Address Tab */}
        <TabsContent value="address">
          <Card>
            <CardHeader>
              <CardTitle>Address Details</CardTitle>
              <CardDescription>
                Employee's primary address information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Street Address</Label>
                <RadarAddressAutocomplete
                  placeholder="Start typing address..."
                  onAddressSelect={handleAddressSelect}
                  defaultValue={address.address}
                  allowManualEntry={true}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="apartment">Apartment/Suite</Label>
                  <Input
                    id="apartment"
                    value={address.apartment}
                    onChange={(e) => setAddress(prev => ({ ...prev, apartment: e.target.value }))}
                    placeholder="Apt, Suite, Unit, etc."
                  />
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={address.city}
                    onChange={(e) => setAddress(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="City"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={address.state}
                    onChange={(e) => setAddress(prev => ({ ...prev, state: e.target.value }))}
                    placeholder="State"
                  />
                </div>
                <div>
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    value={address.zipCode}
                    onChange={(e) => setAddress(prev => ({ ...prev, zipCode: e.target.value }))}
                    placeholder="ZIP Code"
                  />
                </div>
                <div>
                  <Label htmlFor="county">County</Label>
                  <Input
                    id="county"
                    value={address.county}
                    onChange={(e) => setAddress(prev => ({ ...prev, county: e.target.value }))}
                    placeholder="County"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Server Payables Tab */}
        <TabsContent value="payables">
          <Card>
            <CardHeader>
              <CardTitle>Server Payables</CardTitle>
              <CardDescription>
                Configure payment rates for different types of service when this employee serves documents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {serverPayables.length === 0 ? (
                <div className="text-center py-8">
                  <DollarSign className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No payables configured</h3>
                  <p className="text-gray-600 mb-4">
                    Add payment rates for different types of service
                  </p>
                  <Button onClick={addPayable}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Payable
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {serverPayables.map((payable) => (
                    <div key={payable.id} className="border rounded-lg p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Payable Rate</h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removePayable(payable.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Rate ($)</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={payable.rate}
                            onChange={(e) => updatePayable(payable.id, { rate: parseFloat(e.target.value) || 0 })}
                            placeholder="0.00"
                          />
                        </div>
                        <div>
                          <Label>Label</Label>
                          <Input
                            value={payable.label}
                            onChange={(e) => updatePayable(payable.id, { label: e.target.value })}
                            placeholder="e.g., Standard Service, Rush"
                          />
                        </div>
                        <div className="flex items-end">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`default-${payable.id}`}
                              checked={payable.isDefault}
                              onCheckedChange={() => setDefaultPayable(payable.id)}
                            />
                            <Label htmlFor={`default-${payable.id}`}>Set as default</Label>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <Button variant="outline" onClick={addPayable} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Another Payable
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Continue with Permissions and Credentials tabs... */}
        <TabsContent value="permissions">
          <Card>
            <CardHeader>
              <CardTitle>Permissions & Role</CardTitle>
              <CardDescription>
                Configure what this employee can access and manage in the system
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Role</Label>
                <Select value={role} onValueChange={(value: Employee['role']) => setRole(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Owner">Owner - Full access to everything</SelectItem>
                    <SelectItem value="Admin">Admin - Manage jobs, employees, and invoices</SelectItem>
                    <SelectItem value="Limited">Limited - View jobs and create attempts</SelectItem>
                    <SelectItem value="Contact">Contact - View activity only</SelectItem>
                    <SelectItem value="Custom">Custom - Configure individual permissions</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Individual Permissions</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {Object.entries(permissions).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">
                          {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                        </Label>
                        <p className="text-xs text-gray-500">
                          {getPermissionDescription(key as keyof EmployeePermissions)}
                        </p>
                      </div>
                      <Checkbox
                        checked={value}
                        onCheckedChange={(checked) => updatePermission(key as keyof EmployeePermissions, !!checked)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Credentials Tab */}
        <TabsContent value="credentials">
          <div className="space-y-6">
            {/* Process Server License */}
            <Card>
              <CardHeader>
                <CardTitle>Process Server License</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Type</Label>
                    <Input
                      value={processServerLicense.type}
                      onChange={(e) => setProcessServerLicense(prev => ({ ...prev, type: e.target.value }))}
                      placeholder="e.g., Professional, Certified"
                    />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Input
                      value={processServerLicense.state}
                      onChange={(e) => setProcessServerLicense(prev => ({ ...prev, state: e.target.value }))}
                      placeholder="TX"
                    />
                  </div>
                  <div>
                    <Label>County</Label>
                    <Input
                      value={processServerLicense.county}
                      onChange={(e) => setProcessServerLicense(prev => ({ ...prev, county: e.target.value }))}
                      placeholder="Travis"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>License Number</Label>
                    <Input
                      value={processServerLicense.licenseNumber}
                      onChange={(e) => setProcessServerLicense(prev => ({ ...prev, licenseNumber: e.target.value }))}
                      placeholder="PSL-123456"
                    />
                  </div>
                  <div>
                    <Label>Expiration Date</Label>
                    <Input
                      type="date"
                      value={processServerLicense.expirationDate}
                      onChange={(e) => setProcessServerLicense(prev => ({ ...prev, expirationDate: e.target.value }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Driver's License */}
            <Card>
              <CardHeader>
                <CardTitle>Driver's License</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>State</Label>
                    <Input
                      value={driversLicense.state}
                      onChange={(e) => setDriversLicense(prev => ({ ...prev, state: e.target.value }))}
                      placeholder="TX"
                    />
                  </div>
                  <div>
                    <Label>DL Number</Label>
                    <Input
                      value={driversLicense.dlNumber}
                      onChange={(e) => setDriversLicense(prev => ({ ...prev, dlNumber: e.target.value }))}
                      placeholder="TX-12345678"
                    />
                  </div>
                  <div>
                    <Label>Expiration Date</Label>
                    <Input
                      type="date"
                      value={driversLicense.expirationDate}
                      onChange={(e) => setDriversLicense(prev => ({ ...prev, expirationDate: e.target.value }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Vehicle Insurance */}
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Insurance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Provider</Label>
                    <Input
                      value={vehicleInsurance.provider}
                      onChange={(e) => setVehicleInsurance(prev => ({ ...prev, provider: e.target.value }))}
                      placeholder="e.g., State Farm, Allstate"
                    />
                  </div>
                  <div>
                    <Label>Policy Number</Label>
                    <Input
                      value={vehicleInsurance.policyNumber}
                      onChange={(e) => setVehicleInsurance(prev => ({ ...prev, policyNumber: e.target.value }))}
                      placeholder="Policy number"
                    />
                  </div>
                  <div>
                    <Label>Expiration Date</Label>
                    <Input
                      type="date"
                      value={vehicleInsurance.expirationDate}
                      onChange={(e) => setVehicleInsurance(prev => ({ ...prev, expirationDate: e.target.value }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Background Check */}
            <Card>
              <CardHeader>
                <CardTitle>Background Check</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="stateCheck"
                    checked={backgroundCheck.stateProvidedCheck}
                    onCheckedChange={(checked) => setBackgroundCheck(prev => ({ ...prev, stateProvidedCheck: !!checked }))}
                  />
                  <Label htmlFor="stateCheck">State Provided Check</Label>
                </div>
                
                <div>
                  <Label>Date Conducted</Label>
                  <Input
                    type="date"
                    value={backgroundCheck.dateConducted}
                    onChange={(e) => setBackgroundCheck(prev => ({ ...prev, dateConducted: e.target.value }))}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Helper function for permission descriptions
const getPermissionDescription = (permission: keyof EmployeePermissions): string => {
  const descriptions = {
    manageJobs: 'Create, edit, and delete jobs',
    viewAllJobs: 'View all jobs in the workspace',
    viewActivity: 'View job activity and updates',
    createAttempts: 'Create service attempts',
    deleteAttempts: 'Delete service attempts',
    manageInvoices: 'Create and manage invoices',
    manageAffidavits: 'Create and manage affidavits',
    manageEmployees: 'Add, edit, and manage employees',
    manageServerPay: 'Manage server payment rates',
  };
  return descriptions[permission] || '';
};

export default WorkspaceEmployeeForm;
