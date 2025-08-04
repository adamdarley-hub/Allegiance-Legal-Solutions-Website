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
  Users,
  Plus,
  Search,
  MoreHorizontal,
  User,
  Building,
  Shield,
  Activity,
  RefreshCw,
  Eye,
  Edit,
  Trash2,
  Crown,
  UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { logAuditEvent, validateSession, auditAdminAction } from '../../utils/soc2Security';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  workspaceId: string | null;
  status: string;
  isVerified: boolean;
  permissions: string[];
  createdAt: string;
  lastLoginAt: string | null;
}

interface Workspace {
  id: string;
  firmName: string;
  slug: string;
}

const USER_ROLES = {
  PLATFORM_ADMIN: 'platform_admin',
  WORKSPACE_OWNER: 'workspace_owner',
  WORKSPACE_ADMIN: 'workspace_admin', 
  WORKSPACE_USER: 'workspace_user',
  CLIENT: 'client',
  PROCESS_SERVER: 'process_server'
};

const ROLE_LABELS = {
  [USER_ROLES.PLATFORM_ADMIN]: 'Platform Admin',
  [USER_ROLES.WORKSPACE_OWNER]: 'Workspace Owner',
  [USER_ROLES.WORKSPACE_ADMIN]: 'Workspace Admin',
  [USER_ROLES.WORKSPACE_USER]: 'Workspace User',
  [USER_ROLES.CLIENT]: 'Client (Attorney/Legal)',
  [USER_ROLES.PROCESS_SERVER]: 'Process Server'
};

