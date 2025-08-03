import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Plus,
  Eye,
  Edit,
  MoreHorizontal,
  RefreshCw,
  Search,
  AlertCircle,
  Scale,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { toast } from "sonner";
import AddressAutocomplete, { AddressData } from "../../components/AddressAutocomplete";

const WorkspaceCourts = () => {
  const location = useLocation();
  const [courts, setCourts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Court form state
  const [courtForm, setCourtForm] = useState({
    courtName: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    county: "",
  });

  // Address data from autocomplete
  const [addressData, setAddressData] = useState<AddressData>({
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    stateAbbr: "",
    zipCode: "",
    county: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Handle address change from autocomplete
  const handleAddressChange = (newAddressData: AddressData) => {
    setAddressData(newAddressData);
    // Update legacy court form fields for compatibility
    setCourtForm(prev => ({
      ...prev,
      address: newAddressData.addressLine1 + (newAddressData.addressLine2 ? ' ' + newAddressData.addressLine2 : ''),
      city: newAddressData.city,
      state: newAddressData.stateAbbr,
      zipCode: newAddressData.zipCode,
      county: newAddressData.county
    }));
  };

  // Load courts
  const loadCourts = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/courts');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setCourts(data.courts || []);
      } else {
        throw new Error(data.error || 'Failed to load courts');
      }
    } catch (error) {
      console.error('Failed to load courts:', error);
      toast.error('Failed to load courts');
      setCourts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourts();
  }, []);

  // Form validation
  const validateCourtForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields - only court name is required
    if (!courtForm.courtName.trim())
      newErrors.courtName = "Court name is required";

    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle court creation
  const handleCreateCourt = async () => {
    if (!validateCourtForm()) {
      toast.error("Please correct the errors in the form");
      return;
    }

    setIsCreating(true);

    try {
      const fullAddress = addressData.addressLine1
        ? `${addressData.addressLine1}${addressData.addressLine2 ? ' ' + addressData.addressLine2 : ''}`
        : courtForm.address.trim();

      const cityStateZip = addressData.city || addressData.stateAbbr || addressData.zipCode
        ? `${addressData.city}, ${addressData.stateAbbr} ${addressData.zipCode}`.replace(/^,\s*/, '').replace(/,\s*,/g, ',').trim()
        : (courtForm.city || courtForm.state || courtForm.zipCode
          ? `${courtForm.city}, ${courtForm.state} ${courtForm.zipCode}`.replace(/^,\s*/, '').replace(/,\s*,/g, ',').trim()
          : '');

      const newCourt = {
        courtName: courtForm.courtName.trim(),
        address: fullAddress,
        cityStateZip: cityStateZip,
        county: addressData.county || courtForm.county.trim(),
        // Store the full address data for future use
        fullAddressData: addressData
      };

      console.log('Creating court with data:', JSON.stringify(newCourt, null, 2));

      const response = await fetch("/api/courts/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCourt)
      });

      if (!response.ok) {
        let errorMessage = "Failed to create court";
        try {
          const errorData = await response.json();
          console.error('Court creation error response:', JSON.stringify(errorData, null, 2));
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to create court");
      }

      toast.success("Court created successfully!");

      // Reset form and close dialog
      setCourtForm({
        courtName: "",
        address: "",
        city: "",
        state: "",
        zipCode: "",
        county: "",
      });
      setAddressData({
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        stateAbbr: "",
        zipCode: "",
        county: "",
      });
      setFormErrors({});
      setShowAddDialog(false);

      // Reload courts
      await loadCourts();
    } catch (error) {
      console.error("Court creation failed:", error);
      toast.error(`Court creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCreating(false);
    }
  };

  // Filter courts based on search term
  const filteredCourts = courts.filter((court) =>
    court.courtName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    court.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    court.county?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end items-center">
        <div className="flex gap-2">
          <Button onClick={loadCourts} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Court
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Court</DialogTitle>
                <DialogDescription>
                  Add a new court to your database.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="courtName">Court Name *</Label>
                  <Input
                    id="courtName"
                    value={courtForm.courtName}
                    onChange={(e) =>
                      setCourtForm({ ...courtForm, courtName: e.target.value })
                    }
                    className={formErrors.courtName ? "border-red-500" : ""}
                    placeholder="District Court of Travis County"
                  />
                  {formErrors.courtName && (
                    <p className="text-sm text-red-500">{formErrors.courtName}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={courtForm.address}
                    onChange={(e) =>
                      setCourtForm({ ...courtForm, address: e.target.value })
                    }
                    placeholder="1000 Guadalupe St"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={courtForm.city}
                      onChange={(e) =>
                        setCourtForm({ ...courtForm, city: e.target.value })
                      }
                      placeholder="Austin"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={courtForm.state}
                      onChange={(e) =>
                        setCourtForm({ ...courtForm, state: e.target.value })
                      }
                      placeholder="TX"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="zipCode">ZIP Code</Label>
                    <Input
                      id="zipCode"
                      value={courtForm.zipCode}
                      onChange={(e) =>
                        setCourtForm({ ...courtForm, zipCode: e.target.value })
                      }
                      placeholder="78701"
                    />
                  </div>
                  <div>
                    <Label htmlFor="county">County</Label>
                    <Input
                      id="county"
                      value={courtForm.county}
                      onChange={(e) =>
                        setCourtForm({ ...courtForm, county: e.target.value })
                      }
                      placeholder="Travis"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateCourt} disabled={isCreating}>
                  {isCreating ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Court
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search courts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Courts</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courts.length}</div>
            <p className="text-xs text-muted-foreground">
              Courts in your database
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">With Addresses</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {courts.filter(c => c.address && c.address.trim()).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Courts with full address info
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Counties</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(courts.filter(c => c.county).map(c => c.county)).size}
            </div>
            <p className="text-xs text-muted-foreground">
              Unique counties represented
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Courts List */}
      <Card>
        <CardHeader>
          <CardTitle>Courts Directory</CardTitle>
          <CardDescription>
            {loading
              ? "Loading courts..."
              : filteredCourts.length === 0 && courts.length === 0
              ? "No courts found. Add your first court to get started."
              : filteredCourts.length === 0
              ? "No courts match your search criteria."
              : `Showing ${filteredCourts.length} of ${courts.length} courts`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading courts...</span>
            </div>
          ) : filteredCourts.length === 0 ? (
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {courts.length === 0 ? "No courts yet" : "No courts found"}
              </h3>
              <p className="text-gray-500 mb-4">
                {courts.length === 0
                  ? "Add your first court to start managing judicial institutions."
                  : "Try adjusting your search criteria to find the court you're looking for."}
              </p>
              {courts.length === 0 && (
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Court
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredCourts.map((court) => (
                <div
                  key={court.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Building2 className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-medium">{court.courtName}</h3>
                      <div className="text-sm text-gray-500 space-y-1">
                        {court.address && (
                          <div className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {court.address}
                          </div>
                        )}
                        {court.cityStateZip && (
                          <div className="text-xs text-gray-500">
                            {court.cityStateZip}
                          </div>
                        )}
                        {court.county && (
                          <div className="text-xs text-gray-500">
                            County: {court.county}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Court
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Scale className="h-4 w-4 mr-2" />
                          View Cases
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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

export default WorkspaceCourts;
