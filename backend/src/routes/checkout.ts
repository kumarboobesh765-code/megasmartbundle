import express, { Router } from 'express';
import { z } from 'zod';
import { formatPhoneForProvider, validateAndNormalizePhone } from '../lib/phone.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { HttpError } from '../middleware/errorHandler.js';
import { checkoutLimiter } from '../middleware/rateLimit.js';
import { getPaymentProvider } from '../payments/index.js';
import { extractRequestMetaContext, sendMetaEvent } from '../services/metaCapi.js';
import {
  calculateAuthoritativeOrderTotals,
  markOrderFailedIdempotent,
  markOrderPaidIdempotent,
} from '../services/orderService.js';

export const checkoutRouter = Router();

const createOrderSchema = z.object({
  customer: z
    .object({
      fullName: z.string().trim().min(2, 'Full name is required').max(120),
      email: z.string().trim().email('Valid email is required').max(180),
      mobile: z.string().trim().min(3, 'Please enter a valid mobile number').max(30),
      phoneCountry: z.string().trim().length(2).optional(),
    })
    .superRefine((customer, ctx) => {
      const check = validateAndNormalizePhone(customer.mobile, customer.phoneCountry);
      if (!check.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mobile'],
          message: check.error,
        });
      }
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
  clientOrderId: z.string().uuid().optional(),
  initiateCheckoutEventId: z
    .string()
    .trim()
    .regex(/^ic_[A-Za-z0-9_-]{8,100}$/)
    .optional(),
  meta: z
    .object({
      fbp: z.string().max(200).optional(),
      fbc: z.string().max(300).optional(),
      eventSourceUrl: z.string().max(1000).optional(),
    })
    .optional(),
});

/**
 * Validates customer & items, computes authoritative price from Supabase,
 * creates pending order in DB, and creates payment gateway order server-side
 * through the active PaymentProvider abstraction.
 */
