import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Info,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { useCart } from '@/context/CartContext';
import { PREVIEW_PRODUCTS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import { calculateDiscountPercent, formatINR, getEffectivePrice } from '@/lib/utils';
import type { Product } from '@/types';

export function PricingPage() {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ products: Product[] }>('/products?limit=48')
      .then((res) => {
        if (!active) return;
        const list = res.products || [];
        setProducts(list.length > 0 ? list : PREVIEW_PRODUCTS);
      })
      .catch(() => {
        if (active) setProducts(PREVIEW_PRODUCTS);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleBuyNow = (product: Product) => {
    addItem(product, 1);
    navigate('/checkout');
  };

  return (
    <CompliancePageShell
      title="Pricing Details"
      seoTitle="Pricing Details"
      badge="Transparent INR Pricing"
      subtitle="Clear, upfront pricing in Indian Rupees (INR) for every published digital product and educational bundle. No hidden fees or shipping charges."
      description="View live product pricing in INR, included digital resources, and instant download checkout details."
      canonicalPath="/pricing"
      maxWidth="wide"
    >
      <div className="space-y-8">
        <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-xs text-indigo-950 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <span className="min-w-0">
            All prices shown below are fetched directly from our live product catalog in{' '}
            <strong>INR (₹)</strong>. Because every product is delivered digitally,{' '}
            <strong>zero shipping fees</strong> apply.
          </span>
        </div>

        {loading ? (
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <Card key={i} className="p-6">
                <div className="grid gap-6 md:grid-cols-12">
                  <Skeleton className="aspect-[4/3] md:col-span-4 rounded-xl" />
                  <div className="space-y-3 md:col-span-8">
                    <Skeleton className="h-7 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="space-y-6">
            {products.map((product) => {
              const discountPct = calculateDiscountPercent(product.price, product.sale_price);
              const payablePaise = getEffectivePrice(product.price, product.sale_price);
              const hasDiscount = discountPct > 0 && product.price !== null;
              const included = product.whats_included || [];

              return (
                <Card key={product.id} className="overflow-hidden p-6 sm:p-8">
                  <div className="grid gap-8 lg:grid-cols-12">
                    {/* Product Image */}
                    <div className="min-w-0 lg:col-span-4">
                      <Link
                        to={`/product/${product.slug}`}
                        className="block overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
                      >
                        {product.thumbnail ? (
                          <img
                            src={product.thumbnail}
                            alt={product.name}
                            className="aspect-square w-full object-cover"
                          />
                        ) : (
                          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 p-6 text-center">
                            <BookOpen className="mb-2 h-8 w-8 text-indigo-600" />
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              {product.category?.name || 'Digital Product'}
                            </span>
                          </div>
                        )}
                      </Link>
                    </div>

                    {/* Product Info & What's Included */}
                    <div className="flex min-w-0 flex-col justify-between lg:col-span-4 xl:col-span-5">
                      <div>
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

                        <Link to={`/product/${product.slug}`}>
                          <h2 className="mt-2.5 break-words font-display text-2xl font-extrabold text-slate-950 hover:text-indigo-700">
                            {product.name}
                          </h2>
                        </Link>

                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {product.short_description ||
                            'A comprehensive digital learning resource delivered instantly after payment verification.'}
                        </p>

                        {included.length > 0 && (
                          <div className="mt-5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              What’s Included
                            </h3>
                            <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                              {included.slice(0, 8).map((item, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2 text-xs text-slate-700"
                                >
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                  <span className="min-w-0">{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pricing Breakdown & CTA */}
                    <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-5 lg:col-span-4 xl:col-span-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Price Breakdown
                        </p>
                        <dl className="mt-3 space-y-2 text-sm">
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-600">Original Price</dt>
                            <dd
                              className={`shrink-0 ${
                                hasDiscount
                                  ? 'text-slate-400 line-through'
                                  : 'font-semibold text-slate-900'
                              }`}
                            >
                              {formatINR(product.price)}
                            </dd>
                          </div>

                          {hasDiscount && (
                            <div className="flex justify-between gap-2 text-emerald-700">
                              <dt>Discounted Price</dt>
                              <dd className="shrink-0 font-bold">{formatINR(product.sale_price)}</dd>
                            </div>
                          )}

                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-600">Delivery</dt>
                            <dd className="shrink-0 font-semibold text-emerald-700">Instant (Free)</dd>
                          </div>

                          <div className="flex justify-between gap-2 border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-950">
                            <dt>Final Payable</dt>
                            <dd className="shrink-0">{formatINR(payablePaise)}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="mt-5 space-y-2.5">
                        <Button
                          className="w-full"
                          disabled={!product.price || product.price <= 0}
                          onClick={() => handleBuyNow(product)}
                        >
                          <ShoppingBag className="h-4 w-4 shrink-0" />
                          {product.cta_label || 'Buy Now'}
                        </Button>
                        <Button variant="outline" size="sm" className="w-full" asChild>
                          <Link to={`/product/${product.slug}`}>
                            View Full Details
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        </Button>
                        <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-slate-500">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>UPI, Cards, Net Banking via Razorpay</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<BookOpen className="h-7 w-7" />}
            title="Product Pricing Pending Publication"
            description="Published digital products—including the 5,00,000+ Kids Educational Mega Bundle—will appear here automatically with live INR pricing once published in the Admin Dashboard."
            action={
              <Button variant="outline" asChild>
                <Link to="/shop">Visit Catalog</Link>
              </Button>
            }
          />
        )}
      </div>
    </CompliancePageShell>
  );
}
