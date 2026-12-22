import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import { isPlaceholderText } from '@/lib/utils';

interface ReadinessResponse {
  pages: Array<{
    key: string;
    label: string;
    route: string;
    publicAccessible: boolean;
  }>;
  checks: Array<{
    key: string;
    label: string;
    passed: boolean;
    hint: string;
  }>;
}

export function RazorpayReadinessCard() {
  const { session } = useAuth();
  const { settings } = useStore();
  const [data, setData] = useState<ReadinessResponse | null>(null);

  useEffect(() => {
    if (!session?.access_token) {
      setData({
        pages: [
          { key: 'about_us', label: 'About Us', route: '/about-us', publicAccessible: true },
          { key: 'contact_us', label: 'Contact Us', route: '/contact-us', publicAccessible: true },
          { key: 'pricing', label: 'Pricing Details', route: '/pricing', publicAccessible: true },
          { key: 'faq', label: 'Frequently Asked Questions', route: '/faq', publicAccessible: true },
          { key: 'licence', label: 'Licence & Usage', route: '/licence', publicAccessible: true },
          {
            key: 'terms',
            label: 'Terms & Conditions',
            route: '/terms-and-conditions',
            publicAccessible: true,
          },
          { key: 'privacy', label: 'Privacy Policy', route: '/privacy-policy', publicAccessible: true },
          {
            key: 'refund',
            label: 'Refund & Cancellation Policy',
            route: '/refund-policy',
            publicAccessible: true,
          },
          {
            key: 'delivery',
            label: 'Digital Product Delivery Policy',
            route: '/delivery-policy',
            publicAccessible: true,
          },
          { key: 'disclaimer', label: 'Disclaimer', route: '/disclaimer', publicAccessible: true },
        ],
        checks: [
          {
            key: 'business_name',
            label: 'Business / Store Name configured',
            passed: !isPlaceholderText(settings.business_name),
            hint: 'Set your real business name in Settings.',
          },
          {
            key: 'contact_email',
            label: 'Customer Support Email configured',
            passed: !isPlaceholderText(settings.contact_email),
            hint: 'Set your real support email.',
          },
          {
            key: 'support_phone',
            label: 'Contact Phone Number configured',
            passed: Boolean(settings.support_phone?.trim()),
            hint: 'Set your support phone number.',
          },
          {
            key: 'business_address',
            label: 'Business / Operating Address configured',
            passed: Boolean(settings.business_address?.trim()),
            hint: 'Set your operating business address.',
          },
          {
            key: 'website_url',
            label: 'Website URL configured',
            passed: Boolean(settings.website_url?.trim()),
            hint: 'Set your live domain URL.',
          },
          {
            key: 'published_pricing',
            label: 'At least one published product with live INR pricing',
            passed: false,
            hint: 'Configure real INR pricing & files in Products and publish.',
          },
          {
            key: 'razorpay_key',
            label: 'Payment Gateway Public Key ID configured',
            passed: Boolean(settings.razorpay_key_id?.trim()),
            hint: 'Add your active payment gateway public key in Settings or backend environment variables.',
          },
        ],
      });
      return;
    }
    apiRequest<ReadinessResponse>('/admin/razorpay-readiness', {
      token: session.access_token,
    })
      .then(setData)
      .catch(() => {});
  }, [session?.access_token, settings]);

  if (!data) return null;

  const passedChecks = data.checks.filter((c) => c.passed).length;
  const totalChecks = data.checks.length;
  const allReady = passedChecks === totalChecks;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Website Verification &amp; Payment Readiness
            </h2>
            <p className="text-xs text-slate-500">
              Checks that all public compliance and legal pages are accessible and store details are complete.
            </p>
          </div>
        </div>
        <Badge variant={allReady ? 'success' : 'warning'}>
          {passedChecks}/{totalChecks} Business Checks Ready
        </Badge>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        {/* Required Public Pages */}
        <div className="min-w-0">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Required Public Compliance Pages (No Login Required)
          </h3>
          <ul className="space-y-2">
            {data.pages.map((page) => (
              <li
                key={page.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="break-words font-semibold text-slate-900">{page.label}</span>
                </div>
                <Link
                  to={page.route}
                  target="_blank"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  {page.route}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Business Details Checklist */}
        <div className="min-w-0">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Business &amp; Pricing Readiness
          </h3>
          <ul className="space-y-2">
            {data.checks.map((check) => (
              <li
                key={check.key}
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  check.passed
                    ? 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
                    : 'border-amber-200 bg-amber-50/60 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {check.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <span className="min-w-0 break-words">{check.label}</span>
                </div>
                {!check.passed && <p className="mt-1 pl-6 text-[11px] text-amber-800">{check.hint}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
