import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { generateAccessToken, generateNumericOtp, hashToken } from '../lib/crypto.js';
import { sendOrderConfirmationEmail, sendOrderLookupOtpEmail } from '../lib/resend.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { HttpError } from '../middleware/errorHandler.js';
import { downloadLimiter, otpLimiter } from '../middleware/rateLimit.js';

export const ordersRouter = Router();

async function findPaidOrderByRawToken(rawToken: string) {
  if (!rawToken || rawToken.length < 32) {
    throw new HttpError(401, 'Invalid order access token');
  }
  const tokenHash = hashToken(rawToken);
  const supabase = getSupabaseAdmin();

  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .or(`access_token_hash.eq.${tokenHash},checkout_token_hash.eq.${tokenHash}`)
    .maybeSingle();

  if (error || !order) {
    throw new HttpError(404, 'Order access link is invalid or not found');
  }

  if (order.access_token_expires_at && new Date(order.access_token_expires_at) < new Date()) {
    throw new HttpError(403, 'This order access link has expired. Please use Order Lookup to request a fresh link.');
  }

  if (order.order_status === 'refunded' || order.payment_status === 'refunded') {
    throw new HttpError(403, 'Download access for this order has been revoked following a refund.');
  }

  if (order.payment_status !== 'paid') {
    throw new HttpError(403, 'Payment for this order is not verified yet.');
  }

  return order;
}