const ROLE_DESCRIPTIONS = {
  [USER_ROLES.PLATFORM_ADMIN]: 'Platform owner - can create/manage all workspaces',
  [USER_ROLES.WORKSPACE_OWNER]: 'Process service firm owner - manages their workspace',
  [USER_ROLES.WORKSPACE_ADMIN]: 'Firm administrator - manages workspace operations',
  [USER_ROLES.WORKSPACE_USER]: 'Firm employee - basic workspace access',
  [USER_ROLES.CLIENT]: 'Attorney/Legal staff - the workspace owner\'s clients',
  [USER_ROLES.PROCESS_SERVER]: 'Process server - performs actual service work'
};

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Create user dialog state
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [userForm, setUserForm] = useState({
    email: '',
    name: '',
    role: '',
    workspaceId: '',
    phone: '',
    password: '',
    sendCredentials: true
  });

  // Load data on mount
  useEffect(() => {
    loadUsers();
    loadWorkspaces();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/users');
      const result = await response.json();
      
      if (result.success) {
        setUsers(result.users);
      } else {
        toast.error('Failed to load users');
      }
    } catch (error) {
      console.error('Failed to load users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const loadWorkspaces = async () => {
    try {
      const response = await fetch('/api/workspaces');
      const result = await response.json();
      
      if (result.success) {
        setWorkspaces(result.workspaces);
      }
    } catch (error) {
      console.error('Failed to load workspaces:', error);
    }
  };

  // Filter users
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = !searchTerm || 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
      
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter(u => u.status === 'active').length;
    const platformAdmins = users.filter(u => u.role === USER_ROLES.PLATFORM_ADMIN).length;
    const workspaceOwners = users.filter(u => u.role === USER_ROLES.WORKSPACE_OWNER).length;
    
    return {
      total,
      active,
      platformAdmins,
      workspaceOwners
    };
  }, [users]);

  // Create user
  const handleCreateUser = async () => {
    if (!userForm.email || !userForm.name || !userForm.role) {
      toast.error('Please fill in all required fields');
      return;
    }

    // Workspace validation
    if ([USER_ROLES.WORKSPACE_OWNER, USER_ROLES.WORKSPACE_ADMIN, USER_ROLES.WORKSPACE_USER, USER_ROLES.CLIENT].includes(userForm.role) && !userForm.workspaceId) {
      toast.error('Please select a workspace for this role');
      return;
    }

    setIsCreating(true);
    try {
      const userData = {
        ...userForm,
        workspaceId: [USER_ROLES.PLATFORM_ADMIN, USER_ROLES.PROCESS_SERVER].includes(userForm.role) ? null : userForm.workspaceId
      };

      const response = await fetch('/api/users/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create user');
      }

      const result = await response.json();
      if (result.success) {
        toast.success('User created successfully');
        setUserForm({
          email: '',
          name: '',
          role: '',
          workspaceId: '',
          phone: '',
          password: '',
          sendCredentials: true
        });
        setShowCreateDialog(false);
        loadUsers();
      } else {
        throw new Error(result.error || 'Failed to create user');
      }
    } catch (error) {
      console.error('Failed to create user:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create user');
    } finally {
      setIsCreating(false);
    }
  };

  // Delete user
  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast.success('User deleted successfully');
        loadUsers();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to delete user');
      }
    } catch (error) {
      toast.error('Failed to delete user');
    }
  };

  // Get workspace name
  const getWorkspaceName = (workspaceId: string | null) => {
    if (!workspaceId) return 'Platform Level';
    const workspace = workspaces.find(w => w.id === workspaceId);
    return workspace ? workspace.firmName : workspaceId;
  };

  // Get role color
  const getRoleColor = (role: string) => {
    switch (role) {
      case USER_ROLES.PLATFORM_ADMIN: return 'bg-purple-100 text-purple-800';
      case USER_ROLES.WORKSPACE_OWNER: return 'bg-blue-100 text-blue-800';
      case USER_ROLES.WORKSPACE_ADMIN: return 'bg-green-100 text-green-800';
      case USER_ROLES.WORKSPACE_USER: return 'bg-gray-100 text-gray-800';
      case USER_ROLES.CLIENT: return 'bg-orange-100 text-orange-800';
      case USER_ROLES.PROCESS_SERVER: return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-slate-600">Manage all platform users across workspaces and roles</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create User
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
              <DialogDescription>
                Add a new user to the platform with specific role and permissions
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Name *</Label>
                  <Input
                    value={userForm.name}
                    onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="John Smith"
                  />
                </div>
                <div>
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="john@example.com"
                  />
                </div>
              </div>
              
              <div>
                <Label>Role *</Label>
                <Select 
                  value={userForm.role} 
                  onValueChange={(value) => setUserForm(prev => ({ ...prev, role: value, workspaceId: '' }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select user role" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        <div>
                          <div className="font-medium">{label}</div>
                          <div className="text-sm text-slate-500">{ROLE_DESCRIPTIONS[value]}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Workspace selection for workspace-specific roles */}
              {[USER_ROLES.WORKSPACE_OWNER, USER_ROLES.WORKSPACE_ADMIN, USER_ROLES.WORKSPACE_USER, USER_ROLES.CLIENT].includes(userForm.role) && (
                <div>
                  <Label>Workspace *</Label>
                  <Select 
                    value={userForm.workspaceId} 
                    onValueChange={(value) => setUserForm(prev => ({ ...prev, workspaceId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select workspace" />
                    </SelectTrigger>
                    <SelectContent>
                      {workspaces.map(workspace => (
                        <SelectItem key={workspace.id} value={workspace.id}>
                          {workspace.firmName} (/{workspace.slug})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label>Phone</Label>
                <Input
                  value={userForm.phone}
                  onChange={(e) => setUserForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="(555) 123-4567"
                />
              </div>

              <div>
                <Label>Password (optional)</Label>
                <Input
                  type="password"
                  value={userForm.password}
                  onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Leave blank to auto-generate"
                />
                <p className="text-sm text-slate-500 mt-1">
                  If left blank, a secure password will be generated automatically
                </p>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateUser} disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create User'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Users</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Users</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Activity className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Platform Admins</p>
                <p className="text-2xl font-bold text-purple-600">{stats.platformAdmins}</p>
              </div>
              <Crown className="h-8 w-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Workspace Owners</p>
                <p className="text-2xl font-bold text-blue-600">{stats.workspaceOwners}</p>
              </div>
              <Building className="h-8 w-8 text-blue-400" />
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
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={loadUsers} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>
            Manage all platform users, their roles, and workspace assignments
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span>Loading users...</span>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Workspace</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Login</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-sm text-slate-500">{user.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getRoleColor(user.role)}>
                          {ROLE_LABELS[user.role] || user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{getWorkspaceName(user.workspaceId)}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Badge className={getStatusColor(user.status)}>
                            {user.status}
                          </Badge>
                          {user.isVerified && (
                            <UserCheck className="h-4 w-4 text-green-500" title="Verified" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-slate-500">
                          {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                        </span>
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
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit User
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Shield className="mr-2 h-4 w-4" />
                              Manage Permissions
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteUser(user.id, user.name)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              
              {filteredUsers.length === 0 && (
                <div className="text-center py-8">
                  <User className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-slate-900 mb-2">No users found</h3>
                  <p className="text-slate-500 mb-4">
                    {searchTerm || roleFilter !== 'all' || statusFilter !== 'all'
                      ? 'No users match your current filters.' 
                      : 'Get started by creating your first user.'}
                  </p>
                  {!searchTerm && roleFilter === 'all' && statusFilter === 'all' && (
                    <Button onClick={() => setShowCreateDialog(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create First User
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

export default AdminUsers;
