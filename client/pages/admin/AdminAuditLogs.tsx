import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Shield, Download, Filter, Search, Calendar, User, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '../../hooks/use-toast';
import { AuditEvent, validateSession, hasPermission, logAuditEvent } from '../../utils/soc2Security';

interface AuditLogFilter {
  eventType: string;
  userId: string;
  userRole: string;
  resource: string;
  action: string;
  dateFrom: string;
  dateTo: string;
  severity: 'all' | 'high' | 'medium' | 'low';
}

export default function AdminAuditLogs() {
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<AuditLogFilter>({
    eventType: 'all',
    userId: '',
    userRole: 'all',
    resource: 'all',
    action: 'all',
    dateFrom: '',
    dateTo: '',
    severity: 'all'
  });
  const [selectedLogs, setSelectedLogs] = useState<string[]>([]);
  const [showDetails, setShowDetails] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalEvents: 0,
    securityEvents: 0,
    failedAttempts: 0,
    uniqueUsers: 0
  });

  useEffect(() => {
    loadAuditLogs();
    // Log admin access to audit logs
    logPageAccess();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [auditLogs, searchTerm, filters]);

  const loadAuditLogs = async () => {
    try {
      const session = validateSession();
      if (!session || !hasPermission(session.role, 'audit_logs')) {
        toast({
          title: "Access Denied",
          description: "You don't have permission to view audit logs.",
          variant: "destructive"
        });
        return;
      }

      // Load audit logs from API
      const response = await fetch('/api/audit/logs', {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('auth_token')}`,
          'X-Session-ID': session.userId
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load audit logs');
      }

      const data = await response.json();
      // Extract logs array from response (could be array or object with logs property)
      const logs = Array.isArray(data) ? data : (data.logs || []);

      // Also load any failed logs from localStorage
      const failedLogs = JSON.parse(localStorage.getItem('soc2_failed_audits') || '[]');
      const allLogs = [...logs, ...failedLogs.map((log: AuditEvent) => ({ ...log, status: 'failed_to_log' }))];

      setAuditLogs(allLogs);
      calculateStats(allLogs);
      
    } catch (error) {
      console.error('Error loading audit logs:', error);
      toast({
        title: "Error",
        description: "Failed to load audit logs",
        variant: "destructive"
      });
      
      // Fallback: show sample audit data for demo
      const sampleLogs = generateSampleAuditLogs();
      setAuditLogs(sampleLogs);
      calculateStats(sampleLogs);
    } finally {
      setLoading(false);
    }
  };

  const logPageAccess = async () => {
    const session = validateSession();
    if (session) {
      await logAuditEvent({
        eventType: 'audit_log_access',
        userId: session.userId,
        userRole: session.role,
        resource: '/admin/audit-logs',
        action: 'view_page'
      });
    }
  };

  const applyFilters = () => {
    let filtered = auditLogs;

    // Apply search term
    if (searchTerm) {
      filtered = filtered.filter(log => 
        log.eventType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.details && JSON.stringify(log.details).toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply filters
    if (filters.eventType !== 'all') {
      filtered = filtered.filter(log => log.eventType === filters.eventType);
    }
    if (filters.userId) {
      filtered = filtered.filter(log => log.userId.includes(filters.userId));
    }
    if (filters.userRole !== 'all') {
      filtered = filtered.filter(log => log.userRole === filters.userRole);
    }
    if (filters.resource !== 'all') {
      filtered = filtered.filter(log => log.resource === filters.resource);
    }
    if (filters.action !== 'all') {
      filtered = filtered.filter(log => log.action === filters.action);
    }
    if (filters.dateFrom) {
      filtered = filtered.filter(log => new Date(log.timestamp) >= new Date(filters.dateFrom));
    }
    if (filters.dateTo) {
      filtered = filtered.filter(log => new Date(log.timestamp) <= new Date(filters.dateTo));
    }
    if (filters.severity !== 'all') {
      filtered = filtered.filter(log => getEventSeverity(log.eventType) === filters.severity);
    }

    setFilteredLogs(filtered);
  };

  const calculateStats = (logs: AuditEvent[]) => {
    const stats = {
      totalEvents: logs.length,
      securityEvents: logs.filter(log => 
        log.eventType.includes('unauthorized') || 
        log.eventType.includes('failed') ||
        log.eventType.includes('security')
      ).length,
      failedAttempts: logs.filter(log => 
        log.eventType.includes('failed') || 
        log.eventType.includes('unauthorized')
      ).length,
      uniqueUsers: new Set(logs.map(log => log.userId)).size
    };
    setStats(stats);
  };

  const getEventSeverity = (eventType: string): 'high' | 'medium' | 'low' => {
    if (eventType.includes('unauthorized') || eventType.includes('failed') || eventType.includes('security')) {
      return 'high';
    }
    if (eventType.includes('pii') || eventType.includes('sensitive') || eventType.includes('admin')) {
      return 'medium';
    }
    return 'low';
  };

  const getSeverityColor = (severity: 'high' | 'medium' | 'low') => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
    }
  };

  const getEventIcon = (eventType: string) => {
    if (eventType.includes('unauthorized') || eventType.includes('failed')) {
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    }
    if (eventType.includes('success') || eventType.includes('authorized')) {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
    return <Clock className="h-4 w-4 text-blue-500" />;
  };

  const exportAuditLogs = async () => {
    const session = validateSession();
    if (!session) return;

    try {
      // Log export action
      await logAuditEvent({
        eventType: 'audit_export',
        userId: session.userId,
        userRole: session.role,
        resource: '/admin/audit-logs',
        action: 'export_logs',
        details: { 
          exportedCount: filteredLogs.length,
          filters: filters,
          exportFormat: 'csv'
        }
      });

      // Generate CSV export
      const csvHeaders = ['Timestamp', 'Event Type', 'User ID', 'User Role', 'Resource', 'Action', 'Client IP', 'User Agent', 'Details'];
      const csvRows = filteredLogs.map(log => [
        log.timestamp,
        log.eventType,
        log.userId,
        log.userRole,
        log.resource,
        log.action,
        log.clientIp || '',
        log.userAgent ? log.userAgent.substring(0, 50) + '...' : '',
        log.details ? JSON.stringify(log.details) : ''
      ]);

      const csvContent = [csvHeaders, ...csvRows].map(row => 
        row.map(cell => `"${cell}"`).join(',')
      ).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${format(new Date(), 'yyyy-MM-dd-HHmm')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: `Exported ${filteredLogs.length} audit log entries`,
      });

    } catch (error) {
      console.error('Export failed:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export audit logs",
        variant: "destructive"
      });
    }
  };

  const generateSampleAuditLogs = (): AuditEvent[] => {
    const sampleEvents = [
      'page_access', 'data_access_success', 'data_access_failed', 'unauthorized_access',
      'pii_revealed', 'pii_masked', 'form_submit_success', 'form_submit_failed',
      'admin_action', 'user_login', 'user_logout', 'session_expired'
    ];
    
    const users = ['admin-001', 'client-002', 'server-003', 'user-004'];
    const roles = ['admin', 'client', 'server', 'viewer'];
    const resources = ['/workspace/clients', '/admin/users', '/api/clients', '/api/audit/log'];
    
    return Array.from({ length: 50 }, (_, i) => ({
      eventType: sampleEvents[Math.floor(Math.random() * sampleEvents.length)],
      userId: users[Math.floor(Math.random() * users.length)],
      userRole: roles[Math.floor(Math.random() * roles.length)],
      timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      resource: resources[Math.floor(Math.random() * resources.length)],
      action: ['view', 'create', 'update', 'delete', 'export'][Math.floor(Math.random() * 5)],
      clientIp: `192.168.1.${Math.floor(Math.random() * 255)}`,
      userAgent: 'Mozilla/5.0 (compatible; SOC2-Demo)',
      details: { demoData: true, eventId: i + 1 }
    }));
  };

  const resetFilters = () => {
    setFilters({
      eventType: 'all',
      userId: '',
      userRole: 'all',
      resource: 'all',
      action: 'all',
      dateFrom: '',
      dateTo: '',
      severity: 'all'
    });
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Shield className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading audit logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Audit Logs</h1>
          <p className="text-muted-foreground">SOC 2 compliance audit trail and security monitoring</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={exportAuditLogs} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={loadAuditLogs} variant="outline">
            <Shield className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Total Events</p>
                <p className="text-2xl font-bold">{stats.totalEvents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              <div>
                <p className="text-sm font-medium">Security Events</p>
                <p className="text-2xl font-bold">{stats.securityEvents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm font-medium">Failed Attempts</p>
                <p className="text-2xl font-bold">{stats.failedAttempts}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <User className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm font-medium">Unique Users</p>
                <p className="text-2xl font-bold">{stats.uniqueUsers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search events, users, resources..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <Button onClick={resetFilters} variant="outline">
              Clear Filters
            </Button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div>
              <label className="text-sm font-medium">Event Type</label>
              <Select value={filters.eventType} onValueChange={(value) => setFilters({...filters, eventType: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Events</SelectItem>
                  <SelectItem value="page_access">Page Access</SelectItem>
                  <SelectItem value="data_access_success">Data Access</SelectItem>
                  <SelectItem value="unauthorized_access">Unauthorized</SelectItem>
                  <SelectItem value="pii_revealed">PII Access</SelectItem>
                  <SelectItem value="form_submit_success">Form Submit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium">User Role</label>
              <Select value={filters.userRole} onValueChange={(value) => setFilters({...filters, userRole: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="server">Server</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium">Severity</label>
              <Select value={filters.severity} onValueChange={(value) => setFilters({...filters, severity: value as any})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium">User ID</label>
              <Input
                placeholder="User ID"
                value={filters.userId}
                onChange={(e) => setFilters({...filters, userId: e.target.value})}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium">Date From</label>
              <Input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({...filters, dateFrom: e.target.value})}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium">Date To</label>
              <Input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({...filters, dateTo: e.target.value})}
              />
            </div>
            
            <div className="flex items-end">
              <div className="text-sm text-muted-foreground">
                {filteredLogs.length} of {auditLogs.length} events
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log, index) => {
                  const severity = getEventSeverity(log.eventType);
                  return (
                    <TableRow key={index} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-mono text-xs">
                        {format(new Date(log.timestamp), 'MMM dd, HH:mm:ss')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getEventIcon(log.eventType)}
                          <span className="font-medium">{log.eventType}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{log.userId}</div>
                          <Badge variant="secondary" className="text-xs">{log.userRole}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{log.resource}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.action}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getSeverityColor(severity)}>{severity}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{log.clientIp || 'N/A'}</TableCell>
                      <TableCell>
                        {log.details ? (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setShowDetails(showDetails === `${index}` ? null : `${index}`)}
                          >
                            View Details
                          </Button>
                        ) : (
                          <span className="text-muted-foreground">None</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          
          {filteredLogs.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No audit logs match the current filters.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Panel */}
      {showDetails && (
        <Card>
          <CardHeader>
            <CardTitle>Event Details</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted p-4 rounded-md overflow-x-auto text-sm">
              {JSON.stringify(filteredLogs[parseInt(showDetails)], null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