async function buildOrderAccessPayload(order: Awaited<ReturnType<typeof findPaidOrderByRawToken>>) {
  const supabase = getSupabaseAdmin();

  const [{ data: customer }, { data: items }, { data: payment }, { data: logs }, { data: settings }] =
    await Promise.all([
      supabase
        .from('customers')
        .select('id, full_name, email')
        .eq('id', order.customer_id)
        .single(),
      supabase
        .from('order_items')
        .select('id, product_id, product_name, product_slug, thumbnail, quantity, line_total, download_limit')
        .eq('order_id', order.id),
      supabase
        .from('payments')
        .select('*')
        .eq('order_id', order.id)
        .eq('payment_status', 'paid')
        .order('verified_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('download_logs')
        .select('product_file_id, status, downloaded_at')
        .eq('order_id', order.id)
        .eq('status', 'issued'),
      supabase
        .from('store_settings')
        .select('download_expiry_minutes')
        .limit(1)
        .maybeSingle(),
    ]);

  const productIds = (items ?? []).map((i) => i.product_id);
  const [{ data: files }, { data: productsMeta }] =
    productIds.length > 0
      ? await Promise.all([
          supabase
            .from('product_files')
            .select('id, product_id, original_filename, display_name, file_format, file_size, display_order')
            .in('product_id', productIds)
            .eq('is_active', true)
            .order('display_order', { ascending: true }),
          supabase
            .from('products')
            .select('*')
            .in('id', productIds),
        ])
      : [{ data: [] }, { data: [] }];

  const deliveryUrlByProduct = new Map<string, string | null>(
    (productsMeta ?? []).map((p) => [
      p.id as string,
      ((p as Record<string, unknown>).delivery_url as string | null | undefined) ?? null,
    ])
  );

  const usageByFile = new Map<string, number>();
  for (const log of logs ?? []) {
    usageByFile.set(log.product_file_id, (usageByFile.get(log.product_file_id) ?? 0) + 1);
  }

  const enrichedItems = (items ?? []).map((item) => {
    const maxDownloads = (item.download_limit || 5) * (item.quantity || 1);
    const itemFiles = (files ?? [])
      .filter((f) => f.product_id === item.product_id)
      .map((f) => {
        const downloadsUsed = usageByFile.get(f.id) ?? 0;
        return {
          id: f.id,
          name: f.display_name || f.original_filename,
          original_filename: f.original_filename,
          file_format: f.file_format,
          file_size: f.file_size,
          downloads_used: downloadsUsed,
          download_limit: maxDownloads,
          remaining_downloads: Math.max(0, maxDownloads - downloadsUsed),
        };
      });

    return {
      ...item,
      delivery_url:
        order.order_status !== 'refunded' && order.payment_status === 'paid'
          ? (deliveryUrlByProduct.get(item.product_id) ?? null)
          : null,
      files: itemFiles,
    };
  });

  const orderRecord = order as Record<string, unknown>;
  const paymentRecord = payment as Record<string, unknown> | null;

  return {
    order: {
      id: order.id,
      order_number: order.order_number,
      subtotal: order.subtotal,
      discount: order.discount,
      total_amount: order.total_amount,
      currency: order.currency,
      payment_status: order.payment_status,
      order_status: order.order_status,
      payment_provider:
        (paymentRecord?.payment_provider as string | undefined) ||
        (orderRecord.payment_provider as string | undefined) ||
        'razorpay',
      provider_payment_id:
        (paymentRecord?.provider_payment_id as string | undefined) ||
        (payment?.razorpay_payment_id ?? null),
      created_at: order.created_at,
      razorpay_payment_id: payment?.razorpay_payment_id ?? null,
      payment_method: payment?.payment_method ?? null,
      verified_at: payment?.verified_at ?? null,
    },
    customer: customer
      ? { full_name: customer.full_name, email: customer.email }
      : null,
    items: enrichedItems,
    signedUrlExpiryMinutes: settings?.download_expiry_minutes ?? Math.round(env.SIGNED_URL_EXPIRY_SECONDS / 60),
  };
}

/**
 * Retrieves verified paid order summary & available downloadable files using a secure token.
 */
ordersRouter.get('/by-token/:token', async (req, res, next) => {
  try {
    const order = await findPaidOrderByRawToken(req.params.token);
    const payload = await buildOrderAccessPayload(order);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

/**
 * Generates a temporary private Supabase Storage signed URL for a specific file in a paid order.
 */
ordersRouter.post('/:orderId/download/:fileId', downloadLimiter, async (req, res, next) => {
  try {
    const rawToken =
      (typeof req.headers['x-order-token'] === 'string' && req.headers['x-order-token']) ||
      (typeof req.body?.token === 'string' && req.body.token) ||
      '';

    const order = await findPaidOrderByRawToken(rawToken);
    if (order.id !== req.params.orderId) {
      throw new HttpError(403, 'Access token does not match the requested order');
    }

    const supabase = getSupabaseAdmin();

    // Verify file exists, is active, and belongs to a product in this order
    const [{ data: orderItems }, { data: file }] = await Promise.all([
      supabase
        .from('order_items')
        .select('product_id, quantity, download_limit')
        .eq('order_id', order.id),
      supabase
        .from('product_files')
        .select('id, product_id, storage_path, original_filename, display_name, is_active')
        .eq('id', req.params.fileId)
        .eq('is_active', true)
        .maybeSingle(),
    ]);

    if (!file) {
      throw new HttpError(404, 'Requested file is not available');
    }

    const matchingItem = (orderItems ?? []).find((item) => item.product_id === file.product_id);
    if (!matchingItem) {
      await supabase.from('download_logs').insert({
        order_id: order.id,
        product_file_id: file.id,
        customer_id: order.customer_id,
        status: 'denied',
        ip_address: req.ip || null,
        user_agent: req.get('user-agent') || null,
      });
      throw new HttpError(403, 'This file does not belong to your purchased products');
    }

    const maxDownloads = (matchingItem.download_limit || 5) * (matchingItem.quantity || 1);

    const { count: downloadsUsed } = await supabase
      .from('download_logs')
      .select('id', { count: 'exact', head: true })
      .eq('order_id', order.id)
      .eq('product_file_id', file.id)
      .eq('status', 'issued');

    const currentCount = downloadsUsed ?? 0;
    if (currentCount >= maxDownloads) {
      await supabase.from('download_logs').insert({
        order_id: order.id,
        product_file_id: file.id,
        customer_id: order.customer_id,
        status: 'limit_reached',
        ip_address: req.ip || null,
        user_agent: req.get('user-agent') || null,
      });
      throw new HttpError(
        403,
        `Download limit (${maxDownloads}) reached for this file. Contact support if you need assistance.`
      );
    }

    const { data: settings } = await supabase
      .from('store_settings')
      .select('download_expiry_minutes')
      .limit(1)
      .maybeSingle();

    const expiresInSeconds = settings?.download_expiry_minutes
      ? settings.download_expiry_minutes * 60
      : env.SIGNED_URL_EXPIRY_SECONDS;

    const { data: signedData, error: signError } = await supabase.storage
      .from('product-files')
      .createSignedUrl(file.storage_path, expiresInSeconds, {
        download: file.original_filename,
      });

    if (signError || !signedData?.signedUrl) {
      throw new HttpError(500, 'Could not generate temporary download link. Please try again.');
    }

    const signedExpiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

    await supabase.from('download_logs').insert({
      order_id: order.id,
      product_file_id: file.id,
      customer_id: order.customer_id,
      status: 'issued',
      signed_url_expires_at: signedExpiresAt,
      ip_address: req.ip || null,
      user_agent: req.get('user-agent') || null,
    });

    res.json({
      signedUrl: signedData.signedUrl,
      expiresInSeconds,
      expiresAt: signedExpiresAt,
      fileName: file.display_name || file.original_filename,
      downloadsUsed: currentCount + 1,
      downloadLimit: maxDownloads,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Step 1 of Email Order Lookup: sends a 6-digit OTP to verified purchaser email.
 * Always returns a generic success message to prevent email/order enumeration.
 */
const requestOtpSchema = z.object({
  email: z.string().trim().email().max(180),
  orderNumber: z.string().trim().max(64).optional(),
});

ordersRouter.post('/lookup/request-otp', otpLimiter, async (req, res, next) => {
  try {
    const { email, orderNumber } = requestOtpSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();
    const supabase = getSupabaseAdmin();

    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (customer) {
      let query = supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('customer_id', customer.id)
        .eq('payment_status', 'paid')
        .neq('order_status', 'refunded');

      if (orderNumber && orderNumber.trim()) {
        query = query.eq('order_number', orderNumber.trim());
      }

      const { count } = await query;

      if ((count ?? 0) > 0) {
        const otp = generateNumericOtp();
        const otpHash = hashToken(`${normalizedEmail}:${otp}`);
        const expiresAt = new Date(Date.now() + env.OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

        await supabase.from('order_otp_challenges').insert({
          email: normalizedEmail,
          otp_hash: otpHash,
          expires_at: expiresAt,
        });

        await sendOrderLookupOtpEmail({
          email: normalizedEmail,
          otp,
          expiryMinutes: env.OTP_EXPIRY_MINUTES,
        });
      }
    }

    res.json({
      message:
        'If there are verified purchases associated with this email, a 6-digit verification code has been sent.',
    });
  } catch (err) {
    next(err);
  }
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email().max(180),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

/**
 * Step 2 of Email Order Lookup: verifies OTP and issues fresh access tokens
 * for the verified customer's paid orders so they can access /my-downloads.
 */
ordersRouter.post('/lookup/verify-otp', otpLimiter, async (req, res, next) => {
  try {
    const { email, otp } = verifyOtpSchema.parse(req.body);
    const normalizedEmail = email.toLowerCase();
    const supabase = getSupabaseAdmin();

    const { data: challenge } = await supabase
      .from('order_otp_challenges')
      .select('*')
      .eq('email', normalizedEmail)
      .is('consumed_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!challenge || new Date(challenge.expires_at) < new Date()) {
      throw new HttpError(400, 'Verification code has expired or is invalid');
    }

    if (challenge.attempts >= 5) {
      throw new HttpError(429, 'Too many failed attempts. Please request a new code.');
    }

    const expectedHash = hashToken(`${normalizedEmail}:${otp}`);
    if (challenge.otp_hash !== expectedHash) {
      await supabase
        .from('order_otp_challenges')
        .update({ attempts: challenge.attempts + 1 })
        .eq('id', challenge.id);
      throw new HttpError(400, 'Invalid verification code');
    }

    await supabase
      .from('order_otp_challenges')
      .update({ consumed_at: new Date().toISOString() })
      .eq('id', challenge.id);

    const { data: customer } = await supabase
      .from('customers')
      .select('id, full_name, email')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (!customer) {
      res.json({ customer: null, orders: [] });
      return;
    }

    const { data: paidOrders } = await supabase
      .from('orders')
      .select('id, order_number, total_amount, currency, created_at')
      .eq('customer_id', customer.id)
      .eq('payment_status', 'paid')
      .neq('order_status', 'refunded')
      .order('created_at', { ascending: false });

    const expiresAt = new Date(
      Date.now() + env.ORDER_ACCESS_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    const ordersWithTokens = [];
    for (const ord of paidOrders ?? []) {
      const { rawToken, tokenHash } = generateAccessToken();
      await supabase
        .from('orders')
        .update({
          checkout_token_hash: tokenHash,
          access_token_expires_at: expiresAt,
        })
        .eq('id', ord.id);

      const { data: items } = await supabase
        .from('order_items')
        .select('id, product_id, product_name, product_slug, thumbnail, quantity, line_total')
        .eq('order_id', ord.id);

      ordersWithTokens.push({
        ...ord,
        accessToken: rawToken,
        items: items ?? [],
      });
    }

    res.json({
      customer: {
        full_name: customer.full_name,
        email: customer.email,
      },
      orders: ordersWithTokens,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Allows customer with a valid token to email themselves a fresh persistent link.
 */
ordersRouter.post('/by-token/:token/resend-email', otpLimiter, async (req, res, next) => {
  try {
    const order = await findPaidOrderByRawToken(req.params.token);
    const supabase = getSupabaseAdmin();

    const { rawToken, tokenHash } = generateAccessToken();
    const expiresAt = new Date(
      Date.now() + env.ORDER_ACCESS_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    await supabase
      .from('orders')
      .update({
        access_token_hash: tokenHash,
        access_token_expires_at: expiresAt,
      })
      .eq('id', order.id);

    const [{ data: customer }, { data: items }] = await Promise.all([
      supabase.from('customers').select('full_name, email').eq('id', order.customer_id).single(),
      supabase
        .from('order_items')
        .select('product_id, product_name, quantity, line_total, product:products(*)')
        .eq('order_id', order.id),
    ]);

    if (customer?.email) {
      const enrichedItems = (items ?? []).map((item) => {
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
        items: enrichedItems,
        accessUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/order/${rawToken}`,
        isRegeneration: true,
      });
    }

    res.json({ message: 'A fresh download access link has been sent to your email.' });
  } catch (err) {
    next(err);
  }
});
