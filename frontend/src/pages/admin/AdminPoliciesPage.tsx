import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Save } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { DEFAULT_SETTINGS, useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import type { StoreSettings } from '@/types';

const POLICY_ITEMS = [
  { key: 'about', label: 'About Us', route: '/about-us', field: 'about_content' as const },
  {
    key: 'terms',
    label: 'Terms & Conditions',
    route: '/terms-and-conditions',
    field: 'terms_and_conditions' as const,
  },
  {
    key: 'privacy',
    label: 'Privacy Policy',
    route: '/privacy-policy',
    field: 'privacy_policy' as const,
  },
  {
    key: 'refund',
    label: 'Refund & Cancellation Policy',
    route: '/refund-policy',
    field: 'refund_policy' as const,
  },
  {
    key: 'delivery',
    label: 'Digital Product Delivery Policy',
    route: '/delivery-policy',
    field: 'delivery_policy' as const,
  },
];

export function AdminPoliciesPage() {
  const { session } = useAuth();
  const { settings, refreshStore } = useStore();
  const token = session?.access_token || '';

  const [form, setForm] = useState<StoreSettings>(settings || DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setForm(settings);
      return;
    }
    apiRequest<{ settings: StoreSettings }>('/admin/settings', { token })
      .then((res) => {
        if (res.settings) setForm({ ...DEFAULT_SETTINGS, ...res.settings });
      })
      .catch(() => setForm(settings));
  }, [token, settings]);

  const getStatusLabel = (key: string): 'draft' | 'published' => {
    const raw = form.policy_statuses?.[key];
    if (raw === 'published') return 'published';
    if (typeof raw === 'object' && raw !== null && raw.published) return 'published';
    return 'draft';
  };

  const toggleStatus = (key: string) => {
    const current = getStatusLabel(key);
    setForm({
      ...form,
      policy_statuses: {
        ...(form.policy_statuses || {}),
        [key]: current === 'published' ? 'draft' : 'published',
      },
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    if (!token) {
      setErr('Connect backend & Supabase Admin session to persist policy changes.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/admin/settings', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          ...form,
          email_from_name: form.email_from_name || form.business_name,
          email_from_address: form.email_from_address || form.contact_email,
          download_expiry_minutes: Number(form.download_expiry_minutes) || 15,
          default_download_limit: Number(form.default_download_limit) || 5,
          max_upload_size_mb: Number(form.max_upload_size_mb) || 2048,
        }),
      });
      await refreshStore();
      setMsg('Policy content and publish statuses saved.');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to save policies');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950">
            Policy Pages &amp; Draft Approvals
          </h1>
          <p className="text-sm text-slate-500">
            Edit legal text, review business details, and publish or keep policy drafts pending owner approval.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save All Policies'}
        </Button>
      </div>

      {msg && <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      <div className="space-y-4">
        {POLICY_ITEMS.map((item) => {
          const status = getStatusLabel(item.key);
          return (
            <Card key={item.key} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <h2 className="break-words text-base font-bold text-slate-950">{item.label}</h2>
                  <Badge variant={status === 'published' ? 'success' : 'warning'}>
                    {status === 'published' ? 'Published' : 'Draft (Pending Approval)'}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleStatus(item.key)}
                  >
                    {status === 'published' ? 'Unpublish to Draft' : 'Mark Published'}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" asChild>
                    <Link to={item.route} target="_blank">
                      Preview
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>

              <Textarea
                rows={4}
                placeholder={`Enter custom ${item.label} addendum or summary...`}
                value={form[item.field] || ''}
                onChange={(e) => setForm({ ...form, [item.field]: e.target.value })}
              />
            </Card>
          );
        })}
      </div>
    </form>
  );
}
