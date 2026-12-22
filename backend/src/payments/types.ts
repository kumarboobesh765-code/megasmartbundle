export interface CreateProviderOrderInput {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface CreateProviderOrderResult {
  provider: string;
  providerOrderId: string;
  amount: number;
  currency: string;
  publicKey: string;
  checkoutScriptUrl: string;
}

export interface VerifyProviderPaymentInput {
  providerOrderId: string;
  providerPaymentId: string;
  providerSignature: string;
  expectedAmountPaise: number;
}

export interface VerifyProviderPaymentResult {
  verified: boolean;
  provider: string;
  providerOrderId: string;
  providerPaymentId: string;
  providerSignature: string;
  paymentMethod: string | null;
  amountPaise: number;
  status: string;
  rawPayload: Record<string, unknown>;
}

export interface VerifiedWebhookEvent {
  provider: string;
  signatureValid: boolean;
  eventId: string;
  eventType: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  paymentMethod: string | null;
  amountPaise?: number;
  failureReason?: string | null;
  rawPayload: Record<string, unknown>;
}

export interface ProviderPaymentSummary {
  id: string;
  status: string;
  amountPaise: number;
  method: string | null;
  rawPayload: Record<string, unknown>;
}

export interface ProviderRefundResult {
  refundId: string;
  status: string;
  amountPaise: number;
  rawPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: string;
  readonly checkoutScriptUrl: string;
  isConfigured(): boolean;
  getPublicKey(): string;
  createOrder(order: CreateProviderOrderInput): Promise<CreateProviderOrderResult>;
  verifyPayment(payload: VerifyProviderPaymentInput): Promise<VerifyProviderPaymentResult>;
  verifyWebhook(
    rawBody: Buffer | string,
    headers: Record<string, string | string[] | undefined>
  ): Promise<VerifiedWebhookEvent>;
  refund(paymentId: string, amountPaise?: number): Promise<ProviderRefundResult>;
  fetchOrderPayments(providerOrderId: string): Promise<ProviderPaymentSummary[]>;
}
