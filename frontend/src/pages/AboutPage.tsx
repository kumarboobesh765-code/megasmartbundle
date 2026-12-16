import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Layers,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

const DIGITAL_PRODUCT_TYPES = [
  {
    title: 'Educational Bundles',
    desc: 'Comprehensive learning collections combining worksheets, flashcards, puzzles, and activity packs.',
  },
  {
    title: 'Printable Worksheets',
    desc: 'Structured practice sheets across preschool skills, mathematics, English, science, and creativity.',
  },
  {
    title: 'E-Books & Activity Guides',
    desc: 'Downloadable reading guides and step-by-step instructional materials for self-paced study.',
  },
  {
    title: 'Digital Planners & Trackers',
    desc: 'Printable and tablet-ready study planners, reward charts, and daily learning schedules.',
  },
  {
    title: 'Learning Resources & Flashcards',
    desc: 'Visual flashcards, STEM activities, Montessori-inspired tools, and classroom aids.',
  },
  {
    title: 'Templates & Creative Packs',
    desc: 'Practical downloadable templates and creative printables designed for home and classroom use.',
  },
];

const EDUCATIONAL_BENEFITS = [
  'Instant digital access immediately after verified online payment with no shipping delays.',
  'Organised, ready-to-use files suitable for both home learning and classroom instruction.',
  'Encourages screen-balanced, hands-on creativity, logical reasoning, and problem-solving.',
  'Flexible self-paced materials that parents and educators can print whenever needed.',
  'Secure, repeatable download access through your email order link and Order Lookup.',
];

export function AboutPage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const supportEmail = getDisplaySupportEmail(settings.contact_email);

  return (
    <CompliancePageShell
      title="About Us"
      seoTitle="About Us"
      badge="Our Store & Mission"
      subtitle={settings.tagline || 'Curated downloadable educational resources and digital products.'}
      description={`Learn about ${businessName}, our educational digital bundles, printable worksheets, mission, and customer support commitment.`}
      canonicalPath="/about-us"
    >
      <div className="space-y-8">
        {/* Business Introduction */}
        <Card className="p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-slate-950">
            Who We Are
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base whitespace-pre-line">
            <p>
              <strong>{businessName}</strong> is an online digital products marketplace dedicated to
              providing accessible, thoughtfully organised educational bundles and downloadable
              learning resources for families, teachers, and independent learners.
            </p>
            {settings.about_content && <p>{settings.about_content}</p>}
            <p>
              Our store currently features two flagship collections:{' '}
              <strong>5,00,000+ Kids Educational Bundle</strong> and{' '}
              <strong>5,000+ YouTube Thumbnail Bundle</strong>, with additional digital products
              planned for future release. All items are delivered digitally after payment
              verification.
            </p>
          </div>
        </Card>

        {/* Mission & Vision */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-6 sm:p-7">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Compass className="h-5 w-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-950">Our Mission</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              To make high-utility educational materials easy to discover, affordable to access, and
              simple to download—helping parents and educators spend less time searching for
              resources and more time supporting meaningful learning.
            </p>
          </Card>

          <Card className="p-6 sm:p-7">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-950">Our Vision</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              To build a trusted, expanding digital library where learners of all ages can find
              well-structured bundles, worksheets, planners, and digital guides with transparent
              pricing and dependable instant delivery.
            </p>
          </Card>
        </div>

        {/* Types of Digital Products */}
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-2xl font-bold text-slate-950">
              What Our Store Offers
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Every item in our store is a downloadable digital product—no physical shipping is
            involved.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DIGITAL_PRODUCT_TYPES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Benefits */}
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-2xl font-bold text-slate-950">
              Benefits of Our Educational Resources
            </h2>
          </div>
          <ul className="mt-5 space-y-3">
            {EDUCATIONAL_BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Commitment & Support */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-6 sm:p-7">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-950">
              Commitment to Customer Satisfaction
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              We strive to present clear product descriptions, transparent pricing in INR, and
              reliable file delivery. If you ever encounter a broken file, interrupted payment, or
              download issue, our support team is available to assist promptly.
            </p>
          </Card>

          <Card className="p-6 sm:p-7">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-950">
              Customer Support Information
            </h2>
            <div className="mt-2.5 space-y-2 break-words text-sm text-slate-600">
              {supportEmail && (
                <p className="flex min-w-0 items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-indigo-600" />
                  <a href={`mailto:${supportEmail}`} className="min-w-0 break-all font-semibold text-indigo-600 hover:underline">
                    {supportEmail}
                  </a>
                </p>
              )}
              {settings.support_phone && (
                <p>
                  Phone: <span className="font-semibold text-slate-900">{settings.support_phone}</span>
                </p>
              )}
              {settings.support_hours && <p>Support Hours: {settings.support_hours}</p>}
              {settings.support_response_time && (
                <p>Typical Response: {settings.support_response_time}</p>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button size="sm" asChild>
                <Link to="/contact-us">Contact Support</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/pricing">
                  View Pricing
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </CompliancePageShell>
  );
}
