import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, ShoppingBag, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCart } from '@/context/CartContext';
import { calculateDiscountPercent, formatINR, getEffectivePrice } from '@/lib/utils';
import type { Product } from '@/types';

export function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const discountPct = calculateDiscountPercent(product.price, product.sale_price);
  const effectivePrice = getEffectivePrice(product.price, product.sale_price);
  const hasDiscount = discountPct > 0 && product.price !== null;

  const handleBuyNow = () => {
    addItem(product, 1);
    navigate('/checkout');
  };

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevated">
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100"
      >
        {product.thumbnail ? (
          <img
            src={product.thumbnail}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50/70 p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-soft text-indigo-600">
              <BookOpen className="h-6 w-6" />
            </div>
            <span className="line-clamp-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {product.category?.name || 'Digital Resource'}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_best_seller && (
            <Badge variant="dark" className="shadow-sm">
              <Sparkles className="h-3 w-3 text-amber-400" />
              Best Seller
            </Badge>
          )}
          {hasDiscount && (
            <Badge variant="success" className="shadow-sm">
              {discountPct}% OFF
            </Badge>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {product.category && (
          <Link
            to={`/shop?category=${encodeURIComponent(product.category.slug)}`}
            className="mb-1.5 w-fit text-xs font-semibold uppercase tracking-wider text-indigo-600 hover:underline"
          >
            {product.category.name}
          </Link>
        )}

        <Link to={`/product/${product.slug}`} className="group-hover:text-indigo-700 transition-colors">
          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900">
            {product.name}
          </h3>
        </Link>

        {product.short_description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
            {product.short_description}
          </p>
        )}

        <div className="mt-auto pt-5">
          <div className="mb-4 flex items-baseline gap-2.5">
            {product.price && product.price > 0 ? (
              <>
                <span className="text-xl font-extrabold text-slate-900">
                  {formatINR(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span className="text-sm font-medium text-slate-400 line-through">
                    {formatINR(product.price)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-sm font-semibold text-slate-500">Price configured by admin</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="outline" size="sm" asChild className="w-full">
              <Link to={`/product/${product.slug}`}>
                View Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              size="sm"
              className="w-full"
              disabled={!product.price || product.price <= 0}
              onClick={handleBuyNow}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Buy Now
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
