import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Building,
  Mail,
  Phone,
  MapPin,
  Edit,
  Save,
  X,
  Briefcase,
  DollarSign,
  Calendar,
  TrendingUp,
  FileText,
  Clock,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import ServerAddressAutocomplete, { AddressData } from './ServerAddressAutocomplete';
import { AuditInfo } from './AuditInfo';
import { AuditableClient } from '../../shared/types/audit';

interface Client {
  id: string;
  workspaceId: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  companyName: string;
  address: string;
  billingAddress: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  firstName?: string;
  lastName?: string;
  companyPhone?: string;
  companyAddress?: string;
  companyCity?: string;
  companyState?: string;
  companyZip?: string;
}

interface ClientMetrics {
  totalJobs: number;
  activeJobs: number;
  completedJobs: number;
  totalSpent: number;
  averageJobValue: number;
  completionRate: number;
  recentActivity: string;
}

interface ClientDetailsDialogProps {
  client: Client | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (client: Client) => void;
}

export const ClientDetailsDialog: React.FC<ClientDetailsDialogProps> = ({
  client,
  open,
  onOpenChange,
  onUpdate,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [metrics, setMetrics] = useState<ClientMetrics | null>(null);
  
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    phone: '',
    companyPhone: '',
  });

  const [addressData, setAddressData] = useState<AddressData>({
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    stateAbbr: '',
    zipCode: '',
    county: '',
  });

  // Load client metrics
  const loadMetrics = async (clientId: string) => {
    setIsLoading(true);
    try {
      // Simulate API call for metrics
      // In real implementation, fetch from /api/clients/{id}/metrics
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockMetrics: ClientMetrics = {
        totalJobs: Math.floor(Math.random() * 50) + 10,
        activeJobs: Math.floor(Math.random() * 5) + 1,
        completedJobs: Math.floor(Math.random() * 45) + 5,
        totalSpent: Math.floor(Math.random() * 10000) + 2000,
        averageJobValue: Math.floor(Math.random() * 200) + 50,
        completionRate: Math.floor(Math.random() * 30) + 70,
        recentActivity: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      };
      
      setMetrics(mockMetrics);
    } catch (error) {
      console.error('Failed to load client metrics:', error);
      toast.error('Failed to load client metrics');
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize form when client changes
  useEffect(() => {
    if (client) {
      setEditForm({
        firstName: client.firstName || '',
        lastName: client.lastName || '',
        companyName: client.companyName || '',
        email: client.email || '',
        phone: client.phone || '',
        companyPhone: client.companyPhone || '',
      });

      setAddressData({
        addressLine1: client.companyAddress || '',
        addressLine2: '',
        city: client.companyCity || '',
        state: client.companyState || '',
        stateAbbr: client.companyState || '',
        zipCode: client.companyZip || '',
        county: '',
      });

      loadMetrics(client.id);
    }
  }, [client]);

  const handleSave = async () => {
    if (!client) return;

    setIsSaving(true);
    try {
      const updatedClient = {
        ...client,
        ...editForm,
        companyAddress: addressData.addressLine1 + (addressData.addressLine2 ? ' ' + addressData.addressLine2 : ''),
        companyCity: addressData.city,
        companyState: addressData.stateAbbr,
        companyZip: addressData.zipCode,
        updatedAt: new Date().toISOString(),
      };

      const response = await fetch(`/api/clients/${client.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedClient),
      });

      if (!response.ok) {
        throw new Error('Failed to update client');
      }

      onUpdate(updatedClient);
      setIsEditing(false);
      toast.success('Client updated successfully');
    } catch (error) {
      console.error('Failed to update client:', error);
      toast.error('Failed to update client');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddressChange = (newAddressData: AddressData) => {
    setAddressData(newAddressData);
  };

  if (!client) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                {client.companyName || client.name}
              </DialogTitle>
              <DialogDescription>
                Client details and metrics
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                {client.status}
              </Badge>
              {!isEditing ? (
                <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save
                  </Button>
                </div>
              )}
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="audit">Audit</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      {isEditing ? (
                        <Input
                          id="firstName"
                          value={editForm.firstName}
                          onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
                        />
                      ) : (
                        <p className="text-sm font-medium">{client.firstName || 'N/A'}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      {isEditing ? (
                        <Input
                          id="lastName"
                          value={editForm.lastName}
                          onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
                        />
                      ) : (
                        <p className="text-sm font-medium">{client.lastName || 'N/A'}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Email</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.email}
                        onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                        type="email"
                      />
                    ) : (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{client.email}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Phone</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.phone}
                        onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                        type="tel"
                      />
                    ) : (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{client.phone}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Company Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Company Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Company Name</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.companyName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, companyName: e.target.value }))}
                      />
                    ) : (
                      <p className="text-sm font-medium">{client.companyName}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Company Phone</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.companyPhone}
                        onChange={(e) => setEditForm(prev => ({ ...prev, companyPhone: e.target.value }))}
                        type="tel"
                      />
                    ) : (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{client.companyPhone || 'N/A'}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Address</Label>
                    {isEditing ? (
                      <ServerAddressAutocomplete
                        onAddressChange={handleAddressChange}
                        initialAddress={addressData}
                        placeholder="Enter company address"
                      />
                    ) : (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          <p>{client.companyAddress}</p>
                          <p>{client.companyCity}, {client.companyState} {client.companyZip}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Loading metrics...</span>
              </div>
            ) : metrics ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.totalJobs}</div>
                    <p className="text-xs text-muted-foreground">
                      {metrics.activeJobs} active, {metrics.completedJobs} completed
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${metrics.totalSpent.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">
                      Avg. ${metrics.averageJobValue} per job
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.completionRate}%</div>
                    <p className="text-xs text-muted-foreground">
                      Above average performance
                    </p>
                  </CardContent>
                </Card>

                <Card className="md:col-span-2 lg:col-span-3">
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">{metrics.completedJobs}</div>
                        <div className="text-xs text-muted-foreground">Completed</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{metrics.activeJobs}</div>
                        <div className="text-xs text-muted-foreground">Active</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">${metrics.averageJobValue}</div>
                        <div className="text-xs text-muted-foreground">Avg. Value</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">{metrics.completionRate}%</div>
                        <div className="text-xs text-muted-foreground">Success Rate</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No metrics available
              </div>
            )}
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Client created</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(client.createdAt).toLocaleDateString()} at {new Date(client.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Last updated</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(client.updatedAt).toLocaleDateString()} at {new Date(client.updatedAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  {metrics && (
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="text-sm font-medium">Recent activity</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(metrics.recentActivity).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audit" className="space-y-6">
            {(client as any)?.audit ? (
              <AuditInfo
                audit={(client as any).audit}
                entityType="client"
                entityId={client.id}
                adminView={true}
                showFullTrail={false}
              />
            ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-muted-foreground">No audit information available for this client.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Audit metadata is automatically added to new clients and modifications.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ClientDetailsDialog;
