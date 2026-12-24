import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import { CashfreePaymentProvider } from './providers/cashfree.js';
import { RazorpayPaymentProvider } from './providers/razorpay.js';
import type { PaymentProvider } from './types.js';

const PROVIDERS: Record<string, PaymentProvider> = {
  razorpay: new RazorpayPaymentProvider(),
  cashfree: new CashfreePaymentProvider(),
};

export function getActiveProviderName(): string {
  return (env.PAYMENT_PROVIDER || 'razorpay').trim().toLowerCase();
}

export function getPaymentProvider(providerName?: string | null): PaymentProvider {
  const key = (providerName || getActiveProviderName()).trim().toLowerCase();
  const provider = PROVIDERS[key];
  if (!provider) {
    throw new HttpError(400, `Unsupported payment provider: ${key}`);
  }
  return provider;
}

export function getRegisteredProviders(): string[] {
  return Object.keys(PROVIDERS);
}

export * from './types.js';
