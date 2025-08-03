import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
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

import { Plus, MapPin, DollarSign, Trash2, Edit, RefreshCw } from "lucide-react";
import { CountyServiceArea, CountyZipCode } from "../../shared/types/server";
import radarCountyService, { RadarCountyData } from "../services/radarCountyService";

interface CountyServiceAreaSelectorProps {
  countyServiceAreas: CountyServiceArea[];
  onCountyServiceAreasChange: (areas: CountyServiceArea[]) => void;
  defaultRoutinePrice: number | string;
  defaultRushPrice: number | string;
}

export const CountyServiceAreaSelector: React.FC<CountyServiceAreaSelectorProps> = ({
  countyServiceAreas,
  onCountyServiceAreasChange,
  defaultRoutinePrice,
  defaultRushPrice,
}) => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [zipCodeInput, setZipCodeInput] = useState("");
  const [manualCountyName, setManualCountyName] = useState("");
  const [manualStateCode, setManualStateCode] = useState("TX");
  const [discoveredZipCodes, setDiscoveredZipCodes] = useState<RadarCountyData[]>([]);
  const [routinePrice, setRoutinePrice] = useState(defaultRoutinePrice.toString() || "");
  const [rushPrice, setRushPrice] = useState(defaultRushPrice.toString() || "");
  const [selectedZipCodes, setSelectedZipCodes] = useState<Set<string>>(new Set());
  const [editingArea, setEditingArea] = useState<CountyServiceArea | null>(null);
  const [isDiscovering, setIsDiscovering] = useState(false);

  // Update form prices when default rates change
  useEffect(() => {
    if (!editingArea) {
      setRoutinePrice(defaultRoutinePrice.toString() || "");
      setRushPrice(defaultRushPrice.toString() || "");
    }
  }, [defaultRoutinePrice, defaultRushPrice, editingArea]);

  const resetForm = () => {
    setZipCodeInput("");
    setManualCountyName("");
    setManualStateCode("TX");
    setDiscoveredZipCodes([]);
    setRoutinePrice(defaultRoutinePrice.toString() || "");
    setRushPrice(defaultRushPrice.toString() || "");
    setSelectedZipCodes(new Set());
    setEditingArea(null);
  };

  // Fast ZIP-to-county discovery
  const handleDiscoverFromZip = async () => {
    if (!zipCodeInput.trim() || zipCodeInput.length !== 5) {
      alert('Please enter a valid 5-digit ZIP code');
      return;
    }

    setIsDiscovering(true);
    try {
      console.log(`Looking up county for ZIP code ${zipCodeInput}...`);

      // Use Nominatim to quickly find the county for this ZIP code
      const response = await fetch(`/api/nominatim/zip-to-county?zipCode=${zipCodeInput}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to lookup ZIP code');
      }

      const { county, state, stateCode } = data;
      setManualCountyName(county);
      setManualStateCode(stateCode);

      console.log(`Found county: ${county}, ${state}. Now finding other ZIP codes...`);

      // Now find other ZIP codes in this county using a much faster method
      const zipCodes = await radarCountyService.discoverZipCodesFromSampleZip(zipCodeInput, county, stateCode);

      if (zipCodes.length === 0) {
        alert(`Found county but no other ZIP codes. You can still add this single ZIP code.`);
        // Create a single ZIP entry
        const singleZip = [{
          zipCode: zipCodeInput,
          city: data.city || 'Unknown',
          county: county,
          state: state,
          stateCode: stateCode,
          country: 'US',
          countryCode: 'US'
        }];
        setDiscoveredZipCodes(singleZip);
        setSelectedZipCodes(new Set([zipCodeInput]));
        return;
      }

      setDiscoveredZipCodes(zipCodes);
      // Auto-select all discovered ZIP codes - user can uncheck unwanted ones
      const allZips = zipCodes.map(data => data.zipCode);
      setSelectedZipCodes(new Set(allZips));

      console.log(`Successfully found ${zipCodes.length} ZIP codes in ${county}, ${state}`);

    } catch (error) {
      console.error('Error discovering ZIP codes:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Failed to discover ZIP codes: ${errorMessage}`);
    } finally {
      setIsDiscovering(false);
    }
  };



  // Remove the old county selection logic since we're using manual entry

  const handleZipCodeToggle = (zipCode: string, checked: boolean) => {
    const newSelectedZipCodes = new Set(selectedZipCodes);
    if (checked) {
      newSelectedZipCodes.add(zipCode);
    } else {
      newSelectedZipCodes.delete(zipCode);
    }
    setSelectedZipCodes(newSelectedZipCodes);
  };

  const handleSelectAllZips = () => {
    const validZipCodes = new Set(discoveredZipCodes.filter(zip => !zip.error).map(zip => zip.zipCode));
    setSelectedZipCodes(validZipCodes);
  };

  const handleSelectNoneZips = () => {
    setSelectedZipCodes(new Set());
  };

  const handleAddCountyArea = () => {
    if (!manualCountyName.trim() || selectedZipCodes.size === 0) {
      alert('Please enter a county name and select ZIP codes');
      return;
    }

    const routinePriceNum = Number(routinePrice);
    const rushPriceNum = Number(rushPrice);

    if (routinePriceNum <= 0 || rushPriceNum <= 0) {
      alert('Please enter valid prices greater than 0');
      return;
    }

    // Check if county already exists
    const existingAreaIndex = countyServiceAreas.findIndex(
      area => area.county === manualCountyName.trim() && area.state === manualStateCode
    );

    const zipCodes: CountyZipCode[] = discoveredZipCodes
      .filter(zip => selectedZipCodes.has(zip.zipCode) && !zip.error)
      .map(zip => ({
        zipCode: zip.zipCode,
        city: zip.city || "Unknown City",
        isActive: true,
      }));

    const newCountyArea: CountyServiceArea = {
      county: manualCountyName.trim(),
      state: manualStateCode,
      routinePrice: routinePriceNum,
      rushPrice: rushPriceNum,
      zipCodes: zipCodes,
      isActive: true,
    };

    const updatedAreas = [...countyServiceAreas];
    if (existingAreaIndex >= 0) {
      // Update existing county
      updatedAreas[existingAreaIndex] = newCountyArea;
    } else {
      // Add new county
      updatedAreas.push(newCountyArea);
    }

    onCountyServiceAreasChange(updatedAreas);
    setShowAddDialog(false);
    resetForm();
  };

  const handleEditCountyArea = (area: CountyServiceArea) => {
    setEditingArea(area);
    setManualCountyName(area.county);
    setManualStateCode(area.state);

    // Convert existing ZIP codes to the discovered format
    const existingZips: RadarCountyData[] = area.zipCodes.map(zip => ({
      zipCode: zip.zipCode,
      city: zip.city,
      county: area.county,
      state: area.state,
      stateCode: area.state,
      country: 'United States',
      countryCode: 'US'
    }));

    setDiscoveredZipCodes(existingZips);
    setSelectedZipCodes(new Set(area.zipCodes.filter(zip => zip.isActive).map(zip => zip.zipCode)));
    setRoutinePrice(area.routinePrice.toString());
    setRushPrice(area.rushPrice.toString());
    setShowAddDialog(true);
  };

  const handleUpdateCountyArea = () => {
    if (!editingArea || !selectedCounty || selectedZipCodes.size === 0) {
      return;
    }

    const routinePriceNum = Number(routinePrice);
    const rushPriceNum = Number(rushPrice);

    if (routinePriceNum <= 0 || rushPriceNum <= 0) {
      return;
    }

    const zipCodes: CountyZipCode[] = selectedCounty.zipCodes
      .filter(zip => selectedZipCodes.has(zip.zipCode))
      .map(zip => ({
        zipCode: zip.zipCode,
        city: zip.city,
        isActive: true,
      }));

    const updatedArea: CountyServiceArea = {
      ...editingArea,
      routinePrice: routinePriceNum,
      rushPrice: rushPriceNum,
      zipCodes: zipCodes,
    };

    const updatedAreas = countyServiceAreas.map(area =>
      area.county === editingArea.county && area.state === editingArea.state
        ? updatedArea
        : area
    );

    onCountyServiceAreasChange(updatedAreas);
    setShowAddDialog(false);
    resetForm();
  };

  const handleDeleteCountyArea = (countyName: string, state: string) => {
    const updatedAreas = countyServiceAreas.filter(
      area => !(area.county === countyName && area.state === state)
    );
    onCountyServiceAreasChange(updatedAreas);
  };



  const getActiveZipCount = (area: CountyServiceArea) => {
    return area.zipCodes.filter(zip => zip.isActive).length;
  };

  const getTotalZipCount = (countyName: string, state: string) => {
    // For now, just return the count of ZIP codes in the area
    // In a real implementation, you might want to query all ZIP codes for a county
    const area = countyServiceAreas.find(a => a.county === countyName && a.state === state);
    return area ? area.zipCodes.length : 0;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              County Coverage Areas
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Define service coverage by county with ZIP code level control
            </p>
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add County
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingArea ? "Edit County Coverage" : "Add County Coverage"}
                </DialogTitle>
                <DialogDescription>
                  Select a county and choose which ZIP codes to cover with your pricing.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* ZIP Code Input - Fast Discovery Method */}
                <div className="space-y-2">
                  <Label htmlFor="zip-code-input">ZIP Code (for fast discovery)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="zip-code-input"
                      value={zipCodeInput}
                      onChange={(e) => setZipCodeInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
                      placeholder="Enter any ZIP code in the county (e.g., 78642)"
                      maxLength={5}
                      disabled={isDiscovering}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      onClick={handleDiscoverFromZip}
                      disabled={isDiscovering || zipCodeInput.length !== 5}
                      className="shrink-0"
                    >
                      {isDiscovering ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <MapPin className="h-4 w-4 mr-2" />
                          Find County
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enter any ZIP code within the county you want to cover. We'll find the county and discover other ZIP codes in it.
                  </p>
                </div>

                {/* Auto-populated County Information */}
                {(manualCountyName || manualStateCode !== 'TX') && (
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 space-y-2">
                      <Label htmlFor="county-name">County (auto-detected)</Label>
                      <Input
                        id="county-name"
                        value={manualCountyName}
                        readOnly
                        disabled
                        className="bg-gray-50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state-code">State</Label>
                      <Input
                        id="state-code"
                        value={manualStateCode}
                        readOnly
                        disabled
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                )}

                {/* Discover ZIP codes using geographic data */}
                {manualCountyName.trim() && manualStateCode.trim() && discoveredZipCodes.length === 0 && !isDiscovering && (
                  <div className="space-y-4">
                    <div className="flex justify-center">
                      <Button
                        type="button"
                        onClick={handleDiscoverCountyZips}
                        className="w-full max-w-md"
                        size="lg"
                      >
                        <MapPin className="h-4 w-4 mr-2" />
                        Discover ZIP Codes in {manualCountyName}
                      </Button>
                    </div>
                    <div className="text-center text-sm text-muted-foreground">
                      <p>This will use geographic data to find all ZIP codes within the county boundaries.</p>
                      <p>The process may take 1-2 minutes to complete.</p>
                    </div>
                  </div>
                )}

                {/* Discovery progress */}
                {isDiscovering && (
                  <div className="space-y-4 text-center">
                    <div className="flex justify-center">
                      <div className="flex items-center space-x-2 text-blue-600">
                        <RefreshCw className="h-5 w-5 animate-spin" />
                        <span className="font-medium">Discovering ZIP codes...</span>
                      </div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800 mb-2">
                        <strong>Geographic Discovery in Progress</strong>
                      </p>
                      <p className="text-xs text-blue-700">
                        • Finding county boundaries for {manualCountyName}, {manualStateCode}<br/>
                        • Sampling geographic points within the county<br/>
                        • Reverse geocoding to discover ZIP codes<br/>
                        • This process respects rate limits and may take 1-2 minutes
                      </p>
                    </div>
                  </div>
                )}

                {/* Pricing */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="county-routine-price">Routine Service ($)</Label>
                    <Input
                      id="county-routine-price"
                      type="number"
                      step="0.01"
                      value={routinePrice}
                      onChange={(e) => setRoutinePrice(e.target.value)}
                      placeholder="Enter routine price"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="county-rush-price">Rush Service ($)</Label>
                    <Input
                      id="county-rush-price"
                      type="number"
                      step="0.01"
                      value={rushPrice}
                      onChange={(e) => setRushPrice(e.target.value)}
                      placeholder="Enter rush price"
                    />
                  </div>
                </div>

                {/* ZIP Code Selection */}
                {discoveredZipCodes.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <Label>ZIP Codes in {manualCountyName}, {manualStateCode}</Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          {discoveredZipCodes.length} common ZIP codes loaded. Uncheck any you don't want to cover.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleSelectAllZips}
                        >
                          Select All
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleSelectNoneZips}
                        >
                          Clear All
                        </Button>
                      </div>
                    </div>

                    <div className="border rounded-md p-4 max-h-64 overflow-y-auto bg-gray-50">
                      <div className="grid grid-cols-2 gap-2">
                        {discoveredZipCodes.filter(zip => zip.zipCode !== '00000').map((zip) => (
                          <div key={zip.zipCode} className="flex items-center space-x-2 p-1 hover:bg-white rounded">
                            <Checkbox
                              id={zip.zipCode}
                              checked={selectedZipCodes.has(zip.zipCode)}
                              onCheckedChange={(checked) =>
                                handleZipCodeToggle(zip.zipCode, checked as boolean)
                              }
                            />
                            <Label htmlFor={zip.zipCode} className="text-sm cursor-pointer flex-1">
                              <span className="font-mono">{zip.zipCode}</span> - {zip.city || 'Unknown City'}
                            </Label>
                          </div>
                        ))}
                      </div>

                      {discoveredZipCodes.some(zip => zip.zipCode === '00000') && (
                        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                          <p className="text-sm text-blue-800">
                            <strong>County not found in our database.</strong><br/>
                            You can manually add ZIP codes using the legacy system below.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">
                        {selectedZipCodes.size} of {discoveredZipCodes.filter(zip => zip.zipCode !== '00000').length} ZIP codes selected
                      </span>
                      {selectedZipCodes.size > 0 && (
                        <span className="text-green-600 font-medium">
                          ✓ Ready to add county coverage
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAddDialog(false);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={editingArea ? handleUpdateCountyArea : handleAddCountyArea}
                  disabled={!manualCountyName.trim() || selectedZipCodes.size === 0 || !routinePrice || !rushPrice}
                >
                  {editingArea ? "Update County" : "Add County"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>

      <CardContent>
        {countyServiceAreas.length === 0 ? (
          <div className="text-center py-8">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No counties added yet</h3>
            <p className="text-gray-500 mb-4">
              Add counties to define your service coverage areas with ZIP code level control.
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add First County
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {countyServiceAreas.map((area) => {
              const countyKey = `${area.county}-${area.state}`;
              const activeZipCount = getActiveZipCount(area);
              const totalZipCount = getTotalZipCount(area.county, area.state);

              return (
                <Card key={countyKey} className="border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <h3 className="font-medium">{area.county}, {area.state}</h3>

                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {activeZipCount}/{totalZipCount} ZIP codes
                          </div>
                          <div className="flex items-center">
                            <DollarSign className="h-3 w-3 mr-1" />
                            ${area.routinePrice} routine / ${area.rushPrice} rush
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Badge variant={area.isActive ? "default" : "secondary"}>
                          {area.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditCountyArea(area)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCountyArea(area.county, area.state)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t">
                      <h4 className="text-sm font-medium mb-2">Covered ZIP Codes:</h4>
                      <div className="grid grid-cols-3 gap-2">
                        {area.zipCodes
                          .filter(zip => zip.isActive)
                          .map((zip) => (
                            <div
                              key={zip.zipCode}
                              className="text-xs bg-gray-100 rounded px-2 py-1"
                            >
                              {zip.zipCode} - {zip.city}
                            </div>
                          ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Summary Stats */}
        {countyServiceAreas.length > 0 && (
          <div className="mt-6 pt-4 border-t">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {countyServiceAreas.length}
                </div>
                <div className="text-sm text-gray-600">Counties Covered</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {countyServiceAreas.reduce((sum, area) => sum + getActiveZipCount(area), 0)}
                </div>
                <div className="text-sm text-gray-600">ZIP Codes Covered</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  ${(countyServiceAreas.reduce((sum, area) => sum + area.routinePrice, 0) / countyServiceAreas.length || 0).toFixed(0)}
                </div>
                <div className="text-sm text-gray-600">Avg. Routine Price</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CountyServiceAreaSelector;
