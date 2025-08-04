import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Scale, Eye, FileText, Calendar, User, LogOut, Briefcase } from 'lucide-react';

const ClientPortal = () => {
  const [searchParams] = useSearchParams();
  const workspaceId = searchParams.get('workspace');
  const isTestMode = searchParams.get('test') === 'true';
  const bypassAuth = searchParams.get('bypass') === 'true';

  // This is a standalone client portal - prevent auth system interference
  useEffect(() => {
    if (bypassAuth) {
      // Clear any auth tokens that might cause redirects to workspace
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('user');
      // But don't interfere with the main window's auth
      console.log('Client portal opened in bypass mode');
    }
  }, [bypassAuth]);

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState(isTestMode ? 'client@test.com' : '');
  const [loginPassword, setLoginPassword] = useState(isTestMode ? 'password' : '');
  const [isLoading, setIsLoading] = useState(false);

  // Client branding state
  const [clientBranding, setClientBranding] = useState({
    logoUrl: '',
    backgroundColor: '#ffffff',
    textColor: '#1f2937',
    logoBackgroundColor: '#ffffff',
    fontFamily: 'Inter',
    loginBackgroundColor: '#f8fafc',
    firmName: 'Law Firm'
  });

  // Mock client data
  const [clientData] = useState({
    name: 'John Smith',
    email: 'client@test.com',
    cases: [
      { id: 1, title: 'Personal Injury Case #2024-001', status: 'Active', lastUpdate: '2024-01-15' },
      { id: 2, title: 'Contract Dispute #2024-002', status: 'Under Review', lastUpdate: '2024-01-10' },
      { id: 3, title: 'Family Law Matter #2024-003', status: 'Completed', lastUpdate: '2024-01-05' }
    ],
    documents: [
      { id: 1, name: 'Contract Agreement.pdf', type: 'Contract', date: '2024-01-15' },
      { id: 2, name: 'Medical Records.pdf', type: 'Medical', date: '2024-01-12' },
      { id: 3, name: 'Witness Statement.pdf', type: 'Legal', date: '2024-01-08' }
    ],
    appointments: [
      { id: 1, title: 'Case Review Meeting', date: '2024-01-20', time: '10:00 AM' },
      { id: 2, title: 'Court Hearing', date: '2024-01-25', time: '2:00 PM' }
    ]
  });

  // Load client branding on component mount
  useEffect(() => {
    const loadClientBranding = async () => {
      if (!workspaceId) return;

      try {
        const response = await fetch(`/api/workspaces/${workspaceId}`);
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.workspace) {
            const workspace = result.workspace;
            setClientBranding({
              logoUrl: workspace.clientLogoUrl || workspace.logoUrl || '',
              backgroundColor: workspace.clientBackgroundColor || '#ffffff',
              textColor: workspace.clientTextColor || '#1f2937',
              logoBackgroundColor: workspace.clientLogoBackgroundColor || '#ffffff',
              fontFamily: workspace.clientFontFamily || 'Inter',
              loginBackgroundColor: workspace.clientLoginBackgroundColor || '#f8fafc',
              firmName: workspace.firmName || 'Law Firm'
            });
          }
        }
      } catch (error) {
        console.error('Failed to load client branding:', error);
      }
    };

    loadClientBranding();
  }, [workspaceId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate login delay
    setTimeout(() => {
      if ((loginEmail === 'client@test.com' && loginPassword === 'password') || isTestMode) {
        setIsLoggedIn(true);
        toast.success('Welcome to your client portal!');
      } else {
        toast.error('Invalid credentials. Use client@test.com / password');
      }
      setIsLoading(false);
    }, 1000);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setLoginEmail(isTestMode ? 'client@test.com' : '');
    setLoginPassword(isTestMode ? 'password' : '');
    toast.info('Logged out successfully');
  };

  // Apply branding styles
  const portalStyle = {
    backgroundColor: clientBranding.loginBackgroundColor,
    fontFamily: clientBranding.fontFamily,
    color: clientBranding.textColor,
    minHeight: '100vh'
  };

  if (!isLoggedIn) {
    return (
      <div style={portalStyle} className="flex items-center justify-center p-4">
        <Card 
          className="w-full max-w-md"
          style={{ backgroundColor: clientBranding.backgroundColor }}
        >
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              {clientBranding.logoUrl ? (
                <div 
                  className="p-3 rounded-lg"
                  style={{ backgroundColor: clientBranding.logoBackgroundColor }}
                >
                  <img 
                    src={clientBranding.logoUrl} 
                    alt="Company Logo" 
                    className="h-12 w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Scale className="h-8 w-8 text-blue-600" />
                  <span 
                    className="text-2xl font-bold"
                    style={{ color: clientBranding.textColor }}
                  >
                    {clientBranding.firmName}
                  </span>
                </div>
              )}
            </div>
            <CardTitle 
              className="text-2xl"
              style={{ color: clientBranding.textColor }}
            >
              Client Portal
            </CardTitle>
            <CardDescription style={{ color: `${clientBranding.textColor}80` }}>
              Sign in to view your cases and documents
            </CardDescription>
            {isTestMode && (
              <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                <strong>🎯 CLIENT PORTAL TEST MODE</strong><br />
                This is YOUR CLIENT-FACING PORTAL with your branding applied.<br />
                This is NOT your workspace management interface.
              </div>
            )}
            <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-xs text-green-700">
              <strong>✅ You are viewing: CLIENT PORTAL</strong><br />
              URL: {window.location.pathname + window.location.search}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label style={{ color: clientBranding.textColor }}>Email</Label>
                <Input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter your email"
                  style={{ 
                    borderColor: `${clientBranding.textColor}20`,
                    backgroundColor: clientBranding.backgroundColor,
                    color: clientBranding.textColor
                  }}
                  required
                />
              </div>
              <div>
                <Label style={{ color: clientBranding.textColor }}>Password</Label>
                <Input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ 
                    borderColor: `${clientBranding.textColor}20`,
                    backgroundColor: clientBranding.backgroundColor,
                    color: clientBranding.textColor
                  }}
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                style={{ backgroundColor: '#3b82f6' }}
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>
            
            {isTestMode && (
              <div className="mt-4 p-3 bg-gray-50 border rounded text-xs text-gray-600">
                <strong>Test Credentials:</strong><br />
                Email: client@test.com<br />
                Password: password
              </div>
            )}
            
            <div className="mt-6 text-center">
              <p 
                className="text-xs opacity-60"
                style={{ color: clientBranding.textColor }}
              >
                Need help? Contact {clientBranding.firmName} for assistance
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div style={portalStyle}>
      {/* Header */}
      <header 
        className="border-b p-4"
        style={{ 
          backgroundColor: clientBranding.backgroundColor,
          borderBottomColor: `${clientBranding.textColor}20`
        }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {clientBranding.logoUrl ? (
              <div 
                className="p-2 rounded"
                style={{ backgroundColor: clientBranding.logoBackgroundColor }}
              >
                <img 
                  src={clientBranding.logoUrl} 
                  alt="Company Logo" 
                  className="h-8 w-auto object-contain"
                />
              </div>
            ) : (
              <Scale className="h-8 w-8 text-blue-600" />
            )}
            <div>
              <h1 
                className="text-xl font-bold"
                style={{ color: clientBranding.textColor }}
              >
                {clientBranding.firmName} Client Portal
              </h1>
              <p 
                className="text-sm opacity-70"
                style={{ color: clientBranding.textColor }}
              >
                Welcome, {clientData.name}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {isTestMode && (
              <Badge className="bg-blue-100 text-blue-800">Test Mode</Badge>
            )}
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-6">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="cases">My Cases</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
          </TabsList>

          {/* Dashboard */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <Briefcase className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-2xl font-bold" style={{ color: clientBranding.textColor }}>
                        {clientData.cases.length}
                      </p>
                      <p className="text-sm opacity-70" style={{ color: clientBranding.textColor }}>
                        Active Cases
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-2xl font-bold" style={{ color: clientBranding.textColor }}>
                        {clientData.documents.length}
                      </p>
                      <p className="text-sm opacity-70" style={{ color: clientBranding.textColor }}>
                        Documents
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <Calendar className="h-8 w-8 text-purple-600" />
                    <div>
                      <p className="text-2xl font-bold" style={{ color: clientBranding.textColor }}>
                        {clientData.appointments.length}
                      </p>
                      <p className="text-sm opacity-70" style={{ color: clientBranding.textColor }}>
                        Upcoming
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
              <CardHeader>
                <CardTitle style={{ color: clientBranding.textColor }}>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded" style={{ borderColor: `${clientBranding.textColor}20` }}>
                    <span style={{ color: clientBranding.textColor }}>Document uploaded: Medical Records.pdf</span>
                    <span className="text-sm opacity-60" style={{ color: clientBranding.textColor }}>2 days ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded" style={{ borderColor: `${clientBranding.textColor}20` }}>
                    <span style={{ color: clientBranding.textColor }}>Case status updated: Personal Injury Case</span>
                    <span className="text-sm opacity-60" style={{ color: clientBranding.textColor }}>5 days ago</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cases */}
          <TabsContent value="cases">
            <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
              <CardHeader>
                <CardTitle style={{ color: clientBranding.textColor }}>My Cases</CardTitle>
                <CardDescription style={{ color: `${clientBranding.textColor}80` }}>
                  Track the progress of your legal matters
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {clientData.cases.map((case_) => (
                    <div key={case_.id} className="p-4 border rounded-lg" style={{ borderColor: `${clientBranding.textColor}20` }}>
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium" style={{ color: clientBranding.textColor }}>{case_.title}</h3>
                          <p className="text-sm opacity-70" style={{ color: clientBranding.textColor }}>
                            Last updated: {case_.lastUpdate}
                          </p>
                        </div>
                        <Badge className={case_.status === 'Active' ? 'bg-green-100 text-green-800' : case_.status === 'Completed' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'}>
                          {case_.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents */}
          <TabsContent value="documents">
            <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
              <CardHeader>
                <CardTitle style={{ color: clientBranding.textColor }}>Documents</CardTitle>
                <CardDescription style={{ color: `${clientBranding.textColor}80` }}>
                  Access your case documents and files
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {clientData.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded" style={{ borderColor: `${clientBranding.textColor}20` }}>
                      <div className="flex items-center space-x-3">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <div>
                          <p className="font-medium" style={{ color: clientBranding.textColor }}>{doc.name}</p>
                          <p className="text-sm opacity-60" style={{ color: clientBranding.textColor }}>{doc.type} • {doc.date}</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appointments */}
          <TabsContent value="appointments">
            <Card style={{ backgroundColor: clientBranding.backgroundColor }}>
              <CardHeader>
                <CardTitle style={{ color: clientBranding.textColor }}>Upcoming Appointments</CardTitle>
                <CardDescription style={{ color: `${clientBranding.textColor}80` }}>
                  Your scheduled meetings and court dates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {clientData.appointments.map((appointment) => (
                    <div key={appointment.id} className="p-4 border rounded-lg" style={{ borderColor: `${clientBranding.textColor}20` }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Calendar className="h-5 w-5 text-purple-600" />
                          <div>
                            <h3 className="font-medium" style={{ color: clientBranding.textColor }}>{appointment.title}</h3>
                            <p className="text-sm opacity-70" style={{ color: clientBranding.textColor }}>
                              {appointment.date} at {appointment.time}
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          Join Meeting
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ClientPortal;
