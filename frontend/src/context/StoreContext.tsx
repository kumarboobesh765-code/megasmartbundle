import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { initMarketingScripts } from '@/lib/analytics';
import type { Category, StoreSettings } from '@/types';

export const DEFAULT_SETTINGS: StoreSettings = {
  business_name: 'MegaSmartBundle',
  tagline: 'Smart Choices • Bigger Savings',
  logo_url: '/logo-megasmartbundle.jpg',
  favicon_url: '/logo-megasmartbundle.jpg',
  primary_color: '#0F172A',
  secondary_color: '#D97706',
  accent_color: '#F59E0B',
  background_color: '#FAF9F6',
  business_email: 'megasmartbundle@gmail.com',
  contact_email: 'megasmartbundle@gmail.com',
  support_phone: '+91 9731359085',
  business_address: 'H No. 9, Bangalore, Karnataka, India',
  website_url: 'https://megasmartbundle.com/',
  support_hours: '9:00 AM – 10:00 PM',
  support_response_time: 'We aim to respond to your queries as quickly as possible during our working hours.',
  show_categories: false,
  policy_statuses: {
    about: 'published',
    contact: 'published',
    pricing: 'published',
    terms: 'draft',
    privacy: 'draft',
    refund: 'draft',
    delivery: 'draft',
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
    'MegaSmartBundle offers curated downloadable digital bundles designed to make everyday learning and creative content production easier. Currently featuring our 5,00,000+ Kids Educational Bundle and 5,000+ YouTube Thumbnail Bundle, all products are delivered digitally after payment verification.',
  seo_default_title: 'MegaSmartBundle — Smart Choices, Bigger Savings | Digital Bundles',
  seo_default_description:
    'Discover curated digital bundles at MegaSmartBundle, including the 5,00,000+ Kids Educational Bundle and 5,000+ YouTube Thumbnail Bundle.',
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
