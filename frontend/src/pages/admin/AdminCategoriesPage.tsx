import { useCallback, useEffect, useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { scrollAdminToTop } from '@/components/shared/ScrollToTop';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { slugify } from '@/lib/utils';
import type { Category } from '@/types';

export function AdminCategoriesPage() {
  const { session } = useAuth();
  const token = session?.access_token || '';

  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiRequest<{ categories: Category[] }>('/admin/categories', { token });
    setCategories(res.categories || []);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setImageUrl('');
    setDisplayOrder(0);
    setIsActive(true);
  };

  const startEdit = (c: Category) => {
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description || '');
    setImageUrl(c.image_url || '');
    setDisplayOrder(c.display_order || 0);
    setIsActive(c.is_active !== false);
    scrollAdminToTop();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || null,
        image_url: imageUrl.trim() || null,
        display_order: Number(displayOrder) || 0,
        is_active: isActive,
      };
      if (editingId) {
        await apiRequest(`/admin/categories/${editingId}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/admin/categories', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category');
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/categories/${id}`, { method: 'DELETE', token });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete category');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">Categories</h1>
        <p className="text-sm text-slate-500">Organize your digital catalog with expandable categories.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card className="p-6">
        <h2 className="mb-4 text-base font-bold text-slate-950">
          {editingId ? 'Edit Category' : 'Add Category'}
        </h2>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <Input
            required
            placeholder="Category Name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editingId) setSlug(slugify(e.target.value));
            }}
          />
          <Input
            required
            placeholder="url-slug"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
          />
          <Input
            placeholder="Image URL (optional)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
          <Input
            type="number"
            placeholder="Display Order"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
          />
          <div className="sm:col-span-2">
            <Textarea
              placeholder="Category description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active on storefront
          </label>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            )}
            <Button type="submit">
              <Plus className="h-4 w-4" />
              {editingId ? 'Update Category' : 'Add Category'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-6 py-3">Category</th>
                <th className="whitespace-nowrap px-6 py-3">Slug</th>
                <th className="whitespace-nowrap px-6 py-3">Status</th>
                <th className="whitespace-nowrap px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap px-6 py-3.5 font-semibold text-slate-900">{c.name}</td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-xs text-slate-500">{c.slug}</td>
                  <td className="whitespace-nowrap px-6 py-3.5">
                    <Badge variant={c.is_active ? 'success' : 'secondary'}>
                      {c.is_active ? 'Active' : 'Hidden'}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-right space-x-1">
                    <Button size="icon" variant="ghost" onClick={() => startEdit(c)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() => void handleDelete(c.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
