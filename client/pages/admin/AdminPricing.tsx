import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Separator } from '../../components/ui/separator';
import { Badge } from '../../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../components/ui/table';
import {
  DollarSign,
  MapPin,
  Plus,
  Edit,
  Trash2,
  Save,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

interface PricingZone {
  id: string;
  name: string;
  description: string;
  parentZoneId?: string;
  stateCode?: string;
  zipCodes: string[];
  zipRanges?: string[];
  baseFee: number;
  rushFee: number;
  skiptraceFee: number;
  mailingFee: number;
  witnessFee: number;
  efileFee: number;
}

interface ServicePricing {
  baseService: number;
  rushService: number;
  skiptracing: number;
  mailing: number;
  witnessFee: number;
  efileReturn: number;
}

const AdminPricing = () => {
  const [pricingZones, setPricingZones] = useState<PricingZone[]>([]);
  const [defaultPricing, setDefaultPricing] = useState<ServicePricing>({
    baseService: 95.00,
    rushService: 50.00,
    skiptracing: 25.00,
    mailing: 15.00,
    witnessFee: 100.00,
    efileReturn: 10.00
  });
  const [isLoading, setIsLoading] = useState(false);
  const [editingZone, setEditingZone] = useState<PricingZone | null>(null);

  // Load pricing configuration
  useEffect(() => {
    loadPricingConfig();
  }, []);

  const loadPricingConfig = async () => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to load pricing configuration
      // For now, use mock data
      const mockZones: PricingZone[] = [
        // State-level zones
        {
          id: 'ca-state',
          name: 'California (Statewide)',
          description: 'All California addresses',
          stateCode: 'CA',
          zipCodes: [],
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
          description: 'All Texas addresses',
          stateCode: 'TX',
          zipCodes: [],
          zipRanges: ['73301-88595'],
          baseFee: 95.00,
          rushFee: 50.00,
          skiptraceFee: 25.00,
          mailingFee: 15.00,
          witnessFee: 100.00,
          efileFee: 10.00
        },
        // Regional zones within California
        {
          id: 'ca-la-metro',
          name: 'Los Angeles Metro',
          description: 'Los Angeles metropolitan area',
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
          description: 'San Francisco Bay Area',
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
          description: 'Austin metropolitan area',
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
          description: 'Remote Texas areas',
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
      setPricingZones(mockZones);
    } catch (error) {
      console.error('Failed to load pricing config:', error);
      toast.error('Failed to load pricing configuration');
    } finally {
      setIsLoading(false);
    }
  };

  const saveDefaultPricing = async () => {
    try {
      // TODO: Implement API call to save default pricing
      console.log('Saving default pricing:', defaultPricing);
      toast.success('Default pricing updated successfully');
    } catch (error) {
      console.error('Failed to save pricing:', error);
      toast.error('Failed to save pricing configuration');
    }
  };

  const savePricingZone = async (zone: PricingZone) => {
    try {
      // TODO: Implement API call to save pricing zone
      const updatedZones = pricingZones.map(z => z.id === zone.id ? zone : z);
      if (!pricingZones.find(z => z.id === zone.id)) {
        updatedZones.push({ ...zone, id: Date.now().toString() });
      }
      setPricingZones(updatedZones);
      setEditingZone(null);
      toast.success('Pricing zone saved successfully');
    } catch (error) {
      console.error('Failed to save pricing zone:', error);
      toast.error('Failed to save pricing zone');
    }
  };

  const deletePricingZone = async (zoneId: string) => {
    try {
      setPricingZones(zones => zones.filter(z => z.id !== zoneId));
      toast.success('Pricing zone deleted successfully');
    } catch (error) {
      console.error('Failed to delete pricing zone:', error);
      toast.error('Failed to delete pricing zone');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pricing Configuration</h1>
          <p className="text-slate-600">Manage service pricing by geographic zones</p>
        </div>
        <Button variant="outline" onClick={loadPricingConfig} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Default Pricing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <DollarSign className="h-5 w-5 mr-2" />
            Default Service Pricing
          </CardTitle>
          <CardDescription>
            Base pricing applied to all zones unless overridden
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="baseService">Base Service Fee</Label>
              <Input
                id="baseService"
                type="number"
                step="0.01"
                value={defaultPricing.baseService}
                onChange={(e) => setDefaultPricing(prev => ({ 
                  ...prev, 
                  baseService: parseFloat(e.target.value) || 0 
                }))}
              />
            </div>
            <div>
              <Label htmlFor="rushService">Rush Service Fee</Label>
              <Input
                id="rushService"
                type="number"
                step="0.01"
                value={defaultPricing.rushService}
                onChange={(e) => setDefaultPricing(prev => ({ 
                  ...prev, 
                  rushService: parseFloat(e.target.value) || 0 
                }))}
              />
            </div>
            <div>
              <Label htmlFor="skiptracing">Skiptracing Fee</Label>
              <Input
                id="skiptracing"
                type="number"
                step="0.01"
                value={defaultPricing.skiptracing}
                onChange={(e) => setDefaultPricing(prev => ({ 
                  ...prev, 
                  skiptracing: parseFloat(e.target.value) || 0 
                }))}
              />
            </div>
            <div>
              <Label htmlFor="mailing">Mailing Fee</Label>
              <Input
                id="mailing"
                type="number"
                step="0.01"
                value={defaultPricing.mailing}
                onChange={(e) => setDefaultPricing(prev => ({ 
                  ...prev, 
                  mailing: parseFloat(e.target.value) || 0 
                }))}
              />
            </div>

            <div>
              <Label htmlFor="efileReturn">eFile Return Fee</Label>
              <Input
                id="efileReturn"
                type="number"
                step="0.01"
                value={defaultPricing.efileReturn}
                onChange={(e) => setDefaultPricing(prev => ({ 
                  ...prev, 
                  efileReturn: parseFloat(e.target.value) || 0 
                }))}
              />
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <Button onClick={saveDefaultPricing}>
              <Save className="h-4 w-4 mr-2" />
              Save Default Pricing
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Pricing Zones */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <MapPin className="h-5 w-5 mr-2" />
                ZIP Code Pricing Zones
              </CardTitle>
              <CardDescription>
                Configure different pricing for specific ZIP codes
              </CardDescription>
            </div>
            <Button 
              onClick={() => setEditingZone({
                id: '',
                name: '',
                description: '',
                zipCodes: [],
                baseFee: defaultPricing.baseService,
                rushFee: defaultPricing.rushService,
                skiptraceFee: defaultPricing.skiptracing,
                mailingFee: defaultPricing.mailing,
                witnessFee: defaultPricing.witnessFee,
                efileFee: defaultPricing.efileReturn
              })}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Zone
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {pricingZones.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <MapPin className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <p>No pricing zones configured</p>
              <p className="text-sm">Create zones to set different pricing for specific ZIP codes</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zone Name</TableHead>
                  <TableHead>ZIP Codes</TableHead>
                  <TableHead>Base Fee</TableHead>
                  <TableHead>Rush Fee</TableHead>
                  <TableHead>Additional Services</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pricingZones.map((zone) => (
                  <TableRow key={zone.id}>
                    <TableCell>
                      <div className={zone.parentZoneId ? "ml-4" : ""}>
                        <div className="flex items-center">
                          {zone.parentZoneId && <span className="text-slate-400 mr-2">└─</span>}
                          <div>
                            <div className="font-medium flex items-center">
                              {zone.name}
                              {zone.stateCode && (
                                <Badge variant="secondary" className="ml-2 text-xs">
                                  {zone.stateCode}
                                </Badge>
                              )}
                            </div>
                            <div className="text-sm text-slate-500">{zone.description}</div>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {zone.zipCodes.slice(0, 5).map((zipCode) => (
                          <Badge key={zipCode} variant="outline" className="text-xs">
                            {zipCode}
                          </Badge>
                        ))}
                        {zone.zipCodes.length > 5 && (
                          <Badge variant="outline" className="text-xs">
                            +{zone.zipCodes.length - 5}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>${zone.baseFee.toFixed(2)}</TableCell>
                    <TableCell>${zone.rushFee.toFixed(2)}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        Skip: ${zone.skiptraceFee} | Mail: ${zone.mailingFee}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingZone(zone)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deletePricingZone(zone.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Zone Modal would go here */}
      {editingZone && (
        <Card className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-medium mb-4">
              {editingZone.id ? 'Edit Pricing Zone' : 'Create New Pricing Zone'}
            </h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="zoneName">Zone Name</Label>
                <Input
                  id="zoneName"
                  value={editingZone.name}
                  onChange={(e) => setEditingZone(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              <div>
                <Label htmlFor="zoneDescription">Description</Label>
                <Input
                  id="zoneDescription"
                  value={editingZone.description}
                  onChange={(e) => setEditingZone(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>
              <div>
                <Label htmlFor="parentZone">Parent Zone (optional)</Label>
                <select
                  id="parentZone"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={editingZone.parentZoneId || ''}
                  onChange={(e) => setEditingZone(prev => prev ? {
                    ...prev,
                    parentZoneId: e.target.value || undefined
                  } : null)}
                >
                  <option value="">No parent (top-level zone)</option>
                  {pricingZones
                    .filter(zone => !zone.parentZoneId && zone.id !== editingZone.id)
                    .map(zone => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name}
                      </option>
                    ))
                  }
                </select>
              </div>
              <div>
                <Label htmlFor="stateCode">State Code (optional)</Label>
                <Input
                  id="stateCode"
                  placeholder="e.g., CA, TX, NY"
                  maxLength={2}
                  value={editingZone.stateCode || ''}
                  onChange={(e) => setEditingZone(prev => prev ? {
                    ...prev,
                    stateCode: e.target.value.toUpperCase() || undefined
                  } : null)}
                />
              </div>
              <div>
                <Label htmlFor="zipCodes">ZIP Codes (comma-separated)</Label>
                <Textarea
                  id="zipCodes"
                  placeholder="Enter ZIP codes separated by commas (e.g., 90210, 78701, 10001)"
                  value={editingZone.zipCodes.join(', ')}
                  onChange={(e) => setEditingZone(prev => prev ? {
                    ...prev,
                    zipCodes: e.target.value.split(',').map(c => c.trim()).filter(c => c)
                  } : null)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="zoneBaseFee">Base Fee</Label>
                  <Input
                    id="zoneBaseFee"
                    type="number"
                    step="0.01"
                    value={editingZone.baseFee}
                    onChange={(e) => setEditingZone(prev => prev ? { 
                      ...prev, 
                      baseFee: parseFloat(e.target.value) || 0 
                    } : null)}
                  />
                </div>
                <div>
                  <Label htmlFor="zoneRushFee">Rush Fee</Label>
                  <Input
                    id="zoneRushFee"
                    type="number"
                    step="0.01"
                    value={editingZone.rushFee}
                    onChange={(e) => setEditingZone(prev => prev ? { 
                      ...prev, 
                      rushFee: parseFloat(e.target.value) || 0 
                    } : null)}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-2 mt-6">
              <Button variant="outline" onClick={() => setEditingZone(null)}>
                Cancel
              </Button>
              <Button onClick={() => editingZone && savePricingZone(editingZone)}>
                Save Zone
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default AdminPricing;
