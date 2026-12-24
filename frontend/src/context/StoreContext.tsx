import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { initMarketingScripts } from '@/lib/analytics';
import type { Category, StoreSettings } from '@/types';

export const DEFAULT_SETTINGS: StoreSettings = {
  business_name: 'MegaSmartBundle',
  owner_name: 'Guruprasad',
  tagline: 'Smart Digital Resources for Learning & Creating',
  logo_url: '/logo-megasmartbundle.jpg',
  favicon_url: '/logo-megasmartbundle.jpg',
  primary_color: '#0F172A',
  secondary_color: '#D97706',
  accent_color: '#F59E0B',
  background_color: '#FAF9F6',
  business_email: 'megasmartbundle@gmail.com',
  contact_email: 'megasmartbundle@gmail.com',
  support_phone: '+91 97313 59085',
  business_address: 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India',
  website_url: 'https://megasmartbundle.com',
  support_hours: '9:00 AM – 10:00 PM IST',
  support_response_time: 'Within 24 hours',
  grievance_officer_name: 'Guruprasad',
  grievance_officer_email: 'megasmartbundle@gmail.com',
  grievance_officer_phone: '+91 97313 59085',
  payment_partner_label: 'our secure payment partner',
  payment_provider: 'razorpay',
  payment_mode: 'production',
  checkout_script_url: 'https://checkout.razorpay.com/v1/checkout.js',
  show_categories: false,
  show_compare_price: true,
  policies_last_updated: '22 December 2026',
  policy_statuses: {
    about: 'published',
    contact: 'published',
    pricing: 'published',
    terms: 'published',
    privacy: 'published',
    refund: 'published',
    delivery: 'published',
    licence: 'published',
    disclaimer: 'published',
    faq: 'published',
  },
  social_links: {},
  razorpay_key_id: (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined) || null,
  download_expiry_minutes: 15,
  default_download_limit: 5,
  privacy_policy: null,
  terms_and_conditions: null,
  refund_policy: null,
  delivery_policy: null,
  about_content:
    'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, India. All products sold on this website are original works created by MegaSmartBundle, currently featuring the Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle.',
  seo_default_title: 'MegaSmartBundle — Smart Digital Resources for Learning & Creating',
  seo_default_description:
    'Original digital products created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle with instant digital delivery.',
  ga4_measurement_id: null,
  gtm_container_id: null,
  meta_pixel_id: null,
};

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  loading: boolean;
  backendConnected: boolean;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  settings: DEFAULT_SETTINGS,
  categories: [],
  loading: true,
  backendConnected: false,
  refreshStore: async () => {},
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);

  const applyThemeTokens = (s: StoreSettings) => {
    const root = document.documentElement;
    if (s.primary_color) root.style.setProperty('--brand-primary', s.primary_color);
    if (s.secondary_color) root.style.setProperty('--brand-secondary', s.secondary_color);
    if (s.accent_color) root.style.setProperty('--brand-accent', s.accent_color);
    if (s.background_color) root.style.setProperty('--brand-bg', s.background_color);
    if (s.favicon_url) {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = s.favicon_url;
    }
  };

  const loadStore = async () => {
    try {
      const [settingsRes, categoriesRes] = await Promise.all([
        apiRequest<{ settings: Partial<StoreSettings> }>('/settings'),
        apiRequest<{ categories: Category[] }>('/categories'),
      ]);
      const merged: StoreSettings = {
        ...DEFAULT_SETTINGS,
        ...(settingsRes.settings || {}),
        logo_url: settingsRes.settings?.logo_url || DEFAULT_SETTINGS.logo_url,
      };
      setSettings(merged);
      setCategories(categoriesRes.categories || []);
      setBackendConnected(true);
      applyThemeTokens(merged);
      initMarketingScripts(merged);
    } catch {
      setBackendConnected(false);
      applyThemeTokens(DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStore();
  }, []);

  return (
    <StoreContext.Provider
      value={{ settings, categories, loading, backendConnected, refreshStore: loadStore }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
