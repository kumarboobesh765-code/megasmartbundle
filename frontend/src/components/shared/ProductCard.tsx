import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, PlaySquare, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { trackAddToCart } from '@/lib/analytics';
import { calculateDiscountPercent, formatINR, getEffectivePrice } from '@/lib/utils';
import type { Product } from '@/types';

export function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { settings } = useStore();

  const discountPct = calculateDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const showComparePrice = settings.show_compare_price !== false;
  const hasDiscount = showComparePrice && discountPct > 0 && product.price !== null;
  const isYoutube = product.slug.includes('youtube') || product.name.toLowerCase().includes('youtube');

  const handleBuyNow = () => {
    addItem(product, 1);
    trackAddToCart(product, 1);
    navigate('/checkout');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.4, delay: index * 0.08, ease: 'easeOut' }}
      className="h-full"
    >
      <Card className="group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
        <Link
          to={`/products/${product.slug}`}
          className="relative block aspect-square w-full overflow-hidden bg-slate-50"
        >
          {product.thumbnail ? (
            <img
              src={product.thumbnail}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : isYoutube ? (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-rose-950 p-6 text-center text-white transition-transform duration-500 group-hover:scale-105">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-600/20 text-rose-400 ring-1 ring-rose-400/30">
                <PlaySquare className="h-7 w-7" />
              </div>
              <span className="rounded-full bg-amber-500/20 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                5,000+ Templates
              </span>
              <p className="mt-2 font-display text-sm font-bold text-white/95">
                Creator Thumbnail Collection
              </p>
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-white to-indigo-50 p-6 text-center transition-transform duration-500 group-hover:scale-105">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 ring-1 ring-amber-300/60">
                <BookOpen className="h-7 w-7" />
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                10 Learning Categories
              </span>
              <p className="mt-2 font-display text-sm font-bold text-slate-800">
                Worksheets, Flashcards &amp; Activities
              </p>
            </div>
          )}

          {hasDiscount && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <Badge variant="success" className="shadow-sm">
                {discountPct}% off
              </Badge>
            </div>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
          <span className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
            Instant Digital Download
          </span>

          <Link
            to={`/products/${product.slug}`}
            className="transition-colors group-hover:text-amber-700"
          >
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-950 sm:text-xl">
              {product.name}
            </h3>
          </Link>

          {product.short_description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {product.short_description}
            </p>
          )}

          <div className="mt-auto pt-5">
            <div className="mb-1 flex flex-wrap items-baseline gap-2">
              {product.price && product.price > 0 ? (
                <>
                  <span className="text-xl font-extrabold text-slate-950">
                    {formatINR(effectivePrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-xs font-medium text-slate-400">
                      MRP <span className="line-through">{formatINR(product.price)}</span>
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs font-semibold text-slate-500">
                  Pricing unavailable
                </span>
              )}
            </div>
            {product.price && product.price > 0 && (
              <p className="mb-3 text-[11px] text-slate-500">Final price · No hidden charges</p>
            )}

            <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link to={`/products/${product.slug}`}>
                  View Details
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </Button>
              <Button
                size="sm"
                className="w-full"
                disabled={!product.price || product.price <= 0}
                onClick={handleBuyNow}
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                Buy Now
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
