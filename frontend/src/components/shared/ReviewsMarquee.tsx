import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { Testimonial } from '@/types';

function ReviewCard({ review }: { review: Testimonial }) {
  return (
    <Card className="flex w-[290px] shrink-0 flex-col justify-between border-slate-200/90 bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevated sm:w-[340px] sm:p-6">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex gap-1 text-amber-500" aria-label={`${review.rating} out of 5 stars`}>
            {Array.from({ length: review.rating }).map((_, idx) => (
              <Star key={idx} className="h-4 w-4 fill-current" />
            ))}
          </div>
          {review.verified_order_id && (
            <Badge variant="success">Verified Purchase</Badge>
          )}
        </div>

        {review.title && (
          <h3 className="mb-1.5 break-words text-sm font-bold text-slate-950">{review.title}</h3>
        )}
        <p className="break-words text-sm leading-relaxed text-slate-700">“{review.content}”</p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate font-bold text-slate-900">{review.customer_name}</p>
          {review.customer_role && (
            <span className="truncate text-[11px] text-slate-500">{review.customer_role}</span>
          )}
        </div>
        <p className="mt-1 text-slate-500">
          {review.product?.slug ? (
            <Link
              to={`/product/${review.product.slug}`}
              className="font-medium text-amber-700 hover:underline"
            >
              {review.product.name}
            </Link>
          ) : review.product?.name ? (
            review.product.name
          ) : null}
          {review.product?.name ? ' • ' : ''}
          {new Date(review.created_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>
      </div>
    </Card>
  );
}

export function ReviewsMarquee({ testimonials }: { testimonials: Testimonial[] }) {
  if (testimonials.length === 0) return null;

  const loopItems = [...testimonials, ...testimonials];

  return (
    <div className="marquee-wrapper relative">
      <div className="relative overflow-hidden py-2">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-white to-transparent sm:w-16" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-white to-transparent sm:w-16" />

        <div className="animate-marquee gap-5 px-4">
          {loopItems.map((review, index) => (
            <ReviewCard key={`${review.id}-${index}`} review={review} />
          ))}
        </div>
      </div>
    </div>
  );
}
