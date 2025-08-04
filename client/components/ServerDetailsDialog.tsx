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
  UserCog,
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
  Star,
  Clock,
  CheckCircle,
  RefreshCw,
  Target,
  Award,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import ServerAddressAutocomplete, { AddressData } from './ServerAddressAutocomplete';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Textarea } from './ui/textarea';

type ServerWorkStatus = 'preferred' | 'neutral' | 'blacklisted';

interface Server {
  id: string;
  workspaceId: string;
  name: string;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  status: string;
  workStatus: ServerWorkStatus;
  workStatusReason?: string;
  rating: number;
  completedJobs: number;
  totalEarnings: number;
  defaultRoutinePrice: number;
  defaultRushPrice: number;
  specializations: string;
  certifications: string;
  createdAt: string;
  updatedAt: string;
  lastActiveAt?: string;
  countyServiceAreas?: any[];
}

interface ServerMetrics {
  totalJobs: number;
  activeJobs: number;
  completedJobs: number;
  averageServeTime: number;
  successRate: number;
  totalEarnings: number;
  averageRating: number;
  recentActivity: string;
}

interface ServerDetailsDialogProps {
  server: Server | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (server: Server) => void;
}

// Helper functions for work status
const getStatusIcon = (workStatus: ServerWorkStatus) => {
  switch (workStatus) {
    case 'preferred': return '✅';
    case 'neutral': return '⚪';
    case 'blacklisted': return '🚫';
    default: return '⚪';
  }
};

const getStatusLabel = (workStatus: ServerWorkStatus) => {
  switch (workStatus) {
    case 'preferred': return 'Preferred';
    case 'neutral': return 'Neutral';
    case 'blacklisted': return 'Blacklisted';
    default: return 'Neutral';
  }
};

