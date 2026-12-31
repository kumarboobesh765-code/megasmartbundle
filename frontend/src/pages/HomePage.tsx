import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import { HeroBannerCarousel } from '@/components/shared/HeroBannerCarousel';
import { RevealSection } from '@/components/shared/MotionPrimitives';
import { ProductCard } from '@/components/shared/ProductCard';
import { ReviewsMarquee } from '@/components/shared/ReviewsMarquee';
import { SeoHead } from '@/components/shared/SeoHead';
import { FaqAccordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, Skeleton } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { PREVIEW_GENERAL_FAQS, PREVIEW_PRODUCTS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import {
  calculateDiscountPercent,
  formatINR,
  getDisplayBusinessName,
  getDisplaySupportEmail,
  getEffectivePrice,
} from '@/lib/utils';
import type { Product, ProductFAQ, Testimonial } from '@/types';

const WHY_CHOOSE_ITEMS = [
  {
    icon: CheckCircle2,
    title: 'Ready-to-Use Collections',
    desc: 'Organised, reusable digital packs ready immediately after checkout with zero shipping wait.',
  },
  {
    icon: Download,
    title: 'Instant Google Drive Delivery',
    desc: 'Your Google Drive link appears on screen and in your email right after verified payment.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Secure Payments',
    desc: 'Pay via UPI, Credit/Debit Cards, Net Banking and supported wallets through our secure, RBI-authorised payment partner.',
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
  { step: '03', title: 'Pay Securely Online', desc: 'Complete checkout using UPI, Cards, or Net Banking.' },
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
        const verifiedReviews = (testRes.testimonials || []).filter((t) => Boolean(t.verified_order_id));
        setProducts(dbProducts.length > 0 ? dbProducts : PREVIEW_PRODUCTS);
        setTestimonials(verifiedReviews);
        setFaqs(faqRes.faqs && faqRes.faqs.length > 0 ? faqRes.faqs : PREVIEW_GENERAL_FAQS);
      } catch {
        if (!active) return;
        setProducts(PREVIEW_PRODUCTS);
        setTestimonials([]);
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

  const displayProducts = products.length > 0 ? products : PREVIEW_PRODUCTS;
  const kidsBundle =
    displayProducts.find((p) => p.slug.includes('kids')) || PREVIEW_PRODUCTS[0];
  const youtubeBundle =
    displayProducts.find((p) => p.slug.includes('youtube')) || PREVIEW_PRODUCTS[1];
  const showComparePrice = settings.show_compare_price !== false;
  const kidsEffective = getEffectivePrice(kidsBundle.price, kidsBundle.sale_price);
  const kidsDiscount = calculateDiscountPercent(kidsBundle.price, kidsBundle.sale_price);
  const ytEffective = getEffectivePrice(youtubeBundle.price, youtubeBundle.sale_price);
  const ytDiscount = calculateDiscountPercent(youtubeBundle.price, youtubeBundle.sale_price);

  return (
    <>
      <SeoHead canonicalPath="/" />

      {/* Section 1: Auto-Scrolling Digital Product Showcase Banner */}
      <HeroBannerCarousel />

      {/* Section 2: Existing Store Hero & Flagship Bundles Overview */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-white to-amber-50/30 py-14 sm:py-20">
        <div className="container-page grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-6">
            <Badge variant="warning" className="mb-4 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              {businessName} • {settings.tagline || 'Smart Digital Resources for Learning & Creating'}
            </Badge>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.14]">
              Discover Amazing Digital Bundles at {businessName}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Explore valuable educational resources and creative digital collections designed to
              make learning and content creation easier.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Button size="lg" asChild>
                <Link to="/shop">
                  Explore Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#featured-bundles">View Bundles</a>
              </Button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                100% Digital Downloads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Verified Secure Checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Instant Email Access
              </span>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-slate-950 p-5 text-white shadow-elevated sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={settings.logo_url || '/logo-megasmartbundle.jpg'}
                    alt={businessName}
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-amber-400/70"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white">
                      {businessName}
                    </p>
                    <p className="text-[11px] font-medium text-amber-400">Official Digital Store</p>
                  </div>
                </div>
                <Badge variant="success">Instant Access</Badge>
              </div>

              <div className="space-y-3.5">
                <Link
                  to={`/products/${kidsBundle.slug}`}
                  className="group flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-500/50"
                >
                  <img
                    src={kidsBundle.thumbnail || '/kids-educational-bundle.jpg'}
                    alt={kidsBundle.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white group-hover:text-amber-300">
                      {kidsBundle.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Printable worksheets, maths, English, science, puzzles &amp; flashcards
                    </p>
                    {kidsBundle.price && kidsBundle.price > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-extrabold text-amber-400">
                          {formatINR(kidsEffective)}
                        </span>
                        {showComparePrice && kidsDiscount > 0 && (
                          <>
                            <span className="text-[11px] text-slate-500 line-through">
                              {formatINR(kidsBundle.price)}
                            </span>
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              {kidsDiscount}% off
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-amber-400" />
                </Link>

                <Link
                  to={`/products/${youtubeBundle.slug}`}
                  className="group flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 transition-all hover:-translate-y-0.5 hover:border-amber-500/50"
                >
                  <img
                    src={youtubeBundle.thumbnail || '/youtube-thumbnail-bundle.jpg'}
                    alt={youtubeBundle.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white group-hover:text-amber-300">
                      {youtubeBundle.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Editable multi-niche thumbnail templates for creators
                    </p>
                    {youtubeBundle.price && youtubeBundle.price > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-extrabold text-amber-400">
                          {formatINR(ytEffective)}
                        </span>
                        {showComparePrice && ytDiscount > 0 && (
                          <>
                            <span className="text-[11px] text-slate-500 line-through">
                              {formatINR(youtubeBundle.price)}
                            </span>
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              {ytDiscount}% off
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-amber-400" />
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4 text-xs text-slate-400">
                <span>No physical shipping</span>
                <Link to="/shop" className="font-semibold text-amber-400 hover:underline">
                  View Both Bundles →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Product Showcase / Featured Products */}
      <section id="featured-bundles" className="scroll-mt-20 py-16 sm:py-20">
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
              Every bundle is delivered cleanly with verified secure payments and repeatable download access.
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

      {/* Scrolling Verified Buyer Reviews */}
      {/* Verified Buyer Feedback (shown ONLY when verified approved reviews exist) */}
      {testimonials.length > 0 && (
        <section className="border-t border-slate-200/70 bg-white py-16 sm:py-20">
          <div className="container-page">
            <RevealSection className="mb-8 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Customer Reviews
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
                Verified Buyer Feedback
              </h2>
            </RevealSection>
          </div>
          <ReviewsMarquee testimonials={testimonials} />
        </section>
      )}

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
              <div className="min-w-0 space-y-2">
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
                      className="inline-flex min-w-0 items-center gap-1.5 break-all hover:text-amber-700"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-amber-600" />
                      {supportEmail}
                    </a>
                  )}
                  {settings.support_phone && (
                    <a
                      href={`tel:${settings.support_phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 hover:text-amber-700"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-amber-600" />
                      {settings.support_phone}
                    </a>
                  )}
                  {settings.support_hours && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 shrink-0 text-amber-600" />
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
