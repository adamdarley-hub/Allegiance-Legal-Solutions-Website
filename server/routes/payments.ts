import { RequestHandler } from 'express';
import Stripe from 'stripe';

// Initialize Stripe with secret key (only if provided)
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2024-06-20',
    })
  : null;

// Create or retrieve customer
export const getCustomer: RequestHandler = async (req, res) => {
  try {
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured. Please set STRIPE_SECRET_KEY environment variable.' });
    }

    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: 'Email and name are required' });
    }

    // Search for existing customer
    const existingCustomers = await stripe.customers.list({
      email,
      limit: 1,
    });

    let customer;
    if (existingCustomers.data.length > 0) {
      customer = existingCustomers.data[0];
    } else {
      // Create new customer
      customer = await stripe.customers.create({
        email,
        name,
        metadata: {
          source: 'servemanager_integration',
        },
      });
    }

    // Get payment methods for the customer
    const paymentMethods = await stripe.paymentMethods.list({
      customer: customer.id,
      type: 'card',
    });

    res.json({
      id: customer.id,
      email: customer.email,
      name: customer.name,
      payment_methods: paymentMethods.data.map(pm => ({
        id: pm.id,
        type: pm.type,
        card: pm.card ? {
          brand: pm.card.brand,
          last4: pm.card.last4,
          exp_month: pm.card.exp_month,
          exp_year: pm.card.exp_year,
        } : undefined,
      })),
    });
  } catch (error) {
    console.error('Error getting customer:', error);
    res.status(500).json({ error: 'Failed to get customer' });
  }
};

// Get customer's payment methods
export const getPaymentMethods: RequestHandler = async (req, res) => {
  try {
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured. Please set STRIPE_SECRET_KEY environment variable.' });
    }

    const { customerId } = req.params;

    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: 'card',
    });

    res.json({
      payment_methods: paymentMethods.data.map(pm => ({
        id: pm.id,
        type: pm.type,
        card: pm.card ? {
          brand: pm.card.brand,
          last4: pm.card.last4,
          exp_month: pm.card.exp_month,
          exp_year: pm.card.exp_year,
        } : undefined,
      })),
    });
  } catch (error) {
    console.error('Error getting payment methods:', error);
    res.status(500).json({ error: 'Failed to get payment methods' });
  }
};

// Create payment intent
export const createPaymentIntent: RequestHandler = async (req, res) => {
  try {
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured. Please set STRIPE_SECRET_KEY environment variable.' });
    }

    const { customer_id, amount, currency = 'usd', invoice_ids, metadata } = req.body;

    if (!customer_id || !amount || !invoice_ids || !Array.isArray(invoice_ids)) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      customer: customer_id,
      amount,
      currency,
      metadata: {
        ...metadata,
        invoice_ids: JSON.stringify(invoice_ids),
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.json({
      id: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      status: paymentIntent.status,
      client_secret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
};

// Confirm payment intent
export const confirmPaymentIntent: RequestHandler = async (req, res) => {
  try {
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured. Please set STRIPE_SECRET_KEY environment variable.' });
    }

    const { paymentIntentId } = req.params;
    const { payment_method_id } = req.body;

    if (!payment_method_id) {
      return res.status(400).json({ error: 'Payment method ID is required' });
    }

    const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId, {
      payment_method: payment_method_id,
    });

    if (paymentIntent.status === 'succeeded') {
      // TODO: Update invoice status in ServeManager
      // This would involve calling ServeManager API to mark invoices as paid
      
      res.json({ success: true, status: paymentIntent.status });
    } else {
      res.json({ 
        success: false, 
        status: paymentIntent.status,
        error: 'Payment not completed' 
      });
    }
  } catch (error) {
    console.error('Error confirming payment:', error);
    
    if (error instanceof Stripe.errors.StripeCardError) {
      res.status(400).json({ 
        success: false, 
        error: error.message,
        code: error.code 
      });
    } else {
      res.status(500).json({ success: false, error: 'Payment confirmation failed' });
    }
  }
};

// Create setup intent for saving payment methods
export const createSetupIntent: RequestHandler = async (req, res) => {
  try {
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe not configured. Please set STRIPE_SECRET_KEY environment variable.' });
    }

    const { customer_id } = req.body;

    if (!customer_id) {
      return res.status(400).json({ error: 'Customer ID is required' });
    }

    const setupIntent = await stripe.setupIntents.create({
      customer: customer_id,
      payment_method_types: ['card'],
      usage: 'off_session',
    });

    res.json({
      client_secret: setupIntent.client_secret,
      setup_intent_id: setupIntent.id,
    });
  } catch (error) {
    console.error('Error creating setup intent:', error);
    res.status(500).json({ error: 'Failed to create setup intent' });
  }
};

// Webhook endpoint for Stripe events
export const handleWebhook: RequestHandler = async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ error: 'Stripe not configured. Please set STRIPE_SECRET_KEY environment variable.' });
  }

  const sig = req.headers['stripe-signature'];

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(400).json({ error: 'Missing signature or webhook secret' });
  }

  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log('Payment succeeded:', paymentIntent.id);
        
        // TODO: Update invoice status in ServeManager
        // Parse invoice IDs from metadata and mark as paid
        
        break;
      
      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object as Stripe.PaymentIntent;
        console.log('Payment failed:', failedPayment.id);
        break;
      
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(400).json({ error: 'Webhook verification failed' });
  }
};
