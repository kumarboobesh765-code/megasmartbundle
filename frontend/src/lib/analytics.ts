import type { Product, StoreSettings } from '@/types';
import { getEffectivePrice } from './utils';

let analyticsInitialized = false;
let marketingExtrasInitialized = false;
let pixelInitializedId: string | null = null;
let lastTrackedPagePath: string | null = null;
const trackedPurchaseIds = new Set<string>();

function injectMetaPixel(pixelId: string): void {
  if (!pixelId || pixelInitializedId) return;
  pixelInitializedId = pixelId;

  (function (
    f: Window,
    b: Document,
    e: string,
    v: string,
    n?: FacebookPixelFn,
    t?: HTMLScriptElement,
    s?: Element
  ) {
    if (f.fbq) return;
    n = f.fbq = function (...args: unknown[]) {
      if (n?.callMethod) {
        n.callMethod(...args);
      } else {
        n?.queue?.push(args);
      }
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e) as HTMLScriptElement;
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s?.parentNode?.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  window.fbq?.('init', pixelId);
}

function injectClarity(clarityId: string): void {
  if (!clarityId || typeof window.clarity === 'function') return;

  (function (c: Window, l: Document, a: 'clarity', r: 'script', i: string) {
    const fn: ClarityFn = function (...args: unknown[]) {
      (fn.q = fn.q || []).push(args);
    };
    c[a] = c[a] || fn;
    const t = l.createElement(r);
    t.async = true;
    t.src = `https://www.clarity.ms/tag/${encodeURIComponent(i)}`;
    const y = l.getElementsByTagName(r)[0];
    y?.parentNode?.insertBefore(t, y);
  })(window, document, 'clarity', 'script', clarityId);
}

/**
 * Loads Microsoft Clarity and Meta Pixel once on app start in production only.
 */
export function initAnalytics(): void {
  if (analyticsInitialized || !import.meta.env.PROD) return;
  analyticsInitialized = true;

  const clarityId = (import.meta.env.VITE_CLARITY_ID || '').trim();
  const pixelId = (import.meta.env.VITE_META_PIXEL_ID || '').trim();

  if (clarityId) {
    injectClarity(clarityId);
  }
  if (pixelId) {
    injectMetaPixel(pixelId);
  }
}

export function initMarketingScripts(settings: StoreSettings | null): void {
  initAnalytics();
  if (marketingExtrasInitialized || !settings || !import.meta.env.PROD) return;
  marketingExtrasInitialized = true;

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

  // Fallback if Pixel ID wasn't provided via VITE_META_PIXEL_ID
  if (settings.meta_pixel_id && !pixelInitializedId) {
    injectMetaPixel(settings.meta_pixel_id.trim());
  }
}

/**
 * Fires a deduplicated PageView on initial load and every SPA route change.
 */
export function trackPageView(path: string): void {
  if (!import.meta.env.PROD) return;
  if (lastTrackedPagePath === path) return;
  lastTrackedPagePath = path;

  try {
    window.fbq?.('track', 'PageView');
    window.gtag?.('event', 'page_view', { page_path: path });
  } catch {
    // non-blocking
  }
}

/**
 * Safely sends e-commerce / lead events to Meta Pixel (with optional eventID deduplication)
 * and Microsoft Clarity custom event tags. Never sends personal customer PII.
 */
export function trackEvent(
  name: string,
  params?: Record<string, unknown>,
  eventId?: string
): void {
  if (!import.meta.env.PROD) return;
  try {
    if (typeof window.fbq === 'function') {
      if (eventId) {
        window.fbq('track', name, params ?? {}, { eventID: eventId });
      } else if (params) {
        window.fbq('track', name, params);
      } else {
        window.fbq('track', name);
      }
    }
    window.clarity?.('event', name);
  } catch {
    // non-blocking
  }
}

export function trackProductView(product: Product): void {
  const value = getEffectivePrice(product.price, product.sale_price) / 100;
  window.gtag?.('event', 'view_item', {
    currency: 'INR',
    value,
    items: [{ item_id: product.id, item_name: product.name, price: value }],
  });
  trackEvent('ViewContent', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value,
    currency: 'INR',
  });
}

export function trackAddToCart(product: Product, quantity = 1): void {
  const value = (getEffectivePrice(product.price, product.sale_price) * quantity) / 100;
  window.gtag?.('event', 'add_to_cart', {
    currency: 'INR',
    value,
    items: [{ item_id: product.id, item_name: product.name, quantity }],
  });
  trackEvent('AddToCart', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value,
    currency: 'INR',
    num_items: quantity,
  });
}

export function trackBeginCheckout(
  totalPaise: number,
  itemIds: string[],
  numItems = itemIds.length
): void {
  const value = totalPaise / 100;
  window.gtag?.('event', 'begin_checkout', {
    currency: 'INR',
    value,
    items: itemIds.map((id) => ({ item_id: id })),
  });
  trackEvent('InitiateCheckout', {
    content_ids: itemIds,
    value,
    currency: 'INR',
    num_items: numItems,
  });
}

export function trackAddPaymentInfo(
  totalPaise: number,
  itemIds: string[],
  numItems = itemIds.length
): void {
  const value = totalPaise / 100;
  window.gtag?.('event', 'add_payment_info', {
    currency: 'INR',
    value,
    items: itemIds.map((id) => ({ item_id: id })),
  });
  trackEvent('AddPaymentInfo', {
    content_ids: itemIds,
    value,
    currency: 'INR',
    num_items: numItems,
  });
}

export function trackLead(): void {
  window.gtag?.('event', 'generate_lead');
  trackEvent('Lead', { content_name: 'Customer Support Enquiry' });
}

/**
 * Fires Purchase conversion strictly once per verified order ID using localStorage + in-memory
 * deduplication and Meta eventID = orderId. Never sends customer PII or payment credentials.
 */
export function trackVerifiedPurchaseOnce(params: {
  orderId: string;
  orderNumber: string;
  totalPaise: number;
  itemIds: string[];
  contentNames: string[];
  numItems: number;
}): void {
  const storageKey = `purchase_tracked_${params.orderId}`;
  if (trackedPurchaseIds.has(params.orderId)) return;

  try {
    if (localStorage.getItem(storageKey)) {
      trackedPurchaseIds.add(params.orderId);
      return;
    }
    localStorage.setItem(storageKey, '1');
  } catch {
    // ignore storage errors
  }

  trackedPurchaseIds.add(params.orderId);

  const value = params.totalPaise / 100;
  window.gtag?.('event', 'purchase', {
    transaction_id: params.orderNumber,
    currency: 'INR',
    value,
    items: params.itemIds.map((id) => ({ item_id: id })),
  });
  trackEvent(
    'Purchase',
    {
      content_ids: params.itemIds,
      content_name: params.contentNames.join(', '),
      value,
      currency: 'INR',
      num_items: params.numItems,
    },
    params.orderId
  );
}
