import { SeoHead } from '@/components/shared/SeoHead';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';

type PolicyType = 'privacy' | 'terms' | 'refund' | 'delivery';

const POLICY_META: Record<PolicyType, { title: string; path: string; fallback: string }> = {
  privacy: {
    title: 'Privacy Policy',
    path: '/privacy-policy',
    fallback:
      'We collect only the customer name, email address, and mobile number required to process digital orders, verify payments via Razorpay, and send secure download access links.',
  },
  terms: {
    title: 'Terms & Conditions',
    path: '/terms-and-conditions',
    fallback:
      'All products sold on this platform are downloadable digital resources. Purchasing grants a personal or single-classroom license unless otherwise noted. Redistribution or resale is strictly prohibited.',
  },
  refund: {
    title: 'Refund Policy',
    path: '/refund-policy',
    fallback:
      'Because digital products are delivered instantaneously upon verified payment, all sales are final. If you encounter a corrupted file or duplicate payment, contact support with your Order ID for prompt resolution.',
  },
  delivery: {
    title: 'Digital Product Delivery Policy',
    path: '/delivery-policy',
    fallback:
      'All products are 100% digital downloads. No physical product is shipped. Upon payment verification, download access is provided immediately on the confirmation page and via a secure link emailed to you.',
  },
};

export function PolicyPage({ type }: { type: PolicyType }) {
  const { settings } = useStore();
  const meta = POLICY_META[type];

  const content =
    type === 'privacy'
      ? settings.privacy_policy
      : type === 'terms'
        ? settings.terms_and_conditions
        : type === 'refund'
          ? settings.refund_policy
          : settings.delivery_policy;

  return (
    <>
      <SeoHead title={meta.title} canonicalPath={meta.path} />
      <div className="container-page max-w-3xl py-14">
        <h1 className="font-display text-3xl font-extrabold text-slate-950">{meta.title}</h1>
        <p className="mt-2 text-xs text-slate-500">Store: {settings.business_name}</p>
        <Card className="mt-6 p-6 sm:p-8">
          <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {content || meta.fallback}
          </div>
        </Card>
      </div>
    </>
  );
}
