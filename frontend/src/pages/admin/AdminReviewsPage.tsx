import { useCallback, useEffect, useState } from 'react';
import { Check, Edit, Star, Trash2, X } from 'lucide-react';
import { scrollAdminToTop } from '@/components/shared/ScrollToTop';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { PREVIEW_TESTIMONIALS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import type { Testimonial } from '@/types';

export function AdminReviewsPage() {
  const { session } = useAuth();
  const token = session?.access_token || '';
  const [reviews, setReviews] = useState<Testimonial[]>([]);
  const [editing, setEditing] = useState<Testimonial | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      setReviews(PREVIEW_TESTIMONIALS);
      return;
    }
    try {
      const res = await apiRequest<{ reviews: Testimonial[] }>('/admin/reviews', { token });
      setReviews(res.reviews || []);
    } catch {
      setReviews(PREVIEW_TESTIMONIALS);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateReview = async (
    id: string,
    patch: {
      status?: 'approved' | 'rejected';
      is_featured?: boolean;
      title?: string | null;
      content?: string;
      rating?: number;
      customer_name?: string;
    }
  ) => {
    if (!token) return;
    await apiRequest(`/admin/reviews/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(patch),
    });
    setEditing(null);
    await load();
  };

  const deleteReview = async (id: string) => {
    if (!token) return;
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
          Approve, edit, feature, reject, or delete genuine customer feedback.
        </p>
      </div>

      {editing && (
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-950">Edit Review</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              value={editing.customer_name}
              onChange={(e) => setEditing({ ...editing, customer_name: e.target.value })}
              placeholder="Customer name"
            />
            <Input
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              placeholder="Review title"
            />
          </div>
          <Textarea
            value={editing.content}
            onChange={(e) => setEditing({ ...editing, content: e.target.value })}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() =>
                void updateReview(editing.id, {
                  customer_name: editing.customer_name,
                  title: editing.title || null,
                  content: editing.content,
                })
              }
            >
              Save Changes
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <div className="space-y-4">
        {reviews.map((r) => (
          <Card key={r.id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="break-words font-bold text-slate-900">{r.customer_name}</span>
                {r.customer_role && <span className="text-xs text-slate-500">• {r.customer_role}</span>}
                {r.verified_order_id && <Badge variant="success">Verified Purchase</Badge>}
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
              {r.title && <p className="break-words text-sm font-semibold text-slate-900">{r.title}</p>}
              <p className="break-words text-sm text-slate-700">{r.content}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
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
                size="icon"
                variant="ghost"
                onClick={() => {
                  setEditing(r);
                  scrollAdminToTop();
                }}
                title="Edit"
              >
                <Edit className="h-4 w-4" />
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
            Be among the first to share your experience with MegaSmartBundle. No customer reviews submitted yet.
          </Card>
        )}
      </div>
    </div>
  );
}
