import { env } from '../config/env.js';
import { generateAccessToken } from '../lib/crypto.js';
import { sendOrderConfirmationEmail, sendPaymentFailedEmail } from '../lib/resend.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { HttpError } from '../middleware/errorHandler.js';
import { sendMetaEvent } from './metaCapi.js';

export interface CartCalculationItem {
  productId: string;
  productName: string;
  productSlug: string;
  thumbnail: string | null;
  unitPrice: number;
  unitSalePrice: number | null;
  effectiveUnitPrice: number;
  quantity: number;
  lineTotal: number;
  downloadLimit: number;
}

export interface CartCalculationResult {
  items: CartCalculationItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
}

/**
 * Authoritatively computes order totals from published products in Supabase.
 * Browser-submitted prices are never accepted.
 */
export async function calculateAuthoritativeOrderTotals(
  requestedItems: Array<{ productId: string; quantity: number }>
): Promise<CartCalculationResult> {
  const supabase = getSupabaseAdmin();
  const productIds = [...new Set(requestedItems.map((i) => i.productId))];

  const { data: products, error } = await supabase
    .from('products')
    .select(
      'id, name, slug, thumbnail, price, sale_price, status, download_limit, allow_multiple_quantity'
    )
    .in('id', productIds)
    .eq('status', 'published');

  if (error) {
    throw new HttpError(500, `Failed to load products: ${error.message}`);
  }

  const productMap = new Map((products ?? []).map((p) => [p.id, p]));
  const calculatedItems: CartCalculationItem[] = [];
  let subtotal = 0;
  let totalAmount = 0;

  for (const reqItem of requestedItems) {
    const product = productMap.get(reqItem.productId);
    if (!product) {
      throw new HttpError(400, 'One or more selected products are unavailable for purchase.');
    }
    if (product.price === null || product.price <= 0) {
      throw new HttpError(400, `Pricing is not yet configured for ${product.name}.`);
    }

    const quantity = product.allow_multiple_quantity ? Math.max(1, Math.min(reqItem.quantity, 50)) : 1;
    const effectiveUnit =
      product.sale_price !== null && product.sale_price > 0 && product.sale_price <= product.price
        ? product.sale_price
        : product.price;

    const lineOriginal = product.price * quantity;
    const lineTotal = effectiveUnit * quantity;

    subtotal += lineOriginal;
    totalAmount += lineTotal;

    calculatedItems.push({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      thumbnail: product.thumbnail,
      unitPrice: product.price,
      unitSalePrice: product.sale_price,
      effectiveUnitPrice: effectiveUnit,
      quantity,
      lineTotal,
      downloadLimit: product.download_limit ?? 5,
    });
  }

  const discount = Math.max(0, subtotal - totalAmount);
  if (totalAmount <= 0) {
    throw new HttpError(400, 'Order total must be greater than zero.');
  }

  return {
    items: calculatedItems,
    subtotal,
    discount,
    totalAmount,
  };
}

/**
 * Idempotently marks an order as PAID after cryptographic verification
 * (either via checkout verify endpoint or verified provider webhook).
 * Generates secure order-access tokens and triggers the confirmation email once.
 */
