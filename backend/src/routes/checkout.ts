import express, { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { generateOrderNumber } from '../lib/crypto.js';
import {
  extractRazorpayErrorMessage,
  getRazorpayClient,
  getRazorpayCredentials,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../lib/razorpay.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { HttpError } from '../middleware/errorHandler.js';
import { checkoutLimiter } from '../middleware/rateLimit.js';
import {
  calculateAuthoritativeOrderTotals,
  markOrderFailedIdempotent,
  markOrderPaidIdempotent,
} from '../services/orderService.js';

export const checkoutRouter = Router();

const createOrderSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().email('Valid email is required').max(180),
    mobile: z
      .string()
      .trim()
      .regex(/^[+]?[0-9\s-]{8,16}$/, 'Valid mobile number is required'),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50).default(1),
      })
    )
    .min(1, 'At least one product is required'),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms and Conditions' }),
  }),
});

/**
 * Step 3-6 of Payment Workflow:
 * Validates customer & items, computes authoritative price from Supabase,
 * creates pending order in DB, and creates Razorpay Order server-side.
 */
checkoutRouter.post('/create-order', checkoutLimiter, async (req, res, next) => {
  try {
    const payload = createOrderSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    // Calculate totals strictly from DB prices (never trust frontend amounts)
    const totals = await calculateAuthoritativeOrderTotals(payload.items);

    const normalizedEmail = payload.customer.email.toLowerCase();

    // Upsert customer record
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .upsert(
        {
          full_name: payload.customer.fullName,
          email: normalizedEmail,
          mobile: payload.customer.mobile,
        },
        { onConflict: 'email' }
      )
      .select('id, full_name, email, mobile')
      .single();

    if (customerError || !customer) {
      throw new HttpError(500, 'Could not save customer details');
    }

    const orderNumber = generateOrderNumber();

    // Create pending order in Supabase
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: customer.id,
        subtotal: totals.subtotal,
        discount: totals.discount,
        total_amount: totals.totalAmount,
        currency: 'INR',
        order_status: 'pending',
        payment_status: 'pending',
        accepted_terms_at: new Date().toISOString(),
        ip_address: req.ip || null,
        user_agent: req.get('user-agent') || null,
      })
      .select('id, order_number, total_amount, currency')
      .single();

    if (orderError || !order) {
      throw new HttpError(500, 'Could not initialize order');
    }

    // Insert order line items
    const { error: itemsError } = await supabase.from('order_items').insert(
      totals.items.map((item) => ({
        order_id: order.id,
        product_id: item.productId,
        product_name: item.productName,
        product_slug: item.productSlug,
        thumbnail: item.thumbnail,
        unit_price: item.unitPrice,
        unit_sale_price: item.unitSalePrice,
        quantity: item.quantity,
        line_total: item.lineTotal,
        download_limit: item.downloadLimit,
      }))
    );

    if (itemsError) {
      throw new HttpError(500, 'Could not save order items');
    }

    // Create Razorpay order exclusively on the backend (amount in integer paise)
    const razorpay = getRazorpayClient();
    let rzpOrder: { id: string };
    try {
      rzpOrder = await razorpay.orders.create({
        amount: totals.totalAmount,
        currency: 'INR',
        receipt: order.order_number,
        notes: {
          internal_order_id: order.id,
          order_number: order.order_number,
          customer_email: customer.email,
        },
      });
    } catch (rzpErr) {
      await supabase
        .from('orders')
        .update({ order_status: 'failed', payment_status: 'failed' })
        .eq('id', order.id);
      throw new HttpError(502, `Razorpay error: ${extractRazorpayErrorMessage(rzpErr)}`);
    }

    await supabase
      .from('orders')
      .update({ razorpay_order_id: rzpOrder.id })
      .eq('id', order.id);

    // Fetch public Razorpay key from settings or env
    const { data: settings } = await supabase
      .from('store_settings')
      .select('business_name, razorpay_key_id')
      .limit(1)
      .maybeSingle();

    res.status(201).json({
      orderId: order.id,
      orderNumber: order.order_number,
      razorpayOrderId: rzpOrder.id,
      amount: totals.totalAmount,
      currency: 'INR',
      keyId: (settings?.razorpay_key_id || getRazorpayCredentials().keyId).trim(),
      businessName: settings?.business_name || 'Digital Store',
      prefill: {
        name: customer.full_name,
        email: customer.email,
        contact: customer.mobile,
      },
    });
  } catch (err) {
    next(err);
  }
});

