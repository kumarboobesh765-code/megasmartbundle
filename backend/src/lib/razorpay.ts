import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import { safeEqualHex } from './crypto.js';

let razorpayInstance: Razorpay | null = null;
let cachedKeyPair: string | null = null;

export function getRazorpayCredentials() {
  return {
    keyId: env.RAZORPAY_KEY_ID.trim(),
    keySecret: env.RAZORPAY_KEY_SECRET.trim(),
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET.trim(),
  };
}

export function isRazorpayConfigured(): boolean {
  const { keyId, keySecret } = getRazorpayCredentials();
  return Boolean(keyId && keySecret);
}

export function getRazorpayClient(): Razorpay {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    throw new HttpError(
      503,
      'Razorpay payment gateway is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend environment variables and redeploy.'
    );
  }
  const keyPair = `${keyId}:${keySecret}`;
  if (!razorpayInstance || cachedKeyPair !== keyPair) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    cachedKeyPair = keyPair;
  }
  return razorpayInstance;
}

export function extractRazorpayErrorMessage(err: unknown): string {
  if (err instanceof HttpError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null) {
    const record = err as { error?: { description?: string; code?: string }; description?: string; message?: string };
    const desc = record.error?.description || record.description || record.message;
    if (desc) return String(desc);
  }
  return 'Razorpay gateway request failed';
}

/**
 * Verifies Razorpay Checkout payment signature:
 * HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  const keySecret = (params.secret ?? getRazorpayCredentials().keySecret).trim();
  if (!keySecret || !params.razorpayOrderId || !params.razorpayPaymentId || !params.razorpaySignature) {
    return false;
  }
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', keySecret).update(payload).digest('hex');
  return safeEqualHex(expected, params.razorpaySignature);
}

/**
 * Verifies Razorpay Webhook signature against the RAW request body buffer.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: Buffer | string;
  signatureHeader: string;
  webhookSecret?: string;
}): boolean {
  const secret = (params.webhookSecret ?? getRazorpayCredentials().webhookSecret).trim();
  if (!secret || !params.signatureHeader) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(params.rawBody)
    .digest('hex');
  return safeEqualHex(expected, params.signatureHeader);
}
