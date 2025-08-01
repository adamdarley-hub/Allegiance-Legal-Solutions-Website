import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { 
  User, 
  MapPin, 
  Phone, 
  Mail,
  Calendar,
  Activity,
  CheckCircle,
  Clock,
  Plus,
  Edit,
  MoreHorizontal,
  TrendingUp,
  Briefcase
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';

// Mock server data
const mockServers = [
  {
    id: 'server-1',
    name: 'Mike Johnson',
    email: 'mike@servemanager.com',
    phone: '(555) 987-6543',
    location: 'Downtown District',
    coverage: ['Downtown', 'Midtown', 'Financial District'],
    status: 'Active',
    activeJobs: 8,
    completedJobs: 245,
    completionRate: 94,
    avgCompletionTime: 2.8,
    rating: 4.9,
    joinDate: '2023-03-15',
    lastActive: '2024-01-10 15:30',
    earnings: 18450.00
  },
  {
    id: 'server-2',
    name: 'Sarah Davis',
    email: 'sarah@servemanager.com',
    phone: '(555) 876-5432',
    location: 'Westside Area',
    coverage: ['Westside', 'Riverside', 'Hillcrest'],
    status: 'Active',
    activeJobs: 6,
    completedJobs: 189,
    completionRate: 97,
    avgCompletionTime: 2.3,
    rating: 4.8,
    joinDate: '2023-05-22',
    lastActive: '2024-01-10 14:45',
    earnings: 14250.00
  },
  {
    id: 'server-3',
    name: 'Tom Wilson',
    email: 'tom@servemanager.com',
    phone: '(555) 765-4321',
    location: 'Eastside Region',
    coverage: ['Eastside', 'Industrial', 'Airport'],
    status: 'Active',
    activeJobs: 5,
    completedJobs: 156,
    completionRate: 89,
    avgCompletionTime: 3.5,
    rating: 4.6,
    joinDate: '2023-07-10',
    lastActive: '2024-01-10 16:20',
    earnings: 11780.00
  },
  {
    id: 'server-4',
    name: 'Lisa Chen',
    email: 'lisa@servemanager.com',
    phone: '(555) 654-3210',
    location: 'Northside Zone',
    coverage: ['Northside', 'University', 'Suburbs'],
    status: 'Active',
    activeJobs: 4,
    completedJobs: 134,
    completionRate: 92,
    avgCompletionTime: 2.9,
    rating: 4.7,
    joinDate: '2023-08-18',
    lastActive: '2024-01-10 13:15',
    earnings: 10120.00
  },
  {
    id: 'server-5',
    name: 'Mark Roberts',
    email: 'mark@servemanager.com',
    phone: '(555) 543-2109',
    location: 'Southside District',
    coverage: ['Southside', 'Commercial', 'Harbor'],
    status: 'Offline',
    activeJobs: 0,
    completedJobs: 98,
    completionRate: 87,
    avgCompletionTime: 3.8,
    rating: 4.4,
    joinDate: '2023-09-25',
    lastActive: '2024-01-08 11:30',
    earnings: 7380.00
  }
];

const AdminServers = () => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Offline':
        return 'bg-gray-100 text-gray-800';
      case 'Busy':
        return 'bg-yellow-100 text-yellow-800';
      case 'Suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4.8) return 'text-green-600';
    if (rating >= 4.5) return 'text-blue-600';
    if (rating >= 4.0) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Process Servers</h1>
          <p className="text-slate-600">Manage your network of process servers</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Server
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Servers</p>
                <p className="text-2xl font-bold">8</p>
              </div>
              <User className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Now</p>
                <p className="text-2xl font-bold text-green-600">6</p>
              </div>
              <Activity className="h-8 w-8 text-green-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Completion</p>
                <p className="text-2xl font-bold">91%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Time</p>
                <p className="text-2xl font-bold">2.9d</p>
              </div>
              <Clock className="h-8 w-8 text-slate-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Server Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {mockServers.map((server) => (
          <Card key={server.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-blue-100 text-blue-700">
                      {server.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">{server.name}</CardTitle>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(server.status)}>
                        {server.status}
                      </Badge>
                      <span className={`text-sm font-medium ${getRatingColor(server.rating)}`}>
                        ★ {server.rating}
                      </span>
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Server
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Mail className="mr-2 h-4 w-4" />
                      Send Message
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Calendar className="mr-2 h-4 w-4" />
                      View Schedule
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Contact Info */}
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-slate-600">
                    <Mail className="mr-2 h-4 w-4" />
                    {server.email}
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <Phone className="mr-2 h-4 w-4" />
                    {server.phone}
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <MapPin className="mr-2 h-4 w-4" />
                    {server.location}
                  </div>
                </div>

                {/* Coverage Areas */}
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">Coverage Areas</p>
                  <div className="flex flex-wrap gap-1">
                    {server.coverage.map((area, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {area}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Performance Stats */}
                <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Active Jobs</span>
                      <span className="font-semibold text-blue-600">{server.activeJobs}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Completed</span>
                      <span className="font-semibold">{server.completedJobs}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Success Rate</span>
                      <span className="font-semibold text-green-600">{server.completionRate}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Avg Time</span>
                      <span className="font-semibold">{server.avgCompletionTime}d</span>
                    </div>
                  </div>
                </div>

                {/* Earnings */}
                <div className="pt-3 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">Total Earnings</span>
                    <span className="font-semibold text-lg">${server.earnings.toLocaleString()}</span>
                  </div>
                </div>

                {/* Activity */}
                <div className="pt-3 border-t text-xs text-slate-500">
                  <p>Joined: {new Date(server.joinDate).toLocaleDateString()}</p>
                  <p>Last Active: {server.lastActive}</p>
                </div>

                {/* Quick Actions */}
                <div className="flex space-x-2 pt-3">
                  <Button size="sm" variant="outline" className="flex-1">
                    <Briefcase className="h-4 w-4 mr-2" />
                    Assign Job
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1">
                    <TrendingUp className="h-4 w-4 mr-2" />
                    View Stats
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Performance Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Server Performance Overview</CardTitle>
          <CardDescription>
            Comparative performance metrics across all servers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockServers.map((server) => (
              <div key={server.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-blue-100 text-blue-700 text-sm">
                      {server.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{server.name}</p>
                    <p className="text-sm text-slate-600">{server.location}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6 text-sm">
                  <div className="text-center">
                    <p className="font-medium">{server.activeJobs}</p>
                    <p className="text-slate-500">Active</p>
                  </div>
                  <div className="text-center">
                    <p className="font-medium">{server.completionRate}%</p>
                    <p className="text-slate-500">Success</p>
                  </div>
                  <div className="text-center">
                    <p className="font-medium">{server.avgCompletionTime}d</p>
                    <p className="text-slate-500">Avg Time</p>
                  </div>
                  <div className="text-center">
                    <p className={`font-medium ${getRatingColor(server.rating)}`}>★ {server.rating}</p>
                    <p className="text-slate-500">Rating</p>
                  </div>
                  <Badge className={getStatusColor(server.status)}>
                    {server.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminServers;
