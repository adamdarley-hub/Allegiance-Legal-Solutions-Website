import { useState, useEffect } from "react";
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
import { Plus, MapPin, DollarSign, Trash2, Edit } from "lucide-react";
import { ServiceArea, County, TEXAS_COUNTIES, DEFAULT_ROUTINE_PRICE, DEFAULT_RUSH_PRICE } from "../../shared/types/server";

interface ServiceAreaSelectorProps {
  serviceAreas: ServiceArea[];
  onServiceAreasChange: (serviceAreas: ServiceArea[]) => void;
  defaultRoutinePrice?: number;
  defaultRushPrice?: number;
}

export const ServiceAreaSelector: React.FC<ServiceAreaSelectorProps> = ({
  serviceAreas,
  onServiceAreasChange,
  defaultRoutinePrice = DEFAULT_ROUTINE_PRICE,
  defaultRushPrice = DEFAULT_RUSH_PRICE,
}) => {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedCounty, setSelectedCounty] = useState<County | null>(null);
  const [customCountyName, setCustomCountyName] = useState("");
  const [customState, setCustomState] = useState("TX");
  const [customZipCodes, setCustomZipCodes] = useState("");
  const [routinePrice, setRoutinePrice] = useState(defaultRoutinePrice.toString());
  const [rushPrice, setRushPrice] = useState(defaultRushPrice.toString());
  const [selectedZips, setSelectedZips] = useState<string[]>([]);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);

  const resetForm = () => {
    setSelectedCounty(null);
    setCustomCountyName("");
    setCustomState("TX");
    setCustomZipCodes("");
    setRoutinePrice(defaultRoutinePrice.toString());
    setRushPrice(defaultRushPrice.toString());
    setSelectedZips([]);
    setEditingArea(null);
  };

  const handleCountySelect = (countyName: string) => {
    const county = TEXAS_COUNTIES.find(c => c.name === countyName);
    if (county) {
      setSelectedCounty(county);
      setSelectedZips(county.zipCodes);
      setCustomCountyName("");
    }
  };

  const handleCustomCounty = () => {
    if (customCountyName.trim()) {
      const zipArray = customZipCodes
        .split(/[,\s]+/)
        .map(z => z.trim())
        .filter(z => z.length > 0);
      
      setSelectedCounty({
        name: customCountyName.trim(),
        state: customState,
        zipCodes: zipArray
      });
      setSelectedZips(zipArray);
    }
  };

  const handleZipToggle = (zipCode: string, checked: boolean) => {
    if (checked) {
      setSelectedZips(prev => [...prev, zipCode]);
    } else {
      setSelectedZips(prev => prev.filter(z => z !== zipCode));
    }
  };

  const handleAddServiceArea = () => {
    if (!selectedCounty || selectedZips.length === 0) return;

    const newServiceArea: ServiceArea = {
      countyName: selectedCounty.name,
      state: selectedCounty.state,
      zipCodes: selectedZips,
      routinePrice: parseFloat(routinePrice) || defaultRoutinePrice,
      rushPrice: parseFloat(rushPrice) || defaultRushPrice,
      isActive: true
    };

    if (editingArea) {
      // Update existing area
      const updatedAreas = serviceAreas.map(area => 
        area.countyName === editingArea.countyName && area.state === editingArea.state 
          ? newServiceArea 
          : area
      );
      onServiceAreasChange(updatedAreas);
    } else {
      // Add new area
      const existingIndex = serviceAreas.findIndex(
        area => area.countyName === newServiceArea.countyName && area.state === newServiceArea.state
      );

      if (existingIndex >= 0) {
        // Replace existing
        const updatedAreas = [...serviceAreas];
        updatedAreas[existingIndex] = newServiceArea;
        onServiceAreasChange(updatedAreas);
      } else {
        // Add new
        onServiceAreasChange([...serviceAreas, newServiceArea]);
      }
    }

    setShowAddDialog(false);
    resetForm();
  };

  const handleEditServiceArea = (area: ServiceArea) => {
    setEditingArea(area);
    
    // Find if this is a predefined county
    const county = TEXAS_COUNTIES.find(c => c.name === area.countyName && c.state === area.state);
    
    if (county) {
      setSelectedCounty(county);
      setCustomCountyName("");
    } else {
      setSelectedCounty({
        name: area.countyName,
        state: area.state,
        zipCodes: area.zipCodes
      });
      setCustomCountyName(area.countyName);
      setCustomZipCodes(area.zipCodes.join(", "));
    }
    
    setCustomState(area.state);
    setSelectedZips(area.zipCodes);
    setRoutinePrice(area.routinePrice.toString());
    setRushPrice(area.rushPrice.toString());
    setShowAddDialog(true);
  };

  const handleRemoveServiceArea = (area: ServiceArea) => {
    const updatedAreas = serviceAreas.filter(
      sa => !(sa.countyName === area.countyName && sa.state === area.state)
    );
    onServiceAreasChange(updatedAreas);
  };

  const totalCounties = serviceAreas.length;
  const totalZips = serviceAreas.reduce((sum, area) => sum + area.zipCodes.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Service Areas</h3>
          <p className="text-sm text-muted-foreground">
            Define counties and pricing for process service coverage
          </p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={(open) => {
          setShowAddDialog(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add County
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingArea ? "Edit Service Area" : "Add Service Area"}
              </DialogTitle>
              <DialogDescription>
                Select a county and set pricing for process service coverage.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* County Selection */}
              <div className="space-y-4">
                <Label>Select County</Label>
                <Select onValueChange={handleCountySelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a Texas county..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TEXAS_COUNTIES.map((county) => (
                      <SelectItem key={county.name} value={county.name}>
                        {county.name} ({county.zipCodes.length} ZIP codes)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="text-center py-2">
                  <span className="text-sm text-muted-foreground">OR</span>
                </div>

                {/* Custom County */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customCounty">Custom County Name</Label>
                    <Input
                      id="customCounty"
                      value={customCountyName}
                      onChange={(e) => setCustomCountyName(e.target.value)}
                      placeholder="e.g., Harris County"
                      onBlur={handleCustomCounty}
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

                {customCountyName && (
                  <div className="space-y-2">
                    <Label htmlFor="customZips">ZIP Codes (comma separated)</Label>
                    <Input
                      id="customZips"
                      value={customZipCodes}
                      onChange={(e) => setCustomZipCodes(e.target.value)}
                      placeholder="77001, 77002, 77003..."
                      onBlur={handleCustomCounty}
                    />
                  </div>
                )}
              </div>

              {/* ZIP Code Selection */}
              {selectedCounty && (
                <div className="space-y-4">
                  <Label>ZIP Codes in {selectedCounty.name}</Label>
                  <div className="max-h-40 overflow-y-auto border rounded-lg p-4">
                    <div className="grid grid-cols-4 gap-2">
                      {selectedCounty.zipCodes.map((zipCode) => (
                        <div key={zipCode} className="flex items-center space-x-2">
                          <Checkbox
                            id={zipCode}
                            checked={selectedZips.includes(zipCode)}
                            onCheckedChange={(checked) =>
                              handleZipToggle(zipCode, checked as boolean)
                            }
                          />
                          <Label htmlFor={zipCode} className="text-sm">
                            {zipCode}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {selectedZips.length} of {selectedCounty.zipCodes.length} ZIP codes selected
                  </p>
                </div>
              )}

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="routinePrice">Routine Service Price ($)</Label>
                  <Input
                    id="routinePrice"
                    type="number"
                    step="0.01"
                    value={routinePrice}
                    onChange={(e) => setRoutinePrice(e.target.value)}
                    placeholder="85.00"
                  />
                  <p className="text-xs text-muted-foreground">
                    Standard service within 2 business days
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rushPrice">Rush Service Price ($)</Label>
                  <Input
                    id="rushPrice"
                    type="number"
                    step="0.01"
                    value={rushPrice}
                    onChange={(e) => setRushPrice(e.target.value)}
                    placeholder="120.00"
                  />
                  <p className="text-xs text-muted-foreground">
                    Priority service within 1 business day
                  </p>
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
                onClick={handleAddServiceArea}
                disabled={!selectedCounty || selectedZips.length === 0}
              >
                {editingArea ? "Update" : "Add"} Service Area
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalCounties}</div>
            <p className="text-xs text-muted-foreground">Counties Covered</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalZips}</div>
            <p className="text-xs text-muted-foreground">ZIP Codes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              ${serviceAreas.length > 0 
                ? (serviceAreas.reduce((sum, area) => sum + area.routinePrice, 0) / serviceAreas.length).toFixed(0)
                : "0"}
            </div>
            <p className="text-xs text-muted-foreground">Avg. Routine Price</p>
          </CardContent>
        </Card>
      </div>

      {/* Service Areas List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Coverage Areas
          </CardTitle>
        </CardHeader>
        <CardContent>
          {serviceAreas.length === 0 ? (
            <div className="text-center py-8">
              <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No service areas defined
              </h3>
              <p className="text-gray-500 mb-4">
                Add counties where this process server can provide services.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {serviceAreas.map((area) => (
                <div
                  key={`${area.countyName}-${area.state}`}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium">{area.countyName}</h4>
                      <Badge variant="outline">{area.state}</Badge>
                      <Badge variant="secondary">
                        {area.zipCodes.length} ZIP{area.zipCodes.length !== 1 ? "s" : ""}
                      </Badge>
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
                    <div className="text-xs text-gray-500 mt-1">
                      ZIPs: {area.zipCodes.slice(0, 5).join(", ")}
                      {area.zipCodes.length > 5 && ` +${area.zipCodes.length - 5} more`}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditServiceArea(area)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveServiceArea(area)}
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

export default ServiceAreaSelector;
