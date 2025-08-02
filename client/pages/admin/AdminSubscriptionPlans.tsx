import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Checkbox } from '../../components/ui/checkbox';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import {
  Plus,
  Edit,
  Trash2,
  DollarSign,
  Users,
  Star,
  Crown,
  Briefcase,
  RefreshCw,
  Check,
  X
} from 'lucide-react';
import { toast } from 'sonner';

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  billingPeriod: string;
  jobsPerMonth: number;
  features: string[];
  limitations: {
    maxUsers: number;
    maxClients: number;
    maxServers: number;
    hiveAccess: boolean;
    customBranding: boolean;
    apiAccess: boolean;
    advancedReporting: boolean;
  };
  isPopular: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const AdminSubscriptionPlans = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create/Edit plan dialog state
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [planForm, setPlanForm] = useState({
    name: '',
    description: '',
    price: '',
    billingPeriod: 'monthly',
    jobsPerMonth: '',
    features: [] as string[],
    newFeature: '',
    limitations: {
      maxUsers: '',
      maxClients: '',
      maxServers: '',
      hiveAccess: false,
      customBranding: false,
      apiAccess: false,
      advancedReporting: false,
    },
    isPopular: false,
    sortOrder: '',
    isActive: true
  });

  // Load data on mount
  useEffect(() => {
    loadPlans();
    initializeDefaultPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/subscription-plans');
      const result = await response.json();
      
      if (result.success) {
        setPlans(result.plans);
      } else {
        toast.error('Failed to load subscription plans');
      }
    } catch (error) {
      console.error('Failed to load subscription plans:', error);
      toast.error('Failed to load subscription plans');
    } finally {
      setLoading(false);
    }
  };

  const initializeDefaultPlans = async () => {
    try {
      await fetch('/api/admin/subscription-plans/initialize', { method: 'POST' });
    } catch (error) {
      console.error('Failed to initialize default plans:', error);
    }
  };

  // Calculate statistics
  const stats = useMemo(() => {
    const activePlans = plans.filter(p => p.isActive).length;
    const avgPrice = plans.length > 0 ? plans.reduce((sum, p) => sum + p.price, 0) / plans.length : 0;
    const totalFeatures = plans.reduce((sum, p) => sum + p.features.length, 0);
    
    return {
      total: plans.length,
      active: activePlans,
      avgPrice,
      totalFeatures
    };
  }, [plans]);

  // Reset form
  const resetForm = () => {
    setPlanForm({
      name: '',
      description: '',
      price: '',
      billingPeriod: 'monthly',
      jobsPerMonth: '',
      features: [],
      newFeature: '',
      limitations: {
        maxUsers: '',
        maxClients: '',
        maxServers: '',
        hiveAccess: false,
        customBranding: false,
        apiAccess: false,
        advancedReporting: false,
      },
      isPopular: false,
      sortOrder: '',
      isActive: true
    });
    setEditingPlan(null);
  };

  // Open create dialog
  const handleCreatePlan = () => {
    resetForm();
    setPlanForm(prev => ({ ...prev, sortOrder: (plans.length + 1).toString() }));
    setShowPlanDialog(true);
  };

  // Open edit dialog
  const handleEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      description: plan.description,
      price: plan.price.toString(),
      billingPeriod: plan.billingPeriod,
      jobsPerMonth: plan.jobsPerMonth.toString(),
      features: [...plan.features],
      newFeature: '',
      limitations: {
        maxUsers: plan.limitations.maxUsers.toString(),
        maxClients: plan.limitations.maxClients.toString(),
        maxServers: plan.limitations.maxServers.toString(),
        hiveAccess: plan.limitations.hiveAccess,
        customBranding: plan.limitations.customBranding,
        apiAccess: plan.limitations.apiAccess,
        advancedReporting: plan.limitations.advancedReporting,
      },
      isPopular: plan.isPopular,
      sortOrder: plan.sortOrder.toString(),
      isActive: plan.isActive
    });
    setShowPlanDialog(true);
  };

  // Add feature
  const addFeature = () => {
    if (planForm.newFeature.trim()) {
      setPlanForm(prev => ({
        ...prev,
        features: [...prev.features, prev.newFeature.trim()],
        newFeature: ''
      }));
    }
  };

  // Remove feature
  const removeFeature = (index: number) => {
    setPlanForm(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  // Submit plan
  const handleSubmitPlan = async () => {
    if (!planForm.name || !planForm.price || !planForm.jobsPerMonth) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const planData = {
        name: planForm.name,
        description: planForm.description,
        price: parseFloat(planForm.price),
        billingPeriod: planForm.billingPeriod,
        jobsPerMonth: parseInt(planForm.jobsPerMonth),
        features: planForm.features,
        limitations: {
          maxUsers: parseInt(planForm.limitations.maxUsers) || -1,
          maxClients: parseInt(planForm.limitations.maxClients) || -1,
          maxServers: parseInt(planForm.limitations.maxServers) || -1,
          hiveAccess: planForm.limitations.hiveAccess,
          customBranding: planForm.limitations.customBranding,
          apiAccess: planForm.limitations.apiAccess,
          advancedReporting: planForm.limitations.advancedReporting,
        },
        isPopular: planForm.isPopular,
        sortOrder: parseInt(planForm.sortOrder) || 1,
        isActive: planForm.isActive
      };

      const url = editingPlan 
        ? `/api/admin/subscription-plans/${editingPlan.id}`
        : '/api/admin/subscription-plans/create';
      
      const method = editingPlan ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(planData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save plan');
      }

      const result = await response.json();
      if (result.success) {
        toast.success(`Plan ${editingPlan ? 'updated' : 'created'} successfully`);
        setShowPlanDialog(false);
        resetForm();
        loadPlans();
      } else {
        throw new Error(result.error || 'Failed to save plan');
      }
    } catch (error) {
      console.error('Failed to save plan:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save plan');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete plan
  const handleDeletePlan = async (planId: string, planName: string) => {
    if (!confirm(`Are you sure you want to delete the "${planName}" plan? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/subscription-plans/${planId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast.success('Plan deleted successfully');
        loadPlans();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete plan');
      }
    } catch (error) {
      toast.error('Failed to delete plan');
    }
  };

  // Get plan icon
  const getPlanIcon = (planName: string) => {
    const name = planName.toLowerCase();
    if (name.includes('starter') || name.includes('basic')) return <Users className="h-5 w-5" />;
    if (name.includes('professional') || name.includes('pro')) return <Briefcase className="h-5 w-5" />;
    if (name.includes('enterprise')) return <Crown className="h-5 w-5" />;
    if (name.includes('unlimited')) return <Star className="h-5 w-5" />;
    return <DollarSign className="h-5 w-5" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subscription Plans</h1>
          <p className="text-slate-600">Manage pricing plans and features for your SaaS platform</p>
        </div>
        <Button onClick={handleCreatePlan}>
          <Plus className="h-4 w-4 mr-2" />
          Create Plan
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Plans</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Briefcase className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Plans</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Check className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Price</p>
                <p className="text-2xl font-bold text-blue-600">${stats.avgPrice.toFixed(0)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Features</p>
                <p className="text-2xl font-bold text-purple-600">{stats.totalFeatures}</p>
              </div>
              <Star className="h-8 w-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {plans.map((plan) => (
          <Card key={plan.id} className={`relative ${plan.isPopular ? 'ring-2 ring-blue-500' : ''}`}>
            {plan.isPopular && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-blue-500 text-white">Most Popular</Badge>
              </div>
            )}
            
            <CardHeader className="text-center pb-4">
              <div className="flex items-center justify-center mb-2">
                {getPlanIcon(plan.name)}
              </div>
              <CardTitle className="text-xl">{plan.name}</CardTitle>
              <div className="text-3xl font-bold">
                ${plan.price}
                <span className="text-base font-normal text-slate-500">/{plan.billingPeriod}</span>
              </div>
              <CardDescription className="text-sm">{plan.description}</CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Job Limit */}
              <div className="text-center p-3 bg-slate-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {plan.jobsPerMonth === -1 ? '∞' : plan.jobsPerMonth.toLocaleString()}
                </div>
                <div className="text-sm text-slate-600">
                  {plan.jobsPerMonth === -1 ? 'Unlimited jobs' : 'jobs per month'}
                </div>
              </div>

              {/* Features */}
              <div className="space-y-2">
                <p className="font-medium text-sm">Features:</p>
                <ul className="space-y-1">
                  {plan.features.slice(0, 5).map((feature, index) => (
                    <li key={index} className="flex items-start text-sm">
                      <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                  {plan.features.length > 5 && (
                    <li className="text-sm text-slate-500">
                      +{plan.features.length - 5} more features
                    </li>
                  )}
                </ul>
              </div>

              {/* Limitations */}
              <div className="space-y-2 pt-2 border-t">
                <p className="font-medium text-sm">Limits:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>Users: {plan.limitations.maxUsers === -1 ? '∞' : plan.limitations.maxUsers}</div>
                  <div>Clients: {plan.limitations.maxClients === -1 ? '∞' : plan.limitations.maxClients}</div>
                  <div>Servers: {plan.limitations.maxServers === -1 ? '∞' : plan.limitations.maxServers}</div>
                  <div>Hive: {plan.limitations.hiveAccess ? '✓' : '✗'}</div>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center justify-between pt-2 border-t">
                <Badge variant={plan.isActive ? 'default' : 'secondary'}>
                  {plan.isActive ? 'Active' : 'Inactive'}
                </Badge>
                <div className="flex space-x-1">
                  <Button variant="ghost" size="sm" onClick={() => handleEditPlan(plan)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleDeletePlan(plan.id, plan.name)}
                    className="text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {plans.length === 0 && !loading && (
          <Card className="col-span-full">
            <CardContent className="text-center py-12">
              <Briefcase className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No subscription plans</h3>
              <p className="text-slate-500 mb-4">Create your first subscription plan to get started.</p>
              <Button onClick={handleCreatePlan}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Plan
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create/Edit Plan Dialog */}
      <Dialog open={showPlanDialog} onOpenChange={setShowPlanDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPlan ? 'Edit Subscription Plan' : 'Create New Subscription Plan'}
            </DialogTitle>
            <DialogDescription>
              {editingPlan ? 'Update the subscription plan details' : 'Create a new subscription plan for your customers'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Plan Name *</Label>
                <Input
                  value={planForm.name}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Professional Plan"
                />
              </div>
              <div>
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={planForm.sortOrder}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, sortOrder: e.target.value }))}
                  placeholder="1"
                />
              </div>
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                value={planForm.description}
                onChange={(e) => setPlanForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Perfect for growing businesses..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Price *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-500">$</span>
                  <Input
                    type="number"
                    value={planForm.price}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="99.99"
                    className="pl-8"
                  />
                </div>
              </div>
              <div>
                <Label>Billing Period</Label>
                <select 
                  value={planForm.billingPeriod}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, billingPeriod: e.target.value }))}
                  className="w-full h-10 px-3 rounded-md border border-slate-300"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <Label>Jobs Per Month *</Label>
                <Input
                  type="number"
                  value={planForm.jobsPerMonth}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, jobsPerMonth: e.target.value }))}
                  placeholder="100 (or -1 for unlimited)"
                />
              </div>
            </div>

            {/* Features */}
            <div>
              <Label>Features</Label>
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <Input
                    value={planForm.newFeature}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, newFeature: e.target.value }))}
                    placeholder="Add a feature..."
                    onKeyPress={(e) => e.key === 'Enter' && addFeature()}
                  />
                  <Button type="button" onClick={addFeature}>Add</Button>
                </div>
                <div className="space-y-1">
                  {planForm.features.map((feature, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                      <span className="text-sm">{feature}</span>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => removeFeature(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Limitations */}
            <div>
              <Label>Limitations</Label>
              <div className="grid grid-cols-3 gap-4 mt-2">
                <div>
                  <Label className="text-sm">Max Users</Label>
                  <Input
                    type="number"
                    value={planForm.limitations.maxUsers}
                    onChange={(e) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, maxUsers: e.target.value }
                    }))}
                    placeholder="-1 for unlimited"
                  />
                </div>
                <div>
                  <Label className="text-sm">Max Clients</Label>
                  <Input
                    type="number"
                    value={planForm.limitations.maxClients}
                    onChange={(e) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, maxClients: e.target.value }
                    }))}
                    placeholder="-1 for unlimited"
                  />
                </div>
                <div>
                  <Label className="text-sm">Max Servers</Label>
                  <Input
                    type="number"
                    value={planForm.limitations.maxServers}
                    onChange={(e) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, maxServers: e.target.value }
                    }))}
                    placeholder="-1 for unlimited"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={planForm.limitations.hiveAccess}
                    onCheckedChange={(checked) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, hiveAccess: !!checked }
                    }))}
                  />
                  <Label className="text-sm">Hive Access</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={planForm.limitations.customBranding}
                    onCheckedChange={(checked) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, customBranding: !!checked }
                    }))}
                  />
                  <Label className="text-sm">Custom Branding</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={planForm.limitations.apiAccess}
                    onCheckedChange={(checked) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, apiAccess: !!checked }
                    }))}
                  />
                  <Label className="text-sm">API Access</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={planForm.limitations.advancedReporting}
                    onCheckedChange={(checked) => setPlanForm(prev => ({ 
                      ...prev, 
                      limitations: { ...prev.limitations, advancedReporting: !!checked }
                    }))}
                  />
                  <Label className="text-sm">Advanced Reporting</Label>
                </div>
              </div>
            </div>

            {/* Status Options */}
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={planForm.isPopular}
                  onCheckedChange={(checked) => setPlanForm(prev => ({ ...prev, isPopular: !!checked }))}
                />
                <Label>Mark as Popular</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={planForm.isActive}
                  onCheckedChange={(checked) => setPlanForm(prev => ({ ...prev, isActive: !!checked }))}
                />
                <Label>Active Plan</Label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowPlanDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitPlan} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    {editingPlan ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  editingPlan ? 'Update Plan' : 'Create Plan'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSubscriptionPlans;
