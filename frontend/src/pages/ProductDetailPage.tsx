import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  FileText,
  Info,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import { ProductCard } from '@/components/shared/ProductCard';
import { SeoHead } from '@/components/shared/SeoHead';
import { FaqAccordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useCart } from '@/context/CartContext';
import { trackProductView } from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import {
  calculateDiscountPercent,
  formatBytes,
  formatINR,
  getEffectivePrice,
} from '@/lib/utils';
import type { Product, ProductFAQ, ProductFileSummary, ProductImage, Testimonial } from '@/types';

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

  const [data, setData] = useState<ProductDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);

  // Review form state
  const [revName, setRevName] = useState('');
  const [revRole, setRevRole] = useState('');
  const [revOrderNo, setRevOrderNo] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revContent, setRevContent] = useState('');
  const [revStatus, setRevStatus] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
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
        if (active) {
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
  }, [slug]);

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

  const { product, images, faqs, reviews, filesSummary, relatedProducts } = data;
  const discountPct = calculateDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const hasDiscount = discountPct > 0 && product.price !== null;
  const gallery = [
    ...(product.thumbnail ? [{ id: 'thumb', image_url: product.thumbnail, alt_text: product.name }] : []),
    ...images.filter((img) => img.image_url !== product.thumbnail),
  ];

  const handleBuyNow = () => {
    addItem(product, 1);
    navigate('/checkout');
  };

  const handleAddToCart = () => {
    addItem(product, 1);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    setRevStatus(null);
    try {
      const res = await apiRequest<{ message: string }>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          customerName: revName,
          customerRole: revRole || undefined,
          orderNumber: revOrderNo || undefined,
          rating: revRating,
          content: revContent,
        }),
      });
      setRevStatus(res.message);
      setRevName('');
      setRevRole('');
      setRevOrderNo('');
      setRevContent('');
    } catch (err) {
      setRevStatus(err instanceof Error ? err.message : 'Failed to submit review');
    } finally {
      setRevSubmitting(false);
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.short_description || product.meta_description || undefined,
    image: activeImageUrl || product.thumbnail || undefined,
    ...(effectivePrice > 0
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: (effectivePrice / 100).toFixed(2),
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };

  return (
    <>
      <SeoHead
        title={product.meta_title || product.name}
        description={product.meta_description || product.short_description || undefined}
        canonicalPath={`/product/${product.slug}`}
        ogImage={activeImageUrl || product.thumbnail}
        jsonLd={jsonLd}
      />

      <div className="pb-24 pt-8 sm:pb-16 sm:pt-12">
        <div className="container-page">
          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-500">
            <Link to="/" className="hover:text-slate-900">Home</Link>
            <span>/</span>
            <Link to="/shop" className="hover:text-slate-900">Shop</Link>
            {product.category && (
              <>
                <span>/</span>
                <Link
                  to={`/shop?category=${encodeURIComponent(product.category.slug)}`}
                  className="hover:text-slate-900"
                >
                  {product.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="truncate text-slate-900">{product.name}</span>
          </nav>

          {/* Main Product Split */}
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left: Gallery */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
                {activeImageUrl ? (
                  <img
                    src={activeImageUrl}
                    alt={product.name}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 p-10 text-center">
                    <Download className="mb-3 h-10 w-10 text-indigo-600" />
                    <p className="font-display text-xl font-bold text-slate-900">{product.name}</p>
                    <p className="mt-1 text-sm text-slate-500">Instant Digital Download</p>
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
                          ? 'border-indigo-600 ring-2 ring-indigo-100'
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
                    className="text-sm font-semibold text-indigo-600 hover:underline"
                  >
                    Watch preview video →
                  </a>
                </div>
              )}
            </div>

            {/* Right: Purchase & Summary */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                {product.category && <Badge>{product.category.name}</Badge>}
                {product.is_best_seller && (
                  <Badge variant="dark">
                    <Sparkles className="h-3 w-3 text-amber-400" />
                    Best Seller
                  </Badge>
                )}
                {hasDiscount && <Badge variant="success">{discountPct}% OFF</Badge>}
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                {product.name}
              </h1>

              {(product.headline || product.subtitle) && (
                <p className="mt-2 text-lg font-medium text-indigo-700">
                  {product.headline || product.subtitle}
                </p>
              )}

              {product.short_description && (
                <p className="mt-4 text-base leading-relaxed text-slate-600">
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
                          <span className="text-lg font-medium text-slate-400 line-through">
                            {formatINR(product.price)}
                          </span>
                          <Badge variant="success">Save {discountPct}%</Badge>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="text-base font-semibold text-slate-500">
                      Pricing will be available once configured by store admin.
                    </span>
                  )}
                </div>

                {/* Digital Product Notice */}
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    <strong>Digital Product Notice:</strong> Instant digital download after payment. No physical product will be shipped.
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
                    Add to Cart
                  </Button>
                </div>

                {/* Specs strip */}
                <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Formats</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {product.file_formats?.length ? product.file_formats.join(', ') : 'Configurable'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total Size</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {product.file_size_label || 'Configurable'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Files Included</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {product.file_count ?? (filesSummary.length > 0 ? filesSummary.length : 'Configurable')}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Secure Razorpay checkout • UPI, Cards, Net Banking &amp; Wallets</span>
                </div>
              </Card>
            </div>
          </div>

          {/* Detailed Sections */}
          <div className="mt-14 grid gap-10 lg:grid-cols-12">
            <div className="space-y-10 lg:col-span-8">
              {product.full_description && (
                <section>
                  <h2 className="font-display text-2xl font-bold text-slate-950">About This Resource</h2>
                  <div className="mt-3 whitespace-pre-line text-base leading-relaxed text-slate-600">
                    {product.full_description}
                  </div>
                </section>
              )}

              {product.whats_included && product.whats_included.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-bold text-slate-950">What’s Included</h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {product.whats_included.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {product.benefits && product.benefits.length > 0 && (
                <section>
                  <h2 className="font-display text-2xl font-bold text-slate-950">
                    Why Choose This Product?
                  </h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {product.benefits.map((b, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700"
                      >
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {product.features && product.features.length > 0 && (
                <section>
                  <h2 className="font-display text-2xl font-bold text-slate-950">Key Features</h2>
                  <ul className="mt-4 space-y-2.5">
                    {product.features.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {product.how_it_works && product.how_it_works.length > 0 && (
                <section>
                  <h2 className="font-display text-2xl font-bold text-slate-950">How It Works</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {product.how_it_works.map((step, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                          Step {idx + 1}
                        </span>
                        <p className="mt-1 text-sm font-medium text-slate-800">{step}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {faqs.length > 0 && (
                <section>
                  <h2 className="mb-4 font-display text-2xl font-bold text-slate-950">Product FAQs</h2>
                  <FaqAccordion items={faqs} />
                </section>
              )}

              {/* Verified Reviews & Submission */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="font-display text-2xl font-bold text-slate-950">Customer Reviews</h2>
                {reviews.length > 0 ? (
                  <div className="mt-5 space-y-4">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="border-b border-slate-100 pb-4 last:border-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900">{rev.customer_name}</span>
                          <div className="flex gap-0.5 text-amber-500">
                            {Array.from({ length: rev.rating }).map((_, idx) => (
                              <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="mt-1.5 text-sm text-slate-600">{rev.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">
                    No approved reviews for this product yet. Purchased this resource? Share your genuine experience below.
                  </p>
                )}

                <form onSubmit={handleReviewSubmit} className="mt-6 space-y-3 border-t border-slate-100 pt-6">
                  <h3 className="text-sm font-bold text-slate-900">Leave Verified Feedback</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      required
                      placeholder="Your name"
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                    />
                    <Input
                      placeholder="Order ID (optional, for verification)"
                      value={revOrderNo}
                      onChange={(e) => setRevOrderNo(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="Role (e.g., Parent, Educator)"
                      value={revRole}
                      onChange={(e) => setRevRole(e.target.value)}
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
                  <Textarea
                    required
                    placeholder="Share your honest experience with this digital product..."
                    value={revContent}
                    onChange={(e) => setRevContent(e.target.value)}
                  />
                  {revStatus && <p className="text-xs font-medium text-indigo-700">{revStatus}</p>}
                  <Button type="submit" variant="outline" size="sm" disabled={revSubmitting}>
                    {revSubmitting ? 'Submitting...' : 'Submit Review for Moderation'}
                  </Button>
                </form>
              </section>
            </div>

            {/* Sidebar: Specifications & Included Files Summary */}
            <aside className="space-y-6 lg:col-span-4">
              {product.specifications && product.specifications.length > 0 && (
                <Card className="p-6">
                  <h3 className="text-base font-bold text-slate-950">Specifications</h3>
                  <dl className="mt-4 space-y-3 text-sm">
                    {product.specifications.map((spec, idx) => (
                      <div key={idx} className="flex justify-between gap-4 border-b border-slate-100 pb-2 last:border-0">
                        <dt className="text-slate-500">{spec.label}</dt>
                        <dd className="font-semibold text-slate-900 text-right">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>
              )}

              {filesSummary.length > 0 && (
                <Card className="p-6">
                  <h3 className="text-base font-bold text-slate-950">Downloadable Files</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Unlocked immediately after verified payment:
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {filesSummary.map((f) => (
                      <li
                        key={f.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                      >
                        <span className="truncate font-semibold text-slate-800 pr-2">{f.name}</span>
                        <span className="shrink-0 text-slate-500">
                          {f.file_format} • {formatBytes(f.file_size)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </aside>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <section className="mt-16 border-t border-slate-200 pt-12">
              <h2 className="mb-6 font-display text-2xl font-bold text-slate-950">
                Related Digital Products
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {relatedProducts.map((rp) => (
                  <ProductCard key={rp.id} product={rp} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Mobile Sticky CTA */}
      {product.price && product.price > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div>
            <p className="text-xs text-slate-500">Instant Download</p>
            <p className="text-lg font-extrabold text-slate-950">{formatINR(effectivePrice)}</p>
          </div>
          <Button onClick={handleBuyNow}>{product.cta_label || 'Buy Now'}</Button>
        </div>
      )}
    </>
  );
}
