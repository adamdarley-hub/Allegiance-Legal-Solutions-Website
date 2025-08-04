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
import { Textarea } from "../../components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Switch } from "../../components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  Scale,
  User,
  Calendar,
  MapPin,
  Plus,
  Eye,
  Edit,
  MoreHorizontal,
  RefreshCw,
  Search,
  AlertCircle,
  Building2,
  FileText,
  Clock,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { toast } from "sonner";

const WorkspaceCases = () => {
  const location = useLocation();
  const [cases, setCases] = useState<any[]>([]);
  const [courts, setCourts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Case form state
  const [caseForm, setCaseForm] = useState({
    caseNumber: "",
    caseName: "",
    courtId: "",
    plaintiff: "",
    defendant: "",
    plaintiffAttorney: "",
    defendantAttorney: "",
    caseType: "",
    caseCategory: "",
    filingDate: "",
    trialDate: "",
    nextHearingDate: "",
    estimatedValue: "",
    description: "",
    notes: "",
    priority: "normal",
    status: "active",
    isConfidential: false,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Load cases and courts
  const loadCases = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/cases');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setCases(data.cases || []);
      } else {
        throw new Error(data.error || 'Failed to load cases');
      }
    } catch (error) {
      console.error('Failed to load cases:', error);
      toast.error('Failed to load cases');
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCourts = async () => {
    try {
      const response = await fetch('/api/courts');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCourts(data.courts || []);
        }
      }
    } catch (error) {
      console.error('Failed to load courts:', error);
    }
  };

  useEffect(() => {
    loadCases();
    loadCourts();
  }, []);

  // Form validation
  const validateCaseForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields
    if (!caseForm.caseNumber.trim())
      newErrors.caseNumber = "Case number is required";
    if (!caseForm.caseName.trim())
      newErrors.caseName = "Case name is required";
    if (!caseForm.plaintiff.trim())
      newErrors.plaintiff = "Plaintiff is required";
    if (!caseForm.defendant.trim())
      newErrors.defendant = "Defendant is required";
    if (!caseForm.courtId.trim())
      newErrors.courtId = "Court selection is required";

    setFormErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle case creation
  const handleCreateCase = async () => {
    if (!validateCaseForm()) {
      toast.error("Please correct the errors in the form");
      return;
    }

    setIsCreating(true);

    try {
      const newCase = {
        id: `case_${Date.now()}`,
        caseNumber: caseForm.caseNumber.trim(),
        caseName: caseForm.caseName.trim(),
        courtId: caseForm.courtId,
        plaintiff: caseForm.plaintiff.trim(),
        defendant: caseForm.defendant.trim(),
        plaintiffAttorney: caseForm.plaintiffAttorney.trim(),
        defendantAttorney: caseForm.defendantAttorney.trim(),
        caseType: caseForm.caseType,
        caseCategory: caseForm.caseCategory,
        filingDate: caseForm.filingDate,
        trialDate: caseForm.trialDate,
        nextHearingDate: caseForm.nextHearingDate,
        estimatedValue: caseForm.estimatedValue ? parseFloat(caseForm.estimatedValue) : undefined,
        description: caseForm.description.trim(),
        notes: caseForm.notes.trim(),
        priority: caseForm.priority,
        status: caseForm.status,
        isConfidential: caseForm.isConfidential,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log('Creating case with data:', JSON.stringify(newCase, null, 2));

      const response = await fetch("/api/cases/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCase)
      });

      if (!response.ok) {
        let errorMessage = "Failed to create case";
        try {
          const errorData = await response.json();
          console.error('Case creation error response:', JSON.stringify(errorData, null, 2));
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          console.error('Failed to parse error response:', parseError);
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to create case");
      }

      toast.success("Court case created successfully!");

      // Reset form and close dialog
      setCaseForm({
        caseNumber: "",
        caseName: "",
        courtId: "",
        plaintiff: "",
        defendant: "",
        plaintiffAttorney: "",
        defendantAttorney: "",
        caseType: "",
        caseCategory: "",
        filingDate: "",
        trialDate: "",
        nextHearingDate: "",
        estimatedValue: "",
        description: "",
        notes: "",
        priority: "normal",
        status: "active",
        isConfidential: false,
      });
      setFormErrors({});
      setShowAddDialog(false);

      // Reload cases
      await loadCases();
    } catch (error) {
      console.error("Case creation failed:", error);
      toast.error(`Case creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsCreating(false);
    }
  };

  // Filter cases based on search term
  const filteredCases = cases.filter((caseItem) =>
    caseItem.caseNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.caseName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.plaintiff?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.defendant?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.plaintiffAttorney?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.defendantAttorney?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    caseItem.caseType?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end items-center">
        <div className="flex gap-2">
          <Button onClick={loadCases} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Case
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Court Case</DialogTitle>
                <DialogDescription>
                  Create a comprehensive court case record with parties, dates, and case details.
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="parties">Parties</TabsTrigger>
                  <TabsTrigger value="dates">Dates & Timeline</TabsTrigger>
                  <TabsTrigger value="details">Case Details</TabsTrigger>
                  <TabsTrigger value="notes">Notes & Priority</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4 mt-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="caseNumber">Case Number *</Label>
                      <Input
                        id="caseNumber"
                        value={caseForm.caseNumber}
                        onChange={(e) =>
                          setCaseForm({ ...caseForm, caseNumber: e.target.value })
                        }
                        className={formErrors.caseNumber ? "border-red-500" : ""}
                        placeholder="2024-CV-001234"
                      />
                      {formErrors.caseNumber && (
                        <p className="text-sm text-red-500">{formErrors.caseNumber}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="court">Court *</Label>
                      <Select
                        value={caseForm.courtId}
                        onValueChange={(value) => setCaseForm({ ...caseForm, courtId: value })}
                      >
                        <SelectTrigger className={formErrors.courtId ? "border-red-500" : ""}>
                          <SelectValue placeholder="Select court" />
                        </SelectTrigger>
                        <SelectContent>
                          {courts.map(court => (
                            <SelectItem key={court.id} value={court.id}>
                              {court.courtName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {formErrors.courtId && (
                        <p className="text-sm text-red-500">{formErrors.courtId}</p>
                      )}
                    </div>

                    <div className="col-span-2 space-y-2">
                      <Label htmlFor="caseName">Case Name *</Label>
                      <Input
                        id="caseName"
                        value={caseForm.caseName}
                        onChange={(e) =>
                          setCaseForm({ ...caseForm, caseName: e.target.value })
                        }
                        className={formErrors.caseName ? "border-red-500" : ""}
                        placeholder="Smith v. Jones"
                      />
                      {formErrors.caseName && (
                        <p className="text-sm text-red-500">{formErrors.caseName}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="caseType">Case Type</Label>
                      <Select
                        value={caseForm.caseType}
                        onValueChange={(value) => setCaseForm({ ...caseForm, caseType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select case type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="civil">Civil</SelectItem>
                          <SelectItem value="criminal">Criminal</SelectItem>
                          <SelectItem value="family">Family</SelectItem>
                          <SelectItem value="probate">Probate</SelectItem>
                          <SelectItem value="bankruptcy">Bankruptcy</SelectItem>
                          <SelectItem value="contract">Contract Dispute</SelectItem>
                          <SelectItem value="personal-injury">Personal Injury</SelectItem>
                          <SelectItem value="employment">Employment</SelectItem>
                          <SelectItem value="real-estate">Real Estate</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="caseCategory">Case Category</Label>
                      <Select
                        value={caseForm.caseCategory}
                        onValueChange={(value) => setCaseForm({ ...caseForm, caseCategory: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="limited">Limited Civil</SelectItem>
                          <SelectItem value="unlimited">Unlimited Civil</SelectItem>
                          <SelectItem value="small-claims">Small Claims</SelectItem>
                          <SelectItem value="felony">Felony</SelectItem>
                          <SelectItem value="misdemeanor">Misdemeanor</SelectItem>
                          <SelectItem value="infraction">Infraction</SelectItem>
                          <SelectItem value="dissolution">Dissolution</SelectItem>
                          <SelectItem value="custody">Child Custody</SelectItem>
                          <SelectItem value="support">Support</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select
                        value={caseForm.status}
                        onValueChange={(value) => setCaseForm({ ...caseForm, status: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                          <SelectItem value="settled">Settled</SelectItem>
                          <SelectItem value="dismissed">Dismissed</SelectItem>
                          <SelectItem value="on-hold">On Hold</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="isConfidential"
                        checked={caseForm.isConfidential}
                        onCheckedChange={(checked) => setCaseForm({ ...caseForm, isConfidential: checked })}
                      />
                      <Label htmlFor="isConfidential">Confidential Case</Label>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="parties" className="space-y-4 mt-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="text-sm font-medium text-gray-900">Plaintiff Information</h4>
                      <div className="space-y-2">
                        <Label htmlFor="plaintiff">Plaintiff Name *</Label>
                        <Input
                          id="plaintiff"
                          value={caseForm.plaintiff}
                          onChange={(e) =>
                            setCaseForm({ ...caseForm, plaintiff: e.target.value })
                          }
                          className={formErrors.plaintiff ? "border-red-500" : ""}
                          placeholder="John Smith"
                        />
                        {formErrors.plaintiff && (
                          <p className="text-sm text-red-500">{formErrors.plaintiff}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="plaintiffAttorney">Plaintiff Attorney</Label>
                        <Input
                          id="plaintiffAttorney"
                          value={caseForm.plaintiffAttorney}
                          onChange={(e) =>
                            setCaseForm({ ...caseForm, plaintiffAttorney: e.target.value })
                          }
                          placeholder="Attorney Name, Law Firm"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-sm font-medium text-gray-900">Defendant Information</h4>
                      <div className="space-y-2">
                        <Label htmlFor="defendant">Defendant Name *</Label>
                        <Input
                          id="defendant"
                          value={caseForm.defendant}
                          onChange={(e) =>
                            setCaseForm({ ...caseForm, defendant: e.target.value })
                          }
                          className={formErrors.defendant ? "border-red-500" : ""}
                          placeholder="Jane Jones"
                        />
                        {formErrors.defendant && (
                          <p className="text-sm text-red-500">{formErrors.defendant}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="defendantAttorney">Defendant Attorney</Label>
                        <Input
                          id="defendantAttorney"
                          value={caseForm.defendantAttorney}
                          onChange={(e) =>
                            setCaseForm({ ...caseForm, defendantAttorney: e.target.value })
                          }
                          placeholder="Attorney Name, Law Firm"
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="dates" className="space-y-4 mt-6">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="filingDate">Filing Date</Label>
                      <Input
                        id="filingDate"
                        type="date"
                        value={caseForm.filingDate}
                        onChange={(e) =>
                          setCaseForm({ ...caseForm, filingDate: e.target.value })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="trialDate">Trial Date</Label>
                      <Input
                        id="trialDate"
                        type="date"
                        value={caseForm.trialDate}
                        onChange={(e) =>
                          setCaseForm({ ...caseForm, trialDate: e.target.value })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="nextHearingDate">Next Hearing Date</Label>
                      <Input
                        id="nextHearingDate"
                        type="date"
                        value={caseForm.nextHearingDate}
                        onChange={(e) =>
                          setCaseForm({ ...caseForm, nextHearingDate: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="details" className="space-y-4 mt-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="estimatedValue">Estimated Case Value ($)</Label>
                      <Input
                        id="estimatedValue"
                        type="number"
                        step="0.01"
                        value={caseForm.estimatedValue}
                        onChange={(e) =>
                          setCaseForm({ ...caseForm, estimatedValue: e.target.value })
                        }
                        placeholder="0.00"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="priority">Priority Level</Label>
                      <Select
                        value={caseForm.priority}
                        onValueChange={(value) => setCaseForm({ ...caseForm, priority: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Case Description</Label>
                    <Textarea
                      id="description"
                      value={caseForm.description}
                      onChange={(e) =>
                        setCaseForm({ ...caseForm, description: e.target.value })
                      }
                      placeholder="Brief description of the case, key facts, and legal issues..."
                      rows={4}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="notes" className="space-y-4 mt-6">
                  <div className="space-y-2">
                    <Label htmlFor="notes">Internal Notes</Label>
                    <Textarea
                      id="notes"
                      value={caseForm.notes}
                      onChange={(e) =>
                        setCaseForm({ ...caseForm, notes: e.target.value })
                      }
                      placeholder="Internal notes, strategy, deadlines, reminders, etc."
                      rows={6}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowAddDialog(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateCase} disabled={isCreating}>
                  {isCreating ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Case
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
            placeholder="Search cases..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cases</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{cases.length}</div>
            <p className="text-xs text-muted-foreground">
              Cases in your database
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Cases</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cases.filter(c => c.status === 'active').length}
            </div>
            <p className="text-xs text-muted-foreground">
              Currently active cases
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cases.filter(c => {
                const created = new Date(c.createdAt || c.filingDate);
                const thisMonth = new Date();
                return created.getMonth() === thisMonth.getMonth() && 
                       created.getFullYear() === thisMonth.getFullYear();
              }).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Cases added this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Case Types</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(cases.filter(c => c.caseType).map(c => c.caseType)).size}
            </div>
            <p className="text-xs text-muted-foreground">
              Different case types
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cases List */}
      <Card>
        <CardHeader>
          <CardTitle>Court Cases</CardTitle>
          <CardDescription>
            {loading
              ? "Loading cases..."
              : filteredCases.length === 0 && cases.length === 0
              ? "No court cases found. Add your first case to get started."
              : filteredCases.length === 0
              ? "No cases match your search criteria."
              : `Showing ${filteredCases.length} of ${cases.length} cases`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading cases...</span>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="text-center py-8">
              <Scale className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {cases.length === 0 ? "No court cases yet" : "No cases found"}
              </h3>
              <p className="text-gray-500 mb-4">
                {cases.length === 0
                  ? "Add your first court case to start tracking legal proceedings."
                  : "Try adjusting your search criteria to find the case you're looking for."}
              </p>
              {cases.length === 0 && (
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Case
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredCases.map((caseItem) => (
                <div
                  key={caseItem.id}
                  className="flex items-start justify-between p-6 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <Scale className="h-6 w-6 text-purple-600" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div>
                        <h3 className="font-semibold text-lg">{caseItem.caseName}</h3>
                        <div className="text-sm text-gray-500">Case #{caseItem.caseNumber}</div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center text-sm">
                            <User className="h-4 w-4 mr-2 text-green-600" />
                            <span className="font-medium">Plaintiff:</span>
                            <span className="ml-1">{caseItem.plaintiff}</span>
                          </div>
                          {caseItem.plaintiffAttorney && (
                            <div className="text-xs text-gray-500 ml-6">
                              Attorney: {caseItem.plaintiffAttorney}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center text-sm">
                            <User className="h-4 w-4 mr-2 text-red-600" />
                            <span className="font-medium">Defendant:</span>
                            <span className="ml-1">{caseItem.defendant}</span>
                          </div>
                          {caseItem.defendantAttorney && (
                            <div className="text-xs text-gray-500 ml-6">
                              Attorney: {caseItem.defendantAttorney}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center flex-wrap gap-2">
                        {caseItem.caseType && (
                          <Badge variant="outline" className="text-xs">
                            {caseItem.caseType}
                          </Badge>
                        )}
                        {caseItem.caseCategory && (
                          <Badge variant="secondary" className="text-xs">
                            {caseItem.caseCategory}
                          </Badge>
                        )}
                        {caseItem.priority && caseItem.priority !== 'normal' && (
                          <Badge
                            variant={caseItem.priority === 'urgent' || caseItem.priority === 'high' ? 'destructive' : 'default'}
                            className="text-xs"
                          >
                            {caseItem.priority} priority
                          </Badge>
                        )}
                        {caseItem.isConfidential && (
                          <Badge variant="destructive" className="text-xs">
                            Confidential
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        {caseItem.filingDate && (
                          <div className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            Filed: {new Date(caseItem.filingDate).toLocaleDateString()}
                          </div>
                        )}
                        {caseItem.nextHearingDate && (
                          <div className="flex items-center">
                            <Clock className="h-3 w-3 mr-1" />
                            Next: {new Date(caseItem.nextHearingDate).toLocaleDateString()}
                          </div>
                        )}
                        {caseItem.estimatedValue && (
                          <div className="flex items-center">
                            <div className="w-3 h-3 mr-1 rounded-full bg-green-500"></div>
                            Value: ${caseItem.estimatedValue.toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end space-y-2">
                    <Badge
                      variant={
                        caseItem.status === "active" ? "default" :
                        caseItem.status === "closed" || caseItem.status === "settled" ? "secondary" :
                        caseItem.status === "pending" ? "outline" : "destructive"
                      }
                    >
                      {caseItem.status || "active"}
                    </Badge>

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
                          Edit Case
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <FileText className="h-4 w-4 mr-2" />
                          View Documents
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Calendar className="h-4 w-4 mr-2" />
                          Schedule Hearing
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

export default WorkspaceCases;
