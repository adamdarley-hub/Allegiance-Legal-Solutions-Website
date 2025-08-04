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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  DollarSign,
  Plus,
  Search,
  Edit,
  Eye,
  Trash2,
  MoreHorizontal,
  RefreshCw,
  Users,
  Calendar,
  TrendingUp,
  Building2,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

interface PayableRate {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  rateType: 'fixed' | 'hourly' | 'per_job' | 'percentage' | 'mileage';
  category: string;
  isDefault: boolean;
  isActive: boolean;
  applicableJobTypes: string[];
  minimumAmount?: number;
  maximumAmount?: number;
  effectiveDate: string;
  expirationDate?: string;
  paymentTerms: string;
  taxable: boolean;
  requiresApproval: boolean;
  autoCalculate: boolean;
  notes?: string;
  usageCount: number;
  totalPaid: number;
  lastUsed?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

const WorkspacePayables = () => {
  const location = useLocation();
  const [payables, setPayables] = useState<PayableRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // Payable form state
  const [payableForm, setPayableForm] = useState({
    name: "",
    description: "",
    amount: "",
    currency: "USD",
    rateType: "fixed" as PayableRate['rateType'],
    category: "",
    isDefault: false,
    isActive: true,
    applicableJobTypes: [] as string[],
    minimumAmount: "",
    maximumAmount: "",
    effectiveDate: "",
    expirationDate: "",
    paymentTerms: "net_30",
    taxable: true,
    requiresApproval: false,
    autoCalculate: false,
    notes: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Rate types
  const rateTypes = [
    { id: "fixed", label: "Fixed Amount", description: "One-time fixed payment" },
    { id: "hourly", label: "Hourly Rate", description: "Payment per hour worked" },
    { id: "per_job", label: "Per Job", description: "Payment per completed job" },
    { id: "percentage", label: "Percentage", description: "Percentage of job value" },
    { id: "mileage", label: "Mileage", description: "Payment per mile traveled" },
  ];

  // Dynamic categories and job types loaded from API
  const [categories, setCategories] = useState<string[]>([]);
  const [jobTypes, setJobTypes] = useState<string[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [jobTypesLoading, setJobTypesLoading] = useState(false);

  // Payment terms
  const paymentTermsOptions = [
    { id: "immediate", label: "Immediate Payment" },
    { id: "net_15", label: "Net 15 Days" },
    { id: "net_30", label: "Net 30 Days" },
    { id: "net_60", label: "Net 60 Days" },
    { id: "weekly", label: "Weekly" },
    { id: "biweekly", label: "Bi-weekly" },
    { id: "monthly", label: "Monthly" },
  ];

  // Load payables
  const loadPayables = async () => {
    setLoading(true);
    try {
      const workspaceId = localStorage.getItem('workspaceId');
      const response = await fetch(`/api/payables?workspaceId=${workspaceId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setPayables(data.payables || []);
      } else {
        throw new Error(data.error || 'Failed to load payables');
      }
    } catch (error) {
      console.error('Failed to load payables:', error);
      toast.error('Failed to load payables');
    } finally {
      setLoading(false);
    }
  };

  // Load categories from API
  const loadCategories = async () => {
    setCategoriesLoading(true);
    try {
      const response = await fetch('/api/categories?type=payable');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCategories(data.categories.map((cat: any) => cat.name));
        }
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Load job types from API
  const loadJobTypes = async () => {
    setJobTypesLoading(true);
    try {
      const response = await fetch('/api/job-types');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setJobTypes(data.jobTypes.map((jt: any) => jt.name));
        }
      }
    } catch (error) {
      console.error('Failed to load job types:', error);
    } finally {
      setJobTypesLoading(false);
    }
  };

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!payableForm.name.trim()) errors.name = 'Payable name is required';
    if (!payableForm.amount || parseFloat(payableForm.amount) < 0) errors.amount = 'Valid amount is required';
    if (!payableForm.category) errors.category = 'Category is required';
    if (!payableForm.effectiveDate) errors.effectiveDate = 'Effective date is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Create payable
  const handleCreatePayable = async () => {
    if (!validateForm()) return;

    setIsCreating(true);
    try {
      const newPayable = {
        name: payableForm.name.trim(),
        description: payableForm.description.trim(),
        amount: parseFloat(payableForm.amount),
        currency: payableForm.currency,
        rateType: payableForm.rateType,
        category: payableForm.category,
        isDefault: payableForm.isDefault,
        isActive: payableForm.isActive,
        applicableJobTypes: payableForm.applicableJobTypes,
        minimumAmount: payableForm.minimumAmount ? parseFloat(payableForm.minimumAmount) : undefined,
        maximumAmount: payableForm.maximumAmount ? parseFloat(payableForm.maximumAmount) : undefined,
        effectiveDate: payableForm.effectiveDate,
        expirationDate: payableForm.expirationDate || undefined,
        paymentTerms: payableForm.paymentTerms,
        taxable: payableForm.taxable,
        requiresApproval: payableForm.requiresApproval,
        autoCalculate: payableForm.autoCalculate,
        notes: payableForm.notes.trim(),
      };

      const response = await fetch('/api/payables/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPayable),
      });

      if (!response.ok) throw new Error('Failed to create payable');

      const data = await response.json();
      if (data.success) {
        setPayables(prev => [data.payable, ...prev]);
        setShowAddDialog(false);
        resetForm();
        toast.success('Payable rate created successfully');
      } else {
        throw new Error(data.error || 'Failed to create payable');
      }
    } catch (error) {
      console.error('Failed to create payable:', error);
      toast.error('Failed to create payable');
    } finally {
      setIsCreating(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setPayableForm({
      name: "",
      description: "",
      amount: "",
      currency: "USD",
      rateType: "fixed",
      category: "",
      isDefault: false,
      isActive: true,
      applicableJobTypes: [],
      minimumAmount: "",
      maximumAmount: "",
      effectiveDate: "",
      expirationDate: "",
      paymentTerms: "net_30",
      taxable: true,
      requiresApproval: false,
      autoCalculate: false,
      notes: "",
    });
    setFormErrors({});
  };

  // Filter payables
  const filteredPayables = payables.filter(payable => {
    const matchesSearch = payable.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payable.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payable.category?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === "all" || payable.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Calculate metrics
  const totalPayables = payables.length;
  const activePayables = payables.filter(p => p.isActive).length;
  const defaultPayables = payables.filter(p => p.isDefault).length;
  const totalPaidOut = payables.reduce((sum, p) => sum + (p.totalPaid || 0), 0);
  const expiredPayables = payables.filter(p => p.expirationDate && 
    new Date(p.expirationDate) < new Date()
  ).length;

  useEffect(() => {
    loadPayables();
    loadCategories();
    loadJobTypes();
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading payables...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payables & Server Pay</h1>
          <p className="text-slate-600">Manage payment rates and compensation for servers and contractors</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Payable Rate
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Rates</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPayables}</div>
            <p className="text-xs text-muted-foreground">Configured rates</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Rates</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activePayables}</div>
            <p className="text-xs text-muted-foreground">Currently active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Default Rates</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{defaultPayables}</div>
            <p className="text-xs text-muted-foreground">Auto-applied</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalPaidOut.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Lifetime payments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expired</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expiredPayables}</div>
            <p className="text-xs text-muted-foreground">Need updating</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search payables..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(category => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Payables Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rate Name</TableHead>
              <TableHead>Amount & Type</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Job Types</TableHead>
              <TableHead>Terms</TableHead>
              <TableHead>Usage Stats</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[70px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPayables.map((payable) => (
              <TableRow key={payable.id} className="cursor-pointer hover:bg-muted/50">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-green-100 rounded-full">
                      <DollarSign className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <div className="font-medium">{payable.name}</div>
                      {payable.description && (
                        <div className="text-sm text-muted-foreground">{payable.description}</div>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="font-medium">
                      ${payable.amount.toFixed(2)} {payable.currency}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {rateTypes.find(t => t.id === payable.rateType)?.label || payable.rateType}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{payable.category}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {payable.applicableJobTypes.slice(0, 2).map((type, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {type}
                      </Badge>
                    ))}
                    {payable.applicableJobTypes.length > 2 && (
                      <Badge variant="secondary" className="text-xs">
                        +{payable.applicableJobTypes.length - 2}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="text-sm">
                      {paymentTermsOptions.find(t => t.id === payable.paymentTerms)?.label || payable.paymentTerms}
                    </div>
                    {payable.requiresApproval && (
                      <Badge variant="outline" className="text-xs">Requires Approval</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="text-sm font-medium">{payable.usageCount} uses</div>
                    <div className="text-xs text-muted-foreground">
                      ${payable.totalPaid.toFixed(2)} paid
                    </div>
                    {payable.lastUsed && (
                      <div className="text-xs text-muted-foreground">
                        Last: {new Date(payable.lastUsed).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <Badge variant={payable.isActive ? "default" : "secondary"}>
                      {payable.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {payable.isDefault && (
                      <Badge variant="outline" className="text-xs">Default</Badge>
                    )}
                    {payable.expirationDate && new Date(payable.expirationDate) < new Date() && (
                      <Badge variant="destructive" className="text-xs">Expired</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Rate
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Rate
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {filteredPayables.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No payable rates found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || selectedCategory !== "all" ? 'Try adjusting your search or filters.' : 'Set up your first payable rate to start managing server compensation.'}
            </p>
            {!searchTerm && selectedCategory === "all" && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Payable Rate
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Payable Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Payable Rate</DialogTitle>
            <DialogDescription>
              Set up a new payment rate for servers, contractors, or other payable expenses.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="terms">Payment Terms</TabsTrigger>
              <TabsTrigger value="advanced">Advanced Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="payableName">Rate Name *</Label>
                  <Input
                    id="payableName"
                    value={payableForm.name}
                    onChange={(e) => setPayableForm(prev => ({ ...prev, name: e.target.value }))}
                    className={formErrors.name ? "border-red-500" : ""}
                    placeholder="e.g., Standard Server Rate"
                  />
                  {formErrors.name && (
                    <p className="text-sm text-red-600">{formErrors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select value={payableForm.category} onValueChange={(value) => setPayableForm(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger className={formErrors.category ? "border-red-500" : ""}>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formErrors.category && (
                    <p className="text-sm text-red-600">{formErrors.category}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Amount *</Label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 text-sm text-gray-900 bg-gray-200 border border-r-0 border-gray-300 rounded-l-md">
                      $
                    </span>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={payableForm.amount}
                      onChange={(e) => setPayableForm(prev => ({ ...prev, amount: e.target.value }))}
                      className={`rounded-l-none ${formErrors.amount ? "border-red-500" : ""}`}
                      placeholder="0.00"
                    />
                  </div>
                  {formErrors.amount && (
                    <p className="text-sm text-red-600">{formErrors.amount}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rateType">Rate Type</Label>
                  <Select value={payableForm.rateType} onValueChange={(value: PayableRate['rateType']) => setPayableForm(prev => ({ ...prev, rateType: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {rateTypes.map(type => (
                        <SelectItem key={type.id} value={type.id}>
                          <div>
                            <div className="font-medium">{type.label}</div>
                            <div className="text-xs text-muted-foreground">{type.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="effectiveDate">Effective Date *</Label>
                  <Input
                    id="effectiveDate"
                    type="date"
                    value={payableForm.effectiveDate}
                    onChange={(e) => setPayableForm(prev => ({ ...prev, effectiveDate: e.target.value }))}
                    className={formErrors.effectiveDate ? "border-red-500" : ""}
                  />
                  {formErrors.effectiveDate && (
                    <p className="text-sm text-red-600">{formErrors.effectiveDate}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expirationDate">Expiration Date</Label>
                  <Input
                    id="expirationDate"
                    type="date"
                    value={payableForm.expirationDate}
                    onChange={(e) => setPayableForm(prev => ({ ...prev, expirationDate: e.target.value }))}
                  />
                </div>

                <div className="col-span-2 space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={payableForm.description}
                    onChange={(e) => setPayableForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional description of this payable rate"
                    rows={2}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="terms" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentTerms">Payment Terms</Label>
                  <Select value={payableForm.paymentTerms} onValueChange={(value) => setPayableForm(prev => ({ ...prev, paymentTerms: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentTermsOptions.map(term => (
                        <SelectItem key={term.id} value={term.id}>
                          {term.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select value={payableForm.currency} onValueChange={(value) => setPayableForm(prev => ({ ...prev, currency: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minimumAmount">Minimum Amount</Label>
                  <Input
                    id="minimumAmount"
                    type="number"
                    step="0.01"
                    value={payableForm.minimumAmount}
                    onChange={(e) => setPayableForm(prev => ({ ...prev, minimumAmount: e.target.value }))}
                    placeholder="Optional minimum"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maximumAmount">Maximum Amount</Label>
                  <Input
                    id="maximumAmount"
                    type="number"
                    step="0.01"
                    value={payableForm.maximumAmount}
                    onChange={(e) => setPayableForm(prev => ({ ...prev, maximumAmount: e.target.value }))}
                    placeholder="Optional maximum"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="taxable"
                    checked={payableForm.taxable}
                    onCheckedChange={(checked) => setPayableForm(prev => ({ ...prev, taxable: checked }))}
                  />
                  <Label htmlFor="taxable">Taxable payment</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="requiresApproval"
                    checked={payableForm.requiresApproval}
                    onCheckedChange={(checked) => setPayableForm(prev => ({ ...prev, requiresApproval: checked }))}
                  />
                  <Label htmlFor="requiresApproval">Requires approval before payment</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="autoCalculate"
                    checked={payableForm.autoCalculate}
                    onCheckedChange={(checked) => setPayableForm(prev => ({ ...prev, autoCalculate: checked }))}
                  />
                  <Label htmlFor="autoCalculate">Auto-calculate payment amount</Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="advanced" className="space-y-4 mt-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="isDefault"
                    checked={payableForm.isDefault}
                    onCheckedChange={(checked) => setPayableForm(prev => ({ ...prev, isDefault: checked }))}
                  />
                  <Label htmlFor="isDefault">Set as default rate for new jobs</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isActive"
                    checked={payableForm.isActive}
                    onCheckedChange={(checked) => setPayableForm(prev => ({ ...prev, isActive: checked }))}
                  />
                  <Label htmlFor="isActive">Rate is active</Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Applicable Job Types</Label>
                <div className="grid grid-cols-2 gap-2">
                  {jobTypes.map((jobType) => (
                    <div key={jobType} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={jobType}
                        checked={payableForm.applicableJobTypes.includes(jobType)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setPayableForm(prev => ({
                              ...prev,
                              applicableJobTypes: [...prev.applicableJobTypes, jobType]
                            }));
                          } else {
                            setPayableForm(prev => ({
                              ...prev,
                              applicableJobTypes: prev.applicableJobTypes.filter(t => t !== jobType)
                            }));
                          }
                        }}
                        className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                      />
                      <Label htmlFor={jobType} className="text-sm">
                        {jobType}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Internal Notes</Label>
                <Textarea
                  id="notes"
                  value={payableForm.notes}
                  onChange={(e) => setPayableForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Internal notes about this payable rate"
                  rows={4}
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
            <Button onClick={handleCreatePayable} disabled={isCreating}>
              {isCreating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <DollarSign className="h-4 w-4 mr-2" />
                  Create Payable Rate
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspacePayables;
