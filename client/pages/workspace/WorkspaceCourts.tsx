import React, { useState, useEffect } from "react";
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
import { Textarea } from "../../components/ui/textarea";
import { Switch } from "../../components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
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
  Scale,
  Gavel,
  FileText,
  Users,
  Calendar,
  Activity,
  Clock,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";
import ServerAddressAutocomplete, { AddressData } from "../../components/ServerAddressAutocomplete";
import ViewToggle, { ViewMode } from "../../components/ViewToggle";
import CourtDetailsDialog from "../../components/CourtDetailsDialog";

interface Court {
  id: string;
  courtName: string;
  courtType?: string;
  division?: string;
  department?: string;
  judgeName?: string;
  clerkName?: string;
  address: string;
  cityStateZip: string;
  county: string;
  phone?: string;
  fax?: string;
  email?: string;
  website?: string;
  filingFee?: number;
  serviceFee?: number;
  hours?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

const WorkspaceCourts = () => {
  const location = useLocation();
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [selectedCourt, setSelectedCourt] = useState<Court | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);

  // Court form state
  const [courtForm, setCourtForm] = useState({
    courtName: "",
    courtType: "",
    division: "",
    department: "",
    judgeName: "",
    clerkName: "",
    county: "",
    phone: "",
    fax: "",
    email: "",
    website: "",
    filingFee: "",
    serviceFee: "",
    hours: "",
    notes: "",
    isActive: true,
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
    setCourtForm(prev => ({
      ...prev,
      county: newAddressData.county || prev.county
    }));
  };

  // Load courts
  const loadCourts = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/courts?workspaceId=${workspaceId}`);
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
    } finally {
      setLoading(false);
    }
  };

  // Create court
  const handleCreateCourt = async () => {
    setFormErrors({});
    
    // Validation
    const errors: Record<string, string> = {};
    if (!courtForm.courtName.trim()) errors.courtName = 'Court name is required';
    if (!addressData.addressLine1.trim()) errors.address = 'Address is required';
    if (!addressData.city.trim()) errors.city = 'City is required';
    if (!addressData.stateAbbr.trim()) errors.state = 'State is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsCreating(true);
    try {
      const newCourt = {
        courtName: courtForm.courtName,
        courtType: courtForm.courtType,
        division: courtForm.division,
        department: courtForm.department,
        judgeName: courtForm.judgeName,
        clerkName: courtForm.clerkName,
        address: `${addressData.addressLine1}${addressData.addressLine2 ? ' ' + addressData.addressLine2 : ''}`,
        cityStateZip: `${addressData.city}, ${addressData.stateAbbr} ${addressData.zipCode}`,
        county: courtForm.county || addressData.county,
        phone: courtForm.phone,
        fax: courtForm.fax,
        email: courtForm.email,
        website: courtForm.website,
        filingFee: courtForm.filingFee ? parseFloat(courtForm.filingFee) : undefined,
        serviceFee: courtForm.serviceFee ? parseFloat(courtForm.serviceFee) : undefined,
        hours: courtForm.hours,
        notes: courtForm.notes,
        isActive: courtForm.isActive,
      };

      const response = await fetch('/api/courts/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCourt),
      });

      if (!response.ok) {
        throw new Error('Failed to create court');
      }

      const data = await response.json();
      if (data.success) {
        setCourts(prev => [data.court, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success('Court created successfully');
      } else {
        throw new Error(data.error || 'Failed to create court');
      }
    } catch (error) {
      console.error('Failed to create court:', error);
      toast.error('Failed to create court');
    } finally {
      setIsCreating(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setCourtForm({
      courtName: "",
      courtType: "",
      division: "",
      department: "",
      judgeName: "",
      clerkName: "",
      county: "",
      phone: "",
      fax: "",
      email: "",
      website: "",
      filingFee: "",
      serviceFee: "",
      hours: "",
      notes: "",
      isActive: true,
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
  };

  // Filter courts based on search
  const filteredCourts = courts.filter(court =>
    court.courtName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    court.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    court.county?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    court.cityStateZip?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate metrics
  const totalCourts = courts.length;
  const courtsWithAddresses = courts.filter(c => c.address && c.address.trim() !== '').length;
  const uniqueCounties = new Set(courts.map(c => c.county).filter(Boolean)).size;

  // Handle court click
  const handleCourtClick = (court: Court) => {
    setSelectedCourt(court);
    setShowDetailsDialog(true);
  };

  // Handle court update
  const handleCourtUpdate = (updatedCourt: Court) => {
    setCourts(prev => prev.map(c => c.id === updatedCourt.id ? updatedCourt : c));
  };

  // Get court location summary
  const getLocationSummary = (court: Court) => {
    return court.cityStateZip || `${court.address}`.substring(0, 50) + '...';
  };

  useEffect(() => {
    loadCourts();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading courts...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Courts</h1>
          <p className="text-slate-600">Manage court information and jurisdictions</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Court
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Courts</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCourts}</div>
            <p className="text-xs text-muted-foreground">
              In the system
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">With Addresses</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courtsWithAddresses}</div>
            <p className="text-xs text-muted-foreground">
              Complete information
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Counties</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueCounties}</div>
            <p className="text-xs text-muted-foreground">
              Unique jurisdictions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search and View Toggle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search courts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />
      </div>

      {/* Content based on view mode */}
      {viewMode === 'table' ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Court Name</TableHead>
                <TableHead>Type & Division</TableHead>
                <TableHead>Contact Info</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Fees</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCourts.map((court) => (
                <TableRow 
                  key={court.id} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleCourtClick(court)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 bg-purple-100 rounded-full">
                        <Gavel className="h-4 w-4 text-purple-600" />
                      </div>
                      <div>
                        <div className="font-medium">{court.courtName}</div>
                        <div className="text-sm text-muted-foreground">{court.county || 'Court'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {court.courtType && <div className="text-sm font-medium">{court.courtType}</div>}
                      {court.division && <div className="text-xs text-muted-foreground">Division: {court.division}</div>}
                      {court.department && <div className="text-xs text-muted-foreground">Dept: {court.department}</div>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {court.phone && (
                        <div className="flex items-center gap-1 text-sm">
                          <Phone className="h-3 w-3" />
                          {court.phone}
                        </div>
                      )}
                      {court.email && (
                        <div className="flex items-center gap-1 text-sm">
                          <Mail className="h-3 w-3" />
                          {court.email}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1 text-sm">
                        <MapPin className="h-3 w-3" />
                        {court.address}
                      </div>
                      <div className="text-xs text-muted-foreground">{court.cityStateZip}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {court.filingFee && <div className="text-sm">Filing: ${court.filingFee}</div>}
                      {court.serviceFee && <div className="text-sm">Service: ${court.serviceFee}</div>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={court.isActive === false ? "destructive" : "default"}>
                      {court.isActive === false ? "Inactive" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          handleCourtClick(court);
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCourt(court);
                          setShowDetailsDialog(true);
                        }}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCourts.map((court) => (
            <Card 
              key={court.id} 
              className="cursor-pointer hover:shadow-lg transition-all duration-200 border-2 hover:border-purple-200 bg-white"
              onClick={() => handleCourtClick(court)}
            >
              <CardHeader className="pb-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-b">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-12 h-12 bg-purple-600 rounded-full border-2 border-white shadow-sm">
                      <Gavel className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-bold text-gray-900 leading-tight">
                        {court.courtName}
                      </CardTitle>
                      <CardDescription className="text-gray-600 font-medium">
                        Court of Law
                      </CardDescription>
                    </div>
                  </div>
                  {court.county && (
                    <Badge variant="outline" className="font-medium px-3 py-1">
                      {court.county}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              
              <CardContent className="pt-4 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full mt-1">
                    <MapPin className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 leading-relaxed">
                      {court.address}
                    </p>
                    <p className="text-xs text-gray-500">{court.cityStateZip}</p>
                  </div>
                </div>

                {(court.phone || court.email) && (
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-green-100 rounded-full mt-1">
                      <Phone className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex-1 space-y-1">
                      {court.phone && (
                        <p className="text-sm font-medium text-gray-900">{court.phone}</p>
                      )}
                      {court.email && (
                        <p className="text-xs text-gray-500">{court.email}</p>
                      )}
                    </div>
                  </div>
                )}

                {(court.courtType || court.division || court.department) && (
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-purple-100 rounded-full mt-1">
                      <Scale className="h-4 w-4 text-purple-600" />
                    </div>
                    <div className="flex-1 space-y-1">
                      {court.courtType && (
                        <p className="text-sm font-medium text-gray-900">{court.courtType}</p>
                      )}
                      {court.division && (
                        <p className="text-xs text-gray-500">Division: {court.division}</p>
                      )}
                      {court.department && (
                        <p className="text-xs text-gray-500">Department: {court.department}</p>
                      )}
                    </div>
                  </div>
                )}

                {(court.judgeName || court.clerkName) && (
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full mt-1">
                      <Users className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="flex-1 space-y-1">
                      {court.judgeName && (
                        <p className="text-sm font-medium text-gray-900">{court.judgeName}</p>
                      )}
                      {court.clerkName && (
                        <p className="text-xs text-gray-500">Clerk: {court.clerkName}</p>
                      )}
                    </div>
                  </div>
                )}

                {(court.filingFee || court.serviceFee) && (
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full mt-1">
                      <FileText className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="flex-1 space-y-1">
                      {court.filingFee && (
                        <p className="text-sm font-medium text-gray-900">Filing Fee: ${court.filingFee}</p>
                      )}
                      {court.serviceFee && (
                        <p className="text-xs text-gray-500">Service Fee: ${court.serviceFee}</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      Added {new Date(court.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${court.isActive === false ? 'bg-red-500' : 'bg-green-500'}`}></div>
                    <span className={`text-xs font-medium ${court.isActive === false ? 'text-red-600' : 'text-green-600'}`}>
                      {court.isActive === false ? 'Inactive' : 'Active'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredCourts.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No courts found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding your first court.'}
            </p>
            {!searchTerm && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Court
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Court Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Court</DialogTitle>
            <DialogDescription>
              Add a comprehensive court record with complete information and contact details.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="contact">Contact</TabsTrigger>
              <TabsTrigger value="fees">Fees & Hours</TabsTrigger>
              <TabsTrigger value="notes">Notes</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="courtName">Court Name *</Label>
                  <Input
                    id="courtName"
                    value={courtForm.courtName}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, courtName: e.target.value }))}
                    className={formErrors.courtName ? "border-red-500" : ""}
                    placeholder="e.g., Superior Court of California"
                  />
                  {formErrors.courtName && (
                    <p className="text-sm text-red-600">{formErrors.courtName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="courtType">Court Type</Label>
                  <Select value={courtForm.courtType} onValueChange={(value) => setCourtForm(prev => ({ ...prev, courtType: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select court type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="superior">Superior Court</SelectItem>
                      <SelectItem value="district">District Court</SelectItem>
                      <SelectItem value="municipal">Municipal Court</SelectItem>
                      <SelectItem value="federal">Federal Court</SelectItem>
                      <SelectItem value="appellate">Appellate Court</SelectItem>
                      <SelectItem value="bankruptcy">Bankruptcy Court</SelectItem>
                      <SelectItem value="family">Family Court</SelectItem>
                      <SelectItem value="juvenile">Juvenile Court</SelectItem>
                      <SelectItem value="traffic">Traffic Court</SelectItem>
                      <SelectItem value="small-claims">Small Claims Court</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="division">Division</Label>
                  <Input
                    id="division"
                    value={courtForm.division}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, division: e.target.value }))}
                    placeholder="e.g., Civil Division, Criminal Division"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={courtForm.department}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, department: e.target.value }))}
                    placeholder="e.g., Department 1, Room 101"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="judgeName">Judge Name</Label>
                  <Input
                    id="judgeName"
                    value={courtForm.judgeName}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, judgeName: e.target.value }))}
                    placeholder="e.g., Hon. John Smith"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="clerkName">Clerk Name</Label>
                  <Input
                    id="clerkName"
                    value={courtForm.clerkName}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, clerkName: e.target.value }))}
                    placeholder="e.g., Jane Doe, Court Clerk"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="county">County</Label>
                  <Input
                    id="county"
                    value={courtForm.county}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, county: e.target.value }))}
                    placeholder="e.g., Los Angeles County"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isActive"
                    checked={courtForm.isActive}
                    onCheckedChange={(checked) => setCourtForm(prev => ({ ...prev, isActive: checked }))}
                  />
                  <Label htmlFor="isActive">Court is active</Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Court Address *</Label>
                <ServerAddressAutocomplete
                  onAddressChange={handleAddressChange}
                  initialAddress={addressData}
                  placeholder="Enter court address"
                />
                {formErrors.address && (
                  <p className="text-sm text-red-600">{formErrors.address}</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="contact" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={courtForm.phone}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fax">Fax Number</Label>
                  <Input
                    id="fax"
                    type="tel"
                    value={courtForm.fax}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, fax: e.target.value }))}
                    placeholder="(555) 123-4568"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={courtForm.email}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="clerk@court.gov"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    type="url"
                    value={courtForm.website}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, website: e.target.value }))}
                    placeholder="https://www.court.gov"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="fees" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="filingFee">Filing Fee ($)</Label>
                  <Input
                    id="filingFee"
                    type="number"
                    step="0.01"
                    value={courtForm.filingFee}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, filingFee: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="serviceFee">Service Fee ($)</Label>
                  <Input
                    id="serviceFee"
                    type="number"
                    step="0.01"
                    value={courtForm.serviceFee}
                    onChange={(e) => setCourtForm(prev => ({ ...prev, serviceFee: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours">Court Hours</Label>
                <Textarea
                  id="hours"
                  value={courtForm.hours}
                  onChange={(e) => setCourtForm(prev => ({ ...prev, hours: e.target.value }))}
                  placeholder="Monday - Friday: 8:00 AM - 5:00 PM&#10;Saturday: 9:00 AM - 1:00 PM&#10;Sunday: Closed"
                  rows={4}
                />
              </div>
            </TabsContent>

            <TabsContent value="notes" className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={courtForm.notes}
                  onChange={(e) => setCourtForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Special instructions, parking information, security requirements, etc."
                  rows={6}
                />
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddDialog(false);
                resetForm();
              }}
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
                  Add Court
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Court Details Dialog */}
      <CourtDetailsDialog
        court={selectedCourt}
        open={showDetailsDialog}
        onOpenChange={setShowDetailsDialog}
        onUpdate={handleCourtUpdate}
      />
    </div>
  );
};

export default WorkspaceCourts;
