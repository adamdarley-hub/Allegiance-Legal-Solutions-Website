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
  Tags,
  Plus,
  Edit,
  Trash2,
  Save,
  RefreshCw,
  Search
} from 'lucide-react';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  emoji: string;
  isActive: boolean;
  productCount?: number;
}

const WorkspaceCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Load categories
  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/categories');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success) {
        setCategories(data.categories || []);
      } else {
        throw new Error(data.error || 'Failed to load categories');
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
      toast.error('Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  };

  const saveCategory = async (category: Category) => {
    try {
      const isEdit = !!category.id && categories.find(c => c.id === category.id);
      const url = isEdit ? `/api/categories/${category.id}` : '/api/categories/create';
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(category),
      });

      if (!response.ok) throw new Error('Failed to save category');

      const data = await response.json();
      if (data.success) {
        await loadCategories(); // Reload the list
        setEditingCategory(null);
        setShowCategoryDialog(false);
        toast.success('Category saved successfully');
      } else {
        throw new Error(data.error || 'Failed to save category');
      }
    } catch (error) {
      console.error('Failed to save category:', error);
      toast.error('Failed to save category');
    }
  };

  const deleteCategory = async (categoryId: string) => {
    try {
      const category = categories.find(c => c.id === categoryId);
      if (category && category.productCount && category.productCount > 0) {
        toast.error(`Cannot delete category "${category.name}" - it has ${category.productCount} products assigned`);
        return;
      }

      const response = await fetch(`/api/categories/${categoryId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete category');

      const data = await response.json();
      if (data.success) {
        await loadCategories(); // Reload the list
        toast.success('Category deleted successfully');
      } else {
        throw new Error(data.error || 'Failed to delete category');
      }
    } catch (error) {
      console.error('Failed to delete category:', error);
      toast.error('Failed to delete category');
    }
  };

  const toggleCategoryStatus = async (categoryId: string) => {
    try {
      setCategories(prev => prev.map(c => 
        c.id === categoryId ? { ...c, isActive: !c.isActive } : c
      ));
      toast.success('Category status updated');
    } catch (error) {
      console.error('Failed to update category status:', error);
      toast.error('Failed to update category status');
    }
  };

  const handleEditCategory = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
    } else {
      setEditingCategory({
        id: '',
        name: '',
        description: '',
        color: '#3b82f6',
        emoji: '📦',
        isActive: true
      });
    }
    setShowCategoryDialog(true);
  };

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const emojiOptions = ['⚖️', '📄', '📮', '🔍', '📦', '💼', '📊', '🏛️', '📝', '🔧', '💰', '📱', '🌐', '🚛', '📞', '✉️'];
  const colorOptions = ['#3b82f6', '#059669', '#dc2626', '#7c3aed', '#6b7280', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6', '#ef4444'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Tags className="h-5 w-5 mr-2" />
            Product Categories
          </h2>
          <p className="text-slate-600">Organize your products and services into categories</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={loadCategories} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => handleEditCategory()}>
            <Plus className="h-4 w-4 mr-2" />
            New Category
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search categories..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Categories Table */}
      <Card>
        <CardHeader>
          <CardTitle>Manage Categories</CardTitle>
          <CardDescription>
            Create and organize categories for your products and services
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredCategories.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Tags className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <p>No categories found</p>
              <p className="text-sm">Create categories to organize your products</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell>
                      <div className="flex items-center">
                        <div 
                          className="w-8 h-8 rounded-full flex items-center justify-center mr-3 text-white"
                          style={{ backgroundColor: category.color }}
                        >
                          <span>{category.emoji}</span>
                        </div>
                        <div>
                          <div className="font-medium">{category.name}</div>
                          <div className="text-xs text-slate-500">ID: {category.id}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="text-sm text-slate-600 line-clamp-2">
                          {category.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {category.productCount || 0} products
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleCategoryStatus(category.id)}
                        className={`px-2 py-1 text-xs ${
                          category.isActive 
                            ? 'text-green-700 bg-green-100 hover:bg-green-200' 
                            : 'text-red-700 bg-red-100 hover:bg-red-200'
                        }`}
                      >
                        {category.isActive ? 'Active' : 'Inactive'}
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditCategory(category)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteCategory(category.id)}
                          className="text-red-600 hover:text-red-700"
                          disabled={category.productCount && category.productCount > 0}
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

      {/* Category Edit Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingCategory?.id ? 'Edit Category' : 'Create New Category'}
            </DialogTitle>
          </DialogHeader>
          {editingCategory && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="categoryName">Category Name</Label>
                  <Input
                    id="categoryName"
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory(prev => prev ? { ...prev, name: e.target.value } : null)}
                    placeholder="e.g., Court Filing"
                  />
                </div>
                <div>
                  <Label htmlFor="categoryEmoji">Icon</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {emojiOptions.map(emoji => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setEditingCategory(prev => prev ? { ...prev, emoji } : null)}
                        className={`w-8 h-8 rounded border text-lg hover:bg-slate-100 ${
                          editingCategory.emoji === emoji ? 'border-blue-500 bg-blue-50' : 'border-slate-300'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="categoryDescription">Description</Label>
                <Textarea
                  id="categoryDescription"
                  value={editingCategory.description}
                  onChange={(e) => setEditingCategory(prev => prev ? { ...prev, description: e.target.value } : null)}
                  placeholder="Describe what types of products belong in this category"
                  rows={3}
                />
              </div>

              <div>
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {colorOptions.map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setEditingCategory(prev => prev ? { ...prev, color } : null)}
                      className={`w-8 h-8 rounded-full border-2 ${
                        editingCategory.color === color ? 'border-slate-800' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="categoryActive"
                  checked={editingCategory.isActive}
                  onChange={(e) => setEditingCategory(prev => prev ? { ...prev, isActive: e.target.checked } : null)}
                  className="rounded"
                />
                <Label htmlFor="categoryActive">Active (available for use)</Label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowCategoryDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={() => editingCategory && saveCategory(editingCategory)}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Category
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceCategories;
