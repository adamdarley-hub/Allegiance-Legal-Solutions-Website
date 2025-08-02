import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import {
  DollarSign,
  CreditCard,
  Check,
  Download,
  Eye,
  Calendar,
  Building,
  User,
  FileText,
  RefreshCw
} from 'lucide-react';
import { useApi } from '../contexts/ApiContext';
import { useAuth } from '../contexts/AuthContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { toast } from 'sonner';
import { stripeService } from '../services/stripeService';

const Invoices = () => {
  const { user } = useAuth();

  // Auto-refresh data when this page loads
  useAutoRefresh();
  const { jobs, loadingJobs, refreshJobs } = useApi();
  const [allInvoices, setAllInvoices] = useState<any[]>([]);
  const [selectedInvoices, setSelectedInvoices] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  useEffect(() => {
    if (jobs.length > 0) {
      fetchAllInvoices();
    } else {
      setAllInvoices([]);
    }
  }, [jobs]);

  const fetchAllInvoices = async () => {
    setLoading(true);
    try {
      const invoices: any[] = [];
      
      // Fetch invoices for all jobs
      for (const job of jobs) {
        try {
          const response = await fetch(`/api/servemanager/jobs/${job.id}`);
          if (response.ok) {
            const data = await response.json();
            if (data.success && data.job.issuedInvoices?.length > 0) {
              data.job.issuedInvoices.forEach((invoice: any) => {
                invoices.push({
                  ...invoice,
                  jobId: job.id,
                  jobNumber: job.clientJobNumber,
                  clientName: job.client.name,
                  recipientName: job.recipient.name
                });
              });
            }
          }
        } catch (error) {
          console.error(`Failed to fetch invoices for job ${job.id}:`, error);
        }
      }
      
      setAllInvoices(invoices);
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const getProxyDownloadUrl = (originalUrl: string) => {
    if (!originalUrl) return null;

    // Extract document ID from ServeManager URL
    const docMatch = originalUrl.match(/\/documents\/(\d+)\/download/);
    if (docMatch && docMatch[1]) {
      return `/api/servemanager/documents/${docMatch[1]}/download`;
    }

    // Extract invoice ID from ServeManager URL
    const invoiceMatch = originalUrl.match(/\/invoices\/(\d+)\/download/);
    if (invoiceMatch && invoiceMatch[1]) {
      return `/api/servemanager/invoices/${invoiceMatch[1]}/download`;
    }

    return originalUrl;
  };

  const handleInvoiceSelect = (invoiceId: string, checked: boolean) => {
    const newSelected = new Set(selectedInvoices);
    if (checked) {
      newSelected.add(invoiceId);
    } else {
      newSelected.delete(invoiceId);
    }
    setSelectedInvoices(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const unpaidInvoices = allInvoices.filter(inv => parseFloat(inv.balance_due) > 0);
      setSelectedInvoices(new Set(unpaidInvoices.map(inv => inv.id)));
    } else {
      setSelectedInvoices(new Set());
    }
  };

  const handleBulkPayment = async () => {
    if (selectedInvoices.size === 0) {
      toast.error('Please select invoices to pay');
      return;
    }

    setPaymentLoading(true);
    try {
      const selectedInvoicesList = allInvoices.filter(inv => selectedInvoices.has(inv.id));
      const totalAmount = selectedInvoicesList.reduce((sum, inv) => sum + parseFloat(inv.balance_due), 0);

      // Use first invoice's client info for customer data
      const firstInvoice = selectedInvoicesList[0];
      const customerEmail = firstInvoice.clientEmail || 'customer@example.com';
      const customerName = firstInvoice.clientName || 'Customer';

      const result = await stripeService.payInvoices(selectedInvoicesList, customerEmail, customerName);

      if (result.success) {
        toast.success(`Bulk payment successful for ${selectedInvoices.size} invoices`);
        setSelectedInvoices(new Set());
        // Refresh invoices
        fetchAllInvoices();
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

  const handleSinglePayment = async (invoice: any) => {
    setPaymentLoading(true);
    try {
      const customerEmail = invoice.clientEmail || 'customer@example.com';
      const customerName = invoice.clientName || 'Customer';

      const result = await stripeService.payInvoice(invoice, customerEmail, customerName);

      if (result.success) {
        toast.success(`Payment successful for Invoice #${invoice.id}`);
        // Refresh invoices
        fetchAllInvoices();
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

  const handleRefresh = async () => {
    await refreshJobs();
  };

  const unpaidInvoices = allInvoices.filter(inv => parseFloat(inv.balance_due) > 0);
  const selectedTotal = allInvoices
    .filter(inv => selectedInvoices.has(inv.id))
    .reduce((sum, inv) => sum + parseFloat(inv.balance_due), 0);

  if (loadingJobs || loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {user?.role === 'admin' ? 'All Invoices' : 'My Invoices'}
            </h1>
            <p className="text-slate-600">
              {user?.role === 'admin' ? 'Manage all client invoices' : 'View and pay your invoices'}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <RefreshCw className="animate-spin h-8 w-8 mx-auto mb-2 text-blue-600" />
            <p className="text-sm text-slate-600">Loading invoices...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.role === 'admin' ? 'All Invoices' : 'My Invoices'}
          </h1>
          <p className="text-slate-600">
            {user?.role === 'admin' ? 'Manage all client invoices' : 'View and pay your invoices'}
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={handleRefresh} disabled={loadingJobs}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loadingJobs ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <div className="text-right">
            <p className="text-sm text-slate-500">Total Outstanding</p>
            <p className="text-xl font-bold">
              ${unpaidInvoices.reduce((sum, inv) => sum + parseFloat(inv.balance_due), 0).toFixed(2)}
            </p>
          </div>
          {selectedInvoices.size > 0 && (
            <Button
              onClick={handleBulkPayment}
              disabled={paymentLoading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {paymentLoading ? 'Processing...' : `Pay Selected ($${selectedTotal.toFixed(2)})`}
            </Button>
          )}
        </div>
      </div>

      {/* Bulk Actions */}
      {unpaidInvoices.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Bulk Actions</CardTitle>
                <CardDescription>Select multiple invoices to pay at once</CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="select-all"
                  checked={unpaidInvoices.length > 0 && unpaidInvoices.every(inv => selectedInvoices.has(inv.id))}
                  onCheckedChange={handleSelectAll}
                />
                <label htmlFor="select-all" className="text-sm font-medium">
                  Select All Unpaid
                </label>
              </div>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Invoices List */}
      <Card>
        <CardHeader>
          <CardTitle>All Invoices</CardTitle>
          <CardDescription>Complete list of invoices across all jobs</CardDescription>
        </CardHeader>
        <CardContent>
          {allInvoices.length > 0 ? (
            <div className="space-y-4">
              {allInvoices.map((invoice) => {
                const isUnpaid = parseFloat(invoice.balance_due) > 0;
                const isSelected = selectedInvoices.has(invoice.id);
                
                return (
                  <div key={`${invoice.jobId}-${invoice.id}`} className={`border rounded-lg p-4 ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {isUnpaid && (
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => handleInvoiceSelect(invoice.id, checked as boolean)}
                          />
                        )}
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <h3 className="font-semibold">Invoice #{invoice.id}</h3>
                            <Badge className={invoice.status === 'Issued' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                              {invoice.status}
                            </Badge>
                            {!isUnpaid && (
                              <Badge className="bg-blue-100 text-blue-800">
                                <Check className="h-3 w-3 mr-1" />
                                Paid
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center space-x-4 text-sm text-slate-600">
                            <div className="flex items-center">
                              <Building className="h-4 w-4 mr-1" />
                              {invoice.clientName}
                            </div>
                            <div className="flex items-center">
                              <User className="h-4 w-4 mr-1" />
                              {invoice.recipientName}
                            </div>
                            <div className="flex items-center">
                              <FileText className="h-4 w-4 mr-1" />
                              Job #{invoice.jobNumber}
                            </div>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1" />
                              {invoice.issued_on ? new Date(invoice.issued_on).toLocaleDateString() : 'N/A'}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-lg font-bold">${invoice.total}</p>
                          {isUnpaid && (
                            <p className="text-sm text-red-600">Due: ${invoice.balance_due}</p>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          {isUnpaid && (
                            <Button
                              size="sm"
                              onClick={() => handleSinglePayment(invoice)}
                              disabled={paymentLoading}
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              <CreditCard className="h-4 w-4 mr-1" />
                              Pay ${invoice.balance_due}
                            </Button>
                          )}
                          
                          {invoice.pdf_download_url && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={getProxyDownloadUrl(invoice.pdf_download_url)} target="_blank" rel="noopener noreferrer">
                                <Download className="h-4 w-4 mr-1" />
                                PDF
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <DollarSign className="h-8 w-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm text-slate-600">No invoices found</p>
              <p className="text-xs text-slate-500">Invoices will appear here once they are issued</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Invoices;