checkoutRouter.post('/create-order', checkoutLimiter, async (req, res, next) => {
  try {
    const payload = createOrderSchema.parse(req.body);
    const phoneCheck = validateAndNormalizePhone(
      payload.customer.mobile,
      payload.customer.phoneCountry
    );
    if (!phoneCheck.valid) {
      throw new HttpError(400, phoneCheck.error);
    }

    const supabase = getSupabaseAdmin();
    const provider = getPaymentProvider();

    const totals = await calculateAuthoritativeOrderTotals(payload.items);
    const normalizedEmail = payload.customer.email.toLowerCase();

    let { data: customer, error: customerError } = await supabase
      .from('customers')
      .upsert(
        {
          full_name: payload.customer.fullName,
          email: normalizedEmail,
          mobile: phoneCheck.e164,
          phone_e164: phoneCheck.e164,
          phone_country: phoneCheck.country,
          phone_invalid: false,
        },
        { onConflict: 'email' }
      )
      .select('id, full_name, email, mobile')
      .single();

    // Compatibility fallback if 013_phone_e164_normalization.sql has not run yet
    if (customerError) {
      const fallbackRes = await supabase
        .from('customers')
        .upsert(
          {
            full_name: payload.customer.fullName,
            email: normalizedEmail,
            mobile: phoneCheck.e164,
          },
          { onConflict: 'email' }
        )
        .select('id, full_name, email, mobile')
        .single();
      customer = fallbackRes.data;
      customerError = fallbackRes.error;
    }

    if (customerError || !customer) {
      throw new HttpError(500, 'Could not save customer details');
    }

    const { generateOrderNumber } = await import('../lib/crypto.js');
    const orderNumber = generateOrderNumber();
    const metaCtx = extractRequestMetaContext(req, payload.meta);

    let assignedOrderId: string | undefined;
    if (payload.clientOrderId) {
      const { data: existingClientOrder } = await supabase
        .from('orders')
        .select('id')
        .eq('id', payload.clientOrderId)
        .maybeSingle();
      if (!existingClientOrder) {
        assignedOrderId = payload.clientOrderId;
      }
    }

    let { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        ...(assignedOrderId ? { id: assignedOrderId } : {}),
        order_number: orderNumber,
        customer_id: customer.id,
        subtotal: totals.subtotal,
        discount: totals.discount,
        total_amount: totals.totalAmount,
        currency: 'INR',
        order_status: 'pending',
        payment_status: 'pending',
        phone_e164: phoneCheck.e164,
        phone_country: phoneCheck.country,
        fbp: metaCtx.fbp,
        fbc: metaCtx.fbc,
        client_ip: metaCtx.clientIp,
        user_agent: metaCtx.userAgent,
        event_source_url: metaCtx.eventSourceUrl,
        accepted_terms_at: new Date().toISOString(),
        ip_address: metaCtx.clientIp || req.ip || null,
      })
      .select('id, order_number, total_amount, currency')
      .single();

    if (orderError) {
      const fallbackOrder = await supabase
        .from('orders')
        .insert({
          ...(assignedOrderId ? { id: assignedOrderId } : {}),
          order_number: orderNumber,
          customer_id: customer.id,
          subtotal: totals.subtotal,
          discount: totals.discount,
          total_amount: totals.totalAmount,
          currency: 'INR',
          order_status: 'pending',
          payment_status: 'pending',
          accepted_terms_at: new Date().toISOString(),
          ip_address: metaCtx.clientIp || req.ip || null,
          user_agent: metaCtx.userAgent || req.get('user-agent') || null,
        })
        .select('id, order_number, total_amount, currency')
        .single();
      order = fallbackOrder.data;
      orderError = fallbackOrder.error;
    }

    if (orderError || !order) {
      throw new HttpError(500, 'Could not initialize order');
    }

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

    const initiateCheckoutEventId = payload.initiateCheckoutEventId || `ic_${order.id}`;

    // Fire InitiateCheckout via Meta CAPI (non-blocking, deduplicated with browser eventID)
    void sendMetaEvent({
      eventName: 'InitiateCheckout',
      eventId: initiateCheckoutEventId,
      eventSourceUrl: metaCtx.eventSourceUrl,
      userData: {
        email: customer.email,
        phoneE164: phoneCheck.e164,
        fullName: customer.full_name,
        country: phoneCheck.country,
        customerId: customer.id,
        clientIpAddress: metaCtx.clientIp,
        clientUserAgent: metaCtx.userAgent,
        fbp: metaCtx.fbp,
        fbc: metaCtx.fbc,
      },
      customData: {
        currency: 'INR',
        value: Number((totals.totalAmount / 100).toFixed(2)),
        content_ids: totals.items.map((i) => i.productId),
        content_name: totals.items.map((i) => i.productName).join(', '),
        content_type: 'product',
        num_items: totals.items.reduce((sum, i) => sum + i.quantity, 0),
        order_id: order.order_number,
      },
    });

    let providerOrder;
    try {
      providerOrder = await provider.createOrder({
        internalOrderId: order.id,
        amountPaise: totals.totalAmount,
        currency: 'INR',
        receipt: order.order_number,
        customer: {
          id: customer.id,
          name: customer.full_name,
          email: customer.email,
          phone: phoneCheck.e164,
        },
        notes: {
          internal_order_id: order.id,
          order_number: order.order_number,
          customer_email: customer.email,
        },
      });
    } catch (gatewayErr) {
      await supabase
        .from('orders')
        .update({ order_status: 'failed', payment_status: 'failed' })
        .eq('id', order.id);
      throw gatewayErr;
    }

    const { error: providerColErr } = await supabase
      .from('orders')
      .update({
        payment_provider: providerOrder.provider,
        provider_order_id: providerOrder.providerOrderId,
        razorpay_order_id: providerOrder.providerOrderId,
      })
      .eq('id', order.id);

    // Compatibility fallback if 010_payment_provider_neutrality.sql has not yet run on Supabase
    if (providerColErr) {
      await supabase
        .from('orders')
        .update({ razorpay_order_id: providerOrder.providerOrderId })
        .eq('id', order.id);
    }

    const { data: settings } = await supabase
      .from('store_settings')
      .select('business_name, razorpay_key_id')
      .limit(1)
      .maybeSingle();

    const resolvedKey =
      providerOrder.provider === 'razorpay'
        ? (settings?.razorpay_key_id || providerOrder.publicKey).trim()
        : providerOrder.publicKey;

    res.status(201).json({
      orderId: order.id,
      orderNumber: order.order_number,
      provider: providerOrder.provider,
      providerOrderId: providerOrder.providerOrderId,
      paymentSessionId: providerOrder.paymentSessionId ?? null,
      checkoutMode: providerOrder.checkoutMode ?? 'production',
      checkoutScriptUrl: providerOrder.checkoutScriptUrl,
      publicKey: resolvedKey,
      razorpayOrderId: providerOrder.providerOrderId,
      amount: totals.totalAmount,
      currency: 'INR',
      keyId: resolvedKey,
      businessName: settings?.business_name || 'MegaSmartBundle',
      prefill: {
        name: customer.full_name,
        email: customer.email,
        contact: formatPhoneForProvider(phoneCheck.e164, providerOrder.provider),
      },
    });
  } catch (err) {
    next(err);
  }
});

