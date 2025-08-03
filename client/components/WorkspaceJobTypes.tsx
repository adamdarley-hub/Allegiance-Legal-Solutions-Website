import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from './ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Briefcase,
  Plus,
  Edit,
  Trash2,
  Save,
  RefreshCw,
  Search,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';

interface JobType {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  estimatedDays: number;
  isRushEligible: boolean;
  isActive: boolean;
  category: 'standard' | 'court' | 'special' | 'urgent';
  productCount?: number;
}

const WorkspaceJobTypes = () => {
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingJobType, setEditingJobType] = useState<JobType | null>(null);
  const [showJobTypeDialog, setShowJobTypeDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const categories = [
    { value: 'standard', label: 'Standard Service', color: '#3b82f6' },
    { value: 'court', label: 'Court Related', color: '#059669' },
    { value: 'special', label: 'Special Service', color: '#dc2626' },
    { value: 'urgent', label: 'Urgent/Emergency', color: '#f59e0b' }
  ];

  // Load job types
  useEffect(() => {
    loadJobTypes();
  }, []);

  const loadJobTypes = async () => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to load job types
      // For now, use mock data
      const mockJobTypes: JobType[] = [
        {
          id: 'all-standard',
          name: 'All Standard',
          description: 'Applies to all standard service types',
          icon: '📋',
          color: '#6b7280',
          estimatedDays: 5,
          isRushEligible: true,
          isActive: true,
          category: 'standard',
          productCount: 5
        },
        {
          id: 'standard-service',
          name: 'Standard Service',
          description: 'Regular process service of legal documents',
          icon: '📄',
          color: '#3b82f6',
          estimatedDays: 5,
          isRushEligible: true,
          isActive: true,
          category: 'standard',
          productCount: 3
        },
        {
          id: 'rush-service',
          name: 'Rush Service',
          description: 'Expedited service within 1-2 business days',
          icon: '⚡',
          color: '#f59e0b',
          estimatedDays: 2,
          isRushEligible: false,
          isActive: true,
          category: 'urgent',
          productCount: 2
        },
        {
          id: 'subpoena',
          name: 'Subpoena Service',
          description: 'Service of subpoenas for court appearances',
          icon: '⚖️',
          color: '#059669',
          estimatedDays: 3,
          isRushEligible: true,
          isActive: true,
          category: 'court',
          productCount: 2
        },
        {
          id: 'citation',
          name: 'Citation Service',
          description: 'Service of citations and court notices',
          icon: '📋',
          color: '#7c3aed',
          estimatedDays: 3,
          isRushEligible: true,
          isActive: true,
          category: 'court',
          productCount: 1
        },
        {
          id: 'notice',
          name: 'Notice Service',
          description: 'Service of various legal notices',
          icon: '📢',
          color: '#ec4899',
          estimatedDays: 4,
          isRushEligible: true,
          isActive: true,
          category: 'standard',
          productCount: 1
        },
        {
          id: 'special',
          name: 'Special Service',
          description: 'Custom or specialized service requirements',
          icon: '🎯',
          color: '#dc2626',
          estimatedDays: 7,
          isRushEligible: false,
          isActive: true,
          category: 'special',
          productCount: 0
        }
      ];
      setJobTypes(mockJobTypes);
    } catch (error) {
      console.error('Failed to load job types:', error);
      toast.error('Failed to load job types');
    } finally {
      setIsLoading(false);
    }
  };

  const saveJobType = async (jobType: JobType) => {
    try {
      // TODO: Implement API call to save job type
      const updatedJobTypes = jobTypes.map(jt => jt.id === jobType.id ? jobType : jt);
      if (!jobTypes.find(jt => jt.id === jobType.id)) {
        updatedJobTypes.push({ ...jobType, id: Date.now().toString(), productCount: 0 });
      }
      setJobTypes(updatedJobTypes);
      setEditingJobType(null);
      setShowJobTypeDialog(false);
      toast.success('Job type saved successfully');
    } catch (error) {
      console.error('Failed to save job type:', error);
      toast.error('Failed to save job type');
    }
  };

  const deleteJobType = async (jobTypeId: string) => {
    try {
      const jobType = jobTypes.find(jt => jt.id === jobTypeId);
      if (jobType && jobType.productCount && jobType.productCount > 0) {
        toast.error(`Cannot delete job type "${jobType.name}" - it has ${jobType.productCount} products assigned`);
        return;
      }
      setJobTypes(prev => prev.filter(jt => jt.id !== jobTypeId));
      toast.success('Job type deleted successfully');
    } catch (error) {
      console.error('Failed to delete job type:', error);
      toast.error('Failed to delete job type');
    }
  };

  const toggleJobTypeStatus = async (jobTypeId: string) => {
    try {
      setJobTypes(prev => prev.map(jt => 
        jt.id === jobTypeId ? { ...jt, isActive: !jt.isActive } : jt
      ));
      toast.success('Job type status updated');
    } catch (error) {
      console.error('Failed to update job type status:', error);
      toast.error('Failed to update job type status');
    }
  };

  const handleEditJobType = (jobType?: JobType) => {
    if (jobType) {
      setEditingJobType(jobType);
    } else {
      setEditingJobType({
        id: '',
        name: '',
        description: '',
        icon: '📄',
        color: '#3b82f6',
        estimatedDays: 5,
        isRushEligible: true,
        isActive: true,
        category: 'standard'
      });
    }
    setShowJobTypeDialog(true);
  };

  const filteredJobTypes = jobTypes.filter(jobType =>
    jobType.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    jobType.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const iconOptions = ['📄', '⚡', '⚖️', '📋', '📢', '🎯', '📝', '🏛️', '📊', '💼', '🔍', '📞', '✉️', '🚛', '⏰'];
  const colorOptions = ['#3b82f6', '#059669', '#dc2626', '#7c3aed', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6', '#ef4444', '#6b7280'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Briefcase className="h-5 w-5 mr-2" />
            Job Types
          </h2>
          <p className="text-slate-600">Define the types of services you offer</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={loadJobTypes} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => handleEditJobType()}>
            <Plus className="h-4 w-4 mr-2" />
            New Job Type
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search job types..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Job Types Table */}
      <Card>
        <CardHeader>
          <CardTitle>Manage Job Types</CardTitle>
          <CardDescription>
            Create and manage the different types of services you provide
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredJobTypes.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Briefcase className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <p>No job types found</p>
              <p className="text-sm">Create job types to define your services</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job Type</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobTypes.map((jobType) => (
                  <TableRow key={jobType.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <div 
                          className="w-8 h-8 rounded-full flex items-center justify-center mr-3 text-white text-sm"
                          style={{ backgroundColor: jobType.color }}
                        >
                          <span>{jobType.icon}</span>
                        </div>
                        <div>
                          <div className="font-medium">{jobType.name}</div>
                          <div className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                            {jobType.description}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className="text-xs"
                        style={{ 
                          borderColor: categories.find(c => c.value === jobType.category)?.color,
                          color: categories.find(c => c.value === jobType.category)?.color
                        }}
                      >
                        {categories.find(c => c.value === jobType.category)?.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm text-slate-600">
                        <Clock className="h-3 w-3 mr-1" />
                        {jobType.estimatedDays} days
                        {jobType.isRushEligible && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            Rush Available
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {jobType.productCount || 0} products
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleJobTypeStatus(jobType.id)}
                        className={`px-2 py-1 text-xs ${
                          jobType.isActive 
                            ? 'text-green-700 bg-green-100 hover:bg-green-200' 
                            : 'text-red-700 bg-red-100 hover:bg-red-200'
                        }`}
                      >
                        {jobType.isActive ? 'Active' : 'Inactive'}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditJobType(jobType)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteJobType(jobType.id)}
                          className="text-red-600 hover:text-red-700"
                          disabled={jobType.productCount && jobType.productCount > 0}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Job Type Edit Dialog */}
      <Dialog open={showJobTypeDialog} onOpenChange={setShowJobTypeDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingJobType?.id ? 'Edit Job Type' : 'Create New Job Type'}
            </DialogTitle>
          </DialogHeader>
          {editingJobType && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="jobTypeName">Job Type Name</Label>
                  <Input
                    id="jobTypeName"
                    value={editingJobType.name}
                    onChange={(e) => setEditingJobType(prev => prev ? { ...prev, name: e.target.value } : null)}
                    placeholder="e.g., Standard Service"
                  />
                </div>
                <div>
                  <Label htmlFor="jobTypeCategory">Category</Label>
                  <Select
                    value={editingJobType.category}
                    onValueChange={(value) => setEditingJobType(prev => prev ? { ...prev, category: value as any } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="jobTypeDescription">Description</Label>
                <Textarea
                  id="jobTypeDescription"
                  value={editingJobType.description}
                  onChange={(e) => setEditingJobType(prev => prev ? { ...prev, description: e.target.value } : null)}
                  placeholder="Describe this type of service"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="jobTypeIcon">Icon</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {iconOptions.map(icon => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setEditingJobType(prev => prev ? { ...prev, icon } : null)}
                        className={`w-8 h-8 rounded border text-lg hover:bg-slate-100 ${
                          editingJobType.icon === icon ? 'border-blue-500 bg-blue-50' : 'border-slate-300'
                        }`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Color</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {colorOptions.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setEditingJobType(prev => prev ? { ...prev, color } : null)}
                        className={`w-6 h-6 rounded-full border-2 ${
                          editingJobType.color === color ? 'border-slate-800' : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="estimatedDays">Estimated Days</Label>
                  <Input
                    id="estimatedDays"
                    type="number"
                    min="1"
                    max="30"
                    value={editingJobType.estimatedDays}
                    onChange={(e) => setEditingJobType(prev => prev ? { 
                      ...prev, 
                      estimatedDays: parseInt(e.target.value) || 1 
                    } : null)}
                  />
                </div>
                <div className="flex items-center space-x-4 pt-6">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={editingJobType.isRushEligible}
                      onChange={(e) => setEditingJobType(prev => prev ? { ...prev, isRushEligible: e.target.checked } : null)}
                      className="rounded"
                    />
                    <span className="text-sm">Rush Eligible</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={editingJobType.isActive}
                      onChange={(e) => setEditingJobType(prev => prev ? { ...prev, isActive: e.target.checked } : null)}
                      className="rounded"
                    />
                    <span className="text-sm">Active</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowJobTypeDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={() => editingJobType && saveJobType(editingJobType)}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Job Type
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceJobTypes;
