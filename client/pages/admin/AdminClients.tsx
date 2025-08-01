import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { 
  Building, 
  Mail, 
  Phone, 
  MapPin, 
  DollarSign,
  Briefcase,
  Plus,
  Eye,
  Edit,
  MoreHorizontal
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';

// Mock client data
const mockClients = [
  {
    id: 'client-1',
    name: 'Smith & Associates',
    contactName: 'John Smith',
    email: 'john@smithlaw.com',
    phone: '(555) 123-4567',
    address: '123 Legal Ave, Law City, LC 12345',
    status: 'Active',
    totalJobs: 23,
    activeJobs: 8,
    totalRevenue: 5240.00,
    joinDate: '2023-06-15',
    lastJobDate: '2024-01-08'
  },
  {
    id: 'client-2',
    name: 'Johnson Law Group',
    contactName: 'Sarah Johnson',
    email: 'sarah@johnsonlaw.com',
    phone: '(555) 234-5678',
    address: '456 Justice Blvd, Legal Town, LT 23456',
    status: 'Active',
    totalJobs: 18,
    activeJobs: 5,
    totalRevenue: 4180.00,
    joinDate: '2023-08-22',
    lastJobDate: '2024-01-10'
  },
  {
    id: 'client-3',
    name: 'Davis & Partners',
    contactName: 'Michael Davis',
    email: 'mike@davispartners.com',
    phone: '(555) 345-6789',
    address: '789 Court St, Attorney City, AC 34567',
    status: 'Active',
    totalJobs: 15,
    activeJobs: 3,
    totalRevenue: 3650.00,
    joinDate: '2023-09-10',
    lastJobDate: '2024-01-05'
  },
  {
    id: 'client-4',
    name: 'Wilson Legal',
    contactName: 'Amanda Wilson',
    email: 'amanda@wilsonlegal.com',
    phone: '(555) 456-7890',
    address: '321 Lawyer Lane, Legal Heights, LH 45678',
    status: 'Inactive',
    totalJobs: 12,
    activeJobs: 0,
    totalRevenue: 2890.00,
    joinDate: '2023-05-03',
    lastJobDate: '2023-12-15'
  }
];

const AdminClients = () => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Inactive':
        return 'bg-gray-100 text-gray-800';
      case 'Suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Client Management</h1>
          <p className="text-slate-600">Manage your law firm clients and their accounts</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Client
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Clients</p>
                <p className="text-2xl font-bold">47</p>
              </div>
              <Building className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Clients</p>
                <p className="text-2xl font-bold text-green-600">43</p>
              </div>
              <Building className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Revenue</p>
                <p className="text-2xl font-bold">$45,230</p>
              </div>
              <DollarSign className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Revenue</p>
                <p className="text-2xl font-bold">$962</p>
              </div>
              <DollarSign className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Client Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {mockClients.map((client) => (
          <Card key={client.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-blue-100 text-blue-700">
                      {client.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{client.name}</CardTitle>
                    <CardDescription>{client.contactName}</CardDescription>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={getStatusColor(client.status)}>
                    {client.status}
                  </Badge>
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
                        Edit Client
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Mail className="mr-2 h-4 w-4" />
                        Send Message
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Contact Info */}
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-slate-600">
                    <Mail className="mr-2 h-4 w-4" />
                    {client.email}
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <Phone className="mr-2 h-4 w-4" />
                    {client.phone}
                  </div>
                  <div className="flex items-start text-sm text-slate-600">
                    <MapPin className="mr-2 h-4 w-4 mt-0.5" />
                    <span className="line-clamp-2">{client.address}</span>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 pt-3 border-t">
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Briefcase className="h-4 w-4 text-blue-600" />
                    </div>
                    <p className="text-lg font-semibold">{client.totalJobs}</p>
                    <p className="text-xs text-slate-500">Total Jobs</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Briefcase className="h-4 w-4 text-green-600" />
                    </div>
                    <p className="text-lg font-semibold text-green-600">{client.activeJobs}</p>
                    <p className="text-xs text-slate-500">Active</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <DollarSign className="h-4 w-4 text-slate-600" />
                    </div>
                    <p className="text-lg font-semibold">${client.totalRevenue.toLocaleString()}</p>
                    <p className="text-xs text-slate-500">Revenue</p>
                  </div>
                </div>

                {/* Dates */}
                <div className="pt-3 border-t text-xs text-slate-500">
                  <p>Joined: {new Date(client.joinDate).toLocaleDateString()}</p>
                  <p>Last Job: {new Date(client.lastJobDate).toLocaleDateString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Load More */}
      <div className="text-center">
        <Button variant="outline">Load More Clients</Button>
      </div>
    </div>
  );
};

export default AdminClients;