const verifyPaymentSchema = z.object({
  orderId: z.string().uuid(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

/**
 * Step 9-14 of Payment Workflow:
 * Verifies Razorpay HMAC signature and fetches payment details from Razorpay API
 * before marking the order PAID and issuing a secure checkout access token.
 */
checkoutRouter.post('/verify-payment', checkoutLimiter, async (req, res, next) => {
  try {
    const body = verifyPaymentSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const { data: order, error } = await supabase
      .from('orders')
      .select('id, order_number, razorpay_order_id, total_amount, payment_status')
      .eq('id', body.orderId)
      .maybeSingle();

    if (error || !order) {
      throw new HttpError(404, 'Order not found');
    }

    if (order.razorpay_order_id !== body.razorpay_order_id) {
      throw new HttpError(400, 'Razorpay order ID mismatch');
    }

    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
    });

    if (!signatureValid) {
      throw new HttpError(400, 'Invalid payment signature verification failed');
    }

    // Fetch authoritative payment state from Razorpay server-side
    const razorpay = getRazorpayClient();
    const rzpPayment = await razorpay.payments.fetch(body.razorpay_payment_id).catch((rzpErr) => {
      throw new HttpError(502, `Razorpay verification error: ${extractRazorpayErrorMessage(rzpErr)}`);
    });

    if (rzpPayment.order_id !== body.razorpay_order_id) {
      throw new HttpError(400, 'Payment does not belong to this order');
    }

    if (Number(rzpPayment.amount) !== order.total_amount) {
      throw new HttpError(400, 'Paid amount does not match order total');
    }

    if (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized') {
      throw new HttpError(400, `Payment is not completed (status: ${rzpPayment.status})`);
    }

    const result = await markOrderPaidIdempotent({
      orderId: order.id,
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
      paymentMethod: rzpPayment.method ?? null,
      amountPaise: Number(rzpPayment.amount),
      rawPayload: rzpPayment as unknown as Record<string, unknown>,
      issueCheckoutToken: true,
    });

    res.json({
      verified: true,
      orderId: order.id,
      orderNumber: result.orderNumber,
      accessToken: result.checkoutToken,
    });
  } catch (err) {
    next(err);
  }
});

const markFailedSchema = z.object({
  orderId: z.string().uuid(),
  razorpay_order_id: z.string().optional(),
  razorpay_payment_id: z.string().optional(),
  reason: z.string().max(500).optional(),
});

checkoutRouter.post('/mark-failed', checkoutLimiter, async (req, res, next) => {
  try {
    const body = markFailedSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const { data: order } = await supabase
      .from('orders')
      .select('id, razorpay_order_id')
      .eq('id', body.orderId)
      .maybeSingle();

    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    await markOrderFailedIdempotent({
      orderId: order.id,
      razorpayOrderId: body.razorpay_order_id || order.razorpay_order_id || '',
      razorpayPaymentId: body.razorpay_payment_id ?? null,
      reason: body.reason ?? 'Payment cancelled or failed by customer',
    });

    res.json({ updated: true });
  } catch (err) {
    next(err);
  }
});

/**
 * Razorpay Webhook handler — MUST receive raw request body for HMAC verification.
 * Handles duplicate deliveries idempotently using webhook_events.event_id.
 */
export const razorpayWebhookHandler = [
  express.raw({ type: 'application/json' }),
  async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      const signature = req.get('x-razorpay-signature') || '';
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));

      const signatureValid = verifyRazorpayWebhookSignature({
        rawBody,
        signatureHeader: signature,
      });

      const payload = JSON.parse(rawBody.toString('utf8')) as {
        event?: string;
        payload?: {
          payment?: { entity?: Record<string, unknown> };
          order?: { entity?: Record<string, unknown> };
        };
      };

      const eventId =
        req.get('x-razorpay-event-id') ||
        `${payload.event || 'unknown'}-${String(payload.payload?.payment?.entity?.id || Date.now())}`;
      const eventType = payload.event || 'unknown';
      const paymentEntity = payload.payload?.payment?.entity;
      const orderEntity = payload.payload?.order?.entity;

      const razorpayOrderId =
        (paymentEntity?.order_id as string | undefined) ||
        (orderEntity?.id as string | undefined) ||
        null;
      const razorpayPaymentId = (paymentEntity?.id as string | undefined) || null;

      const supabase = getSupabaseAdmin();

      // Check duplicate event idempotently
      const { data: existingEvent } = await supabase
        .from('webhook_events')
        .select('id, processed')
        .eq('event_id', eventId)
        .maybeSingle();

      if (existingEvent?.processed) {
        res.status(200).json({ status: 'duplicate_ignored' });
        return;
      }

      await supabase.from('webhook_events').upsert(
        {
          provider: 'razorpay',
          event_id: eventId,
          event_type: eventType,
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          signature_valid: signatureValid,
          payload: payload as unknown as Record<string, unknown>,
          processed: false,
        },
        { onConflict: 'event_id' }
      );

      if (!signatureValid) {
        res.status(400).json({ error: 'Invalid webhook signature' });
        return;
      }

      if (razorpayOrderId) {
        const { data: order } = await supabase
          .from('orders')
          .select('id')
          .eq('razorpay_order_id', razorpayOrderId)
          .maybeSingle();

        if (order) {
          if (eventType === 'payment.captured' || eventType === 'order.paid') {
            if (razorpayPaymentId) {
              await markOrderPaidIdempotent({
                orderId: order.id,
                razorpayOrderId,
                razorpayPaymentId,
                paymentMethod: (paymentEntity?.method as string | undefined) ?? null,
                amountPaise:
                  typeof paymentEntity?.amount === 'number' ? paymentEntity.amount : undefined,
                rawPayload: payload as unknown as Record<string, unknown>,
              });
            }
          } else if (eventType === 'payment.failed') {
            await markOrderFailedIdempotent({
              orderId: order.id,
              razorpayOrderId,
              razorpayPaymentId,
              reason: (paymentEntity?.error_description as string | undefined) ?? 'Payment failed',
              rawPayload: payload as unknown as Record<string, unknown>,
            });
          }
        }
      }

      await supabase
        .from('webhook_events')
        .update({ processed: true, processed_at: new Date().toISOString() })
        .eq('event_id', eventId);

      res.status(200).json({ status: 'ok' });
    } catch (err) {
      next(err);
    }
  },
];
