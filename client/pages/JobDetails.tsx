import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Separator } from '../components/ui/separator';
import { 
  ArrowLeft, 
  User, 
  MapPin, 
  Calendar, 
  FileText, 
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Download,
  Eye,
  AlertTriangle
} from 'lucide-react';

// Mock job data - in real app this would come from ServeManager API
const mockJobData = {
  'SRV-2024-001': {
    id: 'SRV-2024-001',
    clientJobNumber: 'LAW-456',
    status: 'In Progress',
    priority: 'High',
    recipient: 'John Doe',
    address: '123 Main St, Anytown, ST 12345',
    server: 'Mike Johnson',
    dueDate: '2024-01-15',
    createdDate: '2024-01-05',
    serviceType: 'Summons & Complaint',
    instructions: 'Serve between 9 AM - 5 PM. Recipient may be difficult to locate. Try workplace if not home.',
    attempts: [
      {
        id: 1,
        date: '2024-01-06',
        time: '10:30 AM',
        status: 'Not Served',
        notes: 'No answer at door. Neighbors indicated recipient works during day.',
        server: 'Mike Johnson'
      },
      {
        id: 2,
        date: '2024-01-08',
        time: '6:15 PM',
        status: 'Not Served',
        notes: 'Lights on but no answer. Vehicle in driveway. Will try again.',
        server: 'Mike Johnson'
      }
    ],
    documents: [
      {
        id: 1,
        name: 'Summons.pdf',
        type: 'Summons',
        size: '245 KB',
        uploadDate: '2024-01-05',
        url: '#'
      },
      {
        id: 2,
        name: 'Complaint.pdf',
        type: 'Complaint',
        size: '892 KB',
        uploadDate: '2024-01-05',
        url: '#'
      }
    ],
    invoices: [
      {
        id: 'INV-2024-001',
        status: 'Pending',
        amount: 125.00,
        dueDate: '2024-01-20',
        items: [
          { description: 'Standard Service Fee', amount: 75.00 },
          { description: 'Mileage (25 miles @ $2/mile)', amount: 50.00 }
        ]
      }
    ]
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Served':
      return 'bg-green-100 text-green-800';
    case 'In Progress':
      return 'bg-blue-100 text-blue-800';
    case 'Not Served':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getAttemptIcon = (status: string) => {
  switch (status) {
    case 'Served':
      return <CheckCircle className="h-5 w-5 text-green-600" />;
    case 'Not Served':
      return <XCircle className="h-5 w-5 text-red-600" />;
    default:
      return <Clock className="h-5 w-5 text-gray-600" />;
  }
};

const JobDetails = () => {
  const { jobId } = useParams();
  const job = mockJobData[jobId as keyof typeof mockJobData];

  if (!job) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Job Not Found</h2>
        <p className="text-slate-600 mb-4">The requested job could not be found.</p>
        <Button asChild>
          <Link to="/jobs">Back to Jobs</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <div className="flex items-center space-x-4">
        <Button variant="outline" size="sm" asChild>
          <Link to="/jobs">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Jobs
          </Link>
        </Button>
      </div>

      {/* Job Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{job.clientJobNumber}</CardTitle>
              <CardDescription className="text-lg mt-1">
                {job.serviceType}
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={getStatusColor(job.status)}>
                {job.status}
              </Badge>
              <Badge variant="outline" className={
                job.priority === 'High' ? 'border-red-200 text-red-800' :
                job.priority === 'Medium' ? 'border-yellow-200 text-yellow-800' :
                'border-green-200 text-green-800'
              }>
                {job.priority} Priority
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <User className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Recipient</p>
                  <p className="text-sm text-slate-600">{job.recipient}</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Address</p>
                  <p className="text-sm text-slate-600">{job.address}</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <Calendar className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Due Date</p>
                  <p className="text-sm text-slate-600">{job.dueDate}</p>
                  {new Date(job.dueDate) < new Date() && job.status !== 'Served' && (
                    <p className="text-sm text-red-600 flex items-center mt-1">
                      <AlertTriangle className="h-4 w-4 mr-1" />
                      Overdue
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <User className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-slate-900">Server</p>
                  <p className="text-sm text-slate-600">{job.server}</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-900">Service Instructions</p>
                <p className="text-sm text-slate-600 mt-1">{job.instructions}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="attempts" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="attempts">Attempts ({job.attempts.length})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({job.documents.length})</TabsTrigger>
          <TabsTrigger value="invoices">Invoices ({job.invoices.length})</TabsTrigger>
        </TabsList>

        {/* Attempts Tab */}
        <TabsContent value="attempts">
          <Card>
            <CardHeader>
              <CardTitle>Service Attempts</CardTitle>
              <CardDescription>
                Chronological log of all service attempts for this job
              </CardDescription>
            </CardHeader>
            <CardContent>
              {job.attempts.length > 0 ? (
                <div className="space-y-4">
                  {job.attempts.map((attempt, index) => (
                    <div key={attempt.id} className="flex items-start space-x-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0">
                        {getAttemptIcon(attempt.status)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">Attempt {attempt.id}</span>
                            <Badge variant="outline" className={getStatusColor(attempt.status)}>
                              {attempt.status}
                            </Badge>
                          </div>
                          <span className="text-sm text-slate-500">
                            {attempt.date} at {attempt.time}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-2">{attempt.notes}</p>
                        <p className="text-xs text-slate-500">Server: {attempt.server}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Clock className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                  <p>No service attempts yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
              <CardDescription>
                All documents related to this service job
              </CardDescription>
            </CardHeader>
            <CardContent>
              {job.documents.length > 0 ? (
                <div className="space-y-3">
                  {job.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="h-8 w-8 text-blue-600" />
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-slate-600">{doc.type} • {doc.size}</p>
                          <p className="text-xs text-slate-500">Uploaded {doc.uploadDate}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <FileText className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                  <p>No documents available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
              <CardDescription>
                Billing information for this service job
              </CardDescription>
            </CardHeader>
            <CardContent>
              {job.invoices.length > 0 ? (
                <div className="space-y-4">
                  {job.invoices.map((invoice) => (
                    <div key={invoice.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium">{invoice.id}</h3>
                          <Badge variant={invoice.status === 'Paid' ? 'default' : 'secondary'}>
                            {invoice.status}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-lg">${invoice.amount.toFixed(2)}</p>
                          <p className="text-sm text-slate-600">Due {invoice.dueDate}</p>
                        </div>
                      </div>
                      
                      <Separator className="my-4" />
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm">Line Items</h4>
                        {invoice.items.map((item, index) => (
                          <div key={index} className="flex justify-between text-sm">
                            <span className="text-slate-600">{item.description}</span>
                            <span>${item.amount.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                      
                      {invoice.status === 'Pending' && (
                        <div className="mt-4 pt-4 border-t">
                          <Button className="w-full" asChild>
                            <Link to="/invoices">
                              <DollarSign className="h-4 w-4 mr-2" />
                              Pay Invoice
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <DollarSign className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                  <p>No invoices available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default JobDetails;