export async function markOrderPaidIdempotent(params: {
  orderId: string;
  provider?: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string | null;
  paymentMethod?: string | null;
  amountPaise?: number;
  rawPayload?: Record<string, unknown>;
  issueCheckoutToken?: boolean;
}): Promise<{
  alreadyPaid: boolean;
  orderNumber: string;
  checkoutToken?: string;
}> {
  const supabase = getSupabaseAdmin();

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select(
      'id, order_number, customer_id, total_amount, currency, payment_status, order_status, access_token_hash, checkout_token_hash'
    )
    .eq('id', params.orderId)
    .single();

  if (orderError || !order) {
    throw new Error('Order not found');
  }

  if (order.order_status === 'refunded' || order.payment_status === 'refunded') {
    throw new Error('Order has been refunded and cannot be marked paid.');
  }

  // Verify amount matches if provided by Razorpay payload
  if (typeof params.amountPaise === 'number' && params.amountPaise !== order.total_amount) {
    throw new Error(
      `Payment amount mismatch: expected ${order.total_amount} paise, got ${params.amountPaise} paise`
    );
  }

  const wasAlreadyPaid = order.payment_status === 'paid';
  const activeProvider = params.provider || 'razorpay';

  // Record/upsert payment entry idempotently (supports both generic provider_* and legacy razorpay_* columns)
  const { error: upsertErr } = await supabase.from('payments').upsert(
    {
      order_id: order.id,
      payment_provider: activeProvider,
      provider_payment_id: params.razorpayPaymentId,
      provider_order_id: params.razorpayOrderId,
      razorpay_payment_id: params.razorpayPaymentId,
      razorpay_order_id: params.razorpayOrderId,
      razorpay_signature: params.razorpaySignature ?? null,
      amount: params.amountPaise ?? order.total_amount,
      currency: order.currency ?? 'INR',
      payment_status: 'paid',
      payment_method: params.paymentMethod ?? null,
      raw_payload: params.rawPayload ?? null,
      verified_at: new Date().toISOString(),
    },
    { onConflict: 'razorpay_payment_id' }
  );

  if (upsertErr) {
    await supabase.from('payments').upsert(
      {
        order_id: order.id,
        razorpay_payment_id: params.razorpayPaymentId,
        razorpay_order_id: params.razorpayOrderId,
        razorpay_signature: params.razorpaySignature ?? null,
        amount: params.amountPaise ?? order.total_amount,
        currency: order.currency ?? 'INR',
        payment_status: 'paid',
        payment_method: params.paymentMethod ?? null,
        raw_payload: params.rawPayload ?? null,
        verified_at: new Date().toISOString(),
      },
      { onConflict: 'razorpay_payment_id' }
    );
  }

  const expiresAt = new Date(
    Date.now() + env.ORDER_ACCESS_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  let emailRawToken: string | null = null;
  let checkoutRawToken: string | undefined;

  const updates: Record<string, unknown> = {
    order_status: 'paid',
    payment_status: 'paid',
    access_token_expires_at: expiresAt,
  };

  if (!order.access_token_hash) {
    const generated = generateAccessToken();
    emailRawToken = generated.rawToken;
    updates.access_token_hash = generated.tokenHash;
  }

  if (params.issueCheckoutToken) {
    const generatedCheckout = generateAccessToken();
    checkoutRawToken = generatedCheckout.rawToken;
    updates.checkout_token_hash = generatedCheckout.tokenHash;
  }

  await supabase.from('orders').update(updates).eq('id', order.id);

  // Atomically claim meta_purchase_sent_at so verify-payment and webhook can never double-send Purchase CAPI
  const { data: claimedMetaOrder, error: metaClaimErr } = await supabase
    .from('orders')
    .update({ meta_purchase_sent_at: new Date().toISOString() })
    .eq('id', order.id)
    .is('meta_purchase_sent_at', null)
    .select(
      'id, order_number, total_amount, phone_e164, phone_country, fbp, fbc, client_ip, user_agent, event_source_url'
    )
    .maybeSingle();

  const shouldSendMetaPurchase = metaClaimErr ? !wasAlreadyPaid : Boolean(claimedMetaOrder);
  const needsOrderRelations = (!wasAlreadyPaid && Boolean(emailRawToken)) || shouldSendMetaPurchase;

  if (needsOrderRelations) {
    const [{ data: customer }, { data: items }] = await Promise.all([
      supabase
        .from('customers')
        .select('full_name, email, mobile')
        .eq('id', order.customer_id)
        .single(),
      supabase
        .from('order_items')
        .select('product_id, product_name, quantity, line_total, product:products(*)')
        .eq('order_id', order.id),
    ]);

    if (!wasAlreadyPaid && emailRawToken && customer?.email) {
      const accessUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/order/${emailRawToken}`;
      const enrichedEmailItems = (items ?? []).map((item) => {
        const prodRelation = item.product as
          | { delivery_url?: string | null }
          | Array<{ delivery_url?: string | null }>
          | null;
        const deliveryUrl = Array.isArray(prodRelation)
          ? prodRelation[0]?.delivery_url ?? null
          : prodRelation?.delivery_url ?? null;
        return {
          product_name: item.product_name,
          quantity: item.quantity,
          line_total: item.line_total,
          delivery_url: deliveryUrl,
        };
      });

      await sendOrderConfirmationEmail({
        orderId: order.id,
        orderNumber: order.order_number,
        customerName: customer.full_name,
        customerEmail: customer.email,
        totalAmountPaise: order.total_amount,
        items: enrichedEmailItems,
        accessUrl,
      });
    }

    if (shouldSendMetaPurchase) {
      const orderItemsList = items ?? [];
      const paidPaise = params.amountPaise ?? order.total_amount;
      void sendMetaEvent({
        eventName: 'Purchase',
        eventId: order.order_number,
        eventSourceUrl: claimedMetaOrder?.event_source_url || env.FRONTEND_URL,
        userData: {
          email: customer?.email ?? null,
          phoneE164: claimedMetaOrder?.phone_e164 || customer?.mobile || null,
          fullName: customer?.full_name ?? null,
          country: claimedMetaOrder?.phone_country || 'IN',
          customerId: order.customer_id,
          clientIpAddress: claimedMetaOrder?.client_ip || null,
          clientUserAgent: claimedMetaOrder?.user_agent || null,
          fbp: claimedMetaOrder?.fbp || null,
          fbc: claimedMetaOrder?.fbc || null,
        },
        customData: {
          currency: 'INR',
          value: Number((paidPaise / 100).toFixed(2)),
          content_ids: orderItemsList.map((i) => i.product_id),
          content_name: orderItemsList.map((i) => i.product_name).join(', '),
          content_type: 'product',
          num_items: orderItemsList.reduce((sum, i) => sum + i.quantity, 0),
          order_id: order.order_number,
        },
      });
    }
  }

  return {
    alreadyPaid: wasAlreadyPaid,
    orderNumber: order.order_number,
    checkoutToken: checkoutRawToken,
  };
}

export async function markOrderFailedIdempotent(params: {
  orderId: string;
  provider?: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  reason?: string | null;
  rawPayload?: Record<string, unknown>;
}): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { data: order } = await supabase
    .from('orders')
    .select('id, order_number, customer_id, total_amount, currency, payment_status')
    .eq('id', params.orderId)
    .maybeSingle();

  if (!order || order.payment_status === 'paid') {
    // Never downgrade an already paid order
    return;
  }

  await supabase
    .from('orders')
    .update({
      order_status: 'failed',
      payment_status: 'failed',
    })
    .eq('id', order.id);

  if (params.razorpayPaymentId) {
    const activeProvider = params.provider || 'razorpay';
    const { error: failUpsertErr } = await supabase.from('payments').upsert(
      {
        order_id: order.id,
        payment_provider: activeProvider,
        provider_payment_id: params.razorpayPaymentId,
        provider_order_id: params.razorpayOrderId,
        razorpay_payment_id: params.razorpayPaymentId,
        razorpay_order_id: params.razorpayOrderId,
        amount: order.total_amount,
        currency: order.currency ?? 'INR',
        payment_status: 'failed',
        failure_reason: params.reason ?? 'Payment failed or cancelled',
        raw_payload: params.rawPayload ?? null,
      },
      { onConflict: 'razorpay_payment_id' }
    );
    if (failUpsertErr) {
      await supabase.from('payments').upsert(
        {
          order_id: order.id,
          razorpay_payment_id: params.razorpayPaymentId,
          razorpay_order_id: params.razorpayOrderId,
          amount: order.total_amount,
          currency: order.currency ?? 'INR',
          payment_status: 'failed',
          failure_reason: params.reason ?? 'Payment failed or cancelled',
          raw_payload: params.rawPayload ?? null,
        },
        { onConflict: 'razorpay_payment_id' }
      );
    }
  }

  const { data: customer } = await supabase
    .from('customers')
    .select('full_name, email')
    .eq('id', order.customer_id)
    .maybeSingle();

  if (customer?.email) {
    await sendPaymentFailedEmail({
      orderId: order.id,
      orderNumber: order.order_number,
      customerName: customer.full_name,
      customerEmail: customer.email,
      reason: params.reason ?? undefined,
      retryUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/shop`,
    });
  }
}
