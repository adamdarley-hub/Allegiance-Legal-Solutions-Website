import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  Building,
  Plus,
  Search,
  MoreHorizontal,
  Users,
  Briefcase,
  DollarSign,
  Calendar,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Crown,
  Activity
} from 'lucide-react';
import { toast } from 'sonner';

interface Workspace {
  id: string;
  firmName: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  subscriptionPlanId: string;
  subscriptionStatus: string;
  subscriptionEndDate?: string;
  currentJobsThisMonth: number;
  totalJobsAllTime: number;
  totalRevenue: number;
  storageUsedBytes?: number;
  storageQuotaBytes?: number;
  status: string;
  createdAt: string;
  lastActiveAt: string;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  jobsPerMonth: number;
}

const AdminWorkspaces = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Create workspace dialog state
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [workspaceForm, setWorkspaceForm] = useState({
    firmName: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    businessAddress: '',
    businessPhone: '',
    businessWebsite: '',
    subscriptionPlanId: '',
    allowHiveJobs: true
  });

  // Load data on mount
  useEffect(() => {
    loadWorkspaces();
    loadSubscriptionPlans();
  }, []);

  const loadWorkspaces = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/workspaces');
      const result = await response.json();
      
      if (result.success) {
        setWorkspaces(result.workspaces);
      } else {
        toast.error('Failed to load workspaces');
      }
    } catch (error) {
      console.error('Failed to load workspaces:', error);
      toast.error('Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  };

  const loadSubscriptionPlans = async () => {
    try {
      const response = await fetch('/api/subscription-plans');
      const result = await response.json();
      
      if (result.success) {
        setSubscriptionPlans(result.plans);
      }
    } catch (error) {
      console.error('Failed to load subscription plans:', error);
    }
  };

  // Filter workspaces
  const filteredWorkspaces = useMemo(() => {
    return workspaces.filter(workspace => {
      const matchesSearch = !searchTerm ||
        workspace.firmName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        workspace.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        workspace.ownerEmail.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || workspace.subscriptionStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [workspaces, searchTerm, statusFilter]);

  // Calculate subscription and billing statistics
  const stats = useMemo(() => {
    const activeSubscriptions = workspaces.filter(w => w.subscriptionStatus === 'active').length;
    const monthlyRevenue = workspaces.reduce((sum, w) => {
      const plan = subscriptionPlans.find(p => p.id === w.subscriptionPlanId);
      return sum + (plan ? plan.price : 0);
    }, 0);
    const totalStorageGB = workspaces.reduce((sum, w) => sum + ((w.storageUsedBytes || 0) / (1024 * 1024 * 1024)), 0);
    const avgUsageRate = workspaces.length > 0 ? Math.round(
      workspaces.reduce((sum, w) => {
        const plan = subscriptionPlans.find(p => p.id === w.subscriptionPlanId);
        if (plan && plan.jobsPerMonth !== -1) {
          return sum + ((w.currentJobsThisMonth / plan.jobsPerMonth) * 100);
        }
        return sum;
      }, 0) / workspaces.filter(w => {
        const plan = subscriptionPlans.find(p => p.id === w.subscriptionPlanId);
        return plan && plan.jobsPerMonth !== -1;
      }).length
    ) : 0;

    return {
      total: workspaces.length,
      active: activeSubscriptions,
      monthlyRevenue,
      totalStorageGB,
      avgUsageRate: isNaN(avgUsageRate) ? 0 : avgUsageRate
    };
  }, [workspaces, subscriptionPlans]);

  // Create workspace
  const handleCreateWorkspace = async () => {
    if (!workspaceForm.firmName || !workspaceForm.ownerName || !workspaceForm.ownerEmail || !workspaceForm.subscriptionPlanId) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsCreating(true);
    try {
      const response = await fetch('/api/workspaces/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workspaceForm)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create workspace');
      }

      const result = await response.json();
      if (result.success) {
        toast.success('Workspace created successfully');
        setWorkspaceForm({
          firmName: '',
          ownerName: '',
          ownerEmail: '',
          ownerPhone: '',
          businessAddress: '',
          businessPhone: '',
          businessWebsite: '',
          subscriptionPlanId: '',
          allowHiveJobs: true
        });
        setShowCreateDialog(false);
        loadWorkspaces();
      } else {
        throw new Error(result.error || 'Failed to create workspace');
      }
    } catch (error) {
      console.error('Failed to create workspace:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create workspace');
    } finally {
      setIsCreating(false);
    }
  };

  // Delete workspace
  const handleDeleteWorkspace = async (workspaceId: string, firmName: string) => {
    if (!confirm(`Are you sure you want to delete workspace "${firmName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast.success('Workspace deleted successfully');
        loadWorkspaces();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete workspace');
      }
    } catch (error) {
      toast.error('Failed to delete workspace');
    }
  };

  // Get subscription plan name
  const getSubscriptionPlanName = (planId: string) => {
    const plan = subscriptionPlans.find(p => p.id === planId);
    return plan ? plan.name : planId;
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'suspended': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSubscriptionStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'trial': return 'bg-blue-100 text-blue-800';
      case 'suspended': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subscriber Management</h1>
          <p className="text-slate-600">Monitor and manage all platform subscribers, their usage, and billing</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Workspace
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Subscriber</DialogTitle>
              <DialogDescription>
                Onboard a new process service firm as a platform subscriber
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Firm Name *</Label>
                  <Input
                    value={workspaceForm.firmName}
                    onChange={(e) => setWorkspaceForm(prev => ({ ...prev, firmName: e.target.value }))}
                    placeholder="ABC Process Services"
                  />
                </div>
                <div>
                  <Label>Owner Name *</Label>
                  <Input
                    value={workspaceForm.ownerName}
                    onChange={(e) => setWorkspaceForm(prev => ({ ...prev, ownerName: e.target.value }))}
                    placeholder="John Smith"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Owner Email *</Label>
                  <Input
                    type="email"
                    value={workspaceForm.ownerEmail}
                    onChange={(e) => setWorkspaceForm(prev => ({ ...prev, ownerEmail: e.target.value }))}
                    placeholder="john@abcprocess.com"
                  />
                </div>
                <div>
                  <Label>Owner Phone</Label>
                  <Input
                    value={workspaceForm.ownerPhone}
                    onChange={(e) => setWorkspaceForm(prev => ({ ...prev, ownerPhone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              <div>
                <Label>Business Address</Label>
                <Input
                  value={workspaceForm.businessAddress}
                  onChange={(e) => setWorkspaceForm(prev => ({ ...prev, businessAddress: e.target.value }))}
                  placeholder="123 Business St, City, State 12345"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Business Phone</Label>
                  <Input
                    value={workspaceForm.businessPhone}
                    onChange={(e) => setWorkspaceForm(prev => ({ ...prev, businessPhone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div>
                  <Label>Business Website</Label>
                  <Input
                    value={workspaceForm.businessWebsite}
                    onChange={(e) => setWorkspaceForm(prev => ({ ...prev, businessWebsite: e.target.value }))}
                    placeholder="https://abcprocess.com"
                  />
                </div>
              </div>

              <div>
                <Label>Subscription Plan *</Label>
                <Select 
                  value={workspaceForm.subscriptionPlanId} 
                  onValueChange={(value) => setWorkspaceForm(prev => ({ ...prev, subscriptionPlanId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subscription plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {subscriptionPlans.map(plan => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} - ${plan.price}/month ({plan.jobsPerMonth === -1 ? 'Unlimited' : plan.jobsPerMonth} jobs)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateWorkspace} disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create Workspace'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Revenue & Subscription Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Subscriptions</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Crown className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Monthly Revenue</p>
                <p className="text-2xl font-bold text-blue-600">${stats.monthlyRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Storage (GB)</p>
                <p className="text-2xl font-bold text-purple-600">{stats.totalStorageGB.toFixed(1)}</p>
              </div>
              <Activity className="h-8 w-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Usage Rate</p>
                <p className="text-2xl font-bold text-orange-600">{stats.avgUsageRate}%</p>
              </div>
              <Users className="h-8 w-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search workspaces..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subscriptions</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="trial">Trial</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={loadWorkspaces} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Workspaces Table */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Subscriptions</CardTitle>
          <CardDescription>
            Monitor subscription status, usage, and billing for all customers
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span>Loading workspaces...</span>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Subscription Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Usage This Month</TableHead>
                    <TableHead>Storage (GB)</TableHead>
                    <TableHead>Monthly Revenue</TableHead>
                    <TableHead>Next Billing</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWorkspaces.map((workspace) => {
                    const plan = subscriptionPlans.find(p => p.id === workspace.subscriptionPlanId);
                    const usagePercentage = plan && plan.jobsPerMonth !== -1
                      ? Math.round((workspace.currentJobsThisMonth / plan.jobsPerMonth) * 100)
                      : 0;
                    const storageGB = (workspace.storageUsedBytes || 0) / (1024 * 1024 * 1024);
                    const monthlyRevenue = plan ? plan.price : 0;
                    const nextBilling = new Date(workspace.subscriptionEndDate || Date.now() + 30*24*60*60*1000);

                    return (
                    <TableRow key={workspace.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{workspace.firmName}</p>
                          <p className="text-sm text-slate-500">{workspace.ownerEmail}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{getSubscriptionPlanName(workspace.subscriptionPlanId)}</p>
                          <p className="text-sm text-slate-500">${plan ? plan.price : 0}/month</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getSubscriptionStatusColor(workspace.subscriptionStatus)}>
                          {workspace.subscriptionStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">{workspace.currentJobsThisMonth}</span>
                          {plan && plan.jobsPerMonth !== -1 && (
                            <span className="text-sm text-slate-500"> / {plan.jobsPerMonth}</span>
                          )}
                          <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1">
                            <div
                              className={`h-1.5 rounded-full ${usagePercentage > 90 ? 'bg-red-500' : usagePercentage > 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                              style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`font-medium ${storageGB > 1 ? 'text-blue-600' : 'text-slate-600'}`}>
                          {storageGB.toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-green-600">${monthlyRevenue.toLocaleString()}</span>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{nextBilling.toLocaleDateString()}</p>
                          <p className={`text-xs ${
                            workspace.subscriptionStatus === 'active' ? 'text-green-600' :
                            workspace.subscriptionStatus === 'trial' ? 'text-blue-600' : 'text-red-600'
                          }`}>
                            {workspace.subscriptionStatus === 'trial' ? 'Trial expires' : 'Next charge'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Eye className="mr-2 h-4 w-4" />
                              View Usage Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Crown className="mr-2 h-4 w-4" />
                              Manage Subscription
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <DollarSign className="mr-2 h-4 w-4" />
                              Billing History
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Activity className="mr-2 h-4 w-4" />
                              Storage Analytics
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteWorkspace(workspace.id, workspace.firmName)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Cancel Subscription
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )})}
                </TableBody>
              </Table>
              
              {filteredWorkspaces.length === 0 && (
                <div className="text-center py-8">
                  <Crown className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-slate-900 mb-2">No subscriptions found</h3>
                  <p className="text-slate-500 mb-4">
                    {searchTerm || statusFilter !== 'all'
                      ? 'No subscriptions match your current filters.'
                      : 'Get started by creating your first customer workspace.'}
                  </p>
                  {!searchTerm && statusFilter === 'all' && (
                    <Button onClick={() => setShowCreateDialog(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Customer
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminWorkspaces;
