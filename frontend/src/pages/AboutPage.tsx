import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  PlaySquare,
  Users,
} from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { RevealSection } from '@/components/shared/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

const AUDIENCES = [
  { icon: Users, label: 'Parents and homeschooling families' },
  { icon: GraduationCap, label: 'Teachers and tutors' },
  { icon: PlaySquare, label: 'YouTubers and content creators' },
  { icon: Palette, label: 'Video editors and designers' },
  { icon: Briefcase, label: 'Small businesses and marketers' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose a Product',
    desc: 'Select the digital bundle that fits your learning or content creation workflow.',
  },
  {
    step: '02',
    title: 'Pay Securely Online',
    desc: 'Complete checkout safely using UPI, debit/credit cards, net banking, or supported wallets.',
  },
  {
    step: '03',
    title: 'Get Instant Google Drive Link',
    desc: 'Your Google Drive download link appears immediately on screen and arrives by email.',
  },
];

export function AboutPage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const ownerName = settings.owner_name?.trim() || 'Guruprasad';
  const supportEmail = getDisplaySupportEmail(settings.contact_email) || 'megasmartbundle@gmail.com';
  const supportPhone = settings.support_phone?.trim() || '+91 97313 59085';
  const waNumber = supportPhone.replace(/[^0-9]/g, '');
  const address =
    settings.business_address?.trim() ||
    'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India';
  const workingHours = settings.support_hours?.trim() || '9:00 AM – 10:00 PM IST';

  return (
    <CompliancePageShell
      title={`About ${businessName}`}
      seoTitle="About Us"
      badge="About Us"
      subtitle="A small Indian digital products store creating ready-to-use digital resources to help families, teachers and creators save time."
      description={`Learn about ${businessName}, owned and operated by ${ownerName} in Bengaluru, India, offering original digital products with instant online delivery.`}
      canonicalPath="/about-us"
      maxWidth="wide"
    >
      <div className="space-y-12">
        {/* Intro & Operator Notice */}
        <RevealSection>
          <Card className="p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-slate-950">
              Welcome to {businessName}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Welcome to {businessName} — a small Indian digital products store that creates
              ready-to-use digital resources to help families, teachers and creators save time.
            </p>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              <strong>{businessName}</strong> is owned and operated by{' '}
              <strong>{ownerName}</strong>, an individual seller based in Bengaluru, Karnataka,
              India. <strong>All products sold on this website are original works created by{' '}
              {businessName}.</strong>
            </p>
          </Card>
        </RevealSection>

        {/* What We Offer (Only the 2 real products) */}
        <RevealSection>
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950">What We Offer</h2>
            <p className="mt-1 text-sm text-slate-600">
              We currently offer two flagship original digital collections, with additional digital
              resources added over time.
            </p>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <Card className="flex flex-col justify-between p-6">
                <div className="flex items-start gap-4">
                  <img
                    src="/kids-educational-bundle.jpg"
                    alt="Kids Educational Mega Bundle"
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
                  />
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
                      <BookOpen className="h-3.5 w-3.5" />
                      For Parents &amp; Teachers
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-950">
                      Kids Educational Mega Bundle
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      Printable worksheets, activities, flashcards, puzzles and colouring pages across
                      10 learning categories, for parents and teachers to use with children.
                    </p>
                  </div>
                </div>
                <div className="mt-5">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/products/kids-educational-mega-bundle">
                      View Bundle Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </Card>

              <Card className="flex flex-col justify-between p-6">
                <div className="flex items-start gap-4">
                  <img
                    src="/youtube-thumbnail-bundle.jpg"
                    alt="5,000+ YouTube Thumbnail Template Bundle"
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
                  />
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
                      <PlaySquare className="h-3.5 w-3.5" />
                      For Content Creators
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-950">
                      5,000+ YouTube Thumbnail Template Bundle
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      Ready-made editable thumbnail templates for YouTubers, video editors,
                      designers, businesses and marketers across popular niches.
                    </p>
                  </div>
                </div>
                <div className="mt-5">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/products/youtube-thumbnail-template-bundle">
                      View Bundle Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </RevealSection>

        {/* Who We Help */}
        <RevealSection>
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950">Who We Help</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {AUDIENCES.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.label} className="p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">{item.label}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* How It Works */}
        <RevealSection>
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950">How It Works</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              {HOW_IT_WORKS.map((step) => (
                <Card key={step.step} className="p-6">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                    Step {step.step}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-slate-950">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{step.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </RevealSection>

        {/* Our Promise & Contact Block */}
        <RevealSection>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6 sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-slate-950">Our Promise</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Clear product details and honest final INR pricing with no hidden fees.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Instant digital delivery via Google Drive link on screen and by email.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    All digital products are non-refundable once delivered — see our{' '}
                    <Link to="/refund-policy" className="font-semibold text-amber-700 hover:underline">
                      Refund Policy
                    </Link>
                    .
                  </span>
                </li>
              </ul>
            </Card>

            <Card className="flex flex-col justify-between bg-slate-950 p-6 text-white sm:p-8">
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold">Contact {businessName}</h2>
                <p className="text-xs text-slate-400">
                  Owned and operated by {ownerName} (individual seller, Bengaluru, India).
                </p>
                <div className="space-y-2 pt-1 text-sm text-slate-300">
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0 text-amber-400" />
                    <a href={`mailto:${supportEmail}`} className="break-all hover:text-white">
                      {supportEmail}
                    </a>
                  </p>
                  <p className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 shrink-0 text-amber-400" />
                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      {supportPhone} (WhatsApp)
                    </a>
                  </p>
                  <p className="flex items-start gap-2 text-xs text-slate-400">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{address}</span>
                  </p>
                  <p className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>Working Hours: {workingHours}</span>
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link to="/shop">Explore Products</Link>
                </Button>
                <Button
                  variant="outline"
                  className="border-slate-700 bg-transparent text-white hover:bg-slate-800 hover:text-white"
                  asChild
                >
                  <Link to="/contact-us">Contact Support</Link>
                </Button>
              </div>
            </Card>
          </div>
        </RevealSection>
      </div>
    </CompliancePageShell>
  );
}
