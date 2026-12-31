import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { formatPhoneForProvider } from '../../lib/phone.js';
import { HttpError } from '../../middleware/errorHandler.js';
import type {
  CreateProviderOrderInput,
  CreateProviderOrderResult,
  PaymentProvider,
  ProviderPaymentSummary,
  ProviderRefundResult,
  VerifiedWebhookEvent,
  VerifyProviderPaymentInput,
  VerifyProviderPaymentResult,
} from '../types.js';

const CASHFREE_API_VERSION = '2023-08-01';

function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) {
      return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
    }
  }
  return '';
}

export function getCashfreeCredentials() {
  return {
    appId: env.CASHFREE_APP_ID.trim(),
    secretKey: env.CASHFREE_SECRET_KEY.trim(),
    webhookSecret: (env.CASHFREE_WEBHOOK_SECRET || env.CASHFREE_SECRET_KEY).trim(),
    mode: env.CASHFREE_ENV,
  };
}

export function verifyCashfreeWebhookSignature(params: {
  rawBody: Buffer | string;
  timestamp: string;
  signature: string;
  secretKey?: string;
}): boolean {
  const secret = (params.secretKey ?? getCashfreeCredentials().webhookSecret).trim();
  if (!secret || !params.timestamp || !params.signature) {
    return false;
  }
  const rawString = Buffer.isBuffer(params.rawBody)
    ? params.rawBody.toString('utf8')
    : params.rawBody;
  const signedPayload = `${params.timestamp}${rawString}`;
  const expectedBase64 = crypto
    .createHmac('sha256', secret)
    .update(signedPayload)
    .digest('base64');

  const expectedBuf = Buffer.from(expectedBase64, 'utf8');
  const providedBuf = Buffer.from(params.signature.trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export class CashfreePaymentProvider implements PaymentProvider {
  readonly name = 'cashfree';
  readonly checkoutScriptUrl = 'https://sdk.cashfree.com/js/v3/cashfree.js';

  private getBaseUrl(): string {
    return getCashfreeCredentials().mode === 'production'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';
  }

  private getHeaders(): Record<string, string> {
    const { appId, secretKey } = getCashfreeCredentials();
    if (!appId || !secretKey) {
      throw new HttpError(
        503,
        'Cashfree payment gateway is not configured. Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY in backend environment variables.'
      );
    }
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-api-version': CASHFREE_API_VERSION,
      'x-client-id': appId,
      'x-client-secret': secretKey,
    };
  }

  isConfigured(): boolean {
    const { appId, secretKey } = getCashfreeCredentials();
    return Boolean(appId && secretKey);
  }

  getPublicKey(): string {
    return getCashfreeCredentials().appId;
  }

  getCheckoutMode(): 'sandbox' | 'production' {
    return getCashfreeCredentials().mode;
  }

  async createOrder(order: CreateProviderOrderInput): Promise<CreateProviderOrderResult> {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders();
    const orderAmountInr = Number((order.amountPaise / 100).toFixed(2));
    const frontendBase = env.FRONTEND_URL.replace(/\/$/, '');
    const backendBase = env.BACKEND_URL.replace(/\/$/, '');

    const formattedPhone = formatPhoneForProvider(order.customer?.phone || '', this.name);
    const sanitizedCustomerId = (
      order.customer?.id ||
      order.customer?.email ||
      `cust_${Date.now()}`
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48);

    const returnParams = new URLSearchParams({
      provider: 'cashfree',
    });
    if (order.internalOrderId) {
      returnParams.set('internal_order_id', order.internalOrderId);
    }

    const body = {
      order_id: order.receipt.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 45),
      order_amount: orderAmountInr,
      order_currency: order.currency || 'INR',
      customer_details: {
        customer_id: sanitizedCustomerId,
        customer_name: order.customer?.name || 'Customer',
        customer_email: order.customer?.email || 'megasmartbundle@gmail.com',
        customer_phone: formattedPhone,
      },
      order_meta: {
        return_url: `${frontendBase}/payment/success?${returnParams.toString()}&order_id={order_id}`,
        notify_url: `${backendBase}/api/webhooks/cashfree`,
      },
      order_tags: order.notes || undefined,
    };

    const res = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const data = (await res.json().catch(() => ({}))) as {
      order_id?: string;
      payment_session_id?: string;
      message?: string;
    };

    if (!res.ok || !data.order_id || !data.payment_session_id) {
      throw new HttpError(
        502,
        `Payment gateway error: ${data.message || `HTTP ${res.status} creating Cashfree order`}`
      );
    }

    return {
      provider: this.name,
      providerOrderId: data.order_id,
      amount: order.amountPaise,
      currency: order.currency || 'INR',
      publicKey: this.getPublicKey(),
      checkoutScriptUrl: this.checkoutScriptUrl,
      paymentSessionId: data.payment_session_id,
      checkoutMode: this.getCheckoutMode(),
    };
  }

  async verifyPayment(payload: VerifyProviderPaymentInput): Promise<VerifyProviderPaymentResult> {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders();

    const res = await fetch(
      `${baseUrl}/orders/${encodeURIComponent(payload.providerOrderId)}/payments`,
      {
        method: 'GET',
        headers,
      }
    );

    const paymentsList = (await res.json().catch(() => null)) as
      | Array<{
          cf_payment_id?: string | number;
          payment_status?: string;
          payment_amount?: number;
          payment_group?: string;
          payment_message?: string;
        }>
      | { message?: string }
      | null;

    if (!res.ok || !Array.isArray(paymentsList)) {
      const errMsg =
        paymentsList && !Array.isArray(paymentsList) && paymentsList.message
          ? paymentsList.message
          : `HTTP ${res.status}`;
      throw new HttpError(502, `Payment verification error: ${errMsg}`);
    }

    const match = paymentsList.find((p) => {
      if (String(p.payment_status).toUpperCase() !== 'SUCCESS') return false;
      if (payload.providerPaymentId) {
        return String(p.cf_payment_id) === payload.providerPaymentId;
      }
      return true;
    });

    if (!match) {
      const latest = paymentsList[0];
      throw new HttpError(
        400,
        latest?.payment_message ||
          `Payment is not completed (status: ${latest?.payment_status || 'PENDING'})`
      );
    }

    const paidPaise = Math.round(Number(match.payment_amount || 0) * 100);
    if (paidPaise !== payload.expectedAmountPaise) {
      throw new HttpError(400, 'Paid amount does not match order total');
    }

    return {
      verified: true,
      provider: this.name,
      providerOrderId: payload.providerOrderId,
      providerPaymentId: String(match.cf_payment_id),
      providerSignature: '',
      paymentMethod: match.payment_group ?? null,
      amountPaise: paidPaise,
      status: 'captured',
      rawPayload: match as unknown as Record<string, unknown>,
    };
  }

  async verifyWebhook(
    rawBody: Buffer | string,
    headers: Record<string, string | string[] | undefined>
  ): Promise<VerifiedWebhookEvent> {
    const timestamp = getHeaderValue(headers, 'x-webhook-timestamp');
    const signature = getHeaderValue(headers, 'x-webhook-signature');
    const idempotencyKey = getHeaderValue(headers, 'x-idempotency-key');

    const signatureValid = verifyCashfreeWebhookSignature({
      rawBody,
      timestamp,
      signature,
    });

    const parsed = JSON.parse(
      Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
    ) as {
      type?: string;
      event_time?: string;
      data?: {
        order?: { order_id?: string; order_amount?: number };
        payment?: {
          cf_payment_id?: string | number;
          payment_status?: string;
          payment_amount?: number;
          payment_group?: string;
          payment_message?: string;
        };
      };
    };

    const eventType = parsed.type || 'unknown';
    const providerOrderId = parsed.data?.order?.order_id || null;
    const providerPaymentId = parsed.data?.payment?.cf_payment_id
      ? String(parsed.data.payment.cf_payment_id)
      : null;

    const eventId =
      idempotencyKey ||
      `${eventType}-${providerPaymentId || providerOrderId || Date.now()}-${timestamp || ''}`;

    const amountPaise =
      typeof parsed.data?.payment?.payment_amount === 'number'
        ? Math.round(parsed.data.payment.payment_amount * 100)
        : undefined;

    return {
      provider: this.name,
      signatureValid,
      eventId,
      eventType,
      providerOrderId,
      providerPaymentId,
      paymentMethod: parsed.data?.payment?.payment_group ?? null,
      amountPaise,
      failureReason: parsed.data?.payment?.payment_message ?? null,
      rawPayload: parsed as unknown as Record<string, unknown>,
    };
  }

  async refund(
    paymentId: string,
    amountPaise?: number,
    options?: { providerOrderId?: string; reason?: string }
  ): Promise<ProviderRefundResult> {
    const orderId = options?.providerOrderId || paymentId;
    if (!orderId) {
      throw new HttpError(400, 'Order ID is required to issue a Cashfree refund');
    }

    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders();
    const refundAmountInr =
      typeof amountPaise === 'number' ? Number((amountPaise / 100).toFixed(2)) : undefined;

    const refundId = `ref_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const res = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}/refunds`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        refund_id: refundId,
        ...(typeof refundAmountInr === 'number' ? { refund_amount: refundAmountInr } : {}),
        ...(options?.reason ? { refund_note: options.reason } : {}),
        refund_speed: 'STANDARD',
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      cf_refund_id?: string | number;
      refund_id?: string;
      refund_status?: string;
      refund_amount?: number;
      message?: string;
    };

    if (!res.ok) {
      throw new HttpError(502, `Gateway refund error: ${data.message || `HTTP ${res.status}`}`);
    }

    return {
      refundId: String(data.cf_refund_id || data.refund_id || refundId),
      status: String(data.refund_status || 'PENDING'),
      amountPaise: Math.round(Number(data.refund_amount ?? refundAmountInr ?? 0) * 100),
      rawPayload: data as unknown as Record<string, unknown>,
    };
  }

  async fetchOrderPayments(providerOrderId: string): Promise<ProviderPaymentSummary[]> {
    const baseUrl = this.getBaseUrl();
    const headers = this.getHeaders();

    const res = await fetch(
      `${baseUrl}/orders/${encodeURIComponent(providerOrderId)}/payments`,
      {
        method: 'GET',
        headers,
      }
    );

    const paymentsList = (await res.json().catch(() => null)) as
      | Array<{
          cf_payment_id?: string | number;
          payment_status?: string;
          payment_amount?: number;
          payment_group?: string;
        }>
      | null;

    if (!res.ok || !Array.isArray(paymentsList)) {
      throw new HttpError(502, `Gateway reconciliation error: HTTP ${res.status}`);
    }

    return paymentsList.map((p) => ({
      id: String(p.cf_payment_id || ''),
      status:
        String(p.payment_status).toUpperCase() === 'SUCCESS'
          ? 'captured'
          : String(p.payment_status || '').toLowerCase(),
      amountPaise: Math.round(Number(p.payment_amount || 0) * 100),
      method: p.payment_group ?? null,
      rawPayload: p as unknown as Record<string, unknown>,
    }));
  }
}
