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
  Building2,
  Mail,
  Phone,
  MapPin,
  Edit,
  Save,
  X,
  Briefcase,
  Calendar,
  FileText,
  Scale,
  Clock,
  CheckCircle,
  RefreshCw,
  Gavel,
  Users,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import ServerAddressAutocomplete, { AddressData } from './ServerAddressAutocomplete';

interface Court {
  id: string;
  courtName: string;
  address: string;
  cityStateZip: string;
  county: string;
  createdAt: string;
  updatedAt: string;
}

interface CourtMetrics {
  activeCases: number;
  completedCases: number;
  totalCases: number;
  averageProcessingTime: number;
  serviceZones: string[];
  jurisdiction: string;
  recentActivity: string;
}

interface CourtDetailsDialogProps {
  court: Court | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (court: Court) => void;
}

export const CourtDetailsDialog: React.FC<CourtDetailsDialogProps> = ({
  court,
  open,
  onOpenChange,
  onUpdate,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [metrics, setMetrics] = useState<CourtMetrics | null>(null);
  
  const [editForm, setEditForm] = useState({
    courtName: '',
    county: '',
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

  // Load court metrics
  const loadMetrics = async (courtId: string) => {
    setIsLoading(true);
    try {
      // Simulate API call for metrics
      // In real implementation, fetch from /api/courts/{id}/metrics
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockMetrics: CourtMetrics = {
        activeCases: Math.floor(Math.random() * 200) + 50,
        completedCases: Math.floor(Math.random() * 1000) + 200,
        totalCases: Math.floor(Math.random() * 1200) + 250,
        averageProcessingTime: Math.floor(Math.random() * 30) + 15, // days
        serviceZones: ['Downtown', 'North District', 'South District'],
        jurisdiction: 'County Court',
        recentActivity: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      };
      
      setMetrics(mockMetrics);
    } catch (error) {
      console.error('Failed to load court metrics:', error);
      toast.error('Failed to load court metrics');
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize form when court changes
  useEffect(() => {
    if (court) {
      setEditForm({
        courtName: court.courtName || '',
        county: court.county || '',
      });

      // Parse address from cityStateZip and address fields
      const [city, stateZip] = (court.cityStateZip || '').split(', ');
      const [state, zipCode] = (stateZip || '').split(' ');

      setAddressData({
        addressLine1: court.address || '',
        addressLine2: '',
        city: city || '',
        state: state || '',
        stateAbbr: state || '',
        zipCode: zipCode || '',
        county: court.county || '',
      });

      loadMetrics(court.id);
    }
  }, [court]);

  const handleSave = async () => {
    if (!court) return;

    setIsSaving(true);
    try {
      const updatedCourt = {
        ...court,
        ...editForm,
        address: addressData.addressLine1 + (addressData.addressLine2 ? ' ' + addressData.addressLine2 : ''),
        cityStateZip: `${addressData.city}, ${addressData.stateAbbr} ${addressData.zipCode}`,
        county: addressData.county || editForm.county,
        updatedAt: new Date().toISOString(),
      };

      const response = await fetch(`/api/courts/${court.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedCourt),
      });

      if (!response.ok) {
        throw new Error('Failed to update court');
      }

      onUpdate(updatedCourt);
      setIsEditing(false);
      toast.success('Court updated successfully');
    } catch (error) {
      console.error('Failed to update court:', error);
      toast.error('Failed to update court');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddressChange = (newAddressData: AddressData) => {
    setAddressData(newAddressData);
  };

  if (!court) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                {court.courtName}
              </DialogTitle>
              <DialogDescription>
                Court information and case metrics
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-medium">
                {metrics?.jurisdiction || 'Court'}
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
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="metrics">Case Metrics</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Court Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Court Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="courtName">Court Name</Label>
                    {isEditing ? (
                      <Input
                        id="courtName"
                        value={editForm.courtName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, courtName: e.target.value }))}
                      />
                    ) : (
                      <p className="text-sm font-medium">{court.courtName}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="county">County</Label>
                    {isEditing ? (
                      <Input
                        id="county"
                        value={editForm.county}
                        onChange={(e) => setEditForm(prev => ({ ...prev, county: e.target.value }))}
                      />
                    ) : (
                      <p className="text-sm font-medium">{court.county || 'N/A'}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Address</Label>
                    {isEditing ? (
                      <ServerAddressAutocomplete
                        onAddressChange={handleAddressChange}
                        initialAddress={addressData}
                        placeholder="Enter court address"
                      />
                    ) : (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          <p>{court.address}</p>
                          <p>{court.cityStateZip}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Jurisdiction Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Jurisdiction & Services</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Court Type</Label>
                    <p className="text-sm font-medium">{metrics?.jurisdiction || 'County Court'}</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Service Zones</Label>
                    {metrics?.serviceZones ? (
                      <div className="flex flex-wrap gap-2">
                        {metrics.serviceZones.map((zone, index) => (
                          <Badge key={index} variant="outline">
                            {zone}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No service zones defined</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Processing Time</Label>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{metrics?.averageProcessingTime || 'N/A'} days average</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Loading case metrics...</span>
              </div>
            ) : metrics ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Cases</CardTitle>
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.activeCases}</div>
                    <p className="text-xs text-muted-foreground">
                      Currently in progress
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Cases</CardTitle>
                    <FileText className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.totalCases}</div>
                    <p className="text-xs text-muted-foreground">
                      All time total
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Completed Cases</CardTitle>
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.completedCases}</div>
                    <p className="text-xs text-muted-foreground">
                      Successfully closed
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Avg. Processing</CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.averageProcessingTime} days</div>
                    <p className="text-xs text-muted-foreground">
                      Average case duration
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Service Zones</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.serviceZones.length}</div>
                    <p className="text-xs text-muted-foreground">
                      Coverage areas
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Court Type</CardTitle>
                    <Gavel className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold">{metrics.jurisdiction}</div>
                    <p className="text-xs text-muted-foreground">
                      Jurisdiction level
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No case metrics available
              </div>
            )}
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
                      <p className="text-sm font-medium">Court added to system</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(court.createdAt).toLocaleDateString()} at {new Date(court.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Last updated</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(court.updatedAt).toLocaleDateString()} at {new Date(court.updatedAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  {metrics && (
                    <div className="flex items-center gap-3">
                      <Activity className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium">Recent case activity</p>
                        <p className="text-xs text-muted-foreground">
                          {metrics.activeCases} active cases, {metrics.completedCases} completed
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <Scale className="h-5 w-5 text-purple-600" />
                    <div>
                      <p className="text-sm font-medium">Jurisdiction</p>
                      <p className="text-xs text-muted-foreground">
                        {metrics?.jurisdiction || 'County Court'} level authority
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default CourtDetailsDialog;
