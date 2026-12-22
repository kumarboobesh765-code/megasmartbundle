import { useCallback, useEffect, useState } from 'react';
import { Copy, Edit, Plus, Trash2, Upload } from 'lucide-react';
import { scrollAdminToTop } from '@/components/shared/ScrollToTop';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { PREVIEW_PRODUCTS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import { formatBytes, formatINR, slugify } from '@/lib/utils';
import type { Category, Product, ProductFAQ } from '@/types';

interface EditableProductForm {
  id?: string;
  name: string;
  slug: string;
  subtitle: string;
  headline: string;
  short_description: string;
  full_description: string;
  priceInr: string;
  salePriceInr: string;
  category_id: string;
  thumbnail: string;
  promotional_image: string;
  video_url: string;
  delivery_url: string;
  sample_file_url: string;
  whats_included_text: string;
  benefits_text: string;
  features_text: string;
  how_it_works_text: string;
  specifications: Array<{ label: string; value: string }>;
  file_formats_text: string;
  file_size_label: string;
  file_count: string;
  download_limit: number;
  allow_multiple_quantity: boolean;
  cta_label: string;
  status: 'draft' | 'published' | 'archived';
  is_featured: boolean;
  is_best_seller: boolean;
  meta_title: string;
  meta_description: string;
}

const EMPTY_FORM: EditableProductForm = {
  name: '',
  slug: '',
  subtitle: '',
  headline: '',
  short_description: '',
  full_description: '',
  priceInr: '',
  salePriceInr: '',
  category_id: '',
  thumbnail: '',
  promotional_image: '',
  video_url: '',
  delivery_url: '',
  sample_file_url: '',
  whats_included_text: '',
  benefits_text: '',
  features_text: '',
  how_it_works_text: '',
  specifications: [],
  file_formats_text: '',
  file_size_label: '',
  file_count: '',
  download_limit: 5,
  allow_multiple_quantity: false,
  cta_label: 'Buy Now',
  status: 'draft',
  is_featured: false,
  is_best_seller: false,
  meta_title: '',
  meta_description: '',
};

export function AdminProductsPage() {
  const { session } = useAuth();
  const token = session?.access_token || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState<(Product & { faqs?: ProductFAQ[] }) | null>(null);
  const [form, setForm] = useState<EditableProductForm | null>(null);
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!token) {
      setProducts(PREVIEW_PRODUCTS);
      setCategories([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        apiRequest<{ products: Product[] }>('/admin/products', { token }),
        apiRequest<{ categories: Category[] }>('/admin/categories', { token }),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
    } catch {
      setProducts(PREVIEW_PRODUCTS);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openEditor = (p?: Product) => {
    setMessage(null);
    setError(null);
    if (!p) {
      setEditingProduct(null);
      setForm({ ...EMPTY_FORM, category_id: categories[0]?.id || '' });
      scrollAdminToTop();
      return;
    }
    setEditingProduct(p);
    if (p.id && token) {
      apiRequest<{ product: Product & { faqs?: ProductFAQ[] } }>(`/admin/products/${p.id}`, { token })
        .then((res) => setEditingProduct(res.product))
        .catch(() => {});
    }
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      subtitle: p.subtitle || '',
      headline: p.headline || '',
      short_description: p.short_description || '',
      full_description: p.full_description || '',
      priceInr: p.price !== null && p.price !== undefined ? String(p.price / 100) : '',
      salePriceInr: p.sale_price !== null && p.sale_price !== undefined ? String(p.sale_price / 100) : '',
      category_id: p.category_id || '',
      thumbnail: p.thumbnail || '',
      promotional_image: p.promotional_image || '',
      video_url: p.video_url || '',
      delivery_url: p.delivery_url || '',
      sample_file_url: p.sample_file_url || '',
      whats_included_text: (p.whats_included || []).join('\n'),
      benefits_text: (p.benefits || []).join('\n'),
      features_text: (p.features || []).join('\n'),
      how_it_works_text: (p.how_it_works || []).join('\n'),
      specifications: p.specifications || [],
      file_formats_text: (p.file_formats || []).join(', '),
      file_size_label: p.file_size_label || '',
      file_count: p.file_count !== null && p.file_count !== undefined ? String(p.file_count) : '',
      download_limit: p.download_limit || 5,
      allow_multiple_quantity: Boolean(p.allow_multiple_quantity),
      cta_label: p.cta_label || 'Buy Now',
      status: p.status || 'draft',
      is_featured: Boolean(p.is_featured),
      is_best_seller: Boolean(p.is_best_seller),
      meta_title: p.meta_title || '',
      meta_description: p.meta_description || '',
    });
    scrollAdminToTop();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const toLines = (txt: string) =>
        txt
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

      const pricePaise = form.priceInr.trim() ? Math.round(Number(form.priceInr) * 100) : null;
      const salePricePaise = form.salePriceInr.trim()
        ? Math.round(Number(form.salePriceInr) * 100)
        : null;

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        subtitle: form.subtitle.trim() || null,
        headline: form.headline.trim() || null,
        short_description: form.short_description.trim() || null,
        full_description: form.full_description.trim() || null,
        price: pricePaise,
        sale_price: salePricePaise,
        category_id: form.category_id || null,
        thumbnail: form.thumbnail.trim() || null,
        promotional_image: form.promotional_image.trim() || null,
        video_url: form.video_url.trim() || null,
        delivery_url: form.delivery_url.trim() || null,
        sample_file_url: form.sample_file_url.trim() || null,
        whats_included: toLines(form.whats_included_text),
        benefits: toLines(form.benefits_text),
        features: toLines(form.features_text),
        how_it_works: toLines(form.how_it_works_text),
        specifications: form.specifications.filter((s) => s.label.trim() && s.value.trim()),
        file_formats: form.file_formats_text
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
        file_size_label: form.file_size_label.trim() || null,
        file_count: form.file_count.trim() ? Number(form.file_count) : null,
        download_limit: Number(form.download_limit) || 5,
        allow_multiple_quantity: form.allow_multiple_quantity,
        cta_label: form.cta_label.trim() || 'Buy Now',
        status: form.status,
        is_featured: form.is_featured,
        is_best_seller: form.is_best_seller,
        meta_title: form.meta_title.trim() || null,
        meta_description: form.meta_description.trim() || null,
      };

      const res = form.id
        ? await apiRequest<{ product: Product }>(`/admin/products/${form.id}`, {
            method: 'PUT',
            token,
            body: JSON.stringify(payload),
          })
        : await apiRequest<{ product: Product }>('/admin/products', {
            method: 'POST',
            token,
            body: JSON.stringify(payload),
          });

      setMessage('Product saved successfully.');
      await loadData();
      // Keep editor open with saved product ID so admin can immediately upload files
      setForm((prev) => (prev ? { ...prev, id: res.product.id } : null));
      setEditingProduct(res.product);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (file: File, isPrimary: boolean) => {
    if (!form?.id) {
      setError('Save the product first before uploading images.');
      return;
    }
    setUploadingImage(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('isPrimary', String(isPrimary));
      const res = await apiRequest<{ image: { image_url: string } }>(
        `/admin/products/${form.id}/images`,
        {
          method: 'POST',
          token,
          body: fd,
        }
      );
      if (isPrimary) {
        setForm((prev) => (prev ? { ...prev, thumbnail: res.image.image_url } : null));
      }
      await loadData();
      const updated = await apiRequest<{ product: Product }>(`/admin/products/${form.id}`, { token });
      setEditingProduct(updated.product);
      setMessage('Product image uploaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadDigitalFile = async (file: File) => {
    if (!form?.id) {
      setError('Save the product first before uploading downloadable files.');
      return;
    }
    setUploadingFile(true);
    setError(null);
    try {
      const urlRes = await apiRequest<{ signedUrl: string; storagePath: string }>(
        `/admin/products/${form.id}/files/upload-url`,
        {
          method: 'POST',
          token,
          body: JSON.stringify({
            filename: file.name,
            fileSize: file.size,
            mimeType: file.type || 'application/octet-stream',
          }),
        }
      );

      // Upload directly to private Supabase Storage signed URL (supports multi-GB files without Node RAM buffering)
      const putRes = await fetch(urlRes.signedUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error('Direct storage upload failed');
      }

      const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
      await apiRequest(`/admin/products/${form.id}/files`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          storagePath: urlRes.storagePath,
          originalFilename: file.name,
          displayName: file.name,
          fileFormat: ext,
          fileSize: file.size,
          mimeType: file.type || 'application/octet-stream',
          isActive: true,
        }),
      });

      const updated = await apiRequest<{ product: Product }>(`/admin/products/${form.id}`, { token });
      setEditingProduct(updated.product);
      await loadData();
      setMessage(`Uploaded private file: ${file.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!form?.id) return;
    await apiRequest(`/admin/product-files/${fileId}`, { method: 'DELETE', token });
    const updated = await apiRequest<{ product: Product & { faqs?: ProductFAQ[] } }>(
      `/admin/products/${form.id}`,
      { token }
    );
    setEditingProduct(updated.product);
    await loadData();
  };

  const handleAddFaq = async () => {
    if (!form?.id || !faqQ.trim() || !faqA.trim()) return;
    await apiRequest('/admin/faqs', {
      method: 'POST',
      token,
      body: JSON.stringify({
        product_id: form.id,
        question: faqQ.trim(),
        answer: faqA.trim(),
      }),
    });
    setFaqQ('');
    setFaqA('');
    const updated = await apiRequest<{ product: Product & { faqs?: ProductFAQ[] } }>(
      `/admin/products/${form.id}`,
      { token }
    );
    setEditingProduct(updated.product);
  };

  const handleDeleteFaq = async (faqId: string) => {
    if (!form?.id) return;
    await apiRequest(`/admin/faqs/${faqId}`, { method: 'DELETE', token });
    const updated = await apiRequest<{ product: Product & { faqs?: ProductFAQ[] } }>(
      `/admin/products/${form.id}`,
      { token }
    );
    setEditingProduct(updated.product);
  };

  const handleTogglePublish = async (p: Product) => {
    setError(null);
    try {
      await apiRequest(`/admin/products/${p.id}/publish`, {
        method: 'POST',
        token,
        body: JSON.stringify({ publish: p.status !== 'published' }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change publish status');
    }
  };

  const handleDuplicate = async (p: Product) => {
    await apiRequest(`/admin/products/${p.id}/duplicate`, { method: 'POST', token });
    await loadData();
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await apiRequest(`/admin/products/${p.id}`, { method: 'DELETE', token });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete product');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950">Products</h1>
          <p className="text-sm text-slate-500">
            Create, edit, upload private digital bundles, and publish products independently.
          </p>
        </div>
        <Button onClick={() => openEditor()}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {message}
        </div>
      )}

      {/* Editor Modal/Card */}
      {form && (
        <Card className="p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="min-w-0 break-words font-display text-xl font-bold text-slate-950">
              {form.id ? `Edit: ${form.name}` : 'New Digital Product'}
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setForm(null)} className="shrink-0">
              Close Editor
            </Button>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            {/* Basic Info */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Product Name *</label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((prev) =>
                      prev
                        ? {
                            ...prev,
                            name,
                            slug: prev.id ? prev.slug : slugify(name),
                          }
                        : null
                    );
                  }}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">URL Slug *</label>
                <Input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Headline</label>
                <Input
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pricing & Publishing */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Original Price (INR ₹)
                </label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="e.g., 999"
                  value={form.priceInr}
                  onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Selling Price (INR ₹)
                </label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Optional discounted price"
                  value={form.salePriceInr}
                  onChange={(e) => setForm({ ...form, salePriceInr: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as 'draft' | 'published' | 'archived' })
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Download Limit</label>
                <Input
                  type="number"
                  min={1}
                  value={form.download_limit}
                  onChange={(e) => setForm({ ...form, download_limit: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                />
                Featured on Homepage
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.allow_multiple_quantity}
                  onChange={(e) => setForm({ ...form, allow_multiple_quantity: e.target.checked })}
                />
                Allow Multiple Licenses
              </label>
            </div>

            {/* Admin-Only Delivery Link & Optional Free Sample */}
            <div className="grid gap-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Private Google Drive Delivery URL (Admin-only, sent ONLY after payment)
                </label>
                <Input
                  type="url"
                  placeholder="https://drive.google.com/drive/folders/..."
                  value={form.delivery_url}
                  onChange={(e) => setForm({ ...form, delivery_url: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Public Free Sample URL (Optional preview file shown on product page)
                </label>
                <Input
                  type="url"
                  placeholder="https://..."
                  value={form.sample_file_url}
                  onChange={(e) => setForm({ ...form, sample_file_url: e.target.value })}
                />
              </div>
            </div>

            {/* Descriptions */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Short Description</label>
                <Textarea
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Description</label>
                <Textarea
                  value={form.full_description}
                  onChange={(e) => setForm({ ...form, full_description: e.target.value })}
                />
              </div>
            </div>

            {/* Content Lists */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  What’s Included (one per line)
                </label>
                <Textarea
                  value={form.whats_included_text}
                  onChange={(e) => setForm({ ...form, whats_included_text: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Benefits / Why Choose (one per line)
                </label>
                <Textarea
                  value={form.benefits_text}
                  onChange={(e) => setForm({ ...form, benefits_text: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Features (one per line)
                </label>
                <Textarea
                  value={form.features_text}
                  onChange={(e) => setForm({ ...form, features_text: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  How It Works (one step per line)
                </label>
                <Textarea
                  value={form.how_it_works_text}
                  onChange={(e) => setForm({ ...form, how_it_works_text: e.target.value })}
                />
              </div>
            </div>

            {/* File specs & SEO */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  File Formats (comma-separated)
                </label>
                <Input
                  placeholder="PDF, ZIP"
                  value={form.file_formats_text}
                  onChange={(e) => setForm({ ...form, file_formats_text: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">File Size Label</label>
                <Input
                  placeholder="e.g., 4.2 GB"
                  value={form.file_size_label}
                  onChange={(e) => setForm({ ...form, file_size_label: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">File Count</label>
                <Input
                  type="number"
                  min={0}
                  value={form.file_count}
                  onChange={(e) => setForm({ ...form, file_count: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">CTA Button Label</label>
                <Input
                  value={form.cta_label}
                  onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">SEO Meta Title</label>
                <Input
                  value={form.meta_title}
                  onChange={(e) => setForm({ ...form, meta_title: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">SEO Meta Description</label>
                <Input
                  value={form.meta_description}
                  onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
                />
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Product Details'}
            </Button>
          </form>

          {/* Media & Private Files Upload Section (available after product exists) */}
          {form.id && (
            <div className="mt-8 grid gap-6 border-t border-slate-200 pt-8 lg:grid-cols-2">
              {/* Images */}
              <div className="min-w-0 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Product Images (Public Media)</h3>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? 'Uploading...' : 'Upload Thumbnail'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadImage(f, true);
                      }}
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Add Gallery Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadImage(f, false);
                      }}
                    />
                  </label>
                </div>

                {editingProduct?.images && editingProduct.images.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-2">
                    {editingProduct.images.map((img) => (
                      <img
                        key={img.id}
                        src={img.image_url}
                        alt={img.alt_text || 'Product'}
                        className="h-16 w-20 rounded-lg border border-slate-200 object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Private Digital Files */}
              <div className="min-w-0 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Private Downloadable Files (product-files bucket)
                </h3>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingFile ? 'Uploading File...' : 'Upload ZIP / PDF / Resource'}
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadDigitalFile(f);
                    }}
                  />
                </label>

                <div className="space-y-2 pt-2">
                  {(editingProduct?.files ?? []).map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-semibold text-slate-900">
                          {f.display_name || f.original_filename}
                        </p>
                        <p className="text-slate-500">
                          {f.file_format} • {formatBytes(f.file_size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteFile(f.id)}
                        className="shrink-0 text-red-600 hover:text-red-800"
                        title="Delete file"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {(!editingProduct?.files || editingProduct.files.length === 0) && (
                    <p className="text-xs text-slate-500">No downloadable files attached yet.</p>
                  )}
                </div>
              </div>

              {/* Product FAQs */}
              <div className="space-y-3 lg:col-span-2 border-t border-slate-100 pt-6">
                <h3 className="text-sm font-bold text-slate-900">Product-Specific FAQs</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Question"
                    value={faqQ}
                    onChange={(e) => setFaqQ(e.target.value)}
                  />
                  <Input
                    placeholder="Answer"
                    value={faqA}
                    onChange={(e) => setFaqA(e.target.value)}
                  />
                </div>
                <Button type="button" size="sm" variant="outline" onClick={() => void handleAddFaq()}>
                  <Plus className="h-3.5 w-3.5" />
                  Add FAQ
                </Button>
                <div className="space-y-2">
                  {(editingProduct?.faqs ?? []).map((f) => (
                    <div
                      key={f.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 break-words">
                        <p className="font-bold text-slate-900">{f.question}</p>
                        <p className="mt-0.5 text-slate-600">{f.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteFaq(f.id)}
                        className="ml-2 shrink-0 text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Products Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Pricing</th>
                <th className="px-6 py-3">Files</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="min-w-[180px] px-6 py-4">
                      <p className="break-words font-bold text-slate-900">{p.name}</p>
                      <p className="break-all text-xs text-slate-500">/{p.slug}</p>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-600">
                      {p.category?.name || '—'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs">
                      {p.price ? (
                        <div>
                          <span className="font-bold text-slate-900">
                            {formatINR(p.sale_price || p.price)}
                          </span>
                          {p.sale_price && p.sale_price < p.price && (
                            <span className="ml-1.5 text-slate-400 line-through">
                              {formatINR(p.price)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <Badge variant="warning">Price Not Set</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-600">
                      {p.files?.length ?? 0} file{(p.files?.length ?? 0) === 1 ? '' : 's'}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Badge variant={p.status === 'published' ? 'success' : 'secondary'}>
                        {p.status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleTogglePublish(p)}
                        >
                          {p.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => openEditor(p)} title="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => void handleDuplicate(p)}
                          title="Duplicate"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => void handleDelete(p)}
                          title="Delete"
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
