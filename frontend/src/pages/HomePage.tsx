import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Layers,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { RevealSection } from '@/components/shared/MotionPrimitives';
import { ProductCard } from '@/components/shared/ProductCard';
import { SeoHead } from '@/components/shared/SeoHead';
import { FaqAccordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, Skeleton } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { PREVIEW_GENERAL_FAQS, PREVIEW_PRODUCTS, PREVIEW_TESTIMONIALS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';
import type { Product, ProductFAQ, Testimonial } from '@/types';

const WHY_CHOOSE_ITEMS = [
  {
    icon: Zap,
    title: 'Instant Digital Delivery',
    desc: 'Unlock download buttons immediately after Razorpay payment verification—no shipping delays.',
  },
  {
    icon: Download,
    title: 'Secure Signed Links',
    desc: 'Files are stored privately and served over encrypted, time-limited signed URLs.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Razorpay Payments',
    desc: 'Pay confidently via UPI, Credit/Debit Cards, Net Banking, and supported wallets.',
  },
  {
    icon: BookOpen,
    title: 'Curated High-Value Bundles',
    desc: 'Organised collections built for practical everyday learning and faster content creation.',
  },
  {
    icon: CreditCard,
    title: 'Simple Account-Free Checkout',
    desc: 'Fast checkout requiring only your name, email, and mobile number for delivery.',
  },
  {
    icon: Layers,
    title: 'Repeat Order Recovery',
    desc: 'Retrieve your purchases anytime using your confirmation email link or Order Lookup.',
  },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Choose Your Bundle', desc: 'Explore our Kids Educational or YouTube Thumbnail bundles.' },
  { step: '02', title: 'Review What’s Included', desc: 'Inspect contents, benefits, and transparent INR pricing.' },
  { step: '03', title: 'Pay Securely via Razorpay', desc: 'Complete checkout using UPI, Cards, or Net Banking.' },
  { step: '04', title: 'Download Immediately', desc: 'Access your files on-screen and via your inbox link.' },
];

export function HomePage() {
  const { settings, categories } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const supportEmail = getDisplaySupportEmail(settings.contact_email);
  const showCategories = Boolean(settings.show_categories) && categories.length > 0;

  const [products, setProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [faqs, setFaqs] = useState<ProductFAQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [prodRes, testRes, faqRes] = await Promise.all([
          apiRequest<{ products: Product[] }>('/products?limit=6'),
          apiRequest<{ testimonials: Testimonial[] }>('/testimonials?featured=true'),
          apiRequest<{ faqs: ProductFAQ[] }>('/faqs'),
        ]);
        if (!active) return;
        const dbProducts = prodRes.products || [];
        const dbReviews = testRes.testimonials || [];
        setProducts(dbProducts.length > 0 ? dbProducts : PREVIEW_PRODUCTS);
        setTestimonials(dbReviews.length > 0 ? dbReviews : PREVIEW_TESTIMONIALS);
        setFaqs(faqRes.faqs && faqRes.faqs.length > 0 ? faqRes.faqs : PREVIEW_GENERAL_FAQS);
      } catch {
        if (!active) return;
        setProducts(PREVIEW_PRODUCTS);
        setTestimonials(PREVIEW_TESTIMONIALS);
        setFaqs(PREVIEW_GENERAL_FAQS);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <SeoHead canonicalPath="/" />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-white to-amber-50/30 py-14 sm:py-20 lg:py-24">
        <div className="container-page grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <Badge variant="warning" className="mb-5 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                {businessName} • Smart Choices, Bigger Savings
              </Badge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.2rem] lg:leading-[1.12]"
            >
              Discover Amazing Digital Bundles at {businessName}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.16 }}
              className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg"
            >
              Explore valuable educational resources and creative digital collections designed to
              make learning and content creation easier.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Button size="lg" asChild>
                <Link to="/shop">
                  Explore Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/pricing">Shop Now</Link>
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.32 }}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                100% Digital Downloads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Razorpay Verified Checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Instant Email Access
              </span>
            </motion.div>
          </div>

          {/* Dual-Bundle Visual Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-elevated sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={settings.logo_url || '/logo-megasmartbundle.jpg'}
                    alt={businessName}
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-amber-400/70 sm:h-12 sm:w-12"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white">{businessName}</p>
                    <p className="text-[11px] font-medium text-amber-400">Official Digital Store</p>
                  </div>
                </div>
                <Badge variant="success" className="shrink-0 whitespace-nowrap">
                  Instant Access
                </Badge>
              </div>

              <div className="space-y-3.5">
                <Link
                  to="/product/kids-educational-bundle"
                  className="group flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-500/50"
                >
                  <img
                    src="/kids-educational-bundle.jpg"
                    alt="5,00,000+ Kids Educational Bundle"
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white group-hover:text-amber-300">
                      5,00,000+ Kids Educational Bundle
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Worksheets, maths, English, science, puzzles &amp; flashcards
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-amber-400" />
                </Link>

                <Link
                  to="/product/youtube-thumbnail-bundle"
                  className="group flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-500/50"
                >
                  <img
                    src="/youtube-thumbnail-bundle.jpg"
                    alt="5,000+ YouTube Thumbnail Bundle"
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white group-hover:text-amber-300">
                      5,000+ YouTube Thumbnail Bundle
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Editable multi-niche thumbnail templates for creators
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-amber-400" />
                </Link>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
                <span>No physical shipping</span>
                <Link to="/shop" className="font-semibold text-amber-400 hover:underline">
                  View Both Bundles →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Two-Product Showcase / Featured Products */}
      <section className="py-16 sm:py-20">
        <div className="container-page">
          <RevealSection className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Our Digital Catalog
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
                Featured Digital Bundles
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Choose from our two core digital collections—delivered immediately upon payment verification.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800"
            >
              Open Shop
              <ArrowRight className="h-4 w-4" />
            </Link>
          </RevealSection>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              {[1, 2].map((i) => (
                <Card key={i} className="overflow-hidden p-5 space-y-4">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-10 w-full" />
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {products.map((product, idx) => (
                <ProductCard key={product.id} product={product} index={idx} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Optional Categories Section (Hidden until enabled in Admin Settings) */}
      {showCategories && (
        <section className="border-y border-slate-200/70 bg-white py-16 sm:py-20">
          <div className="container-page">
            <RevealSection className="mb-10 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Browse by Topic
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
                Product Categories
              </h2>
            </RevealSection>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition-all hover:border-amber-200 hover:bg-white hover:shadow-card"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-900">{cat.name}</h3>
                    {cat.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{cat.description}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose MegaSmartBundle? */}
      <section className="bg-slate-950 py-16 text-white sm:py-20">
        <div className="container-page">
          <RevealSection className="mb-12 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Why Choose {businessName}?
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Built for Fast, Reliable Digital Access
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Every bundle is delivered cleanly with verified Razorpay payments and repeatable download access.
            </p>
          </RevealSection>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealSection key={item.title} delay={idx * 0.05}>
                  <div className="h-full rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition-colors hover:border-amber-500/40">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
                  </div>
                </RevealSection>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 sm:py-20">
        <div className="container-page">
          <RevealSection className="mb-12 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Simple 4-Step Delivery
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              How It Works
            </h2>
          </RevealSection>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item, idx) => (
              <RevealSection key={item.step} delay={idx * 0.06}>
                <Card className="h-full p-6">
                  <span className="inline-block rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-slate-950">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </Card>
              </RevealSection>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Reviews (Never fabricated) */}
      <section className="border-t border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="container-page">
          <RevealSection className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Customer Reviews
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              Verified Buyer Feedback
            </h2>
          </RevealSection>

          {testimonials.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((t, idx) => (
                <RevealSection key={t.id} delay={idx * 0.06}>
                  <Card className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex gap-1 text-amber-500">
                          {Array.from({ length: t.rating }).map((_, starIdx) => (
                            <Star key={starIdx} className="h-4 w-4 fill-current" />
                          ))}
                        </div>
                        {t.verified_order_id && (
                          <Badge variant="success">Verified Purchase</Badge>
                        )}
                      </div>
                      {t.title && (
                        <h3 className="mb-1.5 text-sm font-bold text-slate-950">{t.title}</h3>
                      )}
                      <p className="text-sm leading-relaxed text-slate-700">“{t.content}”</p>
                    </div>
                    <div className="mt-5 border-t border-slate-100 pt-4 text-xs">
                      <p className="font-bold text-slate-900">{t.customer_name}</p>
                      <p className="mt-0.5 text-slate-500">
                        {t.product?.name ? `${t.product.name} • ` : ''}
                        {new Date(t.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </Card>
                </RevealSection>
              ))}
            </div>
          ) : (
            <RevealSection>
              <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Be among the first to share your experience with {businessName}.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Verified customer reviews appear here once approved in the Admin Dashboard.
                </p>
              </div>
            </RevealSection>
          )}
        </div>
      </section>

      {/* General FAQs */}
      <section id="faq" className="border-t border-slate-200/70 py-16 sm:py-20">
        <div className="container-page max-w-3xl">
          <RevealSection className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Got Questions?
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              Frequently Asked Questions
            </h2>
          </RevealSection>
          {faqs.length > 0 && <FaqAccordion items={faqs} />}
        </div>
      </section>

      {/* Contact / Support Strip */}
      <section className="border-t border-slate-200/80 bg-white py-14">
        <div className="container-page">
          <RevealSection>
            <Card className="flex flex-col justify-between gap-6 bg-slate-50/80 p-6 sm:p-8 lg:flex-row lg:items-center">
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-extrabold text-slate-950">
                  Need Help With an Order or Bundle?
                </h2>
                <p className="text-sm text-slate-600">
                  {settings.support_response_time ||
                    'We aim to respond to your queries as quickly as possible during our working hours.'}
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs font-semibold text-slate-700">
                  {supportEmail && (
                    <a
                      href={`mailto:${supportEmail}`}
                      className="inline-flex items-center gap-1.5 hover:text-amber-700"
                    >
                      <Mail className="h-4 w-4 text-amber-600" />
                      {supportEmail}
                    </a>
                  )}
                  {settings.support_phone && (
                    <a
                      href={`tel:${settings.support_phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 hover:text-amber-700"
                    >
                      <Phone className="h-4 w-4 text-amber-600" />
                      {settings.support_phone}
                    </a>
                  )}
                  {settings.support_hours && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-amber-600" />
                      {settings.support_hours}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Button asChild>
                  <Link to="/contact-us">Contact Support</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/order-lookup">My Downloads</Link>
                </Button>
              </div>
            </Card>
          </RevealSection>
        </div>
      </section>
    </>
  );
}
