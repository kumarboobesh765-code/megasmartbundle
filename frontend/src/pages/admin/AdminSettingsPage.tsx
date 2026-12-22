import { useEffect, useState } from 'react';
import { Mail, Save, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { DEFAULT_SETTINGS, useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import type { StoreSettings } from '@/types';

export function AdminSettingsPage() {
  const { session } = useAuth();
  const { settings: storeSettings, refreshStore } = useStore();
  const token = session?.access_token || '';

  const [form, setForm] = useState<StoreSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testMsg, setTestMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!token) {
      setForm(storeSettings || DEFAULT_SETTINGS);
      return;
    }
    apiRequest<{ settings: StoreSettings }>('/admin/settings', { token })
      .then((res) => {
        const nextSettings = res.settings || DEFAULT_SETTINGS;
        setForm(nextSettings);
        setTestEmail((prev) => prev || nextSettings.contact_email || '');
      })
      .catch(() => setForm(storeSettings || DEFAULT_SETTINGS));
  }, [token, storeSettings]);

  if (!form) {
    return <div className="text-sm text-slate-500">Loading store settings...</div>;
  }

  const handleUploadBrandAsset = async (file: File, field: 'logo_url' | 'favicon_url') => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiRequest<{ url: string }>('/admin/settings/upload-media', {
      method: 'POST',
      token,
      body: fd,
    });
    setForm((prev) => (prev ? { ...prev, [field]: res.url } : null));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          business_name: form.business_name,
          owner_name: form.owner_name || 'Guruprasad',
          tagline: form.tagline,
          logo_url: form.logo_url || null,
          favicon_url: form.favicon_url || null,
          primary_color: form.primary_color,
          secondary_color: form.secondary_color,
          accent_color: form.accent_color,
          background_color: form.background_color,
          business_email: form.business_email || null,
          contact_email: form.contact_email,
          support_phone: form.support_phone || null,
          business_address: form.business_address || null,
          website_url: form.website_url || null,
          support_hours: form.support_hours || null,
          support_response_time: form.support_response_time || null,
          grievance_officer_name: form.grievance_officer_name || null,
          grievance_officer_email: form.grievance_officer_email || null,
          grievance_officer_phone: form.grievance_officer_phone || null,
          show_categories: Boolean(form.show_categories),
          show_compare_price: form.show_compare_price !== false,
          policies_last_updated: form.policies_last_updated || null,
          payment_partner_label: form.payment_partner_label || 'our secure payment partner',
          policy_statuses: form.policy_statuses || DEFAULT_SETTINGS.policy_statuses,
          social_links: form.social_links || {},
          razorpay_key_id: form.razorpay_key_id || null,
          email_from_name: form.email_from_name || form.business_name,
          email_from_address: form.email_from_address || form.contact_email,
          download_expiry_minutes: Number(form.download_expiry_minutes) || 15,
          default_download_limit: Number(form.default_download_limit) || 5,
          max_upload_size_mb: Number(form.max_upload_size_mb) || 2048,
          privacy_policy: form.privacy_policy || null,
          terms_and_conditions: form.terms_and_conditions || null,
          refund_policy: form.refund_policy || null,
          delivery_policy: form.delivery_policy || null,
          about_content: form.about_content || null,
          seo_default_title: form.seo_default_title || null,
          seo_default_description: form.seo_default_description || null,
          ga4_measurement_id: form.ga4_measurement_id || null,
          gtm_container_id: form.gtm_container_id || null,
          meta_pixel_id: form.meta_pixel_id || null,
        }),
      });
      await refreshStore();
      setMsg('Store settings saved and applied.');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestOrderEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestMsg(null);
    setSendingTest(true);
    try {
      const res = await apiRequest<{ toEmail: string }>('/admin/test-order-email', {
        method: 'POST',
        token,
        body: JSON.stringify({ toEmail: testEmail.trim() }),
      });
      setTestMsg({
        type: 'success',
        text: `Sample order confirmation email sent to ${res.toEmail}. Check your inbox (and spam folder).`,
      });
    } catch (e2) {
      setTestMsg({
        type: 'error',
        text: e2 instanceof Error ? e2.message : 'Failed to send test order email',
      });
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold text-slate-950">Store Settings</h1>
          <p className="text-sm text-slate-500">
            Configure branding, colors, delivery rules, policies, and analytics IDs.
          </p>
        </div>
        <Button type="submit" disabled={saving} className="shrink-0">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {msg && <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-950">Brand Identity &amp; Colors</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Business Name</label>
            <Input
              required
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Owned &amp; Operated By
            </label>
            <Input
              value={form.owner_name || ''}
              placeholder="Guruprasad"
              onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tagline</label>
            <Input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Logo</label>
            <div className="flex gap-2">
              <Input
                placeholder="Logo URL"
                value={form.logo_url || ''}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                className="min-w-0 flex-1"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadBrandAsset(f, 'logo_url');
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Favicon</label>
            <div className="flex gap-2">
              <Input
                placeholder="Favicon URL"
                value={form.favicon_url || ''}
                onChange={(e) => setForm({ ...form, favicon_url: e.target.value })}
                className="min-w-0 flex-1"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadBrandAsset(f, 'favicon_url');
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'primary_color' as const, label: 'Primary Color' },
            { key: 'secondary_color' as const, label: 'Accent CTA Color' },
            { key: 'accent_color' as const, label: 'Highlight Color' },
            { key: 'background_color' as const, label: 'Background Color' },
          ].map((c) => (
            <div key={c.key} className="min-w-0">
              <label className="mb-1 block text-xs font-semibold text-slate-700">{c.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form[c.key]}
                  onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                  className="h-10 w-12 shrink-0 rounded-lg border border-slate-200"
                />
                <Input
                  value={form[c.key]}
                  onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                  className="min-w-0"
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-950">Contact, Business Info &amp; Delivery</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Customer Support Email *
            </label>
            <Input
              required
              type="email"
              placeholder="support@yourdomain.com"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Business Email (Optional)
            </label>
            <Input
              type="email"
              placeholder="hello@yourdomain.com"
              value={form.business_email || ''}
              onChange={(e) => setForm({ ...form, business_email: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Support Phone</label>
            <Input
              placeholder="+91 98XXXXXXXX"
              value={form.support_phone || ''}
              onChange={(e) => setForm({ ...form, support_phone: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Website URL</label>
            <Input
              placeholder="https://yourdomain.com"
              value={form.website_url || ''}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Support Hours</label>
            <Input
              placeholder="Mon–Sat, 10 AM – 6 PM IST"
              value={form.support_hours || ''}
              onChange={(e) => setForm({ ...form, support_hours: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Response Time</label>
            <Input
              placeholder="Within 24 business hours"
              value={form.support_response_time || ''}
              onChange={(e) => setForm({ ...form, support_response_time: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Grievance Officer Name</label>
            <Input
              value={form.grievance_officer_name || ''}
              placeholder="Guruprasad"
              onChange={(e) => setForm({ ...form, grievance_officer_name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Grievance Officer Email</label>
            <Input
              type="email"
              value={form.grievance_officer_email || ''}
              onChange={(e) => setForm({ ...form, grievance_officer_email: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Grievance Officer Phone</label>
            <Input
              value={form.grievance_officer_phone || ''}
              onChange={(e) => setForm({ ...form, grievance_officer_phone: e.target.value })}
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Policies Last Updated Date
            </label>
            <Input
              value={form.policies_last_updated || ''}
              placeholder="22 December 2026"
              onChange={(e) => setForm({ ...form, policies_last_updated: e.target.value })}
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Business Address (Shown on Contact Us &amp; Policy Pages when provided)
            </label>
            <Textarea
              rows={2}
              placeholder="[Optional: Enter your operating business address]"
              value={form.business_address || ''}
              onChange={(e) => setForm({ ...form, business_address: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Payment Gateway Public Key ID
            </label>
            <Input
              placeholder="Public key / merchant key"
              value={form.razorpay_key_id || ''}
              onChange={(e) => setForm({ ...form, razorpay_key_id: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Payment Partner Display Label
            </label>
            <Input
              placeholder="our secure payment partner"
              value={form.payment_partner_label || ''}
              onChange={(e) => setForm({ ...form, payment_partner_label: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Sender Name</label>
            <Input
              value={form.email_from_name || ''}
              onChange={(e) => setForm({ ...form, email_from_name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Sender Email</label>
            <Input
              type="email"
              value={form.email_from_address || ''}
              onChange={(e) => setForm({ ...form, email_from_address: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Signed Link Expiry (Minutes)
            </label>
            <Input
              type="number"
              min={1}
              value={form.download_expiry_minutes}
              onChange={(e) => setForm({ ...form, download_expiry_minutes: Number(e.target.value) })}
            />
          </div>
        </div>
        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
          {['instagram', 'facebook', 'youtube'].map((network) => (
            <div key={network}>
              <label className="mb-1 block text-xs font-semibold capitalize text-slate-700">
                {network} URL
              </label>
              <Input
                placeholder={`https://${network}.com/...`}
                value={form.social_links?.[network] || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    social_links: {
                      ...(form.social_links || {}),
                      [network]: e.target.value,
                    },
                  })
                }
              />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-950">Navigation &amp; Storefront Visibility</h2>
        <label className="flex items-start gap-3 cursor-pointer text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form.show_categories)}
            onChange={(e) => setForm({ ...form, show_categories: e.target.checked })}
            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
          />
          <span className="min-w-0 break-words">
            <strong className="block text-slate-900">
              Show Categories in Header Navigation, Homepage &amp; Shop Filters
            </strong>
            <span className="text-xs text-slate-500">
              Keep this disabled while MegaSmartBundle focuses on 2 flagship bundles. Enable it later when expanding into more categories.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 cursor-pointer text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.show_compare_price !== false}
            onChange={(e) => setForm({ ...form, show_compare_price: e.target.checked })}
            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
          />
          <span className="min-w-0 break-words">
            <strong className="block text-slate-900">
              Show MRP Strike-Through Comparison Price &amp; Discount Badge
            </strong>
            <span className="text-xs text-slate-500">
              Displays MRP before the struck price alongside discount percentage on product cards, product pages, and pricing details.
            </span>
          </span>
        </label>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-950">SEO &amp; Marketing Integrations</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            placeholder="GA4 Measurement ID (G-...)"
            value={form.ga4_measurement_id || ''}
            onChange={(e) => setForm({ ...form, ga4_measurement_id: e.target.value })}
          />
          <Input
            placeholder="GTM Container ID (GTM-...)"
            value={form.gtm_container_id || ''}
            onChange={(e) => setForm({ ...form, gtm_container_id: e.target.value })}
          />
          <Input
            placeholder="Meta Pixel ID"
            value={form.meta_pixel_id || ''}
            onChange={(e) => setForm({ ...form, meta_pixel_id: e.target.value })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            placeholder="Default SEO Title"
            value={form.seo_default_title || ''}
            onChange={(e) => setForm({ ...form, seo_default_title: e.target.value })}
          />
          <Input
            placeholder="Default SEO Description"
            value={form.seo_default_description || ''}
            onChange={(e) => setForm({ ...form, seo_default_description: e.target.value })}
          />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-950">Store Policies &amp; About</h2>
        <Textarea
          placeholder="About Us content"
          value={form.about_content || ''}
          onChange={(e) => setForm({ ...form, about_content: e.target.value })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Textarea
            placeholder="Privacy Policy"
            value={form.privacy_policy || ''}
            onChange={(e) => setForm({ ...form, privacy_policy: e.target.value })}
          />
          <Textarea
            placeholder="Terms & Conditions"
            value={form.terms_and_conditions || ''}
            onChange={(e) => setForm({ ...form, terms_and_conditions: e.target.value })}
          />
          <Textarea
            placeholder="Refund Policy"
            value={form.refund_policy || ''}
            onChange={(e) => setForm({ ...form, refund_policy: e.target.value })}
          />
          <Textarea
            placeholder="Digital Product Delivery Policy"
            value={form.delivery_policy || ''}
            onChange={(e) => setForm({ ...form, delivery_policy: e.target.value })}
          />
        </div>
      </Card>
    </form>

      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-950">Test Order Confirmation Email</h2>
          <p className="text-xs text-slate-500">
            Preview the exact purchase confirmation email template in your inbox without creating an order or payment.
          </p>
        </div>

        <form onSubmit={handleSendTestOrderEmail} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            required
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter recipient email address"
            className="min-w-0 flex-1 max-w-md"
          />
          <Button type="submit" variant="outline" disabled={sendingTest} className="shrink-0">
            <Mail className="h-4 w-4" />
            {sendingTest ? 'Sending...' : 'Send Test Order Email'}
          </Button>
        </form>

        {testMsg && (
          <div
            className={`break-words rounded-xl px-4 py-3 text-xs font-medium ${
              testMsg.type === 'success'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {testMsg.text}
          </div>
        )}
      </Card>
    </div>
  );
}
