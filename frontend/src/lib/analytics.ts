import type { Product, StoreSettings } from '@/types';
import { getEffectivePrice } from './utils';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

let initialized = false;

export function initMarketingScripts(settings: StoreSettings | null): void {
  if (initialized || !settings) return;
  initialized = true;

  if (settings.ga4_measurement_id) {
    const id = settings.ga4_measurement_id;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args as unknown as Record<string, unknown>);
    };
    window.gtag('js', new Date());
    window.gtag('config', id);
  }

  if (settings.gtm_container_id) {
    const gtmId = settings.gtm_container_id;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(script);
  }

  if (settings.meta_pixel_id) {
    const pixelId = settings.meta_pixel_id;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    if (typeof window.fbq === 'function') {
      window.fbq('init', pixelId);
      window.fbq('track', 'PageView');
    }
  }
}

export function trackProductView(product: Product): void {
  const value = getEffectivePrice(product.price, product.sale_price) / 100;
  window.gtag?.('event', 'view_item', {
    currency: 'INR',
    value,
    items: [{ item_id: product.id, item_name: product.name, price: value }],
  });
  window.fbq?.('track', 'ViewContent', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    currency: 'INR',
    value,
  });
}

export function trackAddToCart(product: Product, quantity = 1): void {
  const value = (getEffectivePrice(product.price, product.sale_price) * quantity) / 100;
  window.gtag?.('event', 'add_to_cart', {
    currency: 'INR',
    value,
    items: [{ item_id: product.id, item_name: product.name, quantity }],
  });
  window.fbq?.('track', 'AddToCart', {
    content_ids: [product.id],
    content_name: product.name,
    currency: 'INR',
    value,
  });
}

export function trackBeginCheckout(totalPaise: number, itemIds: string[]): void {
  const value = totalPaise / 100;
  window.gtag?.('event', 'begin_checkout', {
    currency: 'INR',
    value,
    items: itemIds.map((id) => ({ item_id: id })),
  });
  window.fbq?.('track', 'InitiateCheckout', {
    content_ids: itemIds,
    currency: 'INR',
    value,
  });
}

/**
 * Fires purchase conversion once per orderNumber using sessionStorage deduplication
 * so refreshing /payment/success never fires duplicate conversion events.
 * Never sends personal customer PII or payment credentials.
 */
export function trackVerifiedPurchaseOnce(params: {
  orderNumber: string;
  totalPaise: number;
  itemIds: string[];
}): void {
  const key = `purchase_tracked_${params.orderNumber}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');

  const value = params.totalPaise / 100;
  window.gtag?.('event', 'purchase', {
    transaction_id: params.orderNumber,
    currency: 'INR',
    value,
    items: params.itemIds.map((id) => ({ item_id: id })),
  });
  window.fbq?.('track', 'Purchase', {
    content_ids: params.itemIds,
    currency: 'INR',
    value,
  });
}
