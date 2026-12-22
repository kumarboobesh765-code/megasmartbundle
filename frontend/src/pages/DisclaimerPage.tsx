import { Link } from 'react-router-dom';
import { AlertCircle, Mail } from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

export function DisclaimerPage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const ownerName = settings.owner_name?.trim() || 'Guruprasad';
  const supportEmail = getDisplaySupportEmail(settings.contact_email) || 'megasmartbundle@gmail.com';
  const supportPhone = settings.support_phone?.trim() || '+91 97313 59085';
  const lastUpdated = settings.policies_last_updated || '22 December 2026';

  return (
    <CompliancePageShell
      title="Disclaimer"
      seoTitle="Disclaimer"
      badge="Legal Disclaimer"
      subtitle="Important clarifications regarding digital product usage, results, and third-party trademarks."
      description={`Read the legal disclaimer for ${businessName} covering educational printables, creator templates, results, and third-party trademarks.`}
      canonicalPath="/disclaimer"
    >
      <Card className="p-6 sm:p-10 space-y-6 text-sm leading-relaxed text-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 text-xs text-slate-500">
          <span>
            Owned &amp; Operated by <strong className="text-slate-900">{ownerName}</strong> ({businessName})
          </span>
          <span>
            Last Updated: <strong className="text-slate-900">{lastUpdated}</strong>
          </span>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-950">1. Nature of Digital Products</h2>
          <p>
            {businessName} sells original downloadable digital products — specifically printable
            educational resources and editable design templates. Information and files provided on this
            website are intended for educational, creative, and productivity support purposes only.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-950">2. No Guaranteed Results</h2>
          <p>
            While our bundles are crafted to help save preparation and design time, {businessName}{' '}
            makes no guarantee regarding any specific video views, subscriber growth, sales, revenue, or
            any specific learning or academic outcome from using our digital resources. Individual
            results depend on how the materials are applied.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-950">3. Third-Party Software &amp; Trademarks</h2>
          <p>
            References to tools and platforms such as <strong>Photoshop</strong>, <strong>Canva</strong>,{' '}
            <strong>YouTube</strong>, <strong>Google Drive</strong>, or PDF readers indicate general
            file compatibility or delivery methods. Photoshop, Canva and YouTube are trademarks of
            their respective owners. {businessName} is not affiliated with, sponsored by, or endorsed
            by Adobe, Canva, or Google/YouTube.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-950">4. Adult / Parental Supervision</h2>
          <p>
            Purchases on {businessName} are intended to be completed by adults (parents, guardians,
            educators, and creators). When children use printable worksheets or activities from the
            Kids Educational Mega Bundle, printing and guidance should be supervised by a parent,
            guardian, or teacher.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-950">5. External Links &amp; Service Availability</h2>
          <p>
            Delivery uses Google Drive shared folder links and our order portal. While we strive for
            uninterrupted access, temporary downtime from internet providers or third-party cloud
            hosts may occasionally occur. Contact support if you ever face an access issue.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-950">6. Permitted Use</h2>
          <p>
            All downloads remain governed by our{' '}
            <Link to="/licence" className="font-semibold text-indigo-600 hover:underline">
              Licence &amp; Usage Rights
            </Link>{' '}
            and{' '}
            <Link to="/terms-and-conditions" className="font-semibold text-indigo-600 hover:underline">
              Terms &amp; Conditions
            </Link>
            .
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <p className="flex items-center gap-1.5 font-bold text-slate-900">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            Questions? Contact {businessName}
          </p>
          <p className="mt-1">
            Email{' '}
            <a href={`mailto:${supportEmail}`} className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
              <Mail className="h-3.5 w-3.5" />
              {supportEmail}
            </a>{' '}
            or WhatsApp/call {supportPhone} ({settings.support_hours || '9:00 AM – 10:00 PM IST'}).
          </p>
        </section>
      </Card>
    </CompliancePageShell>
  );
}
