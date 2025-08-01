import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { 
  ArrowLeft, 
  User, 
  MapPin, 
  Calendar, 
  FileText, 
  DollarSign,
  Download,
  Eye,
  Phone,
  Mail,
  Building,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Check
} from 'lucide-react';
import { useApi } from '../contexts/ApiContext';
import { toast } from 'sonner';
import { stripeService } from '../services/stripeService';

const JobDetails = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const { jobs } = useApi();

  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [jobDetails, setJobDetails] = useState<any>(null);
  const [currentAffidavitIndex, setCurrentAffidavitIndex] = useState(0);
  const [currentInvoiceIndex, setCurrentInvoiceIndex] = useState(0);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);
  const [overviewTab, setOverviewTab] = useState('service');

  // Helper function to convert ServeManager document URLs to our proxy
  const getProxyDownloadUrl = (originalUrl: string) => {
    console.log(`getProxyDownloadUrl called with: ${originalUrl}`);
    
    if (!originalUrl) {
      console.log(`No URL provided, returning null`);
      return null;
    }

    // Extract document ID from ServeManager URL
    // URL format: https://www.servemanager.com/api/documents/{id}/download
    const docMatch = originalUrl.match(/\/documents\/(\d+)\/download/);
    if (docMatch && docMatch[1]) {
      const proxyUrl = `/api/servemanager/documents/${docMatch[1]}/download`;
      console.log(`Converting document URL: ${originalUrl} -> ${proxyUrl}`);
      return proxyUrl;
    }

    // Extract invoice ID from ServeManager URL
    // URL format: https://www.servemanager.com/api/v2/invoices/{id}/download
    const invoiceMatch = originalUrl.match(/\/invoices\/(\d+)\/download/);
    if (invoiceMatch && invoiceMatch[1]) {
      const proxyUrl = `/api/servemanager/invoices/${invoiceMatch[1]}/download`;
      console.log(`Converting invoice URL: ${originalUrl} -> ${proxyUrl}`);
      return proxyUrl;
    }

    console.log(`No match found for URL: ${originalUrl}, returning original`);
    return originalUrl; // Fallback to original URL if we can't parse it
  };

  useEffect(() => {
    if (jobId && jobs.length > 0) {
      const foundJob = jobs.find(j => j.id === jobId);
      if (foundJob) {
        setJob(foundJob);
        fetchJobDetails(jobId);
      } else {
        toast.error('Job not found');
        setLoading(false);
      }
    }
  }, [jobId, jobs]);

  const fetchJobDetails = async (id: string) => {
    try {
      const response = await fetch(`/api/servemanager/jobs/${id}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setJobDetails(data.job);
          console.log('Job details loaded:', data.job);
        }
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Failed to load job details');
      }
    } catch (error) {
      console.error('Failed to fetch job details:', error);
      toast.error('Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'served':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'not_served':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const handlePayment = async (invoice: any) => {
    setPaymentLoading(true);
    try {
      // Use client email from job data, fallback to a default
      const customerEmail = job?.client?.email || 'customer@example.com';
      const customerName = job?.client?.name || 'Customer';
      
      const result = await stripeService.payInvoice(invoice, customerEmail, customerName);
      
      if (result.success) {
        toast.success(`Payment successful for Invoice #${invoice.id}`);
        // Refresh job details to get updated invoice status
        fetchJobDetails(jobId!);
      } else if (result.requires_action) {
        toast.info('Payment requires additional authentication. Please set up a payment method.');
      } else {
        toast.error(result.error || 'Payment failed');
      }
    } catch (error) {
      console.error('Payment failed:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleBulkPayment = async () => {
    if (!jobDetails?.issuedInvoices?.length) return;
    
    setPaymentLoading(true);
    try {
      const unpaidInvoices = jobDetails.issuedInvoices.filter((inv: any) => parseFloat(inv.balance_due) > 0);
      const totalAmount = unpaidInvoices.reduce((sum: number, inv: any) => sum + parseFloat(inv.balance_due), 0);
      
      if (totalAmount === 0) {
        toast.error('No outstanding balance to pay');
        return;
      }

      // Use client email from job data, fallback to a default
      const customerEmail = job?.client?.email || 'customer@example.com';
      const customerName = job?.client?.name || 'Customer';
      
      const result = await stripeService.payInvoices(unpaidInvoices, customerEmail, customerName);
      
      if (result.success) {
        toast.success(`Bulk payment successful for ${unpaidInvoices.length} invoices`);
        // Refresh job details to get updated invoice status
        fetchJobDetails(jobId!);
      } else if (result.requires_action) {
        toast.info('Payment requires additional authentication. Please set up a payment method.');
      } else {
        toast.error(result.error || 'Bulk payment failed');
      }
    } catch (error) {
      console.error('Bulk payment failed:', error);
      toast.error('Bulk payment failed. Please try again.');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-slate-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <AlertCircle className="h-8 w-8 text-slate-400 mb-2" />
        <h3 className="text-lg font-medium text-slate-900 mb-1">Job not found</h3>
        <p className="text-sm text-slate-500 mb-4">The requested job could not be found.</p>
        <Link to="/jobs">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Jobs
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link to="/jobs">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Jobs
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Job Details</h1>
            <p className="text-slate-600">{job.id} - {job.clientJobNumber}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge className={getStatusColor(job.status)}>
            {formatStatus(job.status)}
          </Badge>
          <Button variant="outline" size="sm">
            <FileText className="h-4 w-4 mr-2" />
            Print Job
          </Button>
        </div>
      </div>

      {/* Job Summary Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                {job.recipient.name}
              </CardTitle>
              <CardDescription>{job.serviceType}</CardDescription>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">${job.amount.toFixed(2)}</p>
              <p className="text-sm text-slate-500">Service Fee</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <h4 className="font-medium text-slate-900">Client Information</h4>
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <Building className="h-4 w-4 mr-2 text-slate-400" />
                  {job.client.name}
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-medium text-slate-900">Service Details</h4>
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <MapPin className="h-4 w-4 mr-2 text-slate-400" />
                  {job.recipient.address}
                </div>
                {job.server && (
                  <div className="flex items-center text-sm">
                    <User className="h-4 w-4 mr-2 text-slate-400" />
                    {job.server.name}
                  </div>
                )}
              </div>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-medium text-slate-900">Timeline</h4>
              <div className="space-y-2">
                <div className="flex items-center text-sm">
                  <Calendar className="h-4 w-4 mr-2 text-slate-400" />
                  Created: {new Date(job.createdAt).toLocaleDateString()}
                </div>
                {job.dueDate && (
                  <div className="flex items-center text-sm">
                    <Clock className="h-4 w-4 mr-2 text-slate-400" />
                    Due: {new Date(job.dueDate).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed Content */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="affidavit">Affidavit</TabsTrigger>
        </TabsList>

        {/* Overview Tab with Sub-tabs */}
        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Job Overview</CardTitle>
              <CardDescription>Detailed information about this service job</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={overviewTab} onValueChange={setOverviewTab} className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="service">Service Info</TabsTrigger>
                  <TabsTrigger value="court">Court Case</TabsTrigger>
                  <TabsTrigger value="attempts">Attempts</TabsTrigger>
                  <TabsTrigger value="timeline">Timeline</TabsTrigger>
                </TabsList>

                {/* Service Information Tab */}
                <TabsContent value="service" className="space-y-6 mt-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Job Information */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Job Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium text-slate-700">Job ID</label>
                            <p className="text-sm text-slate-900">{job.id}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Client Job #</label>
                            <p className="text-sm text-slate-900">{job.clientJobNumber}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Service Type</label>
                            <p className="text-sm text-slate-900">{job.serviceType}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Priority</label>
                            <Badge variant="outline">{job.priority}</Badge>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Attempts</label>
                            <p className="text-sm text-slate-900">{job.attemptCount}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Amount</label>
                            <p className="text-sm text-slate-900">${job.amount.toFixed(2)}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Recipient Information */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Recipient Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <label className="text-sm font-medium text-slate-700">Name</label>
                          <p className="text-sm text-slate-900">{job.recipient.name}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-slate-700">Address</label>
                          <p className="text-sm text-slate-900">{job.recipient.address}</p>
                        </div>
                        {jobDetails?.recipient && (
                          <>
                            {jobDetails.recipient.email && (
                              <div>
                                <label className="text-sm font-medium text-slate-700">Email</label>
                                <p className="text-sm text-slate-900">{jobDetails.recipient.email}</p>
                              </div>
                            )}
                            {jobDetails.recipient.phone && (
                              <div>
                                <label className="text-sm font-medium text-slate-700">Phone</label>
                                <p className="text-sm text-slate-900">{jobDetails.recipient.phone}</p>
                              </div>
                            )}
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* Court Case Tab */}
                <TabsContent value="court" className="space-y-6 mt-6">
                  {jobDetails?.courtCase ? (
                    <Card>
                      <CardHeader>
                        <CardTitle>Court Case Information</CardTitle>
                        <CardDescription>Legal case details and court information</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium text-slate-700">Case Number</label>
                              <p className="text-sm text-slate-900 font-mono">{jobDetails.courtCase.number}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium text-slate-700">Plaintiff</label>
                              <p className="text-sm text-slate-900">{jobDetails.courtCase.plaintiff}</p>
                            </div>
                            <div>
                              <label className="text-sm font-medium text-slate-700">Defendant</label>
                              <p className="text-sm text-slate-900">{jobDetails.courtCase.defendant}</p>
                            </div>
                          </div>
                          <div className="space-y-4">
                            {jobDetails.courtCase.court && (
                              <div>
                                <label className="text-sm font-medium text-slate-700">Court</label>
                                <p className="text-sm text-slate-900">{jobDetails.courtCase.court.branch_name}</p>
                              </div>
                            )}
                            <div>
                              <label className="text-sm font-medium text-slate-700">Service Fee</label>
                              <p className="text-sm text-slate-900">${job.amount.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card>
                      <CardContent className="text-center py-8">
                        <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-600">No court case information available</p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                {/* Attempts Tab */}
                <TabsContent value="attempts" className="space-y-6 mt-6">
                  {jobDetails?.attempts && jobDetails.attempts.length > 0 ? (
                    <div className="space-y-6">
                      {jobDetails.attempts
                        .sort((a: any, b: any) => {
                          // Sort by served_at date, oldest first (for proper attempt numbering)
                          const dateA = a.served_at ? new Date(a.served_at).getTime() : 0;
                          const dateB = b.served_at ? new Date(b.served_at).getTime() : 0;
                          return dateA - dateB;
                        })
                        .map((attempt: any, index: number) => (
                        <Card key={attempt.id}>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <CardTitle className="text-lg">Attempt #{index + 1}</CardTitle>
                                <Badge className={attempt.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                                  {attempt.success ? 'Successful' : attempt.serve_type}
                                </Badge>
                                {attempt.mobile_app_attempt && (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                    Mobile App
                                  </Badge>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-slate-500">
                                  {attempt.served_at ? new Date(attempt.served_at).toLocaleDateString() + ' at ' + new Date(attempt.served_at).toLocaleTimeString() : 'No date'}
                                </p>
                                <div className="flex items-center text-sm text-slate-600">
                                  <User className="h-4 w-4 mr-1" />
                                  {attempt.process_server ?
                                    `${attempt.process_server.first_name} ${attempt.process_server.last_name}` :
                                    attempt.server_name || 'Unknown Server'
                                  }
                                </div>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Attempt Details */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="text-sm font-medium text-slate-700">Serve Type</label>
                                <p className="text-sm text-slate-900">{attempt.serve_type}</p>
                              </div>
                              <div>
                                <label className="text-sm font-medium text-slate-700">Service Status</label>
                                <p className="text-sm text-slate-900">{attempt.service_status}</p>
                              </div>
                              {attempt.recipient && (
                                <div>
                                  <label className="text-sm font-medium text-slate-700">Recipient</label>
                                  <p className="text-sm text-slate-900">{attempt.recipient.name}</p>
                                </div>
                              )}
                              {attempt.address && (
                                <div>
                                  <label className="text-sm font-medium text-slate-700">Address</label>
                                  <p className="text-sm text-slate-900">
                                    {attempt.address.address1}, {attempt.address.city}, {attempt.address.state} {attempt.address.postal_code}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Description */}
                            {attempt.description && (
                              <div>
                                <label className="text-sm font-medium text-slate-700">Attempt Details</label>
                                <p className="text-sm text-slate-900 mt-1 p-3 bg-slate-50 rounded-md">{attempt.description}</p>
                              </div>
                            )}

                            {/* GPS Information */}
                            {(attempt.lat || attempt.lng) && (
                              <div>
                                <label className="text-sm font-medium text-slate-700">Location</label>
                                <div className="grid grid-cols-2 gap-4 mt-1">
                                  <div>
                                    <p className="text-xs text-slate-500">Latitude</p>
                                    <p className="text-sm">{attempt.lat}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-slate-500">Longitude</p>
                                    <p className="text-sm">{attempt.lng}</p>
                                  </div>
                                  {attempt.gps_accuracy && (
                                    <div>
                                      <p className="text-xs text-slate-500">GPS Accuracy</p>
                                      <p className="text-sm">{attempt.gps_accuracy}</p>
                                    </div>
                                  )}
                                  {attempt.gps_timestamp && (
                                    <div>
                                      <p className="text-xs text-slate-500">GPS Time</p>
                                      <p className="text-sm">{new Date(attempt.gps_timestamp).toLocaleString()}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Attempt Photos */}
                            {attempt.photos && attempt.photos.length > 0 && (
                              <div>
                                <label className="text-sm font-medium text-slate-700 mb-2 block">Attempt Photos</label>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                  {attempt.photos.map((photo: any) => (
                                    <div key={photo.id} className="border rounded-lg overflow-hidden">
                                      {photo.upload?.links?.download_url && (
                                        <div className="group relative cursor-pointer" onClick={() => setSelectedPhoto(photo)}>
                                          <img
                                            src={getProxyDownloadUrl(photo.upload.links.download_url)}
                                            alt={photo.title || 'Attempt photo'}
                                            className="w-full h-32 object-cover"
                                            onError={(e) => {
                                              // Fallback if image fails to load
                                              (e.target as HTMLImageElement).style.display = 'none';
                                            }}
                                          />
                                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
                                            <Button
                                              variant="secondary"
                                              size="sm"
                                              className="opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                              <Eye className="h-4 w-4 mr-1" />
                                              View
                                            </Button>
                                          </div>
                                        </div>
                                      )}
                                      <div className="p-2">
                                        <p className="text-xs font-medium truncate">{photo.title}</p>
                                        <p className="text-xs text-slate-500">
                                          {photo.upload?.file_size && `${Math.round(photo.upload.file_size / 1024)} KB`}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Card>
                      <CardContent className="text-center py-8">
                        <Clock className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-600">No service attempts yet</p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                {/* Timeline Tab */}
                <TabsContent value="timeline" className="space-y-6 mt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Job Timeline</CardTitle>
                      <CardDescription>Important dates and milestones for this job</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <div>
                            <p className="text-sm font-medium">Job Created</p>
                            <p className="text-xs text-slate-500">
                              {job.createdAt ? new Date(job.createdAt).toLocaleDateString() + ' at ' + new Date(job.createdAt).toLocaleTimeString() : 'Unknown'}
                            </p>
                          </div>
                        </div>
                        
                        {job.dueDate && (
                          <div className="flex items-center space-x-3">
                            <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                            <div>
                              <p className="text-sm font-medium">Due Date</p>
                              <p className="text-xs text-slate-500">
                                {new Date(job.dueDate).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        )}
                        
                        {jobDetails?.attempts && jobDetails.attempts.length > 0 && (
                          <>
                            {jobDetails.attempts
                              .sort((a: any, b: any) => {
                                const dateA = a.served_at ? new Date(a.served_at).getTime() : 0;
                                const dateB = b.served_at ? new Date(b.served_at).getTime() : 0;
                                return dateA - dateB;
                              })
                              .map((attempt: any, index: number) => (
                                <div key={attempt.id} className="flex items-center space-x-3">
                                  <div className={`w-2 h-2 rounded-full ${attempt.success ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                  <div>
                                    <p className="text-sm font-medium">Attempt #{index + 1}</p>
                                    <p className="text-xs text-slate-500">
                                      {attempt.served_at ? new Date(attempt.served_at).toLocaleDateString() + ' at ' + new Date(attempt.served_at).toLocaleTimeString() : 'Date unknown'} 
                                      - {attempt.success ? 'Successful' : attempt.serve_type}
                                    </p>
                                  </div>
                                </div>
                              ))}
                          </>
                        )}
                        
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-slate-300 rounded-full"></div>
                          <div>
                            <p className="text-sm font-medium">Last Updated</p>
                            <p className="text-xs text-slate-500">
                              {job.updatedAt ? new Date(job.updatedAt).toLocaleDateString() + ' at ' + new Date(job.updatedAt).toLocaleTimeString() : 'Unknown'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents">
          <div className="space-y-6">
            {/* Documents to be Served */}
            <Card>
              <CardHeader>
                <CardTitle>Documents to be Served</CardTitle>
                <CardDescription>Legal documents that need to be served to the recipient</CardDescription>
              </CardHeader>
              <CardContent>
                {jobDetails?.documentsToBeServed?.length > 0 ? (
                  <div className="space-y-4">
                    {jobDetails.documentsToBeServed.map((doc: any) => (
                      <div key={doc.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="font-medium">{doc.title}</p>
                            <p className="text-sm text-slate-500">
                              {doc.upload?.page_count > 0 && `${doc.upload.page_count} pages • `}
                              Received: {doc.received_at ? new Date(doc.received_at).toLocaleDateString() : 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {doc.upload?.links?.download_url && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={getProxyDownloadUrl(doc.upload.links.download_url)} target="_blank" rel="noopener noreferrer">
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </a>
                            </Button>
                          )}
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-2" />
                            Preview
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-600">No documents to be served</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Miscellaneous Attachments */}
            <Card>
              <CardHeader>
                <CardTitle>Attachments</CardTitle>
                <CardDescription>Additional documents related to this job (excluding attempt photos)</CardDescription>
              </CardHeader>
              <CardContent>
                {jobDetails?.miscAttachments?.filter((attachment: any) => {
                  // Filter out mobile attempt photos and affidavits (they have their own tabs)
                  const isMobileAttemptPhoto = attachment.title?.includes('Mobile Attempt Photo') || 
                                               attachment.mobile_app_attempt ||
                                               attachment.title?.toLowerCase().includes('attempt photo');
                  
                  const isAffidavit = attachment.title?.toLowerCase().includes('declaration of service') ||
                                      attachment.title?.toLowerCase().includes('affidavit') ||
                                      attachment.document_type?.toLowerCase().includes('affidavit');
                  
                  return !isMobileAttemptPhoto && !isAffidavit;
                }).length > 0 ? (
                  <div className="space-y-4">
                    {jobDetails.miscAttachments
                      .filter((attachment: any) => {
                        const isMobileAttemptPhoto = attachment.title?.includes('Mobile Attempt Photo') || 
                                                     attachment.mobile_app_attempt ||
                                                     attachment.title?.toLowerCase().includes('attempt photo');
                        
                        const isAffidavit = attachment.title?.toLowerCase().includes('declaration of service') ||
                                            attachment.title?.toLowerCase().includes('affidavit') ||
                                            attachment.document_type?.toLowerCase().includes('affidavit');
                        
                        return !isMobileAttemptPhoto && !isAffidavit;
                      })
                      .map((attachment: any) => (
                      <div key={attachment.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-slate-600" />
                          <div>
                            <p className="font-medium">{attachment.title}</p>
                            <p className="text-sm text-slate-500">
                              {attachment.upload?.file_name && `${attachment.upload.file_name} • `}
                              {attachment.upload?.file_size && `${Math.round(attachment.upload.file_size / 1024)} KB`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {attachment.upload?.links?.download_url && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={getProxyDownloadUrl(attachment.upload.links.download_url)} target="_blank" rel="noopener noreferrer">
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </a>
                            </Button>
                          )}
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4 mr-2" />
                            Preview
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-600">No attachments</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Invoices</CardTitle>
                  <CardDescription>Issued invoices for this job</CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/invoices">
                      <FileText className="h-4 w-4 mr-2" />
                      All Invoices
                    </Link>
                  </Button>
                  {jobDetails?.issuedInvoices?.length > 1 && (
                    <>
                      <span className="text-sm text-slate-600">
                        {currentInvoiceIndex + 1} of {jobDetails.issuedInvoices.length}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentInvoiceIndex(Math.max(0, currentInvoiceIndex - 1))}
                        disabled={currentInvoiceIndex === 0}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentInvoiceIndex(Math.min(jobDetails.issuedInvoices.length - 1, currentInvoiceIndex + 1))}
                        disabled={currentInvoiceIndex === jobDetails.issuedInvoices.length - 1}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                  {jobDetails?.issuedInvoices?.length > 0 && (
                    <Button
                      onClick={() => handleBulkPayment()}
                      disabled={paymentLoading}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <CreditCard className="h-4 w-4 mr-2" />
                      {paymentLoading ? 'Processing...' : 'Pay All Invoices'}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {jobDetails?.issuedInvoices?.length > 0 ? (
                <div className="space-y-6">
                  {(() => {
                    const currentInvoice = jobDetails.issuedInvoices[currentInvoiceIndex];
                    return (
                      <div key={currentInvoice.id}>
                        {/* Invoice Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold">Invoice #{currentInvoice.id}</h3>
                            <p className="text-sm text-slate-500">
                              Issued: {currentInvoice.issued_on ? new Date(currentInvoice.issued_on).toLocaleDateString() : 'N/A'}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className="text-right mr-4">
                              <p className="text-2xl font-bold">${currentInvoice.total}</p>
                              <Badge className={currentInvoice.status === 'Issued' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                                {currentInvoice.status}
                              </Badge>
                            </div>
                            {parseFloat(currentInvoice.balance_due) > 0 && (
                              <Button
                                onClick={() => handlePayment(currentInvoice)}
                                disabled={paymentLoading}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <CreditCard className="h-4 w-4 mr-2" />
                                {paymentLoading ? 'Processing...' : `Pay $${currentInvoice.balance_due}`}
                              </Button>
                            )}
                            {currentInvoice.pdf_download_url && (
                              <Button variant="outline" size="sm" asChild>
                                <a href={getProxyDownloadUrl(currentInvoice.pdf_download_url)} target="_blank" rel="noopener noreferrer">
                                  <Download className="h-4 w-4 mr-2" />
                                  Download
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* PDF Viewer */}
                        {currentInvoice.pdf_download_url ? (
                          <div className="border rounded-lg overflow-hidden bg-slate-50">
                            <iframe
                              src={getProxyDownloadUrl(currentInvoice.pdf_download_url)}
                              className="w-full h-[600px] border-0"
                              title={`Invoice: #${currentInvoice.id}`}
                              onError={(e) => {
                                console.error('PDF iframe failed to load:', e);
                              }}
                            />
                          </div>
                        ) : (
                          <div className="border rounded-lg p-8 text-center bg-slate-50">
                            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                            <p className="text-slate-600 mb-2">PDF not available for preview</p>
                            <p className="text-sm text-slate-500">This invoice doesn't have a downloadable PDF file</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-center py-8">
                  <DollarSign className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">No issued invoices</p>
                  <p className="text-xs text-slate-500">Invoices will appear here once they are issued</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Affidavit Tab */}
        <TabsContent value="affidavit">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Affidavit of Service</CardTitle>
                  <CardDescription>Signed affidavits and service documentation</CardDescription>
                </div>
                {jobDetails?.signedAffidavits?.length > 1 && (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-slate-600">
                      {currentAffidavitIndex + 1} of {jobDetails.signedAffidavits.length}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentAffidavitIndex(Math.max(0, currentAffidavitIndex - 1))}
                      disabled={currentAffidavitIndex === 0}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentAffidavitIndex(Math.min(jobDetails.signedAffidavits.length - 1, currentAffidavitIndex + 1))}
                      disabled={currentAffidavitIndex === jobDetails.signedAffidavits.length - 1}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {jobDetails?.signedAffidavits?.length > 0 ? (
                <div className="space-y-6">
                  {(() => {
                    const currentAffidavit = jobDetails.signedAffidavits[currentAffidavitIndex];
                    return (
                      <div key={currentAffidavit.id}>
                        {/* Affidavit Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold">{currentAffidavit.title}</h3>
                            <p className="text-sm text-slate-500">
                              Created: {new Date(currentAffidavit.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge className="bg-green-100 text-green-800">
                              Signed
                            </Badge>
                            {currentAffidavit.document_type && (
                              <Badge variant="outline">
                                {currentAffidavit.document_type}
                              </Badge>
                            )}
                            {currentAffidavit.pdf_download_url && (
                              <Button variant="outline" size="sm" asChild>
                                <a href={getProxyDownloadUrl(currentAffidavit.pdf_download_url)} target="_blank" rel="noopener noreferrer">
                                  <Download className="h-4 w-4 mr-2" />
                                  Download
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* PDF Viewer */}
                        {currentAffidavit.pdf_download_url ? (
                          <div className="border rounded-lg overflow-hidden bg-slate-50">
                            <iframe
                              src={getProxyDownloadUrl(currentAffidavit.pdf_download_url)}
                              className="w-full h-[600px] border-0"
                              title={`Affidavit: ${currentAffidavit.title}`}
                              onError={(e) => {
                                console.error('PDF iframe failed to load:', e);
                              }}
                            />
                          </div>
                        ) : (
                          <div className="border rounded-lg p-8 text-center bg-slate-50">
                            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                            <p className="text-slate-600 mb-2">PDF not available for preview</p>
                            <p className="text-sm text-slate-500">This affidavit doesn't have a downloadable PDF file</p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">No signed affidavits</p>
                  <p className="text-xs text-slate-500">Signed affidavits will appear here once completed</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Photo Modal */}
      <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{selectedPhoto?.title || 'Attempt Photo'}</DialogTitle>
          </DialogHeader>
          {selectedPhoto && (
            <div className="space-y-4">
              <div className="relative">
                <img
                  src={getProxyDownloadUrl(selectedPhoto.upload.links.download_url)}
                  alt={selectedPhoto.title || 'Attempt photo'}
                  className="w-full max-h-[70vh] object-contain"
                  onError={(e) => {
                    // Fallback if image fails to load
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-medium">{selectedPhoto.title}</p>
                  <p className="text-sm text-slate-500">
                    {selectedPhoto.upload?.file_size && `${Math.round(selectedPhoto.upload.file_size / 1024)} KB`}
                  </p>
                </div>
                <Button variant="outline" asChild>
                  <a 
                    href={getProxyDownloadUrl(selectedPhoto.upload.links.download_url)} 
                    download
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JobDetails;
