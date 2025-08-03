import { useState, useEffect, useMemo, useCallback, memo } from "react";
import { useParams, Link } from "react-router-dom";
import HeaderServerAssignment from "../components/HeaderServerAssignment";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import DocumentPreviewDialog from "../components/DocumentPreviewDialog";
import EmbeddedPDFViewer from "../components/EmbeddedPDFViewer";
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
  Check,
  Edit,
  Upload,
  Trash2,
  ChevronDown,
  ChevronUp,
  Plus,
  Image,
  FileImage,
  FileSpreadsheet,
  Presentation,
} from "lucide-react";
import { useApi } from "../contexts/ApiContext";
import { toast } from "sonner";
import { stripeService } from "../services/stripeService";
import ErrorBoundary from "../components/ErrorBoundary";
import VirtualizedAttempts from "../components/VirtualizedAttempts";
import VirtualizedDocuments from "../components/VirtualizedDocuments";
import { JobDetailsSkeleton, AttemptListSkeleton, LoadingOverlay } from "../components/LoadingStates";
import { useJobCache } from "../hooks/useJobCache";
import { usePagination } from "../hooks/usePagination";

const JobDetails = memo(() => {
  const { jobId } = useParams<{ jobId: string }>();
  const { jobs } = useApi();

  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [jobDetails, setJobDetails] = useState<any>(null);

  // Debug state changes
  useEffect(() => {
    console.log('🏗️ Job state changed:', {
      hasJob: !!job,
      jobId: job?.id,
      documentsCount: job?.documents?.length || 0,
      job
    });
  }, [job]);

  useEffect(() => {
    console.log('���️ JobDetails state changed:', {
      hasJobDetails: !!jobDetails,
      jobDetailsId: jobDetails?.id,
      documentsCount: jobDetails?.documents?.length || 0,
      jobDetails
    });
  }, [jobDetails]);
  const [currentAffidavitIndex, setCurrentAffidavitIndex] = useState(0);
  const [currentInvoiceIndex, setCurrentInvoiceIndex] = useState(0);
  const [currentDocumentIndex, setCurrentDocumentIndex] = useState(0);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<any>(null);
  const [expandedAttempts, setExpandedAttempts] = useState<Set<string>>(
    new Set(),
  );
  const [previewDocument, setPreviewDocument] = useState<any>(null);

  // Manual attempt states
  const [showNewAttemptDialog, setShowNewAttemptDialog] = useState(false);
  const [newAttemptForm, setNewAttemptForm] = useState({
    attemptDate: new Date().toISOString().split('T')[0],
    attemptTime: new Date().toTimeString().slice(0, 5),
    status: 'attempted',
    notes: '',
    recipientName: '',
    relationshipToRecipient: ''
  });
  const [submittingAttempt, setSubmittingAttempt] = useState(false);

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  // Memoized computed values for performance
  const sortedAttempts = useMemo(() => {
    if (!jobDetails?.attempts || jobDetails.attempts.length === 0) return [];
    return jobDetails.attempts.sort((a: any, b: any) => {
      const dateA = a.served_at ? new Date(a.served_at).getTime() : 0;
      const dateB = b.served_at ? new Date(b.served_at).getTime() : 0;
      return dateA - dateB;
    });
  }, [jobDetails?.attempts]);

  const validDocuments = useMemo(() => {
    const allDocuments = jobDetails?.documentsToBeServed || jobDetails?.documents || [];
    return allDocuments.filter(doc =>
      doc && (doc.title || doc.name || doc.upload?.links?.download_url || doc.external_url)
    );
  }, [jobDetails?.documentsToBeServed, jobDetails?.documents]);

  const filteredAttachments = useMemo(() => {
    if (!jobDetails?.miscAttachments) return [];
    return jobDetails.miscAttachments.filter((attachment: any) => {
      const isMobileAttemptPhoto = attachment.title?.includes("Mobile Attempt Photo") ||
        attachment.mobile_app_attempt ||
        attachment.title?.toLowerCase().includes("attempt photo");
      const isAffidavit = attachment.title?.toLowerCase().includes("declaration of service") ||
        attachment.title?.toLowerCase().includes("affidavit") ||
        attachment.document_type?.toLowerCase().includes("affidavit");
      return !isMobileAttemptPhoto && !isAffidavit;
    });
  }, [jobDetails?.miscAttachments]);

  // Helper function to convert ServeManager document URLs to our proxy
  const getProxyDownloadUrl = useCallback((originalUrl: string) => {
    console.log(`🔗 getProxyDownloadUrl called with: ${originalUrl}`);

    if (!originalUrl) {
      console.log(`❌ No URL provided, returning null`);
      return null;
    }

    // For local uploads, return the URL as-is
    if (originalUrl.startsWith('/uploads/')) {
      console.log(`✅ Local upload URL, returning as-is: ${originalUrl}`);
      return originalUrl;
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
  }, []);

  // Helper function to determine file type from URL or name
  const getFileType = useCallback((url: string, name?: string) => {
    const fileName = name || url;
    const extension = fileName.split('.').pop()?.toLowerCase();

    console.log('🔍 File type detection:', { url, name, fileName, extension });

    switch (extension) {
      case 'pdf':
        return 'pdf';
      case 'doc':
      case 'docx':
        return 'word';
      case 'xls':
      case 'xlsx':
        return 'excel';
      case 'ppt':
      case 'pptx':
        return 'powerpoint';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'bmp':
      case 'webp':
        return 'image';
      case 'txt':
        return 'text';
      case 'rtf':
        return 'rtf';
      default:
        return 'unknown';
    }
  }, []);

  // Helper function for preview URLs that adds preview parameter
  const getPreviewUrl = useCallback((originalUrl: string) => {
    console.log(`🔗 getPreviewUrl called with: ${originalUrl}`);

    if (!originalUrl) {
      console.log(`❌ No URL provided for preview`);
      return null;
    }

    // For local uploads, return the URL as-is
    if (originalUrl.startsWith('/uploads/')) {
      console.log(`✅ Local upload preview URL: ${originalUrl}`);
      return originalUrl;
    }

    // Check if this is a ServeManager API URL (needs authentication)
    if (originalUrl.includes("servemanager.com/api")) {
      console.log(`🔒 ServeManager API URL detected, using proxy`);
      // Use the authenticated document proxy
      const proxyUrl = getProxyDownloadUrl(originalUrl);
      if (!proxyUrl) {
        console.log(`❌ Proxy URL generation failed`);
        return null;
      }

      // Add preview=true parameter to get inline disposition instead of attachment
      const url = new URL(proxyUrl, window.location.origin);
      url.searchParams.set("preview", "true");

      const finalUrl = url.toString();
      console.log(`✅ ServeManager preview URL: ${finalUrl}`);
      return finalUrl;
    }

    // For S3 URLs or other external URLs, use generic proxy
    if (
      originalUrl.includes("s3.amazonaws.com") ||
      originalUrl.startsWith("http")
    ) {
      const proxyUrl = `/api/proxy?url=${encodeURIComponent(originalUrl)}&preview=true`;
      return proxyUrl;
    }

    // Fallback to authenticated proxy
    const proxyUrl = getProxyDownloadUrl(originalUrl);
    if (!proxyUrl) return null;

    const url = new URL(proxyUrl, window.location.origin);
    url.searchParams.set("preview", "true");

    return url.toString();
  }, [getProxyDownloadUrl]);

  // Memoized component for attempt items to prevent unnecessary re-renders
  const AttemptItem = memo(({ attempt, index, isExpanded, onToggleExpanded }: {
    attempt: any;
    index: number;
    isExpanded: boolean;
    onToggleExpanded: (id: string) => void;
  }) => (
    <div key={attempt.id} className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onToggleExpanded(attempt.id)}
            className="p-1 h-8 w-8"
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
          <h4 className="font-medium text-lg">Attempt #{index + 1}</h4>
          <Badge
            className={
              attempt.success
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }
          >
            {attempt.success ? "Successful" : attempt.serve_type}
          </Badge>
          {attempt.mobile_app_attempt && (
            <Badge variant="outline" className="bg-blue-50 text-blue-700">
              Mobile App
            </Badge>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">
            {attempt.served_at
              ? new Date(attempt.served_at).toLocaleDateString() +
                " at " +
                new Date(attempt.served_at).toLocaleTimeString()
              : "No date"}
          </p>
          <div className="flex items-center text-sm text-slate-600">
            <User className="h-4 w-4 mr-1" />
            {attempt.process_server
              ? `${attempt.process_server.first_name} ${attempt.process_server.last_name}`
              : attempt.server_name || "Unknown Server"}
          </div>
        </div>
      </div>

      {/* Expandable content - only render when expanded */}
      {isExpanded && (
        <div className="space-y-4 border-t pt-4">
          {/* Rest of the expandable content would go here */}
          <div className="text-sm text-slate-600">
            Expandable content for attempt details...
          </div>
        </div>
      )}
    </div>
  ));
  AttemptItem.displayName = 'AttemptItem';

  const toggleAttemptExpanded = useCallback((attemptId: string) => {
    setExpandedAttempts(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(attemptId)) {
        newExpanded.delete(attemptId);
      } else {
        newExpanded.add(attemptId);
      }
      return newExpanded;
    });
  }, []);

  useEffect(() => {
    console.log('🔍 JobDetails useEffect triggered', {
      jobId,
      jobsLength: jobs.length,
      hasJobs: jobs.length > 0
    });

    if (jobId) {
      if (jobs.length > 0) {
        const foundJob = jobs.find((j) => j.id === jobId);
        console.log('🔍 Searching in API jobs', { foundJob: !!foundJob, jobId });
        if (foundJob) {
          console.log('✅ Found job in API jobs', foundJob);
          setJob(foundJob);
          fetchJobDetails(jobId);
        } else {
          console.log('❌ Job not found in API jobs, trying local jobs');
          loadLocalJob(jobId);
        }
      } else {
        console.log('⚠️ No API jobs loaded yet, trying local jobs directly');
        loadLocalJob(jobId);
      }
    } else {
      console.log('❌ No jobId provided');
    }
  }, [jobId, jobs]);

  const loadLocalJob = async (id: string) => {
    console.log('🔄 Loading local job', { id });
    try {
      const response = await fetch(`/api/jobs/${id}`);
      console.log('📡 Local job response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('📦 Local job data received:', {
          success: data.success,
          hasJob: !!data.job,
          jobId: data.job?.id,
          documentsCount: data.job?.documents?.length || 0,
          jobStructure: Object.keys(data.job || {})
        });

        if (data.success && data.job) {
          console.log('✅ Setting local job data', {
            documents: data.job.documents,
            status: data.job.status,
            client: data.job.client
          });
          setJob(data.job);
          setJobDetails(data.job); // For local jobs, the job data is the details
          setEditData(data.job); // Initialize edit data
          setLoading(false);
          return;
        } else {
          console.log('❌ Local job data invalid', data);
        }
      }

      // If local job not found either, show error
      toast.error("Job not found");
      setLoading(false);
    } catch (error) {
      console.error("Failed to load local job:", error);
      toast.error("Job not found");
      setLoading(false);
    }
  };

  const startEditing = useCallback(() => {
    setIsEditing(true);
    setEditData({ ...job });
  }, [job]);

  const cancelEditing = useCallback(() => {
    setIsEditing(false);
    setEditData({ ...job });
    setUploadedFiles([]);
  }, [job]);

  const saveChanges = async () => {
    try {
      setLoading(true);

      // First, upload any new files
      let newDocuments: any[] = [];
      if (uploadedFiles.length > 0) {
        setUploading(true);

        for (const file of uploadedFiles) {
          const formData = new FormData();
          formData.append('document', file);
          formData.append('jobId', job.id.toString());
          formData.append('documentType', 'general');
          formData.append('uploadedBy', 'user');

          const uploadResponse = await fetch('/api/documents/upload', {
            method: 'POST',
            body: formData
          });

          if (uploadResponse.ok) {
            const uploadData = await uploadResponse.json();
            console.log('Upload response:', uploadData);
            if (uploadData.success) {
              newDocuments.push({
                id: uploadData.document.id,
                name: uploadData.document.name,
                title: uploadData.document.name,
                external_url: uploadData.document.url,
                size: uploadData.document.size,
                type: uploadData.document.type,
                received_at: uploadData.document.uploadedAt,
                upload: {
                  links: {
                    download_url: uploadData.document.url
                  }
                }
              });
            } else {
              throw new Error(uploadData.error || `Failed to upload ${file.name}`);
            }
          } else {
            throw new Error(`Failed to upload ${file.name}`);
          }
        }
        setUploading(false);
      }

      // Prepare updated job data with properly formatted documents
      const updatedJob = {
        ...editData,
        documents: [...(editData.documents || []), ...newDocuments],
        updatedAt: new Date().toISOString()
      };

      const response = await fetch(`/api/jobs/${job.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedJob)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setJob(data.job);
          setJobDetails(data.job);
          setEditData(data.job);
          setIsEditing(false);
          setUploadedFiles([]);
          toast.success('Job updated successfully!');
        } else {
          throw new Error(data.error || 'Failed to update job');
        }
      } else {
        throw new Error('Failed to update job');
      }
    } catch (error) {
      console.error('Failed to save changes:', error);
      toast.error(`Failed to save changes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const handleFileUpload = (files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);
    setUploadedFiles(prev => [...prev, ...newFiles]);
    toast.success(`${newFiles.length} file(s) added for upload`);
  };

  const removeUploadedFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitAttempt = async () => {
    setSubmittingAttempt(true);
    try {
      const attemptDateTime = `${newAttemptForm.attemptDate}T${newAttemptForm.attemptTime}:00.000Z`;

      const newAttempt = {
        id: `attempt_${Date.now()}`,
        served_at: attemptDateTime,
        status: newAttemptForm.status,
        notes: newAttemptForm.notes,
        ...(newAttemptForm.status === 'served' && {
          recipient_name: newAttemptForm.recipientName,
          relationship_to_recipient: newAttemptForm.relationshipToRecipient
        })
      };

      const updatedJob = {
        ...job,
        attempts: [...(job.attempts || []), newAttempt],
        status: newAttemptForm.status === 'served' ? 'served' : job.status,
        updatedAt: new Date().toISOString()
      };

      const response = await fetch(`/api/jobs/${job.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedJob)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setJob(data.job);
          setJobDetails(data.job);
          setShowNewAttemptDialog(false);
          setNewAttemptForm({
            attemptDate: new Date().toISOString().split('T')[0],
            attemptTime: new Date().toTimeString().slice(0, 5),
            status: 'attempted',
            notes: '',
            recipientName: '',
            relationshipToRecipient: ''
          });
          toast.success('Service attempt recorded successfully');
        } else {
          throw new Error(data.error || 'Failed to record attempt');
        }
      } else {
        throw new Error('Failed to record attempt');
      }
    } catch (error) {
      console.error('Failed to record attempt:', error);
      toast.error(`Failed to record attempt: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSubmittingAttempt(false);
    }
  };

  const fetchJobDetails = async (id: string) => {
    console.log('🔄 Fetching ServeManager job details', { id });
    try {
      const response = await fetch(`/api/servemanager/jobs/${id}`);
      console.log('📡 ServeManager response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('📦 ServeManager job details:', {
          success: data.success,
          hasJob: !!data.job,
          documentsCount: data.job?.documents?.length || 0
        });

        if (data.success) {
          setJobDetails(data.job);
          console.log("✅ ServeManager job details loaded:", data.job);
        } else {
          console.log('❌ ServeManager job details failed:', data);
        }
      } else {
        const errorData = await response.json();
        console.log('❌ ServeManager fetch error:', errorData);
        toast.error(errorData.error || "Failed to load job details");
      }
    } catch (error) {
      console.error("❌ Failed to fetch ServeManager job details:", error);
      toast.error("Failed to load job details");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case "served":
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
      case "assigned":
        return "bg-blue-100 text-blue-800";
      case "not_served":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  }, []);

  const formatStatus = useCallback((status: string) => {
    return status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }, []);

  const handlePayment = async (invoice: any) => {
    setPaymentLoading(true);
    try {
      // Use client email from job data, fallback to a default
      const customerEmail = job?.client?.email || "customer@example.com";
      const customerName = job?.client?.name || "Customer";

      const result = await stripeService.payInvoice(
        invoice,
        customerEmail,
        customerName,
      );

      if (result.success) {
        toast.success(`Payment successful for Invoice #${invoice.id}`);
        // Refresh job details to get updated invoice status
        fetchJobDetails(jobId!);
      } else if (result.requires_action) {
        toast.info(
          "Payment requires additional authentication. Please set up a payment method.",
        );
      } else {
        toast.error(result.error || "Payment failed");
      }
    } catch (error) {
      console.error("Payment failed:", error);
      toast.error("Payment failed. Please try again.");
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleBulkPayment = async () => {
    if (!jobDetails?.invoices?.length) return;

    setPaymentLoading(true);
    try {
      const unpaidInvoices = jobDetails.invoices.filter(
        (inv: any) => parseFloat(inv.balance_due) > 0,
      );
      const totalAmount = unpaidInvoices.reduce(
        (sum: number, inv: any) => sum + parseFloat(inv.balance_due),
        0,
      );

      if (totalAmount === 0) {
        toast.error("No outstanding balance to pay");
        return;
      }

      // Use client email from job data, fallback to a default
      const customerEmail = job?.client?.email || "customer@example.com";
      const customerName = job?.client?.name || "Customer";

      const result = await stripeService.payInvoices(
        unpaidInvoices,
        customerEmail,
        customerName,
      );

      if (result.success) {
        toast.success(
          `Bulk payment successful for ${unpaidInvoices.length} invoices`,
        );
        // Refresh job details to get updated invoice status
        fetchJobDetails(jobId!);
      } else if (result.requires_action) {
        toast.info(
          "Payment requires additional authentication. Please set up a payment method.",
        );
      } else {
        toast.error(result.error || "Bulk payment failed");
      }
    } catch (error) {
      console.error("Bulk payment failed:", error);
      toast.error("Bulk payment failed. Please try again.");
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
        <h3 className="text-lg font-medium text-slate-900 mb-1">
          Job not found
        </h3>
        <p className="text-sm text-slate-500 mb-4">
          The requested job could not be found.
        </p>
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
            <p className="text-slate-600">
              {job.id} - {job.clientJobNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge className={getStatusColor(job.status)}>
            {formatStatus(job.status)}
          </Badge>
          {isEditing ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={cancelEditing}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={saveChanges}
                disabled={loading || uploading}
                className="bg-green-600 hover:bg-green-700"
              >
                {uploading ? 'Uploading documents...' : loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={startEditing}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Job
              </Button>
              <HeaderServerAssignment job={job} onUpdate={() => loadLocalJob(jobId!)} />
            </>
          )}
        </div>
      </div>

      {/* Comprehensive Job Information Card with Tabs */}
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
            {jobDetails?.invoices?.length > 0 && (
              <div className="text-right">
                <p className="text-2xl font-bold">${job.amount.toFixed(2)}</p>
                <p className="text-sm text-slate-500">Service Fee</p>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="job-info" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="job-info">Job Information</TabsTrigger>
              <TabsTrigger value="recipient">Recipient Information</TabsTrigger>
              <TabsTrigger value="court-timeline">
                Court Case & Timeline
              </TabsTrigger>
            </TabsList>

            {/* Job Information Tab */}
            <TabsContent value="job-info" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Job ID
                  </label>
                  <p className="text-sm text-slate-900">{job.id}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Client Job #
                  </label>
                  {isEditing ? (
                    <Input
                      value={editData.clientJobNumber || ''}
                      onChange={(e) => setEditData({...editData, clientJobNumber: e.target.value})}
                      className="mt-1"
                    />
                  ) : (
                    <p className="text-sm text-slate-900">
                      {job.clientJobNumber}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Service Type
                  </label>
                  {isEditing ? (
                    <Select
                      value={editData.serviceType || ''}
                      onValueChange={(value) => setEditData({...editData, serviceType: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard-service">Standard Service</SelectItem>
                        <SelectItem value="subpoena">Subpoena Service</SelectItem>
                        <SelectItem value="citation">Citation Service</SelectItem>
                        <SelectItem value="notice">Notice Service</SelectItem>
                        <SelectItem value="special">Special Service</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-slate-900">{job.serviceType}</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Priority
                  </label>
                  {isEditing ? (
                    <Select
                      value={editData.priority || ''}
                      onValueChange={(value) => setEditData({...editData, priority: value})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="rush">Rush (+$50)</SelectItem>
                        <SelectItem value="urgent">Urgent (+$100)</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="outline">{job.priority}</Badge>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Attempts
                  </label>
                  <p className="text-sm text-slate-900">{job.attemptCount}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Client
                  </label>
                  <p className="text-sm text-slate-900">{job.client.name}</p>
                </div>
              </div>
            </TabsContent>

            {/* Recipient Information Tab */}
            <TabsContent value="recipient" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Name
                  </label>
                  {isEditing ? (
                    <Input
                      value={editData.recipient?.name || ''}
                      onChange={(e) => setEditData({
                        ...editData,
                        recipient: {...editData.recipient, name: e.target.value}
                      })}
                      className="mt-1"
                    />
                  ) : (
                    <p className="text-sm text-slate-900">{job.recipient.name}</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Address
                  </label>
                  {isEditing ? (
                    <Input
                      value={editData.recipient?.address || ''}
                      onChange={(e) => setEditData({
                        ...editData,
                        recipient: {...editData.recipient, address: e.target.value}
                      })}
                      className="mt-1"
                    />
                  ) : (
                    <p className="text-sm text-slate-900">
                      {job.recipient.address}
                    </p>
                  )}
                </div>
                {jobDetails?.recipient && (
                  <>
                    {jobDetails.recipient.email && (
                      <div>
                        <label className="text-sm font-medium text-slate-700">
                          Email
                        </label>
                        <p className="text-sm text-slate-900">
                          {jobDetails.recipient.email}
                        </p>
                      </div>
                    )}
                    {jobDetails.recipient.phone && (
                      <div>
                        <label className="text-sm font-medium text-slate-700">
                          Phone
                        </label>
                        <p className="text-sm text-slate-900">
                          {jobDetails.recipient.phone}
                        </p>
                      </div>
                    )}
                  </>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Server
                  </label>
                  <p className="text-sm text-slate-900">
                    {job.server?.name || "Not assigned"}
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* Court Case & Timeline Tab */}
            <TabsContent value="court-timeline" className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                {jobDetails?.courtCase ? (
                  <>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Case Number
                      </label>
                      <p className="text-sm text-slate-900 font-mono">
                        {jobDetails.courtCase.number}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700">
                        Court
                      </label>
                      <p className="text-sm text-slate-900">
                        {jobDetails.courtCase.court?.branch_name || "N/A"}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium text-slate-700">
                        Plaintiff
                      </label>
                      <p className="text-sm text-slate-900">
                        {jobDetails.courtCase.plaintiff}
                      </p>
                    </div>
                    {jobDetails.courtCase.defendant && (
                      <div className="col-span-2">
                        <label className="text-sm font-medium text-slate-700">
                          Defendant
                        </label>
                        <p className="text-sm text-slate-900">
                          {jobDetails.courtCase.defendant}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="col-span-2">
                    <p className="text-sm text-slate-500">
                      No court case information available
                    </p>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Created
                  </label>
                  <p className="text-sm text-slate-900">
                    {new Date(job.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {job.dueDate && (
                  <div>
                    <label className="text-sm font-medium text-slate-700">
                      Due Date
                    </label>
                    <p className="text-sm text-slate-900">
                      {new Date(job.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Tabbed Content */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Attempts</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="affidavit">Affidavit</TabsTrigger>
        </TabsList>

        {/* Attempts Tab */}
        <TabsContent value="overview">
          <div className="space-y-6">
            {/* Service Attempts */}
            {jobDetails?.attempts && jobDetails.attempts.length > 0 ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Service Attempts</CardTitle>
                      <CardDescription>
                        History of service attempts for this job
                      </CardDescription>
                    </div>
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => setShowNewAttemptDialog(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      New Attempt
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {jobDetails.attempts
                      .sort((a: any, b: any) => {
                        // Sort by served_at date, oldest first (for proper attempt numbering)
                        const dateA = a.served_at
                          ? new Date(a.served_at).getTime()
                          : 0;
                        const dateB = b.served_at
                          ? new Date(b.served_at).getTime()
                          : 0;
                        return dateA - dateB;
                      })
                      .map((attempt: any, index: number) => {
                        const isExpanded = expandedAttempts.has(attempt.id);
                        const toggleExpanded = () => {
                          const newExpanded = new Set(expandedAttempts);
                          if (isExpanded) {
                            newExpanded.delete(attempt.id);
                          } else {
                            newExpanded.add(attempt.id);
                          }
                          setExpandedAttempts(newExpanded);
                        };

                        return (
                          <div
                            key={attempt.id}
                            className="border rounded-lg p-4"
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={toggleExpanded}
                                  className="p-1 h-8 w-8"
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </Button>
                                <h4 className="font-medium text-lg">
                                  Attempt #{index + 1}
                                </h4>
                                <Badge
                                  className={
                                    attempt.success
                                      ? "bg-green-100 text-green-800"
                                      : "bg-red-100 text-red-800"
                                  }
                                >
                                  {attempt.success
                                    ? "Successful"
                                    : attempt.serve_type}
                                </Badge>
                                {attempt.mobile_app_attempt && (
                                  <Badge
                                    variant="outline"
                                    className="bg-blue-50 text-blue-700"
                                  >
                                    Mobile App
                                  </Badge>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-slate-500">
                                  {attempt.served_at
                                    ? new Date(
                                        attempt.served_at,
                                      ).toLocaleDateString() +
                                      " at " +
                                      new Date(
                                        attempt.served_at,
                                      ).toLocaleTimeString()
                                    : "No date"}
                                </p>
                                <div className="flex items-center text-sm text-slate-600">
                                  <User className="h-4 w-4 mr-1" />
                                  {attempt.process_server
                                    ? `${attempt.process_server.first_name} ${attempt.process_server.last_name}`
                                    : attempt.server_name || "Unknown Server"}
                                </div>
                              </div>
                            </div>

                            {/* Expandable detailed content */}
                            {isExpanded && (
                              <div className="space-y-4 border-t pt-4">
                                {/* Attempt Details */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label className="text-sm font-medium text-slate-700">
                                      Serve Type
                                    </label>
                                    <p className="text-sm text-slate-900">
                                      {attempt.serve_type}
                                    </p>
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium text-slate-700">
                                      Service Status
                                    </label>
                                    <p className="text-sm text-slate-900">
                                      {attempt.service_status}
                                    </p>
                                  </div>
                                  {attempt.recipient && (
                                    <div>
                                      <label className="text-sm font-medium text-slate-700">
                                        Recipient
                                      </label>
                                      <p className="text-sm text-slate-900">
                                        {attempt.recipient.name}
                                      </p>
                                    </div>
                                  )}
                                  {attempt.address && (
                                    <div>
                                      <label className="text-sm font-medium text-slate-700">
                                        Address
                                      </label>
                                      <p className="text-sm text-slate-900">
                                        {attempt.address.address1},{" "}
                                        {attempt.address.city},{" "}
                                        {attempt.address.state}{" "}
                                        {attempt.address.postal_code}
                                      </p>
                                    </div>
                                  )}
                                </div>

                                {/* Recipient Description for successful serves - use actual ServeManager structure */}
                                {attempt.success && attempt.recipient && (
                                  <div>
                                    <label className="text-sm font-medium text-slate-700">
                                      Recipient Description
                                    </label>
                                    <div className="text-sm text-slate-900 mt-1 p-3 bg-slate-50 rounded-md">
                                      {attempt.recipient.name && (
                                        <div>
                                          <strong>Name:</strong>{" "}
                                          {attempt.recipient.name}
                                        </div>
                                      )}
                                      {attempt.recipient.description && (
                                        <div>
                                          <strong>Description:</strong>{" "}
                                          {attempt.recipient.description}
                                        </div>
                                      )}
                                      {attempt.recipient.age && (
                                        <div>
                                          <strong>Age:</strong>{" "}
                                          {attempt.recipient.age}
                                        </div>
                                      )}
                                      {attempt.recipient.ethnicity && (
                                        <div>
                                          <strong>Ethnicity:</strong>{" "}
                                          {attempt.recipient.ethnicity}
                                        </div>
                                      )}
                                      {attempt.recipient.gender && (
                                        <div>
                                          <strong>Gender:</strong>{" "}
                                          {attempt.recipient.gender}
                                        </div>
                                      )}
                                      {attempt.recipient.weight && (
                                        <div>
                                          <strong>Weight:</strong>{" "}
                                          {attempt.recipient.weight}
                                        </div>
                                      )}
                                      {(attempt.recipient.height1 ||
                                        attempt.recipient.height2) && (
                                        <div>
                                          <strong>Height:</strong>{" "}
                                          {attempt.recipient.height1 || ""}
                                          {attempt.recipient.height1 &&
                                          attempt.recipient.height2
                                            ? "'"
                                            : ""}
                                          {attempt.recipient.height2 || ""}
                                          {attempt.recipient.height2 ? '"' : ""}
                                        </div>
                                      )}
                                      {attempt.recipient.hair && (
                                        <div>
                                          <strong>Hair:</strong>{" "}
                                          {attempt.recipient.hair}
                                        </div>
                                      )}
                                      {attempt.recipient.eyes && (
                                        <div>
                                          <strong>Eyes:</strong>{" "}
                                          {attempt.recipient.eyes}
                                        </div>
                                      )}
                                      {attempt.recipient.relationship && (
                                        <div>
                                          <strong>Relationship:</strong>{" "}
                                          {attempt.recipient.relationship}
                                        </div>
                                      )}

                                      {/* Show message if all fields are null/empty */}
                                      {!attempt.recipient.name &&
                                        !attempt.recipient.description &&
                                        !attempt.recipient.age &&
                                        !attempt.recipient.ethnicity &&
                                        !attempt.recipient.gender &&
                                        !attempt.recipient.weight &&
                                        !attempt.recipient.height1 &&
                                        !attempt.recipient.height2 &&
                                        !attempt.recipient.hair &&
                                        !attempt.recipient.eyes &&
                                        !attempt.recipient.relationship && (
                                          <div className="text-slate-500 italic">
                                            No recipient description available
                                            for this attempt
                                          </div>
                                        )}
                                    </div>
                                  </div>
                                )}

                                {/* Description */}
                                {attempt.description && (
                                  <div>
                                    <label className="text-sm font-medium text-slate-700">
                                      Attempt Details
                                    </label>
                                    <p className="text-sm text-slate-900 mt-1 p-3 bg-slate-50 rounded-md">
                                      {attempt.description}
                                    </p>
                                  </div>
                                )}

                                {/* Attempt Photos - only in expanded view */}
                                {attempt.photos &&
                                  attempt.photos.length > 0 && (
                                    <div>
                                      <label className="text-sm font-medium text-slate-700 mb-2 block">
                                        Attempt Photos
                                      </label>
                                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                        {attempt.photos.map((photo: any) => (
                                          <div
                                            key={photo.id}
                                            className="border rounded-lg overflow-hidden"
                                          >
                                            {photo.upload?.links
                                              ?.download_url && (
                                              <div
                                                className="group relative cursor-pointer"
                                                onClick={() =>
                                                  setSelectedPhoto(photo)
                                                }
                                              >
                                                <img
                                                  src={getProxyDownloadUrl(
                                                    photo.upload.links
                                                      .download_url,
                                                  )}
                                                  alt={
                                                    photo.title ||
                                                    "Attempt photo"
                                                  }
                                                  className="w-full h-24 object-cover"
                                                  onError={(e) => {
                                                    // Fallback if image fails to load
                                                    (
                                                      e.target as HTMLImageElement
                                                    ).style.display = "none";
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
                                              <p className="text-xs font-medium truncate">
                                                {photo.title}
                                              </p>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                {/* GPS Information */}
                                {(attempt.lat || attempt.lng) && (
                                  <div>
                                    <label className="text-sm font-medium text-slate-700">
                                      Location
                                    </label>
                                    <div className="grid grid-cols-2 gap-4 mt-1">
                                      <div>
                                        <p className="text-xs text-slate-500">
                                          Latitude
                                        </p>
                                        <p className="text-sm">{attempt.lat}</p>
                                      </div>
                                      <div>
                                        <p className="text-xs text-slate-500">
                                          Longitude
                                        </p>
                                        <p className="text-sm">{attempt.lng}</p>
                                      </div>
                                      {attempt.gps_accuracy && (
                                        <div>
                                          <p className="text-xs text-slate-500">
                                            GPS Accuracy
                                          </p>
                                          <p className="text-sm">
                                            {attempt.gps_accuracy}
                                          </p>
                                        </div>
                                      )}
                                      {attempt.gps_timestamp && (
                                        <div>
                                          <p className="text-xs text-slate-500">
                                            GPS Time
                                          </p>
                                          <p className="text-sm">
                                            {new Date(
                                              attempt.gps_timestamp,
                                            ).toLocaleString()}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Service Attempts</CardTitle>
                      <CardDescription>
                        History of service attempts for this job
                      </CardDescription>
                    </div>
                    <Dialog open={showNewAttemptDialog} onOpenChange={setShowNewAttemptDialog}>
                      <DialogTrigger asChild>
                        <Button className="bg-green-600 hover:bg-green-700">
                          <Plus className="h-4 w-4 mr-2" />
                          New Attempt
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <DialogTitle>Record Service Attempt</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="attemptDate">Date</Label>
                              <Input
                                id="attemptDate"
                                type="date"
                                value={newAttemptForm.attemptDate}
                                onChange={(e) => setNewAttemptForm({...newAttemptForm, attemptDate: e.target.value})}
                              />
                            </div>
                            <div>
                              <Label htmlFor="attemptTime">Time</Label>
                              <Input
                                id="attemptTime"
                                type="time"
                                value={newAttemptForm.attemptTime}
                                onChange={(e) => setNewAttemptForm({...newAttemptForm, attemptTime: e.target.value})}
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="status">Status</Label>
                            <Select
                              value={newAttemptForm.status}
                              onValueChange={(value) => setNewAttemptForm({...newAttemptForm, status: value})}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="served">Successfully Served</SelectItem>
                                <SelectItem value="attempted">Attempted - Not Served</SelectItem>
                                <SelectItem value="no_access">No Access</SelectItem>
                                <SelectItem value="not_home">Not Home</SelectItem>
                                <SelectItem value="refused">Refused Service</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          {newAttemptForm.status === 'served' && (
                            <>
                              <div>
                                <Label htmlFor="recipientName">Recipient Name</Label>
                                <Input
                                  id="recipientName"
                                  value={newAttemptForm.recipientName}
                                  onChange={(e) => setNewAttemptForm({...newAttemptForm, recipientName: e.target.value})}
                                  placeholder="Person served"
                                />
                              </div>
                              <div>
                                <Label htmlFor="relationship">Relationship</Label>
                                <Select
                                  value={newAttemptForm.relationshipToRecipient}
                                  onValueChange={(value) => setNewAttemptForm({...newAttemptForm, relationshipToRecipient: value})}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select relationship" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="self">Self</SelectItem>
                                    <SelectItem value="spouse">Spouse</SelectItem>
                                    <SelectItem value="family_member">Family Member</SelectItem>
                                    <SelectItem value="authorized_agent">Authorized Agent</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </>
                          )}
                          <div>
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                              id="notes"
                              value={newAttemptForm.notes}
                              onChange={(e) => setNewAttemptForm({...newAttemptForm, notes: e.target.value})}
                              placeholder="Details about the attempt..."
                              rows={3}
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              onClick={() => setShowNewAttemptDialog(false)}
                              disabled={submittingAttempt}
                            >
                              Cancel
                            </Button>
                            <Button
                              onClick={handleSubmitAttempt}
                              disabled={submittingAttempt}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {submittingAttempt ? 'Recording...' : 'Record Attempt'}
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <div className="text-slate-400 mb-2">
                      <svg className="h-12 w-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-slate-900 mb-1">No service attempts yet</h3>
                    <p className="text-slate-500">Service attempts will appear here once the process server begins work on this job.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Documents</h3>
                <p className="text-sm text-slate-600">
                  Legal documents and attachments for this job
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="file"
                  multiple
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                  id="additional-document-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById('additional-document-upload')?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Add Documents
                </Button>
              </div>
            </div>

            {/* Show newly uploaded files */}
            {uploadedFiles.length > 0 && (
              <Card className="border-blue-200 bg-blue-50">
                <CardHeader>
                  <CardTitle className="text-blue-800">New Documents (Pending Save)</CardTitle>
                  <CardDescription className="text-blue-600">
                    These documents will be added when you save your changes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {uploadedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-white border rounded">
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 mr-3 text-blue-600" />
                          <div>
                            <span className="font-medium">{file.name}</span>
                            <span className="text-sm text-slate-500 ml-2">
                              ({(file.size / 1024 / 1024).toFixed(1)} MB)
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUploadedFile(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-6">
              {/* Documents to be Served - With PDF Viewer */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Documents to be Served</CardTitle>
                      <CardDescription>
                        Legal documents that need to be served to the recipient
                      </CardDescription>
                    </div>
                    {(() => {
                      const allDocuments = jobDetails?.documentsToBeServed || jobDetails?.documents || [];
                      const validDocuments = allDocuments.filter(doc =>
                        doc && (doc.title || doc.name || doc.upload?.links?.download_url || doc.external_url)
                      );
                      return validDocuments.length > 1 && (
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-slate-600">
                            {Math.min(currentDocumentIndex + 1, validDocuments.length)} of {validDocuments.length}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setCurrentDocumentIndex(
                                Math.max(0, currentDocumentIndex - 1),
                              )
                            }
                            disabled={currentDocumentIndex === 0}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setCurrentDocumentIndex(
                                Math.min(
                                  validDocuments.length - 1,
                                  currentDocumentIndex + 1,
                                ),
                              )
                            }
                            disabled={currentDocumentIndex >= validDocuments.length - 1}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })()}
                  </div>
                </CardHeader>
                <CardContent>
                  {(() => {
                    // Filter out empty or invalid documents
                    const allDocuments = jobDetails?.documentsToBeServed || jobDetails?.documents || [];
                    console.log('📄 Document debugging:', {
                      allDocumentsCount: allDocuments.length,
                      allDocuments: allDocuments,
                      jobDetails: jobDetails,
                      documentsToBeServed: jobDetails?.documentsToBeServed,
                      documents: jobDetails?.documents
                    });

                    const validDocuments = allDocuments.filter(doc => {
                      const isValid = doc && (doc.title || doc.name || doc.upload?.links?.download_url || doc.external_url);
                      console.log('📄 Document validation:', { doc, isValid });
                      return isValid;
                    });

                    console.log('📄 Valid documents:', {
                      validCount: validDocuments.length,
                      validDocuments
                    });

                    return validDocuments.length > 0 ? (
                      <div className="space-y-6">
                        {(() => {
                          const currentDocument = validDocuments[Math.min(currentDocumentIndex, validDocuments.length - 1)];
                          return (
                            <div key={currentDocument.id || currentDocumentIndex}>
                              {/* Document Header */}
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h3 className="text-lg font-semibold">
                                    {currentDocument.title || currentDocument.name || `Document ${currentDocumentIndex + 1}`}
                                  </h3>
                                  <p className="text-sm text-slate-500">
                                    {currentDocument.upload?.page_count > 0 &&
                                      `${currentDocument.upload.page_count} pages • `}
                                    {currentDocument.size && `${(currentDocument.size / 1024 / 1024).toFixed(1)} MB • `}
                                    Received:{" "}
                                    {currentDocument.received_at
                                      ? new Date(currentDocument.received_at).toLocaleDateString()
                                      : jobDetails?.createdAt
                                      ? new Date(jobDetails.createdAt).toLocaleDateString()
                                      : "N/A"}
                                  </p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  {(currentDocument.upload?.links?.download_url ||
                                    currentDocument.external_url) && (
                                    <Button variant="outline" size="sm" asChild>
                                      <a
                                        href={getProxyDownloadUrl(
                                          currentDocument.upload?.links
                                            ?.download_url ||
                                            currentDocument.external_url,
                                        )}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <Download className="h-4 w-4 mr-2" />
                                        Download
                                      </a>
                                    </Button>
                                  )}
                                </div>
                              </div>

                              {/* Multi-Format Document Viewer */}
                              {(() => {
                                const documentUrl = currentDocument.upload?.links?.download_url || currentDocument.external_url;
                                const fileName = currentDocument.title || currentDocument.name || '';
                                const fileType = getFileType(documentUrl || '', fileName);

                                console.log('🎥 Document viewer debugging:', {
                                  currentDocument,
                                  documentUrl,
                                  fileName,
                                  fileType,
                                  uploadLinks: currentDocument.upload?.links,
                                  externalUrl: currentDocument.external_url
                                });

                                if (!documentUrl) {
                                  return (
                                    <div className="border rounded-lg p-8 text-center bg-slate-50">
                                      <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                                      <p className="text-slate-600 mb-2">
                                        {fileName ? `Document: ${fileName}` : 'Document uploaded'}
                                      </p>
                                      <p className="text-sm text-slate-500">
                                        {currentDocument.type || 'File uploaded for service'}
                                      </p>
                                    </div>
                                  );
                                }

                                const previewUrl = getPreviewUrl(documentUrl);

                                switch (fileType) {
                                  case 'pdf':
                                    return (
                                      <div className="border rounded-lg overflow-hidden bg-slate-50">
                                        <iframe
                                          src={previewUrl}
                                          className="w-full h-[600px] border-0"
                                          title={`PDF Document: ${fileName}`}
                                          onError={(e) => {
                                            console.error("PDF iframe failed to load:", e);
                                          }}
                                        />
                                      </div>
                                    );

                                  case 'image':
                                    return (
                                      <div className="border rounded-lg overflow-hidden bg-slate-50">
                                        <div className="p-4 bg-white border-b">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center">
                                              <FileImage className="h-5 w-5 text-blue-600 mr-2" />
                                              <span className="font-medium">Image Preview</span>
                                            </div>
                                            <div className="flex gap-2">
                                              <Button variant="outline" size="sm" asChild>
                                                <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                                                  <Download className="h-4 w-4 mr-2" />
                                                  Download
                                                </a>
                                              </Button>
                                            </div>
                                          </div>
                                        </div>
                                        <div className="p-4 flex justify-center">
                                          <img
                                            src={documentUrl}
                                            alt={fileName}
                                            className="max-w-full max-h-[500px] object-contain rounded"
                                            onError={(e) => {
                                              console.error("Image failed to load:", e);
                                            }}
                                          />
                                        </div>
                                      </div>
                                    );

                                  case 'word':
                                    return (
                                      <div className="border rounded-lg bg-slate-50">
                                        <div className="p-6 text-center">
                                          <FileText className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                                          <h3 className="text-lg font-semibold mb-2">Microsoft Word Document</h3>
                                          <p className="text-slate-600 mb-4">{fileName}</p>
                                          <p className="text-sm text-slate-500 mb-6">
                                            Word documents cannot be previewed in the browser. Please download to view the full content.
                                          </p>
                                          <div className="flex justify-center gap-3">
                                            <Button variant="outline" asChild>
                                              <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                                                <Download className="h-4 w-4 mr-2" />
                                                Download Document
                                              </a>
                                            </Button>
                                            <Button asChild>
                                              <a
                                                href={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(window.location.origin + documentUrl)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                              >
                                                <Eye className="h-4 w-4 mr-2" />
                                                Open in Office Online
                                              </a>
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    );

                                  case 'excel':
                                    return (
                                      <div className="border rounded-lg bg-slate-50">
                                        <div className="p-6 text-center">
                                          <FileSpreadsheet className="h-16 w-16 text-green-600 mx-auto mb-4" />
                                          <h3 className="text-lg font-semibold mb-2">Microsoft Excel Spreadsheet</h3>
                                          <p className="text-slate-600 mb-4">{fileName}</p>
                                          <p className="text-sm text-slate-500 mb-6">
                                            Excel spreadsheets cannot be previewed in the browser. Please download to view the full content.
                                          </p>
                                          <div className="flex justify-center gap-3">
                                            <Button variant="outline" asChild>
                                              <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                                                <Download className="h-4 w-4 mr-2" />
                                                Download Spreadsheet
                                              </a>
                                            </Button>
                                            <Button asChild>
                                              <a
                                                href={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(window.location.origin + documentUrl)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                              >
                                                <Eye className="h-4 w-4 mr-2" />
                                                Open in Office Online
                                              </a>
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    );

                                  case 'powerpoint':
                                    return (
                                      <div className="border rounded-lg bg-slate-50">
                                        <div className="p-6 text-center">
                                          <Presentation className="h-16 w-16 text-orange-600 mx-auto mb-4" />
                                          <h3 className="text-lg font-semibold mb-2">Microsoft PowerPoint Presentation</h3>
                                          <p className="text-slate-600 mb-4">{fileName}</p>
                                          <p className="text-sm text-slate-500 mb-6">
                                            PowerPoint presentations cannot be previewed in the browser. Please download to view the full content.
                                          </p>
                                          <div className="flex justify-center gap-3">
                                            <Button variant="outline" asChild>
                                              <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                                                <Download className="h-4 w-4 mr-2" />
                                                Download Presentation
                                              </a>
                                            </Button>
                                            <Button asChild>
                                              <a
                                                href={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(window.location.origin + documentUrl)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                              >
                                                <Eye className="h-4 w-4 mr-2" />
                                                Open in Office Online
                                              </a>
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    );

                                  case 'text':
                                    return (
                                      <div className="border rounded-lg overflow-hidden bg-slate-50">
                                        <div className="p-4 bg-white border-b">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center">
                                              <FileText className="h-5 w-5 text-slate-600 mr-2" />
                                              <span className="font-medium">Text Document</span>
                                            </div>
                                            <Button variant="outline" size="sm" asChild>
                                              <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                                                <Download className="h-4 w-4 mr-2" />
                                                Download
                                              </a>
                                            </Button>
                                          </div>
                                        </div>
                                        <iframe
                                          src={documentUrl}
                                          className="w-full h-[500px] border-0"
                                          title={`Text Document: ${fileName}`}
                                        />
                                      </div>
                                    );

                                  default:
                                    return (
                                      <div className="border rounded-lg bg-slate-50">
                                        <div className="p-6 text-center">
                                          <FileText className="h-16 w-16 text-slate-400 mx-auto mb-4" />
                                          <h3 className="text-lg font-semibold mb-2">Document File</h3>
                                          <p className="text-slate-600 mb-4">{fileName}</p>
                                          <p className="text-sm text-slate-500 mb-6">
                                            This file type cannot be previewed in the browser. Please download to view the content.
                                          </p>
                                          <Button asChild>
                                            <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                                              <Download className="h-4 w-4 mr-2" />
                                              Download File
                                            </a>
                                          </Button>
                                        </div>
                                      </div>
                                    );
                                }
                              })()}
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-600">
                          No documents to be served
                        </p>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>

              {/* Miscellaneous Attachments - Simple List */}
              <Card>
                <CardHeader>
                  <CardTitle>Attachments</CardTitle>
                  <CardDescription>
                    Additional documents related to this job (excluding attempt
                    photos)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {jobDetails?.miscAttachments?.filter((attachment: any) => {
                    // Filter out mobile attempt photos and affidavits (they have their own tabs)
                    const isMobileAttemptPhoto =
                      attachment.title?.includes("Mobile Attempt Photo") ||
                      attachment.mobile_app_attempt ||
                      attachment.title?.toLowerCase().includes("attempt photo");

                    const isAffidavit =
                      attachment.title
                        ?.toLowerCase()
                        .includes("declaration of service") ||
                      attachment.title?.toLowerCase().includes("affidavit") ||
                      attachment.document_type
                        ?.toLowerCase()
                        .includes("affidavit");

                    return !isMobileAttemptPhoto && !isAffidavit;
                  }).length > 0 ? (
                    <div className="space-y-4">
                      {jobDetails.miscAttachments
                        .filter((attachment: any) => {
                          const isMobileAttemptPhoto =
                            attachment.title?.includes(
                              "Mobile Attempt Photo",
                            ) ||
                            attachment.mobile_app_attempt ||
                            attachment.title
                              ?.toLowerCase()
                              .includes("attempt photo");

                          const isAffidavit =
                            attachment.title
                              ?.toLowerCase()
                              .includes("declaration of service") ||
                            attachment.title
                              ?.toLowerCase()
                              .includes("affidavit") ||
                            attachment.document_type
                              ?.toLowerCase()
                              .includes("affidavit");

                          return !isMobileAttemptPhoto && !isAffidavit;
                        })
                        .map((attachment: any) => (
                          <div
                            key={attachment.id}
                            className="flex items-center justify-between p-4 border rounded-lg"
                          >
                            <div className="flex items-center space-x-3">
                              <FileText className="h-8 w-8 text-slate-600" />
                              <div>
                                <p className="font-medium">
                                  {attachment.title}
                                </p>
                                <p className="text-sm text-slate-500">
                                  {attachment.upload?.file_name &&
                                    `${attachment.upload.file_name} • `}
                                  {attachment.upload?.file_size &&
                                    `${Math.round(attachment.upload.file_size / 1024)} KB`}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {(attachment.upload?.links?.download_url ||
                                attachment.external_url) && (
                                <Button variant="outline" size="sm" asChild>
                                  <a
                                    href={getProxyDownloadUrl(
                                      attachment.upload?.links?.download_url ||
                                        attachment.external_url,
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </a>
                                </Button>
                              )}
                              {(attachment.upload?.links?.download_url ||
                                attachment.external_url) && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setPreviewDocument({
                                      id: attachment.id,
                                      title: attachment.title,
                                      downloadUrl:
                                        attachment.upload?.links
                                          ?.download_url ||
                                        attachment.external_url,
                                      pageCount: attachment.upload?.page_count,
                                      receivedAt: attachment.received_at,
                                      upload: attachment.upload,
                                    });
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  Preview
                                </Button>
                              )}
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
          </div>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Invoices</CardTitle>
                  <CardDescription>
                    Issued invoices for this job
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/invoices">
                      <FileText className="h-4 w-4 mr-2" />
                      All Invoices
                    </Link>
                  </Button>
                  {jobDetails?.invoices?.length > 1 && (
                    <>
                      <span className="text-sm text-slate-600">
                        {currentInvoiceIndex + 1} of{" "}
                        {jobDetails.invoices.length}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentInvoiceIndex(
                            Math.max(0, currentInvoiceIndex - 1),
                          )
                        }
                        disabled={currentInvoiceIndex === 0}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentInvoiceIndex(
                            Math.min(
                              jobDetails.invoices.length - 1,
                              currentInvoiceIndex + 1,
                            ),
                          )
                        }
                        disabled={
                          currentInvoiceIndex === jobDetails.invoices.length - 1
                        }
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                  {jobDetails?.invoices?.length > 0 && (
                    <Button
                      onClick={() => handleBulkPayment()}
                      disabled={paymentLoading}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <CreditCard className="h-4 w-4 mr-2" />
                      {paymentLoading ? "Processing..." : "Pay All Invoices"}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {jobDetails?.invoices?.length > 0 ? (
                <div className="space-y-6">
                  {(() => {
                    const currentInvoice =
                      jobDetails.invoices[currentInvoiceIndex];
                    return (
                      <div key={currentInvoice.id}>
                        {/* Invoice Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold">
                              Invoice #{currentInvoice.id}
                            </h3>
                            <p className="text-sm text-slate-500">
                              Issued:{" "}
                              {currentInvoice.issued_on
                                ? new Date(
                                    currentInvoice.issued_on,
                                  ).toLocaleDateString()
                                : "N/A"}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className="text-right mr-4">
                              <p className="text-2xl font-bold">
                                ${currentInvoice.total}
                              </p>
                              <Badge
                                className={
                                  currentInvoice.status === "Issued"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                                }
                              >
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
                                {paymentLoading
                                  ? "Processing..."
                                  : `Pay $${currentInvoice.balance_due}`}
                              </Button>
                            )}
                            {currentInvoice.pdf_download_url && (
                              <Button variant="outline" size="sm" asChild>
                                <a
                                  href={getProxyDownloadUrl(
                                    currentInvoice.pdf_download_url,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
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
                              src={getPreviewUrl(
                                currentInvoice.pdf_download_url,
                              )}
                              className="w-full h-[600px] border-0"
                              title={`Invoice: #${currentInvoice.id}`}
                              onError={(e) => {
                                console.error("PDF iframe failed to load:", e);
                              }}
                            />
                          </div>
                        ) : (
                          <div className="border rounded-lg p-8 text-center bg-slate-50">
                            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                            <p className="text-slate-600 mb-2">
                              PDF not available for preview
                            </p>
                            <p className="text-sm text-slate-500">
                              This invoice doesn't have a downloadable PDF file
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-center py-8">
                  <DollarSign className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600">No invoices</p>
                  <p className="text-xs text-slate-500">
                    Invoices will appear here once they are created (drafts are
                    hidden)
                  </p>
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
                  <CardDescription>
                    Signed affidavits and service documentation
                  </CardDescription>
                </div>
                {jobDetails?.signedAffidavits?.length > 1 && (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-slate-600">
                      {currentAffidavitIndex + 1} of{" "}
                      {jobDetails.signedAffidavits.length}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentAffidavitIndex(
                          Math.max(0, currentAffidavitIndex - 1),
                        )
                      }
                      disabled={currentAffidavitIndex === 0}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentAffidavitIndex(
                          Math.min(
                            jobDetails.signedAffidavits.length - 1,
                            currentAffidavitIndex + 1,
                          ),
                        )
                      }
                      disabled={
                        currentAffidavitIndex ===
                        jobDetails.signedAffidavits.length - 1
                      }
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
                    const currentAffidavit =
                      jobDetails.signedAffidavits[currentAffidavitIndex];
                    return (
                      <div key={currentAffidavit.id}>
                        {/* Affidavit Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold">
                              {currentAffidavit.title}
                            </h3>
                            <p className="text-sm text-slate-500">
                              Created:{" "}
                              {new Date(
                                currentAffidavit.created_at,
                              ).toLocaleDateString()}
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
                                <a
                                  href={getProxyDownloadUrl(
                                    currentAffidavit.pdf_download_url,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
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
                              src={getPreviewUrl(
                                currentAffidavit.pdf_download_url,
                              )}
                              className="w-full h-[600px] border-0"
                              title={`Affidavit: ${currentAffidavit.title}`}
                              onError={(e) => {
                                console.error("PDF iframe failed to load:", e);
                              }}
                            />
                          </div>
                        ) : (
                          <div className="border rounded-lg p-8 text-center bg-slate-50">
                            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                            <p className="text-slate-600 mb-2">
                              PDF not available for preview
                            </p>
                            <p className="text-sm text-slate-500">
                              This affidavit doesn't have a downloadable PDF
                              file
                            </p>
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
                  <p className="text-xs text-slate-500">
                    Signed affidavits will appear here once completed
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Photo Modal */}
      <Dialog
        open={!!selectedPhoto}
        onOpenChange={() => setSelectedPhoto(null)}
      >
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{selectedPhoto?.title || "Attempt Photo"}</DialogTitle>
          </DialogHeader>
          {selectedPhoto && (
            <div className="space-y-4">
              <div className="relative">
                <img
                  src={getProxyDownloadUrl(
                    selectedPhoto.upload.links.download_url,
                  )}
                  alt={selectedPhoto.title || "Attempt photo"}
                  className="w-full max-h-[70vh] object-contain"
                  onError={(e) => {
                    // Fallback if image fails to load
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-medium">{selectedPhoto.title}</p>
                  <p className="text-sm text-slate-500">
                    {selectedPhoto.upload?.file_size &&
                      `${Math.round(selectedPhoto.upload.file_size / 1024)} KB`}
                  </p>
                </div>
                <Button variant="outline" asChild>
                  <a
                    href={getProxyDownloadUrl(
                      selectedPhoto.upload.links.download_url,
                    )}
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

      {/* Document Preview Dialog */}
      <DocumentPreviewDialog
        isOpen={!!previewDocument}
        onClose={() => setPreviewDocument(null)}
        document={previewDocument}
        getProxyDownloadUrl={getProxyDownloadUrl}
      />
    </div>
  );
});

JobDetails.displayName = 'JobDetails';
export default JobDetails;
