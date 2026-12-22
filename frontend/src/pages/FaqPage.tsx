import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { FaqAccordion } from '@/components/ui/Accordion';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { PREVIEW_GENERAL_FAQS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import { getDisplayBusinessName } from '@/lib/utils';
import type { ProductFAQ } from '@/types';

export function FaqPage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const [faqs, setFaqs] = useState<ProductFAQ[]>(PREVIEW_GENERAL_FAQS);

  useEffect(() => {
    let active = true;
    apiRequest<{ faqs: ProductFAQ[] }>('/faqs')
      .then((res) => {
        if (active && res.faqs && res.faqs.length > 0) {
          setFaqs(res.faqs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <CompliancePageShell
      title="Frequently Asked Questions"
      seoTitle="FAQ"
      badge="Help Centre"
      subtitle="Clear answers on instant Google Drive delivery, secure online payments, product licences, and our 30-day refund policy."
      description={`Frequently asked questions for ${businessName} digital products, payments, instant delivery, licensing, and refunds.`}
      canonicalPath="/faq"
    >
      <div className="space-y-8">
        <FaqAccordion items={faqs} />

        <Card className="flex flex-col items-start justify-between gap-4 bg-slate-50 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-950">Still have questions?</h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Reach out to our team during working hours ({settings.support_hours || '9:00 AM – 10:00 PM IST'}) or look up an existing order.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button size="sm" asChild>
              <Link to="/contact-us">Contact Support</Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/my-orders">My Orders</Link>
            </Button>
          </div>
        </Card>
      </div>
    </CompliancePageShell>
  );
}