export const ServerDetailsDialog: React.FC<ServerDetailsDialogProps> = ({
  server,
  open,
  onOpenChange,
  onUpdate,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [metrics, setMetrics] = useState<ServerMetrics | null>(null);
  
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    phone: '',
    specializations: '',
    certifications: '',
    defaultRoutinePrice: '',
    defaultRushPrice: '',
    workStatus: 'neutral' as ServerWorkStatus,
    workStatusReason: '',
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

  // Load server metrics
  const loadMetrics = async (serverId: string) => {
    setIsLoading(true);
    try {
      // Simulate API call for metrics
      // In real implementation, fetch from /api/servers/{id}/metrics
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockMetrics: ServerMetrics = {
        totalJobs: Math.floor(Math.random() * 100) + 20,
        activeJobs: Math.floor(Math.random() * 8) + 2,
        completedJobs: Math.floor(Math.random() * 90) + 15,
        averageServeTime: Math.floor(Math.random() * 5) + 2, // days
        successRate: Math.floor(Math.random() * 20) + 80,
        totalEarnings: Math.floor(Math.random() * 15000) + 5000,
        averageRating: Math.floor(Math.random() * 2) + 4, // 4-5 stars
        recentActivity: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      };
      
      setMetrics(mockMetrics);
    } catch (error) {
      console.error('Failed to load server metrics:', error);
      toast.error('Failed to load server metrics');
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize form when server changes
  useEffect(() => {
    if (server) {
      setEditForm({
        firstName: server.firstName || '',
        lastName: server.lastName || '',
        companyName: server.companyName || '',
        email: server.email || '',
        phone: server.phone || '',
        specializations: server.specializations || '',
        certifications: server.certifications || '',
        defaultRoutinePrice: server.defaultRoutinePrice?.toString() || '',
        defaultRushPrice: server.defaultRushPrice?.toString() || '',
        workStatus: server.workStatus || 'neutral',
        workStatusReason: server.workStatusReason || '',
      });

      setAddressData({
        addressLine1: server.address || '',
        addressLine2: '',
        city: server.city || '',
        state: server.state || '',
        stateAbbr: server.state || '',
        zipCode: server.zipCode || '',
        county: '',
      });

      loadMetrics(server.id);
    }
  }, [server]);

  const handleSave = async () => {
    if (!server) return;

    setIsSaving(true);
    try {
      const updatedServer = {
        ...server,
        ...editForm,
        address: addressData.addressLine1 + (addressData.addressLine2 ? ' ' + addressData.addressLine2 : ''),
        city: addressData.city,
        state: addressData.stateAbbr,
        zipCode: addressData.zipCode,
        defaultRoutinePrice: parseFloat(editForm.defaultRoutinePrice) || 0,
        defaultRushPrice: parseFloat(editForm.defaultRushPrice) || 0,
        workStatus: editForm.workStatus,
        workStatusReason: editForm.workStatusReason,
        updatedAt: new Date().toISOString(),
      };

      const response = await fetch(`/api/servers/${server.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedServer),
      });

      if (!response.ok) {
        throw new Error('Failed to update server');
      }

      onUpdate(updatedServer);
      setIsEditing(false);
      toast.success('Process server updated successfully');
    } catch (error) {
      console.error('Failed to update server:', error);
      toast.error('Failed to update process server');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddressChange = (newAddressData: AddressData) => {
    setAddressData(newAddressData);
  };

  if (!server) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <UserCog className="h-5 w-5" />
                {server.name}
                <span className="text-lg">{getStatusIcon(server.workStatus || 'neutral')}</span>
              </DialogTitle>
              <DialogDescription>
                Process server details and performance metrics
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={server.status === 'active' ? 'default' : 'secondary'}>
                {server.status}
              </Badge>
              {server.rating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium">{server.rating}</span>
                </div>
              )}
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
            <TabsTrigger value="metrics">Performance</TabsTrigger>
            <TabsTrigger value="coverage">Coverage</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Personal Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Personal Information</CardTitle>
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
                        <p className="text-sm font-medium">{server.firstName}</p>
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
                        <p className="text-sm font-medium">{server.lastName}</p>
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
                        <span className="text-sm">{server.email}</span>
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
                        <span className="text-sm">{server.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Company</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.companyName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, companyName: e.target.value }))}
                      />
                    ) : (
                      <p className="text-sm font-medium">{server.companyName || 'Independent'}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Business Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Business Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Address</Label>
                    {isEditing ? (
                      <ServerAddressAutocomplete
                        onAddressChange={handleAddressChange}
                        initialAddress={addressData}
                        placeholder="Enter server address"
                      />
                    ) : (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          <p>{server.address}</p>
                          <p>{server.city}, {server.state} {server.zipCode}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Routine Price</Label>
                      {isEditing ? (
                        <Input
                          value={editForm.defaultRoutinePrice}
                          onChange={(e) => setEditForm(prev => ({ ...prev, defaultRoutinePrice: e.target.value }))}
                          type="number"
                          step="0.01"
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">${server.defaultRoutinePrice}</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>Rush Price</Label>
                      {isEditing ? (
                        <Input
                          value={editForm.defaultRushPrice}
                          onChange={(e) => setEditForm(prev => ({ ...prev, defaultRushPrice: e.target.value }))}
                          type="number"
                          step="0.01"
                        />
                      ) : (
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">${server.defaultRushPrice}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Specializations</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.specializations}
                        onChange={(e) => setEditForm(prev => ({ ...prev, specializations: e.target.value }))}
                        placeholder="e.g., Corporate, Family Law, etc."
                      />
                    ) : (
                      <p className="text-sm">{server.specializations || 'General Process Service'}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Certifications</Label>
                    {isEditing ? (
                      <Input
                        value={editForm.certifications}
                        onChange={(e) => setEditForm(prev => ({ ...prev, certifications: e.target.value }))}
                        placeholder="e.g., NAPS Certified, State Licensed"
                      />
                    ) : (
                      <p className="text-sm">{server.certifications || 'None listed'}</p>
                    )}
                  </div>

                  {/* Work Status Section */}
                  <div className="space-y-4 pt-4 border-t">
                    <Label className="text-base font-semibold">Work Status</Label>

                    <div className="space-y-2">
                      <Label>Status</Label>
                      {isEditing ? (
                        <Select
                          value={editForm.workStatus}
                          onValueChange={(value: ServerWorkStatus) => setEditForm(prev => ({ ...prev, workStatus: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="preferred">✅ Preferred</SelectItem>
                            <SelectItem value="neutral">⚪ Neutral</SelectItem>
                            <SelectItem value="blacklisted">🚫 Blacklisted</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{getStatusIcon(server.workStatus || 'neutral')}</span>
                          <span className="text-sm font-medium">{getStatusLabel(server.workStatus || 'neutral')}</span>
                        </div>
                      )}
                    </div>

                    {(editForm.workStatus !== 'neutral' || server.workStatusReason) && (
                      <div className="space-y-2">
                        <Label>Reason/Notes</Label>
                        {isEditing ? (
                          <Textarea
                            value={editForm.workStatusReason}
                            onChange={(e) => setEditForm(prev => ({ ...prev, workStatusReason: e.target.value }))}
                            placeholder={
                              editForm.workStatus === 'preferred'
                                ? "Why is this server preferred? (e.g., excellent track record, reliable, fast service)"
                                : editForm.workStatus === 'blacklisted'
                                ? "Reason for blacklisting (e.g., missed deadlines, poor service, customer complaints)"
                                : "Additional notes"
                            }
                            rows={3}
                          />
                        ) : (
                          <p className="text-sm">{server.workStatusReason || 'No notes'}</p>
                        )}
                      </div>
                    )}

                    {server.workStatus === 'blacklisted' && !isEditing && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="flex items-start gap-2">
                          <span className="text-red-500 mt-0.5">⚠️</span>
                          <div>
                            <p className="text-sm font-medium text-red-800">Blacklisted Server</p>
                            <p className="text-xs text-red-600 mt-1">
                              This server is blacklisted and cannot be assigned to new jobs.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {server.workStatus === 'preferred' && !isEditing && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-start gap-2">
                          <span className="text-green-500 mt-0.5">⭐</span>
                          <div>
                            <p className="text-sm font-medium text-green-800">Preferred Server</p>
                            <p className="text-xs text-green-600 mt-1">
                              This server is preferred and will be prioritized for job assignments.
                            </p>
                          </div>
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
                <span className="ml-2 text-muted-foreground">Loading performance metrics...</span>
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
                    <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                    <Target className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.successRate}%</div>
                    <p className="text-xs text-muted-foreground">
                      Above industry average
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Avg. Serve Time</CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.averageServeTime} days</div>
                    <p className="text-xs text-muted-foreground">
                      Faster than average
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${metrics.totalEarnings.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">
                      This year
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                    <Star className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.averageRating}.0</div>
                    <p className="text-xs text-muted-foreground">
                      Out of 5 stars
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
                    <Activity className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.activeJobs}</div>
                    <p className="text-xs text-muted-foreground">
                      Currently in progress
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No performance metrics available
              </div>
            )}
          </TabsContent>

          <TabsContent value="coverage" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Service Coverage Areas</CardTitle>
              </CardHeader>
              <CardContent>
                {server.countyServiceAreas && server.countyServiceAreas.length > 0 ? (
                  <div className="space-y-4">
                    {server.countyServiceAreas.map((area, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{area.county}, {area.state}</h4>
                          <Badge variant="outline">{area.zipCodes?.length || 0} ZIP codes</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Routine: ${area.routinePrice} | Rush: ${area.rushPrice}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <MapPin className="h-8 w-8 mx-auto mb-2" />
                    <p>No coverage areas defined</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Activity Log</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Server registered</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(server.createdAt).toLocaleDateString()} at {new Date(server.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Last updated</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(server.updatedAt).toLocaleDateString()} at {new Date(server.updatedAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  {server.lastActiveAt && (
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="text-sm font-medium">Last active</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(server.lastActiveAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}

                  {metrics && (
                    <div className="flex items-center gap-3">
                      <Award className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium">Recent performance</p>
                        <p className="text-xs text-muted-foreground">
                          {metrics.completedJobs} jobs completed with {metrics.successRate}% success rate
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ServerDetailsDialog;
