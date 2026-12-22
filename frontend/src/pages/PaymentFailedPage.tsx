import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, HelpCircle } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';

export function PaymentFailedPage() {
  const [searchParams] = useSearchParams();
  const { settings } = useStore();
  const reason = searchParams.get('reason');
  const partnerLabel = settings.payment_partner_label?.trim() || 'our secure payment partner';

  return (
    <>
      <SeoHead title="Payment Failed" canonicalPath="/payment/failed" noIndex />
      <div className="container-page max-w-xl py-16">
        <Card className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950">
            Payment Not Completed
          </h1>
          <p className="mt-2 break-words text-sm leading-relaxed text-slate-600">
            {reason || 'Your payment was cancelled or could not be verified. No digital files were charged or unlocked.'}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            If money was debited from your bank or UPI app during an interrupted session, it is automatically reconciled or refunded by {partnerLabel} within standard banking timelines.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link to="/checkout">
                <ArrowLeft className="h-4 w-4" />
                Retry Checkout
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/contact">
                <HelpCircle className="h-4 w-4" />
                Contact Support
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
