import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Card';
import { useCart } from '@/context/CartContext';
import { PREVIEW_PRODUCTS } from '@/data/fallbackCatalog';
import { trackAddToCart } from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import { calculateDiscountPercent, formatINR, getEffectivePrice } from '@/lib/utils';
import type { Product } from '@/types';

export function CartPage() {
  const { items, subtotalPaise, discountPaise, totalPaise, addItem, removeItem, updateQuantity } =
    useCart();
  const [catalog, setCatalog] = useState<Product[]>([]);

  useEffect(() => {
    let active = true;
    apiRequest<{ products: Product[] }>('/products?limit=6')
      .then((res) => {
        if (!active) return;
        const list = res.products || [];
        setCatalog(list.length > 0 ? list : PREVIEW_PRODUCTS);
      })
      .catch(() => {
        if (active) setCatalog(PREVIEW_PRODUCTS);
      });
    return () => {
      active = false;
    };
  }, []);

  const crossSellProducts = catalog.filter(
    (p) =>
      Boolean(p.price && p.price > 0) &&
      !items.some((item) => item.product.id === p.id || item.product.slug === p.slug)
  );

  return (
    <>
      <SeoHead title="Shopping Cart" canonicalPath="/cart" noIndex />
      <div className="container-page py-12">
        <h1 className="font-display text-3xl font-extrabold text-slate-950">Your Cart</h1>

        {items.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<ShoppingBag className="h-7 w-7" />}
              title="Your cart is empty"
              description="Explore our educational and creator digital bundles to get started."
              action={
                <Button asChild>
                  <Link to="/shop">Explore Products</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-8">
              {items.map(({ product, quantity }) => {
                const effective = getEffectivePrice(product.price, product.sale_price);
                return (
                  <Card key={product.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                    <Link
                      to={`/products/${product.slug}`}
                      className="h-40 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-32"
                    >
                      {product.thumbnail ? (
                        <img
                          src={product.thumbnail}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400">
                          Digital
                        </div>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/products/${product.slug}`}
                        className="break-words font-bold text-slate-900 hover:text-amber-700"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">
                        Instant digital download • No shipping required
                      </p>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-bold text-slate-900">{formatINR(effective)}</span>
                        {product.sale_price && product.price && product.sale_price < product.price && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatINR(product.price)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      {product.allow_multiple_quantity ? (
                        <div className="flex items-center rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            className="p-2 text-slate-600 hover:text-slate-900"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2.5 text-sm font-semibold">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            className="p-2 text-slate-600 hover:text-slate-900"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                          Qty: 1
                        </span>
                      )}

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(product.id)}
                        aria-label="Remove item"
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                );
              })}

              {crossSellProducts.length > 0 && (
                <Card className="border-amber-200/80 bg-amber-50/40 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Complete Your Collection
                  </p>
                  <div className="mt-3 space-y-3">
                    {crossSellProducts.map((sug) => {
                      const sugEffective = getEffectivePrice(sug.price, sug.sale_price);
                      const sugDiscount = calculateDiscountPercent(sug.price, sug.sale_price);
                      return (
                        <div
                          key={sug.id}
                          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center"
                        >
                          <Link
                            to={`/products/${sug.slug}`}
                            className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-16 sm:w-20"
                          >
                            {sug.thumbnail ? (
                              <img
                                src={sug.thumbnail}
                                alt={sug.name}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/products/${sug.slug}`}
                              className="block truncate text-sm font-bold text-slate-900 hover:text-amber-700"
                            >
                              {sug.name}
                            </Link>
                            <div className="mt-1 flex flex-wrap items-baseline gap-2">
                              <span className="text-sm font-extrabold text-slate-950">
                                {formatINR(sugEffective)}
                              </span>
                              {sugDiscount > 0 && sug.price && (
                                <>
                                  <span className="text-xs text-slate-400 line-through">
                                    {formatINR(sug.price)}
                                  </span>
                                  <Badge variant="success">{sugDiscount}% off</Badge>
                                </>
                              )}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              addItem(sug, 1);
                              trackAddToCart(sug, 1);
                            }}
                            className="shrink-0"
                          >
                            Add to Cart
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </div>

            <div className="min-w-0 lg:col-span-4">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-slate-950">Order Summary</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Subtotal</dt>
                    <dd className="font-medium text-slate-900">{formatINR(subtotalPaise)}</dd>
                  </div>
                  {discountPaise > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Discount</dt>
                      <dd className="font-semibold">−{formatINR(discountPaise)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-950">
                    <dt>Total Payable</dt>
                    <dd>{formatINR(totalPaise)}</dd>
                  </div>
                </dl>

                <Button size="lg" className="mt-6 w-full" asChild>
                  <Link to="/checkout">
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <p className="mt-3 text-center text-xs text-slate-500">
                  Final price is verified securely on our server before payment.
                </p>
              </Card>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
