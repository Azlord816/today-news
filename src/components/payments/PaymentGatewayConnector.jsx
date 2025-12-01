import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { formatPrice } from "@/components/shared/CurrencyFormatter";

/**
 * Payment Gateway Connector
 * 
 * This module provides the interface layer between the app and real payment providers.
 * 
 * IMPORTANT: To enable real payment processing, you need:
 * 1. Backend functions enabled in Base44 dashboard
 * 2. API credentials configured in PaymentGateway entity
 * 3. Webhook endpoints configured in each provider's dashboard
 * 
 * Currently supports:
 * - Stripe (requires stripe secret key)
 * - PayPal (requires client ID and secret)
 * - VNPay (requires merchant ID and hash secret)
 * - Momo (requires partner code, access key, secret key)
 * - Bank Transfer (manual - no API needed)
 * - Cash on Delivery (manual - no API needed)
 */

// Gateway status check
export async function checkGatewayStatus(provider) {
  try {
    const gateways = await base44.entities.PaymentGateway.list();
    const gateway = gateways.find(g => g.provider === provider);
    
    if (!gateway) {
      return { ready: false, reason: "Gateway not configured" };
    }
    
    if (!gateway.enabled) {
      return { ready: false, reason: "Gateway is disabled" };
    }
    
    if (gateway.status !== 'active') {
      return { ready: false, reason: `Gateway status: ${gateway.status}` };
    }
    
    // Check for required credentials
    const requiredFields = getRequiredCredentials(provider);
    const missingFields = requiredFields.filter(
      field => !gateway.credentials?.[field]
    );
    
    if (missingFields.length > 0) {
      return { 
        ready: false, 
        reason: `Missing credentials: ${missingFields.join(', ')}` 
      };
    }
    
    return { 
      ready: true, 
      testMode: gateway.test_mode,
      gateway 
    };
  } catch (error) {
    return { ready: false, reason: error.message };
  }
}

function getRequiredCredentials(provider) {
  const requirements = {
    stripe: ['stripe_publishable_key', 'stripe_secret_key'],
    paypal: ['paypal_client_id', 'paypal_client_secret'],
    vnpay: ['vnpay_merchant_id', 'vnpay_hash_secret'],
    momo: ['momo_partner_code', 'momo_access_key', 'momo_secret_key'],
    bank_transfer: ['bank_name', 'bank_account_holder', 'bank_account_number'],
    cod: []
  };
  return requirements[provider] || [];
}

/**
 * Process payment through the appropriate gateway
 * 
 * @param {Object} params Payment parameters
 * @param {string} params.provider - Payment provider (stripe, paypal, etc.)
 * @param {number} params.amountCents - Amount in cents
 * @param {string} params.currency - Currency code (USD, VND, etc.)
 * @param {Object} params.metadata - Additional payment metadata
 * @param {Object} params.customerInfo - Customer information
 * @returns {Object} Payment result
 */
export async function processPayment({
  provider,
  amountCents,
  currency,
  metadata,
  customerInfo,
  paymentMethodData
}) {
  const status = await checkGatewayStatus(provider);
  
  if (!status.ready) {
    throw new Error(`Payment gateway not ready: ${status.reason}`);
  }
  
  const gateway = status.gateway;
  
  // Log the payment attempt
  console.log(`Processing ${provider} payment:`, {
    amount: amountCents,
    currency,
    testMode: status.testMode,
    metadata
  });
  
  // Route to appropriate processor
  switch (provider) {
    case 'stripe':
      return await processStripePayment(gateway, amountCents, currency, metadata, paymentMethodData);
    case 'paypal':
      return await processPayPalPayment(gateway, amountCents, currency, metadata);
    case 'vnpay':
      return await processVNPayPayment(gateway, amountCents, currency, metadata);
    case 'momo':
      return await processMomoPayment(gateway, amountCents, currency, metadata);
    case 'bank_transfer':
      return await processBankTransfer(gateway, amountCents, currency, metadata, paymentMethodData);
    case 'cod':
      return await processCOD(gateway, amountCents, currency, metadata, customerInfo);
    default:
      throw new Error(`Unknown payment provider: ${provider}`);
  }
}

/**
 * Stripe Payment Processing
 * 
 * PRODUCTION REQUIREMENTS:
 * 1. Include Stripe.js in your app: <script src="https://js.stripe.com/v3/"></script>
 * 2. Or enable backend functions to call Stripe API directly
 * 3. Configure webhook endpoint for payment confirmations
 */
