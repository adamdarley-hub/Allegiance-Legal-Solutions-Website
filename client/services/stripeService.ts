// Stripe payment service for handling invoice payments
// This would integrate with Stripe API for payment processing

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  client_secret: string;
}

export interface PaymentMethod {
  id: string;
  type: string;
  card?: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  payment_methods: PaymentMethod[];
}

class StripeService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = '/api/payments';
  }

  // Create or retrieve customer
  async getCustomer(email: string, name: string): Promise<Customer> {
    const response = await fetch(`${this.baseUrl}/customer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, name }),
    });

    if (!response.ok) {
      throw new Error('Failed to get customer');
    }

    return response.json();
  }

  // Get customer's saved payment methods
  async getPaymentMethods(customerId: string): Promise<PaymentMethod[]> {
    const response = await fetch(`${this.baseUrl}/customer/${customerId}/payment-methods`);
    
    if (!response.ok) {
      throw new Error('Failed to get payment methods');
    }

    const data = await response.json();
    return data.payment_methods || [];
  }

  // Create payment intent for invoice(s)
  async createPaymentIntent(
    customerId: string,
    amount: number,
    invoiceIds: string[],
    metadata?: Record<string, string>
  ): Promise<PaymentIntent> {
    const response = await fetch(`${this.baseUrl}/payment-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customer_id: customerId,
        amount: Math.round(amount * 100), // Convert to cents
        currency: 'usd',
        invoice_ids: invoiceIds,
        metadata: {
          ...metadata,
          invoices: invoiceIds.join(','),
        },
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to create payment intent');
    }

    return response.json();
  }

  // Confirm payment with existing payment method
  async confirmPayment(
    paymentIntentId: string,
    paymentMethodId: string
  ): Promise<{ success: boolean; error?: string }> {
    const response = await fetch(`${this.baseUrl}/payment-intent/${paymentIntentId}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payment_method_id: paymentMethodId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.message };
    }

    return { success: true };
  }

  // Setup new payment method for customer
  async setupPaymentMethod(
    customerId: string
  ): Promise<{ client_secret: string; setup_intent_id: string }> {
    const response = await fetch(`${this.baseUrl}/setup-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customer_id: customerId,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to create setup intent');
    }

    return response.json();
  }

  // Process single invoice payment
  async payInvoice(
    invoice: any,
    customerEmail: string,
    customerName: string,
    paymentMethodId?: string
  ): Promise<{ success: boolean; error?: string; requires_action?: boolean; client_secret?: string }> {
    try {
      // Get or create customer
      const customer = await this.getCustomer(customerEmail, customerName);
      
      // Create payment intent
      const paymentIntent = await this.createPaymentIntent(
        customer.id,
        parseFloat(invoice.balance_due),
        [invoice.id],
        {
          job_id: invoice.jobId,
          invoice_number: invoice.id,
        }
      );

      // If payment method provided, try to confirm immediately
      if (paymentMethodId) {
        const result = await this.confirmPayment(paymentIntent.id, paymentMethodId);
        return result;
      }

      // Return client secret for frontend confirmation
      return {
        success: false,
        requires_action: true,
        client_secret: paymentIntent.client_secret,
      };
    } catch (error) {
      console.error('Payment failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment failed',
      };
    }
  }

  // Process bulk invoice payments
  async payInvoices(
    invoices: any[],
    customerEmail: string,
    customerName: string,
    paymentMethodId?: string
  ): Promise<{ success: boolean; error?: string; requires_action?: boolean; client_secret?: string }> {
    try {
      // Get or create customer
      const customer = await this.getCustomer(customerEmail, customerName);
      
      // Calculate total amount
      const totalAmount = invoices.reduce((sum, inv) => sum + parseFloat(inv.balance_due), 0);
      
      // Create payment intent
      const paymentIntent = await this.createPaymentIntent(
        customer.id,
        totalAmount,
        invoices.map(inv => inv.id),
        {
          bulk_payment: 'true',
          invoice_count: invoices.length.toString(),
        }
      );

      // If payment method provided, try to confirm immediately
      if (paymentMethodId) {
        const result = await this.confirmPayment(paymentIntent.id, paymentMethodId);
        return result;
      }

      // Return client secret for frontend confirmation
      return {
        success: false,
        requires_action: true,
        client_secret: paymentIntent.client_secret,
      };
    } catch (error) {
      console.error('Bulk payment failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Bulk payment failed',
      };
    }
  }
}

export const stripeService = new StripeService();
