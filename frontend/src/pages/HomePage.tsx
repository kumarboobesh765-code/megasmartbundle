import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  FolderOpen,
  Layers,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { ProductCard } from '@/components/shared/ProductCard';
import { SeoHead } from '@/components/shared/SeoHead';
import { FaqAccordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import { getDisplayBusinessName } from '@/lib/utils';
import type { Product, ProductFAQ, Testimonial } from '@/types';

const WHY_CHOOSE_US = [
  {
    icon: Zap,
    title: 'Instant digital access',
    desc: 'Receive your download links immediately after Razorpay payment verification.',
  },
  {
    icon: Download,
    title: 'Convenient downloads',
    desc: 'Re-access your purchased files anytime via secure email links or Order Lookup.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure online payments',
    desc: 'Protected by Razorpay Checkout supporting UPI, Cards, Net Banking, and Wallets.',
  },
  {
    icon: BookOpen,
    title: 'Quality digital resources',
    desc: 'Thoughtfully structured educational bundles, printables, and guides ready to use.',
  },
  {
    icon: CreditCard,
    title: 'Easy purchase experience',
    desc: 'Fast, account-free checkout built for parents, educators, and creators.',
  },
  {
    icon: Layers,
    title: 'Access multiple resources in one place',
    desc: 'Explore expanding bundles, worksheets, e-books, and planners across categories.',
  },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Explore digital products', desc: 'Browse our curated categories and bundles.' },
  { step: '02', title: 'Choose your preferred product', desc: 'Review what is included, formats, and details.' },
  { step: '03', title: 'Complete secure online payment', desc: 'Pay safely via UPI, Cards, or Net Banking.' },
  { step: '04', title: 'Receive your digital download', desc: 'Download files right away and via email.' },
];

export function HomePage() {
  const { settings, categories } = useStore();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [faqs, setFaqs] = useState<ProductFAQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [featRes, bestRes, testRes, faqRes] = await Promise.all([
          apiRequest<{ products: Product[] }>('/products?featured=true&limit=6'),
          apiRequest<{ products: Product[] }>('/products?bestSeller=true&limit=4'),
          apiRequest<{ testimonials: Testimonial[] }>('/testimonials?featured=true'),
          apiRequest<{ faqs: ProductFAQ[] }>('/faqs'),
        ]);
        if (!active) return;
        setFeatured(featRes.products || []);
        setBestSellers(bestRes.products || []);
        setTestimonials(testRes.testimonials || []);
        setFaqs(faqRes.faqs || []);
      } catch {
        // gracefully keep empty states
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
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white py-16 sm:py-24">
        <div className="container-page grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <Badge className="mb-5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Instant Digital Downloads • No Physical Shipping
            </Badge>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Discover Digital Resources That Make Learning Easier.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
              Explore a growing collection of educational bundles, digital resources and
              downloadable products designed to make everyday learning more engaging.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button size="lg" asChild>
                <Link to="/shop">
                  Explore Products
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/shop?bestSeller=true">View Best Sellers</Link>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Instant Razorpay Verification
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Private Secure Download Links
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Email Order Recovery
              </span>
            </div>
          </motion.div>

          {/* Editorial Visual Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-elevated sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Digital Marketplace Library
                </span>
                <Badge variant="success">Instant Access</Badge>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                {[
                  { title: 'Educational Bundles', desc: 'Multi-subject activity packs', tone: 'bg-indigo-600 text-white' },
                  { title: 'Printable Worksheets', desc: 'Preschool, Maths & English', tone: 'bg-amber-100 text-amber-900' },
                  { title: 'STEM & Flashcards', desc: 'Hands-on visual learning', tone: 'bg-emerald-100 text-emerald-900' },
                  { title: 'Digital Planners', desc: 'Charts, trackers & guides', tone: 'bg-slate-900 text-white' },
                ].map((tile) => (
                  <div
                    key={tile.title}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft"
                  >
                    <div className={`mb-3 inline-flex rounded-xl px-2.5 py-1 text-xs font-bold ${tile.tone}`}>
                      PDF / ZIP
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{tile.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{tile.desc}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                <span className="font-medium">{getDisplayBusinessName(settings.business_name)}</span>
                <Link to="/shop" className="font-semibold text-indigo-600 hover:underline">
                  Browse Catalog →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 sm:py-20">
        <div className="container-page">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Curated Collection
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
                Featured Digital Products
              </h2>
            </div>
            <Link
              to="/shop?featured=true"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all featured
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="overflow-hidden p-5 space-y-4">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-10 w-full" />
                </Card>
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<FolderOpen className="h-7 w-7" />}
              title="Catalog Ready for Publishing"
              description="No featured digital products are published yet. Store administrators can configure pricing, upload files, and publish products from the Admin Dashboard."
              action={
                <Button variant="outline" asChild>
                  <Link to="/shop">Open Product Catalog</Link>
                </Button>
              }
            />
          )}
        </div>
      </section>

      {/* Product Categories */}
      <section className="border-y border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Browse by Topic
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              Product Categories
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
              Organized collections built to support home learning, classrooms, and personal productivity.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition-all hover:border-indigo-200 hover:bg-white hover:shadow-card"
              >
                {cat.image_url ? (
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <Layers className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 group-hover:text-indigo-700">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {cat.description}
                    </p>
                  )}
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-600 transition-transform" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="py-16 sm:py-20">
          <div className="container-page">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  Most Popular
                </span>
                <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
                  Best Sellers
                </h2>
              </div>
              <Link
                to="/shop?bestSeller=true"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Explore best sellers
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us (Premium Dark Surface) */}
      <section className="bg-slate-950 py-16 text-white sm:py-20">
        <div className="container-page">
          <div className="mb-12 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Built for Reliability
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Why Choose Us?
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Every digital product is delivered securely with verified payments and instant, repeatable access.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 transition-colors hover:border-slate-700"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 sm:py-20">
        <div className="container-page">
          <div className="mb-12 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Simple 4-Step Delivery
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              How It Works
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <Card key={item.step} className="p-6">
                <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-extrabold text-indigo-700">
                  STEP {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Customer Testimonials (Never hardcoded or fake) */}
      <section className="border-t border-slate-200/70 bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Verified Feedback
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              What Customers Say
            </h2>
          </div>

          {testimonials.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <Card key={t.id} className="flex flex-col justify-between p-6">
                  <div>
                    <div className="mb-3 flex gap-1 text-amber-500">
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">“{t.content}”</p>
                  </div>
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-sm font-bold text-slate-900">{t.customer_name}</p>
                    {t.customer_role && (
                      <p className="text-xs text-slate-500">{t.customer_role}</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
              <p className="text-sm text-slate-600">
                Genuine reviews from verified customers will appear here once approved in the store dashboard.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="border-t border-slate-200/70 py-16 sm:py-20">
        <div className="container-page max-w-3xl">
          <div className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Got Questions?
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
              Frequently Asked Questions
            </h2>
          </div>
          {faqs.length > 0 && <FaqAccordion items={faqs} />}
        </div>
      </section>
    </>
  );
}
