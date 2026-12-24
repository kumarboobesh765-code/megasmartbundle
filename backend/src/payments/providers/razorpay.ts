import {
  extractRazorpayErrorMessage,
  getRazorpayClient,
  getRazorpayCredentials,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../../lib/razorpay.js';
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

export class RazorpayPaymentProvider implements PaymentProvider {
  readonly name = 'razorpay';
  readonly checkoutScriptUrl = 'https://checkout.razorpay.com/v1/checkout.js';

  isConfigured(): boolean {
    return isRazorpayConfigured();
  }

  getPublicKey(): string {
    return getRazorpayCredentials().keyId;
  }

  async createOrder(order: CreateProviderOrderInput): Promise<CreateProviderOrderResult> {
    const razorpay = getRazorpayClient();
    try {
      const rzpOrder = await razorpay.orders.create({
        amount: order.amountPaise,
        currency: order.currency,
        receipt: order.receipt,
        notes: order.notes,
      });

      return {
        provider: this.name,
        providerOrderId: rzpOrder.id,
        amount: order.amountPaise,
        currency: order.currency,
        publicKey: this.getPublicKey(),
        checkoutScriptUrl: this.checkoutScriptUrl,
      };
    } catch (err) {
      throw new HttpError(502, `Payment gateway error: ${extractRazorpayErrorMessage(err)}`);
    }
  }

  async verifyPayment(payload: VerifyProviderPaymentInput): Promise<VerifyProviderPaymentResult> {
    const paymentId = payload.providerPaymentId?.trim();
    const signature = payload.providerSignature?.trim();
    if (!paymentId || !signature) {
      throw new HttpError(400, 'Missing payment verification parameters');
    }

    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: payload.providerOrderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });

    if (!signatureValid) {
      throw new HttpError(400, 'Invalid payment signature verification failed');
    }

    const razorpay = getRazorpayClient();
    const rzpPayment = await razorpay.payments
      .fetch(paymentId)
      .catch((err) => {
        throw new HttpError(502, `Payment verification error: ${extractRazorpayErrorMessage(err)}`);
      });

    if (rzpPayment.order_id !== payload.providerOrderId) {
      throw new HttpError(400, 'Payment does not belong to this order');
    }

    if (Number(rzpPayment.amount) !== payload.expectedAmountPaise) {
      throw new HttpError(400, 'Paid amount does not match order total');
    }

    if (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized') {
      throw new HttpError(400, `Payment is not completed (status: ${rzpPayment.status})`);
    }

    return {
      verified: true,
      provider: this.name,
      providerOrderId: payload.providerOrderId,
      providerPaymentId: paymentId,
      providerSignature: signature,
      paymentMethod: rzpPayment.method ?? null,
      amountPaise: Number(rzpPayment.amount),
      status: rzpPayment.status,
      rawPayload: rzpPayment as unknown as Record<string, unknown>,
    };
  }

  async verifyWebhook(
    rawBody: Buffer | string,
    headers: Record<string, string | string[] | undefined>
  ): Promise<VerifiedWebhookEvent> {
    const signature = getHeaderValue(headers, 'x-razorpay-signature');
    const signatureValid = verifyRazorpayWebhookSignature({
      rawBody,
      signatureHeader: signature,
    });

    const parsed = JSON.parse(
      Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody
    ) as {
      event?: string;
      payload?: {
        payment?: { entity?: Record<string, unknown> };
        order?: { entity?: Record<string, unknown> };
      };
    };

    const paymentEntity = parsed.payload?.payment?.entity;
    const orderEntity = parsed.payload?.order?.entity;

    const eventId =
      getHeaderValue(headers, 'x-razorpay-event-id') ||
      `${parsed.event || 'unknown'}-${String(paymentEntity?.id || Date.now())}`;
    const eventType = parsed.event || 'unknown';
    const providerOrderId =
      (paymentEntity?.order_id as string | undefined) ||
      (orderEntity?.id as string | undefined) ||
      null;
    const providerPaymentId = (paymentEntity?.id as string | undefined) || null;

    return {
      provider: this.name,
      signatureValid,
      eventId,
      eventType,
      providerOrderId,
      providerPaymentId,
      paymentMethod: (paymentEntity?.method as string | undefined) ?? null,
      amountPaise:
        typeof paymentEntity?.amount === 'number' ? paymentEntity.amount : undefined,
      failureReason: (paymentEntity?.error_description as string | undefined) ?? null,
      rawPayload: parsed as unknown as Record<string, unknown>,
    };
  }

  async refund(paymentId: string, amountPaise?: number): Promise<ProviderRefundResult> {
    const razorpay = getRazorpayClient();
    try {
      const result = await razorpay.payments.refund(paymentId, {
        ...(typeof amountPaise === 'number' ? { amount: amountPaise } : {}),
      });
      return {
        refundId: result.id,
        status: result.status || 'processed',
        amountPaise: Number(result.amount ?? amountPaise ?? 0),
        rawPayload: result as unknown as Record<string, unknown>,
      };
    } catch (err) {
      throw new HttpError(502, `Gateway refund error: ${extractRazorpayErrorMessage(err)}`);
    }
  }

  async fetchOrderPayments(providerOrderId: string): Promise<ProviderPaymentSummary[]> {
    const razorpay = getRazorpayClient();
    try {
      const resp = await razorpay.orders.fetchPayments(providerOrderId);
      return (resp.items || []).map((p) => ({
        id: p.id,
        status: String(p.status || ''),
        amountPaise: Number(p.amount || 0),
        method: p.method ?? null,
        rawPayload: p as unknown as Record<string, unknown>,
      }));
    } catch (err) {
      throw new HttpError(502, `Gateway reconciliation error: ${extractRazorpayErrorMessage(err)}`);
    }
  }
}
