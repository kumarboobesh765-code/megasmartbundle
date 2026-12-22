import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, PackageSearch, Search, X } from 'lucide-react';
import { ProductCard } from '@/components/shared/ProductCard';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useStore } from '@/context/StoreContext';
import { PREVIEW_PRODUCTS } from '@/data/fallbackCatalog';
import { apiRequest } from '@/lib/api';
import type { Product } from '@/types';

export function ShopPage() {
  const { settings, categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const showCategories = Boolean(settings.show_categories) && categories.length > 0;

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const category = showCategories ? searchParams.get('category') || '' : '';
  const featured = searchParams.get('featured') === 'true';
  const bestSeller = searchParams.get('bestSeller') === 'true';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = Number(searchParams.get('page') || '1');

  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (search) qs.set('search', search);
        if (category) qs.set('category', category);
        if (featured) qs.set('featured', 'true');
        if (bestSeller) qs.set('bestSeller', 'true');
        if (sort) qs.set('sort', sort);
        if (minPrice) qs.set('minPrice', minPrice);
        if (maxPrice) qs.set('maxPrice', maxPrice);
        qs.set('page', String(page));
        qs.set('limit', '12');

        const res = await apiRequest<{ products: Product[]; total: number }>(
          `/products?${qs.toString()}`
        );
        if (!active) return;
        const dbList = res.products || [];
        if (dbList.length === 0 && !search && !category && !minPrice && !maxPrice) {
          setProducts(PREVIEW_PRODUCTS);
          setTotal(PREVIEW_PRODUCTS.length);
        } else {
          setProducts(dbList);
          setTotal(res.total || 0);
        }
      } catch {
        if (!active) return;
        const filtered = PREVIEW_PRODUCTS.filter((p) => {
          if (!search) return true;
          const q = search.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            (p.short_description || '').toLowerCase().includes(q)
          );
        });
        setProducts(filtered);
        setTotal(filtered.length);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [search, category, featured, bestSeller, sort, minPrice, maxPrice, page]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setLocalSearch('');
    setSearchParams({});
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('search', localSearch.trim() || null);
  };

  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <>
      <SeoHead
        title="Shop Digital Bundles"
        description="Explore our digital collections at MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle."
        canonicalPath="/shop"
      />

      <div className="border-b border-slate-200 bg-white py-10">
        <div className="container-page">
          <h1 className="font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
            Digital Bundles Store
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Explore our downloadable digital collections with instant delivery after Razorpay payment verification.
          </p>

          {/* Search & Sort Bar */}
          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 max-w-md gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Search digital bundles..."
                  className="pl-10"
                />
              </div>
              <Button type="submit">Search</Button>
            </form>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={(e) => updateParam('minPrice', e.target.value || null)}
                  className="w-24 h-10"
                />
                <span className="text-slate-400">–</span>
                <Input
                  type="number"
                  min={0}
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={(e) => updateParam('maxPrice', e.target.value || null)}
                  className="w-24 h-10"
                />
              </div>

              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                aria-label="Sort products"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Optional Category Filters (hidden when show_categories is false) */}
          {(showCategories || search || featured || bestSeller || minPrice || maxPrice) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {showCategories && (
                <>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
                    <Filter className="h-3.5 w-3.5" />
                    Categories:
                  </span>
                  <button
                    type="button"
                    onClick={() => updateParam('category', null)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      !category
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    All
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => updateParam('category', cat.slug === category ? null : cat.slug)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        category === cat.slug
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </>
              )}

              {(search || category || featured || bestSeller || minPrice || maxPrice) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Product Grid */}
      <section className="py-12">
        <div className="container-page">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              {[1, 2].map((i) => (
                <Card key={i} className="p-5 space-y-4">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-10 w-full" />
                </Card>
              ))}
            </div>
          ) : products.length > 0 ? (
            <>
              <p className="mb-6 text-sm text-slate-500">
                Showing {products.length} of {total} digital bundle{total === 1 ? '' : 's'}
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                {products.map((product, idx) => (
                  <ProductCard key={product.id} product={product} index={idx} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.set('page', String(page - 1));
                      setSearchParams(next);
                      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    }}
                  >
                    Previous
                  </Button>
                  <span className="px-3 text-sm font-medium text-slate-600">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.set('page', String(page + 1));
                      setSearchParams(next);
                      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                    }}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={<PackageSearch className="h-7 w-7" />}
              title="No products match your search"
              description="Try clearing your search or price filters to see all available bundles."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear All Filters
                </Button>
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
