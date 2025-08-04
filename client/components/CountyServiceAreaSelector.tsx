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

import { Plus, MapPin, DollarSign, Trash2, Edit, RefreshCw, AlertCircle } from "lucide-react";
import { CountyServiceArea, CountyZipCode } from "../../shared/types/server";
import radarCountyService, { RadarCountyData } from "../services/radarCountyService";
import localCountyService from "../services/localCountyService";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    county?: string;
    zipCodes?: string;
    routinePrice?: string;
    rushPrice?: string;
  }>({});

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
    setFormErrors({});
    setIsSubmitting(false);
  };

  // Helper function to guess state from ZIP code pattern
  const guessStateFromZip = (zipCode: string): string | null => {
    const zip = parseInt(zipCode);
    if (isNaN(zip)) return null;

    // Basic ZIP code to state mapping based on first 2-3 digits
    if (zip >= 1000 && zip <= 2799) return 'MA'; // Massachusetts/New England
    if (zip >= 3000 && zip <= 3899) return 'NH'; // New Hampshire
    if (zip >= 4000 && zip <= 4999) return 'ME'; // Maine
    if (zip >= 5000 && zip <= 5999) return 'VT'; // Vermont
    if (zip >= 6000 && zip <= 6999) return 'CT'; // Connecticut
    if (zip >= 7000 && zip <= 8999) return 'NJ'; // New Jersey
    if (zip >= 10000 && zip <= 14999) return 'NY'; // New York
    if (zip >= 15000 && zip <= 19699) return 'PA'; // Pennsylvania
    if (zip >= 20000 && zip <= 20599) return 'DC'; // Washington DC
    if (zip >= 20600 && zip <= 21999) return 'MD'; // Maryland
    if (zip >= 22000 && zip <= 24699) return 'VA'; // Virginia
    if (zip >= 25000 && zip <= 26999) return 'WV'; // West Virginia
    if (zip >= 27000 && zip <= 28999) return 'NC'; // North Carolina
    if (zip >= 29000 && zip <= 29999) return 'SC'; // South Carolina
    if (zip >= 30000 && zip <= 31999) return 'GA'; // Georgia
    if (zip >= 32000 && zip <= 34999) return 'FL'; // Florida
    if (zip >= 35000 && zip <= 36999) return 'AL'; // Alabama
    if (zip >= 37000 && zip <= 38599) return 'TN'; // Tennessee
    if (zip >= 38600 && zip <= 39999) return 'MS'; // Mississippi
    if (zip >= 40000 && zip <= 42999) return 'KY'; // Kentucky
    if (zip >= 43000 && zip <= 45999) return 'OH'; // Ohio
    if (zip >= 46000 && zip <= 47999) return 'IN'; // Indiana
    if (zip >= 48000 && zip <= 49999) return 'MI'; // Michigan
    if (zip >= 50000 && zip <= 52999) return 'IA'; // Iowa
    if (zip >= 53000 && zip <= 54999) return 'WI'; // Wisconsin
    if (zip >= 55000 && zip <= 56999) return 'MN'; // Minnesota
    if (zip >= 57000 && zip <= 57999) return 'SD'; // South Dakota
    if (zip >= 58000 && zip <= 58999) return 'ND'; // North Dakota
    if (zip >= 59000 && zip <= 59999) return 'MT'; // Montana
    if (zip >= 60000 && zip <= 62999) return 'IL'; // Illinois
    if (zip >= 63000 && zip <= 65999) return 'MO'; // Missouri
    if (zip >= 66000 && zip <= 67999) return 'KS'; // Kansas
    if (zip >= 68000 && zip <= 69999) return 'NE'; // Nebraska
    if (zip >= 70000 && zip <= 71499) return 'LA'; // Louisiana
    if (zip >= 71600 && zip <= 72999) return 'AR'; // Arkansas
    if (zip >= 73000 && zip <= 74999) return 'OK'; // Oklahoma
    if (zip >= 75000 && zip <= 79999) return 'TX'; // Texas
    if (zip >= 80000 && zip <= 81999) return 'CO'; // Colorado
    if (zip >= 82000 && zip <= 83199) return 'WY'; // Wyoming
    if (zip >= 83200 && zip <= 83999) return 'ID'; // Idaho
    if (zip >= 84000 && zip <= 84999) return 'UT'; // Utah
    if (zip >= 85000 && zip <= 86999) return 'AZ'; // Arizona
    if (zip >= 87000 && zip <= 88499) return 'NM'; // New Mexico
    if (zip >= 88500 && zip <= 88999) return 'TX'; // Texas (El Paso area)
    if (zip >= 89000 && zip <= 89999) return 'NV'; // Nevada
    if (zip >= 90000 && zip <= 96199) return 'CA'; // California
    if (zip >= 96700 && zip <= 96999) return 'HI'; // Hawaii
    if (zip >= 97000 && zip <= 97999) return 'OR'; // Oregon
    if (zip >= 98000 && zip <= 99999) return 'WA'; // Washington

    return null;
  };

  // Fast ZIP-to-county discovery
  const handleDiscoverFromZip = async () => {
    if (!zipCodeInput.trim() || zipCodeInput.length !== 5) {
      alert('Please enter a valid 5-digit ZIP code');
      return;
    }

    setIsDiscovering(true);
    try {
      console.log(`🔍 Looking up county for ZIP code ${zipCodeInput} in local database...`);

      // Use local database for instant ZIP to county lookup
      console.log(`🔍 Looking up ZIP ${zipCodeInput} in local database...`);
      const localResult = localCountyService.getCountyForZipCode(zipCodeInput);

      if (localResult) {
        console.log(`✅ Found in local database: ${localResult.county}, ${localResult.stateCode}`);

        // Immediately discover all ZIP codes in this county using the found county info
        console.log(`🔍 Now searching for other ZIP codes in ${localResult.county}, ${localResult.stateCode}...`);

        // Now find other ZIP codes in this county using local database
        const zipCodes = await radarCountyService.discoverZipCodesFromSampleZip(zipCodeInput, localResult.county, localResult.stateCode);

        console.log(`📊 Discovery result: ${zipCodes.length} ZIP codes found`);
        if (zipCodes.length > 0) {
          console.log(`📋 ZIP codes:`, zipCodes.map(z => z.zipCode).join(', '));
        }

        if (zipCodes.length === 0) {
          console.log(`⚠️ No ZIP codes found in database for ${localResult.county}, ${localResult.stateCode}`);

          // Create a single ZIP entry with the input ZIP code
          const singleZip = [{
            zipCode: zipCodeInput,
            city: localResult?.city || 'Unknown',
            county: localResult.county,
            state: localResult.state,
            stateCode: localResult.stateCode,
            country: 'US',
            countryCode: 'US'
          }];

          setDiscoveredZipCodes(singleZip);
          setSelectedZipCodes(new Set([zipCodeInput]));

          console.log(`✅ Added single ZIP code ${zipCodeInput} for ${localResult.county}, ${localResult.stateCode}`);

          // Update the manual form fields so the Add County button works
          setManualCountyName(localResult.county);
          setManualStateCode(localResult.stateCode);

          setIsDiscovering(false);
          return;
        }

        setDiscoveredZipCodes(zipCodes);
        // Auto-select all discovered ZIP codes - user can uncheck unwanted ones
        const allZips = zipCodes.map(data => data.zipCode);
        setSelectedZipCodes(new Set(allZips));

        console.log(`✅ Successfully found ${zipCodes.length} ZIP codes in ${localResult.county}, ${localResult.stateCode}`);

        // Update the manual form fields so the Add County button works
        setManualCountyName(localResult.county);
        setManualStateCode(localResult.stateCode);

        setIsDiscovering(false);
        return;
      } else {
        // ZIP code not in our local database
        console.log(`⚠️ ZIP ${zipCodeInput} not found in local database`);

        // For now, we'll create a basic entry and let the user manually enter county info
        alert(`ZIP code ${zipCodeInput} is not in our database. Please enter the county name manually.`);

        // Don't set any county/state, let user fill it manually
        // Or we could try a simple pattern-based guess for some ZIP codes
        const stateGuess = guessStateFromZip(zipCodeInput);
        if (stateGuess) {
          setManualStateCode(stateGuess);
          console.log(`💡 Guessed state: ${stateGuess} based on ZIP pattern`);
        }

        // Set the ZIP input as a single ZIP that user can still add
        const singleZip = [{
          zipCode: zipCodeInput,
          city: 'Unknown',
          county: 'Unknown County',
          state: stateGuess || 'Unknown',
          stateCode: stateGuess || 'XX',
          country: 'US',
          countryCode: 'US'
        }];

        setDiscoveredZipCodes(singleZip);
        setSelectedZipCodes(new Set([zipCodeInput]));
        setIsDiscovering(false);
        return;
      }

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

  const handleAddCountyArea = async () => {
    setIsSubmitting(true);
    const errors: typeof formErrors = {};

    // Validate county name
    if (!manualCountyName.trim()) {
      errors.county = 'County name is required';
    }

    // Validate ZIP codes selection
    if (selectedZipCodes.size === 0) {
      errors.zipCodes = 'Please select at least one ZIP code';
    }

    // Validate prices
    const routinePriceNum = Number(routinePrice);
    const rushPriceNum = Number(rushPrice);

    if (isNaN(routinePriceNum) || routinePriceNum <= 0) {
      errors.routinePrice = 'Please enter a valid routine price greater than 0';
    }

    if (isNaN(rushPriceNum) || rushPriceNum <= 0) {
      errors.rushPrice = 'Please enter a valid rush price greater than 0';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setIsSubmitting(false);
      return;
    }

    // Clear any previous errors
    setFormErrors({});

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

    try {
      onCountyServiceAreasChange(updatedAreas);
      setShowAddDialog(false);
      resetForm();
      console.log(`✅ Successfully ${existingAreaIndex >= 0 ? 'updated' : 'added'} county area: ${manualCountyName.trim()}, ${manualStateCode}`);
    } catch (error) {
      console.error('Failed to save county area:', error);
      setFormErrors({ county: 'Failed to save county area. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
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
              Add entire counties to your service area - we'll automatically find all ZIP codes for you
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
                      placeholder="e.g., 78642 for Williamson County, TX"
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

                {/* Discovery progress */}
                {isDiscovering && (
                  <div className="space-y-4 text-center">
                    <div className="flex justify-center">
                      <div className="flex items-center space-x-2 text-blue-600">
                        <RefreshCw className="h-5 w-5 animate-spin" />
                        <span className="font-medium">Finding ZIP codes...</span>
                      </div>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800 mb-2">
                        <strong>Official ZIP Code Discovery</strong>
                      </p>
                      <p className="text-xs text-blue-700">
                        • Looking up county for ZIP code {zipCodeInput}<br/>
                        • Finding all ZIP codes using local database<br/>
                        • This should complete instantly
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
                      onChange={(e) => {
                        setRoutinePrice(e.target.value);
                        if (formErrors.routinePrice) {
                          setFormErrors(prev => ({ ...prev, routinePrice: undefined }));
                        }
                      }}
                      placeholder="Enter routine price"
                      className={formErrors.routinePrice ? "border-red-500" : ""}
                    />
                    {formErrors.routinePrice && (
                      <div className="flex items-center text-sm text-red-600 mt-1">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {formErrors.routinePrice}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="county-rush-price">Rush Service ($)</Label>
                    <Input
                      id="county-rush-price"
                      type="number"
                      step="0.01"
                      value={rushPrice}
                      onChange={(e) => {
                        setRushPrice(e.target.value);
                        if (formErrors.rushPrice) {
                          setFormErrors(prev => ({ ...prev, rushPrice: undefined }));
                        }
                      }}
                      placeholder="Enter rush price"
                      className={formErrors.rushPrice ? "border-red-500" : ""}
                    />
                    {formErrors.rushPrice && (
                      <div className="flex items-center text-sm text-red-600 mt-1">
                        <AlertCircle className="h-4 w-4 mr-1" />
                        {formErrors.rushPrice}
                      </div>
                    )}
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

                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">
                          {selectedZipCodes.size} of {discoveredZipCodes.filter(zip => zip.zipCode !== '00000').length} ZIP codes selected
                        </span>
                        {selectedZipCodes.size > 0 && !formErrors.zipCodes && (
                          <span className="text-green-600 font-medium">
                            ✓ Ready to add county coverage
                          </span>
                        )}
                      </div>
                      {formErrors.zipCodes && (
                        <div className="flex items-center text-sm text-red-600">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          {formErrors.zipCodes}
                        </div>
                      )}
                      {formErrors.county && (
                        <div className="flex items-center text-sm text-red-600">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          {formErrors.county}
                        </div>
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
                  disabled={isSubmitting || !manualCountyName.trim() || selectedZipCodes.size === 0 || !routinePrice || !rushPrice}
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      {editingArea ? "Updating..." : "Adding..."}
                    </>
                  ) : (
                    editingArea ? "Update County" : "Add County"
                  )}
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
