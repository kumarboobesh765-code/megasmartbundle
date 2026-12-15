import { useCallback, useEffect, useState } from 'react';
import { Check, Star, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import type { Testimonial } from '@/types';

export function AdminReviewsPage() {
  const { session } = useAuth();
  const token = session?.access_token || '';
  const [reviews, setReviews] = useState<Testimonial[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiRequest<{ reviews: Testimonial[] }>('/admin/reviews', { token });
    setReviews(res.reviews || []);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateReview = async (
    id: string,
    patch: { status?: 'approved' | 'rejected'; is_featured?: boolean }
  ) => {
    await apiRequest(`/admin/reviews/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(patch),
    });
    await load();
  };

  const deleteReview = async (id: string) => {
    await apiRequest(`/admin/reviews/${id}`, { method: 'DELETE', token });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">
          Reviews &amp; Testimonials
        </h1>
        <p className="text-sm text-slate-500">
          Approve genuine customer feedback before it appears on your storefront.
        </p>
      </div>

      <div className="space-y-4">
        {reviews.map((r) => (
          <Card key={r.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-900">{r.customer_name}</span>
                {r.customer_role && <span className="text-xs text-slate-500">• {r.customer_role}</span>}
                <Badge
                  variant={
                    r.status === 'approved'
                      ? 'success'
                      : r.status === 'rejected'
                        ? 'destructive'
                        : 'warning'
                  }
                >
                  {r.status}
                </Badge>
                {r.is_featured && <Badge variant="dark">Featured</Badge>}
              </div>
              <p className="text-xs text-slate-500">
                {r.rating}/5 stars {r.product?.name ? `• ${r.product.name}` : '• Store Review'}
              </p>
              <p className="text-sm text-slate-700">{r.content}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => void updateReview(r.id, { status: 'approved' })}
              >
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void updateReview(r.id, { status: 'rejected' })}
              >
                <X className="h-3.5 w-3.5 text-red-600" />
                Reject
              </Button>
              <Button
                size="sm"
                variant={r.is_featured ? 'default' : 'outline'}
                onClick={() => void updateReview(r.id, { is_featured: !r.is_featured })}
              >
                <Star className="h-3.5 w-3.5" />
                {r.is_featured ? 'Featured' : 'Feature'}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="text-red-600"
                onClick={() => void deleteReview(r.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ))}

        {reviews.length === 0 && (
          <Card className="p-8 text-center text-sm text-slate-500">
            No customer reviews submitted yet.
          </Card>
        )}
      </div>
    </div>
  );
}
