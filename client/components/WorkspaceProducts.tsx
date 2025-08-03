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
  DialogTrigger,
} from './ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Package,
  Plus,
  Edit,
  Trash2,
  Save,
  RefreshCw,
  Search
} from 'lucide-react';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  description: string;
  cost: number;
  jobTypes: string[];
  category: 'service' | 'filing' | 'delivery' | 'research' | 'other';
  isActive: boolean;
}

const WorkspaceProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [jobTypes, setJobTypes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductDialog, setShowProductDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Quick add states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newJobTypeName, setNewJobTypeName] = useState('');



  // Load all data
  useEffect(() => {
    loadProducts();
    loadCategories();
    loadJobTypes();
  }, []);

  const loadCategories = async () => {
    try {
      // TODO: Implement API call - for now use mock data
      const mockCategories = [
        { id: 'service', name: 'Service Add-on', emoji: '⚖️', color: '#3b82f6' },
        { id: 'filing', name: 'Filing/Court', emoji: '📄', color: '#059669' },
        { id: 'delivery', name: 'Delivery Method', emoji: '📮', color: '#dc2626' },
        { id: 'research', name: 'Research/Investigation', emoji: '🔍', color: '#7c3aed' },
        { id: 'other', name: 'Other', emoji: '📦', color: '#6b7280' }
      ];
      setCategories(mockCategories);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadJobTypes = async () => {
    try {
      // TODO: Implement API call - for now use mock data
      const mockJobTypes = [
        { id: 'all-standard', name: 'All Standard', icon: '📋' },
        { id: 'standard-service', name: 'Standard Service', icon: '📄' },
        { id: 'rush-service', name: 'Rush Service', icon: '⚡' },
        { id: 'subpoena', name: 'Subpoena Service', icon: '⚖️' },
        { id: 'citation', name: 'Citation Service', icon: '📋' },
        { id: 'notice', name: 'Notice Service', icon: '📢' },
        { id: 'special', name: 'Special Service', icon: '🎯' }
      ];
      setJobTypes(mockJobTypes);
    } catch (error) {
      console.error('Failed to load job types:', error);
    }
  };

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to load products
      // For now, use mock data
      const mockProducts: Product[] = [
        {
          id: 'skip-tracing',
          name: 'Skip Tracing',
          description: 'Advanced address research and location services',
          cost: 25.00,
          jobTypes: ['All Standard'],
          category: 'research',
          isActive: true
        },
        {
          id: 'mailing',
          name: 'Certified Mailing',
          description: 'Certified mail service with tracking',
          cost: 15.00,
          jobTypes: ['Standard Service', 'Notice Service'],
          category: 'delivery',
          isActive: true
        },
        {
          id: 'witness-fee',
          name: 'Witness Fee',
          description: 'Court appearance and witness testimony',
          cost: 100.00,
          jobTypes: ['Subpoena Service'],
          category: 'service',
          isActive: true
        },
        {
          id: 'efile-return',
          name: 'eFile Return Service',
          description: 'Electronic filing and return of documents',
          cost: 10.00,
          jobTypes: ['Standard Service', 'Citation Service'],
          category: 'filing',
          isActive: true
        },
        {
          id: 'printing-1-25',
          name: 'Printing 1-25 Pages',
          description: 'Document printing service for small documents',
          cost: 5.00,
          jobTypes: ['All Standard'],
          category: 'other',
          isActive: true
        },
        {
          id: 'printing-25-plus',
          name: 'Printing 25+ Pages',
          description: 'Document printing service for large documents',
          cost: 0.25,
          jobTypes: ['All Standard'],
          category: 'other',
          isActive: true
        },
        {
          id: 'same-day-rush',
          name: 'Same Day Rush',
          description: 'Emergency same-day service completion',
          cost: 150.00,
          jobTypes: ['Rush Service'],
          category: 'service',
          isActive: true
        }
      ];
      setProducts(mockProducts);
    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  const saveProduct = async (product: Product) => {
    try {
      // TODO: Implement API call to save product
      const updatedProducts = products.map(p => p.id === product.id ? product : p);
      if (!products.find(p => p.id === product.id)) {
        updatedProducts.push({ ...product, id: Date.now().toString() });
      }
      setProducts(updatedProducts);
      setEditingProduct(null);
      setShowProductDialog(false);
      toast.success('Product saved successfully');
    } catch (error) {
      console.error('Failed to save product:', error);
      toast.error('Failed to save product');
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      setProducts(prev => prev.filter(p => p.id !== productId));
      toast.success('Product deleted successfully');
    } catch (error) {
      console.error('Failed to delete product:', error);
      toast.error('Failed to delete product');
    }
  };

  const toggleProductStatus = async (productId: string) => {
    try {
      setProducts(prev => prev.map(p => 
        p.id === productId ? { ...p, isActive: !p.isActive } : p
      ));
      toast.success('Product status updated');
    } catch (error) {
      console.error('Failed to update product status:', error);
      toast.error('Failed to update product status');
    }
  };

  const getCategoryIcon = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.emoji || '📦';
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || categoryId;
  };

  const quickAddCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      const newCategory = {
        id: newCategoryName.toLowerCase().replace(/\s+/g, '-'),
        name: newCategoryName,
        emoji: '📦',
        color: '#6b7280'
      };
      setCategories(prev => [...prev, newCategory]);

      // Update editing product with new category
      if (editingProduct) {
        setEditingProduct(prev => prev ? { ...prev, category: newCategory.id } : null);
      }

      setNewCategoryName('');
      toast.success(`Category "${newCategoryName}" created`);
    } catch (error) {
      toast.error('Failed to create category');
    }
  };

  const quickAddJobType = async () => {
    if (!newJobTypeName.trim()) return;

    try {
      const newJobType = {
        id: newJobTypeName.toLowerCase().replace(/\s+/g, '-'),
        name: newJobTypeName,
        icon: '📄'
      };
      setJobTypes(prev => [...prev, newJobType]);

      // Update editing product with new job type
      if (editingProduct) {
        setEditingProduct(prev => prev ? {
          ...prev,
          jobTypes: [...prev.jobTypes, newJobTypeName]
        } : null);
      }

      setNewJobTypeName('');
      toast.success(`Job type "${newJobTypeName}" created`);
    } catch (error) {
      toast.error('Failed to create job type');
    }
  };

  const handleEditProduct = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
    } else {
      setEditingProduct({
        id: '',
        name: '',
        description: '',
        cost: 0,
        jobTypes: [],
        category: 'other',
        isActive: true
      });
    }
    setShowProductDialog(true);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getCategoryName(product.category).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Package className="h-5 w-5 mr-2" />
            Service Products
          </h2>
          <p className="text-slate-600">Manage additional services and add-ons for your jobs</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={loadProducts} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => handleEditProduct()}>
            <Plus className="h-4 w-4 mr-2" />
            New Product
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Products Table */}
      <Card>
        <CardHeader>
          <CardTitle>Available Products & Services</CardTitle>
          <CardDescription>
            Configure additional services that can be added to jobs beyond base and rush pricing
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredProducts.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Package className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <p>No products configured</p>
              <p className="text-sm">Create products to offer additional services</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Job Types</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <span className="mr-2">{getCategoryIcon(product.category)}</span>
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-xs text-slate-500">
                            {getCategoryName(product.category)}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="text-sm text-slate-600 line-clamp-2">
                          {product.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">${product.cost.toFixed(2)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {product.jobTypes.slice(0, 2).map((type) => (
                          <Badge key={type} variant="outline" className="text-xs">
                            {type}
                          </Badge>
                        ))}
                        {product.jobTypes.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{product.jobTypes.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleProductStatus(product.id)}
                        className={`px-2 py-1 text-xs ${
                          product.isActive 
                            ? 'text-green-700 bg-green-100 hover:bg-green-200' 
                            : 'text-red-700 bg-red-100 hover:bg-red-200'
                        }`}
                      >
                        {product.isActive ? 'Active' : 'Inactive'}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditProduct(product)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteProduct(product.id)}
                          className="text-red-600 hover:text-red-700"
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

      {/* Product Edit Dialog */}
      <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProduct?.id ? 'Edit Product' : 'Create New Product'}
            </DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="productName">Product Name</Label>
                  <Input
                    id="productName"
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct(prev => prev ? { ...prev, name: e.target.value } : null)}
                    placeholder="e.g., Skip Tracing"
                  />
                </div>
                <div>
                  <Label htmlFor="productCategory">Category</Label>
                  <Select
                    value={editingProduct.category}
                    onValueChange={(value) => setEditingProduct(prev => prev ? { ...prev, category: value } : null)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>
                          <div className="flex items-center">
                            <span className="mr-2">{cat.emoji}</span>
                            {cat.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Quick Add Category */}
                  <div className="flex items-center space-x-2 mt-2">
                    <Input
                      placeholder="Quick add category..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="text-sm"
                      onKeyPress={(e) => e.key === 'Enter' && quickAddCategory()}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={quickAddCategory}
                      disabled={!newCategoryName.trim()}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                  </div>
                  {newCategoryName.trim() && (
                    <p className="text-xs text-blue-600 mt-1">
                      ✨ Create new category: "{newCategoryName}"
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="productDescription">Description</Label>
                <Textarea
                  id="productDescription"
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct(prev => prev ? { ...prev, description: e.target.value } : null)}
                  placeholder="Describe what this product/service includes"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="productCost">Cost ($)</Label>
                <Input
                  id="productCost"
                  type="number"
                  step="0.01"
                  value={editingProduct.cost}
                  onChange={(e) => setEditingProduct(prev => prev ? { 
                    ...prev, 
                    cost: parseFloat(e.target.value) || 0 
                  } : null)}
                />
              </div>

              <div>
                <Label>Applicable Job Types</Label>
                <div className="grid grid-cols-2 gap-2 mt-2 max-h-32 overflow-y-auto border rounded p-2">
                  {jobTypes.map(type => (
                    <label key={type.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={editingProduct.jobTypes.includes(type.name)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setEditingProduct(prev => {
                            if (!prev) return null;
                            const newJobTypes = checked
                              ? [...prev.jobTypes, type.name]
                              : prev.jobTypes.filter(t => t !== type.name);
                            return { ...prev, jobTypes: newJobTypes };
                          });
                        }}
                        className="rounded"
                      />
                      <span className="text-sm flex items-center">
                        <span className="mr-1">{type.icon}</span>
                        {type.name}
                      </span>
                    </label>
                  ))}
                </div>

                {/* Quick Add Job Type */}
                <div className="flex items-center space-x-2 mt-2">
                  <Input
                    placeholder="Quick add job type..."
                    value={newJobTypeName}
                    onChange={(e) => setNewJobTypeName(e.target.value)}
                    className="text-sm"
                    onKeyPress={(e) => e.key === 'Enter' && quickAddJobType()}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={quickAddJobType}
                    disabled={!newJobTypeName.trim()}
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add
                  </Button>
                </div>
                {newJobTypeName.trim() && (
                  <p className="text-xs text-blue-600 mt-1">
                    ✨ Create new job type: "{newJobTypeName}"
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="productActive"
                  checked={editingProduct.isActive}
                  onChange={(e) => setEditingProduct(prev => prev ? { ...prev, isActive: e.target.checked } : null)}
                  className="rounded"
                />
                <Label htmlFor="productActive">Active (available for selection)</Label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowProductDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={() => editingProduct && saveProduct(editingProduct)}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Product
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceProducts;
