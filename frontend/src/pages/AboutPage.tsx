import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';

export function AboutPage() {
  const { settings } = useStore();

  return (
    <>
      <SeoHead
        title="About Us"
        description={`Learn more about ${settings.business_name} and our curated digital learning resources.`}
        canonicalPath="/about"
      />
      <div className="container-page max-w-4xl py-14">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">About Us</span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
          {settings.business_name}
        </h1>
        <p className="mt-3 text-lg text-slate-600">{settings.tagline}</p>

        <Card className="mt-8 p-6 sm:p-10">
          <div className="prose prose-slate max-w-none text-base leading-relaxed text-slate-700 whitespace-pre-line">
            {settings.about_content ||
              'We curate and deliver high-value downloadable educational bundles, printable worksheets, e-books, digital planners, and templates designed to make everyday learning engaging and convenient.'}
          </div>

          <div className="mt-8 grid gap-4 border-t border-slate-100 pt-8 sm:grid-cols-3">
            {[
              '100% Digital Instant Delivery',
              'Verified Razorpay Payments',
              'Dedicated Email Support',
            ].map((point) => (
              <div key={point} className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{point}</span>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Button asChild>
              <Link to="/shop">
                Explore Digital Catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