const verifyPaymentSchema = z
  .object({
    orderId: z.string().uuid().optional(),
    provider: z.string().trim().optional(),
    provider_order_id: z.string().min(1).optional(),
    provider_payment_id: z.string().min(1).optional(),
    provider_signature: z.string().min(1).optional(),
    razorpay_order_id: z.string().min(1).optional(),
    razorpay_payment_id: z.string().min(1).optional(),
    razorpay_signature: z.string().min(1).optional(),
  })
  .refine(
    (d) =>
      Boolean(
        (d.orderId || d.provider_order_id || d.razorpay_order_id) &&
          (d.provider_order_id || d.razorpay_order_id)
      ),
    { message: 'Order reference is required for payment verification' }
  );

/**
 * Verifies payment signature and/or fetches authoritative payment state
 * via the active PaymentProvider before marking the order PAID.
 */
checkoutRouter.post('/verify-payment', checkoutLimiter, async (req, res, next) => {
  try {
    const body = verifyPaymentSchema.parse(req.body);
    const providerOrderId = body.provider_order_id || body.razorpay_order_id || '';
    const providerPaymentId = body.provider_payment_id || body.razorpay_payment_id || '';
    const providerSignature = body.provider_signature || body.razorpay_signature || '';

    const supabase = getSupabaseAdmin();
    let orderQuery = supabase.from('orders').select('*');
    if (body.orderId) {
      orderQuery = orderQuery.eq('id', body.orderId);
    } else {
      orderQuery = orderQuery.eq('razorpay_order_id', providerOrderId);
    }
    const { data: order, error } = await orderQuery.maybeSingle();

    if (error || !order) {
      throw new HttpError(404, 'Order not found');
    }

    const storedOrderRecord = order as Record<string, unknown>;
    const storedProviderOrderId =
      (storedOrderRecord.provider_order_id as string | null | undefined) ||
      (storedOrderRecord.razorpay_order_id as string | null | undefined);

    if (storedProviderOrderId !== providerOrderId) {
      throw new HttpError(400, 'Payment order ID mismatch');
    }

    const activeProviderName =
      body.provider || (storedOrderRecord.payment_provider as string | null | undefined);
    const provider = getPaymentProvider(activeProviderName);

    if (provider.name === 'razorpay' && (!providerPaymentId || !providerSignature)) {
      throw new HttpError(400, 'Payment signature details are required');
    }

    const verifiedPayment = await provider.verifyPayment({
      providerOrderId,
      providerPaymentId,
      providerSignature,
      expectedAmountPaise: order.total_amount,
    });

    const result = await markOrderPaidIdempotent({
      orderId: order.id,
      provider: verifiedPayment.provider,
      razorpayOrderId: verifiedPayment.providerOrderId,
      razorpayPaymentId: verifiedPayment.providerPaymentId,
      razorpaySignature: verifiedPayment.providerSignature || null,
      paymentMethod: verifiedPayment.paymentMethod,
      amountPaise: verifiedPayment.amountPaise,
      rawPayload: verifiedPayment.rawPayload,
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
  provider_order_id: z.string().optional(),
  provider_payment_id: z.string().optional(),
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
      .select('*')
      .eq('id', body.orderId)
      .maybeSingle();

    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    const ordRec = order as Record<string, unknown>;
    const fallbackOrderId =
      (ordRec.provider_order_id as string | null | undefined) ||
      (ordRec.razorpay_order_id as string | null | undefined) ||
      '';

    await markOrderFailedIdempotent({
      orderId: order.id,
      provider: (ordRec.payment_provider as string | null | undefined) || undefined,
      razorpayOrderId: body.provider_order_id || body.razorpay_order_id || fallbackOrderId,
      razorpayPaymentId: body.provider_payment_id || body.razorpay_payment_id || null,
      reason: body.reason ?? 'Payment cancelled or failed by customer',
    });

    res.json({ updated: true });
  } catch (err) {
    next(err);
  }
});

/**
 * Provider Webhook handler (/api/webhooks/:provider) — receives raw request body
 * for cryptographic signature verification and delegates parsing to the provider.
 */
export const providerWebhookHandler = [
  express.raw({ type: 'application/json' }),
  async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      const providerParam =
        typeof req.params.provider === 'string' && req.params.provider.trim()
          ? req.params.provider.trim().toLowerCase()
          : 'razorpay';
      const provider = getPaymentProvider(providerParam);

      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(JSON.stringify(req.body || {}));

      const event = await provider.verifyWebhook(
        rawBody,
        req.headers as Record<string, string | string[] | undefined>
      );

      const supabase = getSupabaseAdmin();

      const { data: existingEvent } = await supabase
        .from('webhook_events')
        .select('id, processed')
        .eq('event_id', event.eventId)
        .maybeSingle();

      if (existingEvent?.processed) {
        res.status(200).json({ status: 'duplicate_ignored' });
        return;
      }

      await supabase.from('webhook_events').upsert(
        {
          provider: event.provider,
          event_id: event.eventId,
          event_type: event.eventType,
          razorpay_order_id: event.providerOrderId,
          razorpay_payment_id: event.providerPaymentId,
          signature_valid: event.signatureValid,
          payload: event.rawPayload,
          processed: false,
        },
        { onConflict: 'event_id' }
      );

      if (!event.signatureValid) {
        res.status(400).json({ error: 'Invalid webhook signature' });
        return;
      }

      if (event.providerOrderId) {
        let { data: order, error: findErr } = await supabase
          .from('orders')
          .select('id')
          .or(
            `provider_order_id.eq.${event.providerOrderId},razorpay_order_id.eq.${event.providerOrderId}`
          )
          .maybeSingle();

        if (findErr) {
          const fallbackRes = await supabase
            .from('orders')
            .select('id')
            .eq('razorpay_order_id', event.providerOrderId)
            .maybeSingle();
          order = fallbackRes.data;
        }

        const isPaidEvent =
          event.eventType === 'payment.captured' ||
          event.eventType === 'order.paid' ||
          event.eventType === 'PAYMENT_SUCCESS_WEBHOOK';
        const isFailedEvent =
          event.eventType === 'payment.failed' ||
          event.eventType === 'PAYMENT_FAILED_WEBHOOK' ||
          event.eventType === 'PAYMENT_USER_DROPPED_WEBHOOK';

        if (order) {
          if (isPaidEvent) {
            if (event.providerPaymentId) {
              await markOrderPaidIdempotent({
                orderId: order.id,
                provider: event.provider,
                razorpayOrderId: event.providerOrderId,
                razorpayPaymentId: event.providerPaymentId,
                paymentMethod: event.paymentMethod,
                amountPaise: event.amountPaise,
                rawPayload: event.rawPayload,
              });
            }
          } else if (isFailedEvent) {
            await markOrderFailedIdempotent({
              orderId: order.id,
              provider: event.provider,
              razorpayOrderId: event.providerOrderId,
              razorpayPaymentId: event.providerPaymentId,
              reason: event.failureReason ?? 'Payment failed',
              rawPayload: event.rawPayload,
            });
          }
        }
      }

      await supabase
        .from('webhook_events')
        .update({ processed: true, processed_at: new Date().toISOString() })
        .eq('event_id', event.eventId);

      res.status(200).json({ status: 'ok' });
    } catch (err) {
      next(err);
    }
  },
];

export const razorpayWebhookHandler = providerWebhookHandler;
