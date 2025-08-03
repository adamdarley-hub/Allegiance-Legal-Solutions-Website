import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Plus, MapPin, DollarSign, Trash2, Edit } from "lucide-react";
import { ZipServiceArea, DEFAULT_ROUTINE_PRICE, DEFAULT_RUSH_PRICE } from "../../shared/types/server";
import SearchableZipSelector from "./SearchableZipSelector";
import zipCodeService, { ZipCodeData } from "../services/zipCodeService";

interface ZipServiceAreaSelectorProps {
  zipServiceAreas: ZipServiceArea[];
  onZipServiceAreasChange: (areas: ZipServiceArea[]) => void;
  defaultRoutinePrice: number | string;
  defaultRushPrice: number | string;
  onDefaultRatesChange: (routine: number, rush: number) => void;
}

export const ZipServiceAreaSelector: React.FC<ZipServiceAreaSelectorProps> = ({
  zipServiceAreas,
  onZipServiceAreasChange,
  defaultRoutinePrice,
  defaultRushPrice,
  onDefaultRatesChange,
}) => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedZipInfo, setSelectedZipInfo] = useState<ZipCodeData | null>(null);
  const [customZipCode, setCustomZipCode] = useState("");
  const [customCity, setCustomCity] = useState("");
  const [customCounty, setCustomCounty] = useState("");
  const [customState, setCustomState] = useState("TX");
  const [routinePrice, setRoutinePrice] = useState(defaultRoutinePrice.toString() || "");
  const [rushPrice, setRushPrice] = useState(defaultRushPrice.toString() || "");
  const [editingArea, setEditingArea] = useState<ZipServiceArea | null>(null);
  const [useCustomZip, setUseCustomZip] = useState(false);
  const [zipValidationStatus, setZipValidationStatus] = useState<'valid' | 'invalid' | 'loading' | null>(null);

  // Update form prices when default rates change (but not when editing an existing area)
  useEffect(() => {
    if (!editingArea) {
      setRoutinePrice(defaultRoutinePrice.toString() || "");
      setRushPrice(defaultRushPrice.toString() || "");
    }
  }, [defaultRoutinePrice, defaultRushPrice, editingArea]);

  const resetForm = () => {
    setSelectedZipInfo(null);
    setCustomZipCode("");
    setCustomCity("");
    setCustomCounty("");
    setCustomState("TX");
    setRoutinePrice(defaultRoutinePrice.toString() || "");
    setRushPrice(defaultRushPrice.toString() || "");
    setEditingArea(null);
    setUseCustomZip(false);
  };

  const handleZipSelect = (zipData: ZipCodeData) => {
    if (zipData) {
      setSelectedZipInfo(zipData);
      setUseCustomZip(false);
      setCustomZipCode("");
      setCustomCity("");
      setCustomCounty("");
    }
  };

  const handleCustomZipChange = async (zipCode: string) => {
    setCustomZipCode(zipCode);

    if (zipCode.length === 5 && /^\d{5}$/.test(zipCode)) {
      setZipValidationStatus('loading');
      try {
        const zipData = await zipCodeService.getZipCodeInfo(zipCode);

        if (zipData) {
          setZipValidationStatus('valid');
          setCustomCity(zipData.city);
          setCustomCounty(zipData.county);
          setCustomState(zipData.stateAbbr);
          setSelectedZipInfo(zipData);
        } else {
          setZipValidationStatus('invalid');
          // Keep manual entry available
          if (customCity.trim()) {
            setSelectedZipInfo({
              zipCode: zipCode,
              city: customCity.trim(),
              county: customCounty.trim() || "Unknown County",
              state: customState,
              stateAbbr: customState
            });
          }
        }
      } catch (error) {
        setZipValidationStatus('invalid');
        console.error('ZIP validation failed:', error);
      }
    } else {
      setZipValidationStatus(null);
    }
  };

  const handleCustomZip = () => {
    if (customZipCode.trim() && customCity.trim()) {
      setSelectedZipInfo({
        zipCode: customZipCode.trim(),
        city: customCity.trim(),
        county: customCounty.trim() || "Unknown County",
        state: customState,
        stateAbbr: customState
      });
    }
  };

  const handleAddZipArea = () => {
    if (!selectedZipInfo) return;

    const newZipArea: ZipServiceArea = {
      zipCode: selectedZipInfo.zipCode,
      city: selectedZipInfo.city,
      county: selectedZipInfo.county,
      state: selectedZipInfo.state,
      routinePrice: parseFloat(routinePrice) || Number(defaultRoutinePrice) || 0,
      rushPrice: parseFloat(rushPrice) || Number(defaultRushPrice) || 0,
      isActive: true
    };

    if (editingArea) {
      // Update existing area
      const updatedAreas = zipServiceAreas.map(area => 
        area.zipCode === editingArea.zipCode ? newZipArea : area
      );
      onZipServiceAreasChange(updatedAreas);
    } else {
      // Add new area
      const existingIndex = zipServiceAreas.findIndex(area => area.zipCode === newZipArea.zipCode);

      if (existingIndex >= 0) {
        // Replace existing
        const updatedAreas = [...zipServiceAreas];
        updatedAreas[existingIndex] = newZipArea;
        onZipServiceAreasChange(updatedAreas);
      } else {
        // Add new
        onZipServiceAreasChange([...zipServiceAreas, newZipArea]);
      }
    }

    setShowAddDialog(false);
    resetForm();
  };

  const handleEditZipArea = async (area: ZipServiceArea) => {
    setEditingArea(area);
    
    // Try to get ZIP info from service
    const zipData = await zipCodeService.getZipCodeInfo(area.zipCode);

    if (zipData) {
      setSelectedZipInfo(zipData);
      setUseCustomZip(false);
    } else {
      setSelectedZipInfo({
        zipCode: area.zipCode,
        city: area.city || "",
        county: area.county || "",
        state: area.state,
        stateAbbr: area.state
      });
      setCustomZipCode(area.zipCode);
      setCustomCity(area.city || "");
      setCustomCounty(area.county || "");
      setUseCustomZip(true);
    }
    
    setCustomState(area.state);
    setRoutinePrice(area.routinePrice.toString());
    setRushPrice(area.rushPrice.toString());
    setShowAddDialog(true);
  };

  const handleRemoveZipArea = (area: ZipServiceArea) => {
    const updatedAreas = zipServiceAreas.filter(za => za.zipCode !== area.zipCode);
    onZipServiceAreasChange(updatedAreas);
  };

  useEffect(() => {
    if (!useCustomZip) return;
    handleCustomZip();
  }, [customCity, customCounty, customState]);

  const totalZips = zipServiceAreas.length;
  const avgRoutinePrice = zipServiceAreas.length > 0 
    ? zipServiceAreas.reduce((sum, area) => sum + area.routinePrice, 0) / zipServiceAreas.length 
    : 0;

  return (
    <div className="space-y-6">
      {/* Default Rates Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <DollarSign className="h-5 w-5 mr-2" />
            Default Service Rates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="defaultRoutine">Default Routine Rate ($)</Label>
              <Input
                id="defaultRoutine"
                type="number"
                step="0.01"
                value={defaultRoutinePrice}
                onChange={(e) => onDefaultRatesChange(parseFloat(e.target.value) || 0, defaultRushPrice)}
                placeholder="85.00"
              />
              <p className="text-xs text-muted-foreground">
                Standard service rate for new ZIP codes
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="defaultRush">Default Rush Rate ($)</Label>
              <Input
                id="defaultRush"
                type="number"
                step="0.01"
                value={defaultRushPrice}
                onChange={(e) => onDefaultRatesChange(defaultRoutinePrice, parseFloat(e.target.value) || 0)}
                placeholder="120.00"
              />
              <p className="text-xs text-muted-foreground">
                Rush service rate for new ZIP codes
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Service Areas Management */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">ZIP Code Coverage</h3>
          <p className="text-sm text-muted-foreground">
            Define specific ZIP codes and pricing for process service coverage
          </p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={(open) => {
          setShowAddDialog(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add ZIP Code
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingArea ? "Edit ZIP Code Service Area" : "Add ZIP Code Service Area"}
              </DialogTitle>
              <DialogDescription>
                Select a ZIP code and set pricing for process service coverage.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* ZIP Code Selection */}
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <Button
                    variant={!useCustomZip ? "default" : "outline"}
                    size="sm"
                    onClick={() => setUseCustomZip(false)}
                  >
                    Select from List
                  </Button>
                  <Button
                    variant={useCustomZip ? "default" : "outline"}
                    size="sm"
                    onClick={() => setUseCustomZip(true)}
                  >
                    Custom ZIP
                  </Button>
                </div>

                {!useCustomZip ? (
                  <SearchableZipSelector
                    onZipSelect={handleZipSelect}
                    selectedZip={selectedZipInfo}
                    placeholder="Search ZIP codes, cities, or counties..."
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customZip">ZIP Code</Label>
                      <div className="relative">
                        <Input
                          id="customZip"
                          value={customZipCode}
                          onChange={(e) => handleCustomZipChange(e.target.value)}
                          placeholder="78642"
                          maxLength={5}
                          className={zipValidationStatus === 'invalid' ? 'border-red-500' : zipValidationStatus === 'valid' ? 'border-green-500' : ''}
                        />
                        {zipValidationStatus === 'loading' && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                          </div>
                        )}
                        {zipValidationStatus === 'valid' && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <div className="h-4 w-4 rounded-full bg-green-500 flex items-center justify-center">
                              <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                          </div>
                        )}
                        {zipValidationStatus === 'invalid' && (
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <div className="h-4 w-4 rounded-full bg-red-500 flex items-center justify-center">
                              <svg className="h-3 w-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                              </svg>
                            </div>
                          </div>
                        )}
                      </div>
                      {zipValidationStatus === 'valid' && (
                        <p className="text-xs text-green-600">✓ Valid ZIP code - location auto-filled</p>
                      )}
                      {zipValidationStatus === 'invalid' && (
                        <p className="text-xs text-red-500">⚠ ZIP code not found - please verify or enter manually</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customCity">City</Label>
                      <Input
                        id="customCity"
                        value={customCity}
                        onChange={(e) => setCustomCity(e.target.value)}
                        placeholder="Liberty Hill"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customCounty">County</Label>
                      <Input
                        id="customCounty"
                        value={customCounty}
                        onChange={(e) => setCustomCounty(e.target.value)}
                        placeholder="Williamson County"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customState">State</Label>
                      <Input
                        id="customState"
                        value={customState}
                        onChange={(e) => setCustomState(e.target.value)}
                        placeholder="TX"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Selected ZIP Info */}
              {selectedZipInfo && useCustomZip && (
                <Card className="bg-gray-50">
                  <CardContent className="pt-4">
                    <div className="text-sm">
                      <p><strong>ZIP:</strong> {selectedZipInfo.zipCode}</p>
                      <p><strong>City:</strong> {selectedZipInfo.city}</p>
                      <p><strong>County:</strong> {selectedZipInfo.county}</p>
                      <p><strong>State:</strong> {selectedZipInfo.stateAbbr}</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="zipRoutinePrice">Routine Service Price ($)</Label>
                  <Input
                    id="zipRoutinePrice"
                    type="number"
                    step="0.01"
                    value={routinePrice}
                    onChange={(e) => setRoutinePrice(e.target.value)}
                    placeholder={defaultRoutinePrice.toString()}
                  />
                  {!editingArea && (
                    <p className="text-xs text-muted-foreground">
                      Default: ${defaultRoutinePrice} (can be customized per ZIP code)
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipRushPrice">Rush Service Price ($)</Label>
                  <Input
                    id="zipRushPrice"
                    type="number"
                    step="0.01"
                    value={rushPrice}
                    onChange={(e) => setRushPrice(e.target.value)}
                    placeholder={defaultRushPrice.toString()}
                  />
                  {!editingArea && (
                    <p className="text-xs text-muted-foreground">
                      Default: ${defaultRushPrice} (can be customized per ZIP code)
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowAddDialog(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddZipArea}
                disabled={!selectedZipInfo}
              >
                {editingArea ? "Update" : "Add"} ZIP Code
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalZips}</div>
            <p className="text-xs text-muted-foreground">ZIP Codes Covered</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              ${avgRoutinePrice > 0 ? avgRoutinePrice.toFixed(0) : "0"}
            </div>
            <p className="text-xs text-muted-foreground">Avg. Routine Price</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              ${Number(defaultRoutinePrice) > 0 ? Number(defaultRoutinePrice).toFixed(0) : "0"}
            </div>
            <p className="text-xs text-muted-foreground">Default Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* ZIP Codes List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Coverage ZIP Codes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {zipServiceAreas.length === 0 ? (
            <div className="text-center py-8">
              <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No ZIP codes defined
              </h3>
              <p className="text-gray-500 mb-4">
                Add ZIP codes where this process server can provide services.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {zipServiceAreas.map((area) => (
                <div
                  key={area.zipCode}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium">{area.zipCode}</h4>
                      <Badge variant="outline">{area.city}</Badge>
                      <Badge variant="secondary">{area.county}</Badge>
                    </div>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                      <div className="flex items-center">
                        <DollarSign className="h-3 w-3 mr-1" />
                        Routine: ${area.routinePrice.toFixed(2)}
                      </div>
                      <div className="flex items-center">
                        <DollarSign className="h-3 w-3 mr-1" />
                        Rush: ${area.rushPrice.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditZipArea(area)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveZipArea(area)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ZipServiceAreaSelector;
