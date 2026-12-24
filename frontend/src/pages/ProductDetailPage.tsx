import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  PlaySquare,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { RevealSection } from '@/components/shared/MotionPrimitives';
import { ProductCard } from '@/components/shared/ProductCard';
import { ReviewsMarquee } from '@/components/shared/ReviewsMarquee';
import { SeoHead } from '@/components/shared/SeoHead';
import { FaqAccordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import {
  PREVIEW_GALLERY_IMAGES,
  PREVIEW_PRODUCT_FAQS,
  PREVIEW_PRODUCTS,
} from '@/data/fallbackCatalog';
import { trackProductView } from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import {
  calculateDiscountPercent,
  formatINR,
  getDisplayBusinessName,
  getEffectivePrice,
} from '@/lib/utils';
import type { Product, ProductFAQ, ProductFileSummary, ProductImage, Testimonial } from '@/types';

const SLUG_REDIRECTS: Record<string, string> = {
  'kids-educational-bundle': 'kids-educational-mega-bundle',
  'youtube-thumbnail-bundle': 'youtube-thumbnail-template-bundle',
};

interface ProductDetailPayload {
  product: Product;
  images: ProductImage[];
  faqs: ProductFAQ[];
  reviews: Testimonial[];
  filesSummary: ProductFileSummary[];
  relatedProducts: Product[];
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);

  const [data, setData] = useState<ProductDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);

  // Review form state
  const [revName, setRevName] = useState('');
  const [revTitle, setRevTitle] = useState('');
  const [revRole, setRevRole] = useState('');
  const [revOrderNo, setRevOrderNo] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revContent, setRevContent] = useState('');
  const [revStatus, setRevStatus] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    if (slug && SLUG_REDIRECTS[slug]) {
      navigate(`/products/${SLUG_REDIRECTS[slug]}`, { replace: true });
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      setActiveImageUrl(null);
      setAddedToCart(false);
      try {
        const res = await apiRequest<ProductDetailPayload>(`/products/${slug}`);
        if (!active) return;
        setData(res);
        const firstImg =
          res.images?.find((i) => i.is_primary)?.image_url ||
          res.images?.[0]?.image_url ||
          res.product.thumbnail ||
          null;
        setActiveImageUrl(firstImg);
        trackProductView(res.product);
      } catch (err) {
        if (!active) return;
        const fallback = PREVIEW_PRODUCTS.find((p) => p.slug === slug);
        if (fallback) {
          setData({
            product: fallback,
            images: [],
            faqs: PREVIEW_PRODUCT_FAQS[fallback.slug] || [],
            reviews: [],
            filesSummary: [],
            relatedProducts: PREVIEW_PRODUCTS.filter((p) => p.slug !== fallback.slug),
          });
          setActiveImageUrl(fallback.thumbnail || null);
        } else {
          setError(err instanceof Error ? err.message : 'Product not found');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (slug) void load();
    return () => {
      active = false;
    };
  }, [slug, navigate]);

  if (loading) {
    return (
      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={<FileText className="h-7 w-7" />}
          title="Product not found"
          description={error || 'This product may have been unpublished or moved.'}
          action={
            <Button asChild>
              <Link to="/shop">Browse All Products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { product, images, faqs, reviews, relatedProducts } = data;
  const verifiedReviews = (reviews || []).filter((r) => Boolean(r.verified_order_id));
  const discountPct = calculateDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const showComparePrice = settings.show_compare_price !== false;
  const hasDiscount = showComparePrice && discountPct > 0 && product.price !== null;
  const isYoutube = product.slug.includes('youtube') || product.name.toLowerCase().includes('youtube');
  const ownerName = settings.owner_name?.trim() || 'Guruprasad';
  const formatText = product.file_formats?.length
    ? product.file_formats.join(', ')
    : isYoutube
      ? 'Photoshop and Canva'
      : 'PDF (printable)';
  const sizeText = product.file_size_label?.trim() || null;
  const deliveredAs = isYoutube ? '1 shared folder link' : '1 PDF with access link(s)';
  const fallbackProduct = PREVIEW_PRODUCTS.find((p) => p.slug === product.slug);
  const fallbackGallery = PREVIEW_GALLERY_IMAGES[product.slug] || [];
  const resolvedImages = images.length > 0 ? images : fallbackGallery;
  const effectiveSpecs =
    product.specifications && product.specifications.length > 0
      ? product.specifications
      : fallbackProduct?.specifications || [];

  const gallery = [
    ...(product.thumbnail ? [{ id: 'thumb', image_url: product.thumbnail, alt_text: product.name }] : []),
    ...resolvedImages.filter((img) => img.image_url !== product.thumbnail),
  ];

  const handleBuyNow = () => {
    addItem(product, 1);
    navigate('/checkout');
  };

  const handleAddToCart = () => {
    addItem(product, 1);
    setAddedToCart(true);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revOrderNo.trim()) {
      setRevStatus('Please enter your verified paid Order ID.');
      return;
    }
    setRevSubmitting(true);
    setRevStatus(null);
    try {
      const res = await apiRequest<{ message: string }>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          customerName: revName,
          customerRole: revRole || undefined,
          title: revTitle || undefined,
          orderNumber: revOrderNo.trim(),
          rating: revRating,
          content: revContent,
        }),
      });
      setRevStatus(res.message);
      setRevName('');
      setRevTitle('');
      setRevRole('');
      setRevOrderNo('');
      setRevContent('');
    } catch (err) {
      setRevStatus(err instanceof Error ? err.message : 'Failed to submit review');
    } finally {
      setRevSubmitting(false);
    }
  };

  const siteBase = (settings.website_url || 'https://megasmartbundle.com').replace(/\/$/, '');
  const rawImg = activeImageUrl || product.thumbnail;
  const resolvedLdImage = rawImg
    ? rawImg.startsWith('http')
      ? rawImg
      : `${siteBase}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`
    : undefined;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.short_description || product.meta_description || undefined,
    image: resolvedLdImage,
    brand: {
      '@type': 'Brand',
      name: businessName,
    },
    ...(effectivePrice > 0
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: (effectivePrice / 100).toFixed(2),
            availability: 'https://schema.org/InStock',
            seller: {
              '@type': 'Organization',
              name: businessName,
            },
          },
        }
      : {}),
  };

  return (
    <>
      <SeoHead
        title={product.meta_title || product.name}
        description={product.meta_description || product.short_description || undefined}
        canonicalPath={`/products/${product.slug}`}
        ogImage={activeImageUrl || product.thumbnail}
        jsonLd={jsonLd}
      />

      <div className="pb-28 pt-8 lg:pb-16 sm:pt-12">
        <div className="container-page">
          {/* Breadcrumb */}
          <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <Link to="/" className="hover:text-slate-900">Home</Link>
            <span>/</span>
            <Link to="/shop" className="hover:text-slate-900">Shop</Link>
            <span>/</span>
            <span className="min-w-0 max-w-full break-words text-slate-900 sm:truncate">{product.name}</span>
          </nav>

          {/* Main Product Split */}
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left: Gallery */}
            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
                {activeImageUrl ? (
                  <img
                    src={activeImageUrl}
                    alt={product.name}
                    className="aspect-square w-full object-cover"
                  />
                ) : isYoutube ? (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950 p-10 text-center text-white">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 ring-1 ring-rose-400/30">
                      <PlaySquare className="h-8 w-8" />
                    </div>
                    <p className="font-display text-2xl font-extrabold">{product.name}</p>
                    <p className="mt-2 text-sm text-slate-300">
                      Instant Digital Download • Creator Templates
                    </p>
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-white to-indigo-50 p-10 text-center">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 ring-1 ring-amber-300/60">
                      <BookOpen className="h-8 w-8" />
                    </div>
                    <p className="font-display text-2xl font-extrabold text-slate-950">{product.name}</p>
                    <p className="mt-2 text-sm text-slate-600">
                      Instant Digital Download • Educational Resources
                    </p>
                  </div>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                  {gallery.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageUrl(img.image_url)}
                      className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                        activeImageUrl === img.image_url
                          ? 'border-amber-600 ring-2 ring-amber-100'
                          : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.image_url}
                        alt={img.alt_text || product.name}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {product.video_url && (
                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Product Preview Video
                  </p>
                  <a
                    href={product.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-amber-700 hover:underline"
                  >
                    Watch preview video →
                  </a>
                </div>
              )}
            </div>

            {/* Right: Purchase & Summary */}
            <div className="min-w-0 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Digital Download</Badge>
                {hasDiscount && <Badge variant="success">{discountPct}% off</Badge>}
              </div>

              <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl break-words">
                {product.name}
              </h1>

              {(product.headline || product.subtitle) && (
                <p className="mt-2 text-base font-semibold text-amber-800 sm:text-lg">
                  {product.headline || product.subtitle}
                </p>
              )}

              {product.short_description && (
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {product.short_description}
                </p>
              )}

              {/* Pricing Card */}
              <Card className="mt-6 p-6">
                <div className="flex flex-wrap items-baseline gap-3">
                  {product.price && product.price > 0 ? (
                    <>
                      <span className="text-3xl font-extrabold text-slate-950">
                        {formatINR(effectivePrice)}
                      </span>
                      {hasDiscount && (
                        <>
                          <span className="text-base font-medium text-slate-400">
                            MRP <span className="line-through">{formatINR(product.price)}</span>
                          </span>
                          <Badge variant="success">{discountPct}% off</Badge>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="text-sm font-semibold text-slate-500">
                      Pricing currently unavailable.
                    </span>
                  )}
                </div>
                {product.price && product.price > 0 && (
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Final price · No hidden charges
                  </p>
                )}

                {/* Digital Product Notice */}
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    <strong>Instant digital delivery</strong> · Google Drive link by email · No physical shipping
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Button
                    size="lg"
                    className="w-full"
                    disabled={!product.price || product.price <= 0}
                    onClick={handleBuyNow}
                  >
                    {product.cta_label || 'Buy Now'}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full"
                    disabled={!product.price || product.price <= 0}
                    onClick={handleAddToCart}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {addedToCart ? 'Added to Cart' : 'Add to Cart'}
                  </Button>
                </div>

                {addedToCart && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      Added to your cart
                    </span>
                    <Link
                      to="/checkout"
                      className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
                    >
                      Proceed to Checkout <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}

                {/* Specs strip (verified non-placeholder metadata) */}
                <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 text-xs sm:grid-cols-3">
                  <div className="min-w-0">
                    <dt className="text-slate-500">Formats</dt>
                    <dd className="mt-0.5 break-words font-semibold text-slate-900">{formatText}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-500">Delivered as</dt>
                    <dd className="mt-0.5 break-words font-semibold text-slate-900">{deliveredAs}</dd>
                  </div>
                  {sizeText && (
                    <div className="min-w-0">
                      <dt className="text-slate-500">Total size</dt>
                      <dd className="mt-0.5 break-words font-semibold text-slate-900">{sizeText}</dd>
                    </div>
                  )}
                  <div className="min-w-0">
                    <dt className="text-slate-500">Licence</dt>
                    <dd className="mt-0.5 font-semibold text-amber-700">
                      <Link to="/licence" className="inline-flex items-center gap-1 hover:underline">
                        View terms <ExternalLink className="h-3 w-3" />
                      </Link>
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>Secure checkout · UPI, Cards, Net Banking &amp; Wallets · 30-day refund</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Sold by {businessName} (operated by {ownerName})
                  </p>
                </div>
              </Card>
            </div>
          </div>

          {/* About This Bundle + Specs/Delivery Sidebar */}
          <div className="mt-14 grid gap-10 lg:grid-cols-12 items-start">
            {product.full_description && (
              <div className="min-w-0 lg:col-span-8">
                <RevealSection>
                  <section>
                    <h2 className="font-display text-2xl font-bold text-slate-950">About This Bundle</h2>
                    <div className="mt-3 whitespace-pre-line break-words text-base leading-relaxed text-slate-600">
                      {product.full_description}
                    </div>
                  </section>
                </RevealSection>
              </div>
            )}

            {/* Sidebar: Specifications, Sample Previews, Delivery Info */}
            <aside className={product.full_description ? 'min-w-0 space-y-6 lg:col-span-4' : 'min-w-0 lg:col-span-12 grid gap-6 md:grid-cols-3'}>
              {effectiveSpecs.length > 0 && (
                <Card className="min-w-0 p-6">
                  <h3 className="text-base font-bold text-slate-950">Specifications</h3>
                  <dl className="mt-4 space-y-3 text-sm">
                    {effectiveSpecs.map((spec, idx) => (
                      <div key={idx} className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-0">
                        <dt className="min-w-0 break-words text-slate-500">{spec.label}</dt>
                        <dd className="min-w-0 break-words text-right font-semibold text-slate-900">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {isYoutube && (
                    <p className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
                      Photoshop, Canva and YouTube are trademarks of their respective owners. {businessName} is not affiliated with or endorsed by them.
                    </p>
                  )}
                </Card>
              )}

              {gallery.length > 1 && (
                <Card className="min-w-0 p-6">
                  <h3 className="text-base font-bold text-slate-950">Inside This Bundle</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Click any thumbnail below to inspect bundle previews in full size.
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {gallery.slice(0, 6).map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveImageUrl(img.image_url)}
                        className={`aspect-square overflow-hidden rounded-lg border transition-colors ${
                          activeImageUrl === img.image_url
                            ? 'border-amber-600 ring-2 ring-amber-100'
                            : 'border-slate-200 hover:border-amber-500'
                        }`}
                      >
                        <img
                          src={img.image_url}
                          alt={img.alt_text || product.name}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </Card>
              )}

              <Card className="p-6">
                <h3 className="text-base font-bold text-slate-950">Digital Delivery Info</h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
                  <li>• Instant digital delivery via Google Drive link on screen and email.</li>
                  <li>• No physical shipping or shipping charges.</li>
                  <li>• Recover orders anytime via <Link to="/my-orders" className="font-semibold text-amber-700 hover:underline">My Orders</Link>.</li>
                  <li>• 30-day no-questions-asked <Link to="/refund-policy" className="font-semibold text-amber-700 hover:underline">Refund Policy</Link>.</li>
                  <li>• <Link to="/licence" className="font-semibold text-amber-700 hover:underline">Licence &amp; Usage Rights</Link>.</li>
                  <li>• Support ({settings.support_hours || '9:00 AM – 10:00 PM IST'}): {settings.contact_email || 'megasmartbundle@gmail.com'}</li>
                </ul>
              </Card>
            </aside>
          </div>

          {/* Centered Detailed Sections (from What's Included onwards on PC) */}
          <div className="mx-auto mt-14 max-w-4xl space-y-12">
            {product.whats_included && product.whats_included.length > 0 && (
              <RevealSection>
                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-bold text-slate-950 lg:text-center">
                    What’s Included
                  </h2>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {product.whats_included.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="min-w-0 break-words">{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </RevealSection>
            )}

            {product.benefits && product.benefits.length > 0 && (
              <RevealSection>
                <section>
                  <h2 className="font-display text-2xl font-bold text-slate-950 lg:text-center">
                    Key Benefits
                  </h2>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {product.benefits.map((b, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700"
                      >
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <span className="min-w-0 break-words">{b}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </RevealSection>
            )}

            {product.features && product.features.length > 0 && (
              <RevealSection>
                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-bold text-slate-950 lg:text-center">
                    Delivery &amp; Features
                  </h2>
                  <ul className="mx-auto mt-5 max-w-2xl space-y-2.5">
                    {product.features.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <span className="min-w-0 break-words">{f}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </RevealSection>
            )}

            {product.how_it_works && product.how_it_works.length > 0 && (
              <RevealSection>
                <section>
                  <h2 className="font-display text-2xl font-bold text-slate-950 lg:text-center">
                    How It Works
                  </h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {product.how_it_works.map((step, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                          Step {idx + 1}
                        </span>
                        <p className="mt-1 text-sm font-medium text-slate-800">{step}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </RevealSection>
            )}

            {faqs.length > 0 && (
              <RevealSection>
                <section>
                  <h2 className="mb-6 font-display text-2xl font-bold text-slate-950 lg:text-center">
                    Product FAQs
                  </h2>
                  <FaqAccordion items={faqs} />
                </section>
              </RevealSection>
            )}

            {/* Verified Buyer Reviews (shown ONLY when verified approved reviews exist) */}
            {verifiedReviews.length > 0 && (
              <RevealSection>
                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-bold text-slate-950 lg:text-center">
                    Verified Buyer Reviews
                  </h2>
                  <div className="mt-6">
                    <ReviewsMarquee
                      testimonials={verifiedReviews.map((rev) => ({
                        ...rev,
                        product: rev.product || {
                          id: product.id,
                          name: product.name,
                          slug: product.slug,
                        },
                      }))}
                    />
                  </div>
                </section>
              </RevealSection>
            )}

            {/* Verified-order-only feedback submission */}
            <RevealSection>
              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Share Verified Buyer Feedback
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Only customers with a verified paid Order ID can submit feedback for review.
                </p>
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      required
                      placeholder="Your name *"
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                    />
                    <Input
                      required
                      placeholder="Verified Order ID * (e.g. MSB-...)"
                      value={revOrderNo}
                      onChange={(e) => setRevOrderNo(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      placeholder="Review title"
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      className="sm:col-span-2"
                    />
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Star{r > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    placeholder="Role (optional, e.g., Parent, YouTuber)"
                    value={revRole}
                    onChange={(e) => setRevRole(e.target.value)}
                  />
                  <Textarea
                    required
                    placeholder="Write your honest review..."
                    value={revContent}
                    onChange={(e) => setRevContent(e.target.value)}
                  />
                  {revStatus && <p className="text-xs font-medium text-amber-800">{revStatus}</p>}
                  <Button type="submit" variant="outline" size="sm" disabled={revSubmitting}>
                    {revSubmitting ? 'Verifying & Submitting...' : 'Submit Verified Feedback'}
                  </Button>
                </form>
              </section>
            </RevealSection>
          </div>

          {/* Related Product Recommendation */}
          {relatedProducts.length > 0 && (
            <section className="mx-auto mt-16 max-w-4xl border-t border-slate-200 pt-12">
              <h2 className="mb-6 font-display text-2xl font-bold text-slate-950 lg:text-center">
                Also on {businessName}
              </h2>
              <div className="grid gap-6 md:grid-cols-2">
                {relatedProducts.map((rp, idx) => (
                  <ProductCard key={rp.id} product={rp} index={idx} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Mobile Sticky CTA */}
      {product.price && product.price > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Instant Download</p>
            <p className="truncate text-lg font-extrabold text-slate-950">{formatINR(effectivePrice)}</p>
          </div>
          <Button onClick={handleBuyNow} className="shrink-0">{product.cta_label || 'Buy Now'}</Button>
        </div>
      )}
    </>
  );
}