async function processStripePayment(gateway, amountCents, currency, metadata, paymentMethodData) {
  if (gateway.test_mode) {
    // Simulate successful payment in test mode
    console.log("STRIPE TEST MODE: Simulating successful payment");
    return {
      success: true,
      transactionId: `test_stripe_${Date.now()}`,
      provider: 'stripe',
      testMode: true,
      message: "Test payment successful (simulated)"
    };
  }
  
  // PRODUCTION: This requires backend functions or Stripe.js integration
  // The actual implementation would:
  // 1. Create a PaymentIntent via Stripe API
  // 2. Return client_secret to frontend
  // 3. Use Stripe.js to confirm payment
  // 4. Handle webhook for payment confirmation
  
  throw new Error(
    "Stripe live payments require backend functions. " +
    "Enable backend functions in Base44 dashboard to process real payments."
  );
}

/**
 * PayPal Payment Processing
 */
async function processPayPalPayment(gateway, amountCents, currency, metadata) {
  if (gateway.test_mode) {
    console.log("PAYPAL TEST MODE: Simulating successful payment");
    return {
      success: true,
      transactionId: `test_paypal_${Date.now()}`,
      provider: 'paypal',
      testMode: true,
      message: "Test payment successful (simulated)"
    };
  }
  
  throw new Error(
    "PayPal live payments require backend functions. " +
    "Enable backend functions in Base44 dashboard to process real payments."
  );
}

/**
 * VNPay Payment Processing
 */
async function processVNPayPayment(gateway, amountCents, currency, metadata) {
  if (gateway.test_mode) {
    console.log("VNPAY TEST MODE: Simulating successful payment");
    return {
      success: true,
      transactionId: `test_vnpay_${Date.now()}`,
      provider: 'vnpay',
      testMode: true,
      message: "Test payment successful (simulated)"
    };
  }
  
  throw new Error(
    "VNPay live payments require backend functions. " +
    "Enable backend functions in Base44 dashboard to process real payments."
  );
}

/**
 * Momo Payment Processing
 */
async function processMomoPayment(gateway, amountCents, currency, metadata) {
  if (gateway.test_mode) {
    console.log("MOMO TEST MODE: Simulating successful payment");
    return {
      success: true,
      transactionId: `test_momo_${Date.now()}`,
      provider: 'momo',
      testMode: true,
      message: "Test payment successful (simulated)"
    };
  }
  
  throw new Error(
    "Momo live payments require backend functions. " +
    "Enable backend functions in Base44 dashboard to process real payments."
  );
}

/**
 * Bank Transfer Processing
 * This is a manual process - we just record the intent
 */
async function processBankTransfer(gateway, amountCents, currency, metadata, paymentMethodData) {
  // Bank transfer is manual - we create a pending record
  const transferReference = `BT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  
  return {
    success: true,
    status: 'pending_verification',
    transactionId: transferReference,
    provider: 'bank_transfer',
    testMode: false,
    bankDetails: {
      bankName: gateway.credentials?.bank_name,
      accountHolder: gateway.credentials?.bank_account_holder,
      accountNumber: gateway.credentials?.bank_account_number,
      swift: gateway.credentials?.bank_swift,
      reference: transferReference
    },
    message: "Please complete the bank transfer using the provided details. Your order will be processed once payment is verified."
  };
}

/**
 * Cash on Delivery Processing
 * Records the order for COD fulfillment
 */
async function processCOD(gateway, amountCents, currency, metadata, customerInfo) {
  const codReference = `COD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  
  return {
    success: true,
    status: 'pending_delivery',
    transactionId: codReference,
    provider: 'cod',
    testMode: false,
    deliveryInfo: {
      address: customerInfo?.delivery_address,
      phone: customerInfo?.delivery_phone,
      reference: codReference
    },
    message: "Your order has been placed. Payment will be collected upon delivery."
  };
}

/**
 * Verify webhook signature from payment provider
 */
export function verifyWebhookSignature(provider, payload, signature, secret) {
  // This would be implemented in backend functions
  // Each provider has different signature verification methods
  console.warn("Webhook verification requires backend functions");
  return false;
}

/**
 * Get available payment methods for a given currency
 */
export async function getAvailablePaymentMethods(currency) {
  try {
    const gateways = await base44.entities.PaymentGateway.list();
    
    return gateways
      .filter(g => 
        g.enabled && 
        g.status === 'active' &&
        g.supported_currencies?.includes(currency)
      )
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
      .map(g => ({
        provider: g.provider,
        displayName: g.display_name,
        testMode: g.test_mode,
        description: g.description,
        logoUrl: g.logo_url
      }));
  } catch (error) {
    console.error("Error loading payment methods:", error);
    return [];
  }
}

export default {
  checkGatewayStatus,
  processPayment,
  getAvailablePaymentMethods,
  verifyWebhookSignature
};