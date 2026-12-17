import { useCallback, useEffect, useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { scrollAdminToTop } from '@/components/shared/ScrollToTop';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import {
  PREVIEW_GENERAL_FAQS,
  PREVIEW_PRODUCT_FAQS,
  PREVIEW_PRODUCTS,
} from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import type { Product, ProductFAQ } from '@/types';

export function AdminFaqsPage() {
  const { session } = useAuth();
  const token = session?.access_token || '';

  const [faqs, setFaqs] = useState<ProductFAQ[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productId, setProductId] = useState<string>('');
  const [faqGroup, setFaqGroup] = useState<string>('general');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      setProducts(PREVIEW_PRODUCTS);
      setFaqs([
        ...PREVIEW_GENERAL_FAQS,
        ...(PREVIEW_PRODUCT_FAQS['kids-educational-bundle'] || []),
        ...(PREVIEW_PRODUCT_FAQS['youtube-thumbnail-bundle'] || []),
      ]);
      return;
    }
    try {
      const [faqRes, prodRes] = await Promise.all([
        apiRequest<{ faqs: ProductFAQ[] }>('/admin/faqs', { token }),
        apiRequest<{ products: Product[] }>('/admin/products', { token }),
      ]);
      setFaqs(faqRes.faqs || []);
      setProducts(prodRes.products || []);
    } catch {
      setProducts(PREVIEW_PRODUCTS);
      setFaqs(PREVIEW_GENERAL_FAQS);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setProductId('');
    setFaqGroup('general');
    setQuestion('');
    setAnswer('');
    setDisplayOrder(0);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!token) {
      setError('Connect backend & Supabase Admin session to save database changes.');
      return;
    }
    try {
      const payload = {
        product_id: productId || null,
        faq_group: faqGroup,
        question: question.trim(),
        answer: answer.trim(),
        display_order: Number(displayOrder) || 0,
        is_active: true,
      };
      if (editingId) {
        await apiRequest(`/admin/faqs/${editingId}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        setMessage('FAQ updated.');
      } else {
        await apiRequest('/admin/faqs', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        setMessage('FAQ created.');
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save FAQ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    await apiRequest(`/admin/faqs/${id}`, { method: 'DELETE', token });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">FAQ Management</h1>
        <p className="text-sm text-slate-500">
          Create, edit, and assign FAQs to General Store, Kids Educational Bundle, or YouTube Thumbnail Bundle.
        </p>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}

      <Card className="p-6">
        <h2 className="mb-4 text-base font-bold text-slate-950">
          {editingId ? 'Edit FAQ' : 'Add FAQ'}
        </h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assign to Product
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="">General Store FAQ</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Group Tag</label>
              <select
                value={faqGroup}
                onChange={(e) => setFaqGroup(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="general">General</option>
                <option value="kids">Kids Educational Bundle</option>
                <option value="youtube">YouTube Thumbnail Bundle</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Display Order</label>
              <Input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
              />
            </div>
          </div>

          <Input
            required
            placeholder="FAQ Question *"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <Textarea
            required
            placeholder="Verified answer *"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />

          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              <Plus className="h-4 w-4" />
              {editingId ? 'Update FAQ' : 'Add FAQ'}
            </Button>
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        {faqs.map((f) => (
          <Card key={f.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{f.faq_group || 'general'}</Badge>
                {f.product?.name && <Badge>{f.product.name}</Badge>}
              </div>
              <p className="break-words text-sm font-bold text-slate-950">{f.question}</p>
              <p className="break-words text-xs leading-relaxed text-slate-600">{f.answer}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  setEditingId(f.id);
                  setProductId(f.product_id || '');
                  setFaqGroup(f.faq_group || 'general');
                  setQuestion(f.question);
                  setAnswer(f.answer);
                  setDisplayOrder(f.display_order || 0);
                  scrollAdminToTop();
                }}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="text-red-600"
                onClick={() => void handleDelete(f.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
