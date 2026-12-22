import { Link } from 'react-router-dom';
import { Ban, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

export function LicencePage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const supportEmail = getDisplaySupportEmail(settings.contact_email) || 'megasmartbundle@gmail.com';
  const lastUpdated = settings.policies_last_updated || '22 December 2026';

  return (
    <CompliancePageShell
      title="Licence & Usage Rights"
      seoTitle="Licence & Usage Rights"
      badge="Product Licence"
      subtitle="Clear personal, classroom, and creator usage terms for all digital bundles sold on MegaSmartBundle."
      description={`Understand personal, classroom, and YouTube creator usage rights and redistribution restrictions for ${businessName} digital products.`}
      canonicalPath="/licence"
    >
      <Card className="p-6 sm:p-10 space-y-8 text-sm leading-relaxed text-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 text-xs text-slate-500">
          <span>
            Store: <strong className="text-slate-900">{businessName}</strong>
          </span>
          <span>
            Last Updated: <strong className="text-slate-900">{lastUpdated}</strong>
          </span>
        </div>

        <p>
          All products sold on <strong>MegaSmartBundle.com</strong> are original works created by{' '}
          <strong>{businessName}</strong> and are protected by copyright. When you buy a product, you
          receive a personal, non-exclusive, non-transferable licence to use it as described below.
          You do not buy the copyright.
        </p>

        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            Kids Educational Mega Bundle — You MAY:
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Print and use the pages for your own children and family.</li>
            <li>
              Print and use the pages with students in your own classroom, tuition or homeschool
              group.
            </li>
            <li>Print as many copies as you need for these purposes.</li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            5,000+ YouTube Thumbnail Template Bundle — You MAY:
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Edit and use the templates to make thumbnails for your own channels.</li>
            <li>Make finished thumbnails for your clients&apos; videos (the finished image only).</li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-red-200 bg-red-50/40 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
            <Ban className="h-5 w-5 shrink-0 text-red-600" />
            For All Products — You MAY NOT:
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Resell, share, give away, or redistribute the original files or the Google Drive link.
            </li>
            <li>
              Upload the files to any website, marketplace, file-sharing service or messaging group.
            </li>
            <li>
              Sell the files (edited or unedited) as templates, printables, bundles or your own
              digital products.
            </li>
            <li>Claim the products as your own creation.</li>
          </ul>
          <p className="pt-2 text-xs font-medium text-red-900">
            Breaking these terms ends your licence and may lead to removal of access without a refund.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-100 pt-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
            <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
            Copyright Concerns
          </h2>
          <p>
            If you believe any content on this website infringes your rights, please email{' '}
            <a href={`mailto:${supportEmail}`} className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
              <Mail className="h-3.5 w-3.5" />
              {supportEmail}
            </a>{' '}
            with details and we will review and act promptly.
          </p>
        </section>

        <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <Link to="/terms-and-conditions" className="font-semibold text-amber-700 hover:underline">
            Terms &amp; Conditions →
          </Link>
          <Link to="/refund-policy" className="font-semibold text-amber-700 hover:underline">
            Refund Policy →
          </Link>
          <Link to="/delivery-policy" className="font-semibold text-amber-700 hover:underline">
            Delivery Policy →
          </Link>
        </div>
      </Card>
    </CompliancePageShell>
  );
}
