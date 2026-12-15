import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { initMarketingScripts } from '@/lib/analytics';
import type { Category, StoreSettings } from '@/types';

const DEFAULT_SETTINGS: StoreSettings = {
  business_name: '[Your Store Name]',
  tagline: 'Digital Learning Bundles, Printables & Creative Resources',
  logo_url: null,
  favicon_url: null,
  primary_color: '#1E293B',
  secondary_color: '#4F46E5',
  accent_color: '#F59E0B',
  background_color: '#FAF9F6',
  business_email: null,
  contact_email: 'support@example.com',
  support_phone: null,
  business_address: null,
  website_url: null,
  support_hours: 'Monday to Saturday, 10:00 AM – 6:00 PM IST',
  support_response_time: 'Within 24 business hours',
  social_links: {},
  razorpay_key_id: (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined) || null,
  download_expiry_minutes: 15,
  default_download_limit: 5,
  privacy_policy: null,
  terms_and_conditions: null,
  refund_policy: null,
  delivery_policy: null,
  about_content: null,
  seo_default_title: 'Digital Products & Educational Resources Marketplace',
  seo_default_description:
    'Explore curated educational bundles, printable worksheets, e-books, digital planners, and learning resources with instant digital delivery.',
  ga4_measurement_id: null,
  gtm_container_id: null,
  meta_pixel_id: null,
};

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  loading: boolean;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  settings: DEFAULT_SETTINGS,
  categories: [],
  loading: true,
  refreshStore: async () => {},
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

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
      const merged = { ...DEFAULT_SETTINGS, ...(settingsRes.settings || {}) };
      setSettings(merged);
      setCategories(categoriesRes.categories || []);
      applyThemeTokens(merged);
      initMarketingScripts(merged);
    } catch {
      applyThemeTokens(DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStore();
  }, []);

  return (
    <StoreContext.Provider value={{ settings, categories, loading, refreshStore: loadStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
