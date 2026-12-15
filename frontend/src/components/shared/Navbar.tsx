import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Download, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName } from '@/lib/utils';

export function Navbar() {
  const { settings, categories } = useStore();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const businessName = getDisplayBusinessName(settings.business_name);
  const showCategories = Boolean(settings.show_categories) && categories.length > 0;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [catOpen, setCatOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-slate-200/90 bg-white/95 shadow-soft backdrop-blur-md'
          : 'border-b border-slate-200/60 bg-white/85 backdrop-blur-sm'
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 min-w-0">
          <img
            src={settings.logo_url || '/logo-megasmartbundle.jpg'}
            alt={businessName}
            className="h-10 w-10 rounded-full object-cover ring-1 ring-amber-500/40 shrink-0"
          />
          <div className="min-w-0">
            <span className="block truncate font-display text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">
              {businessName}
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-amber-700 sm:block">
              Smart Choices • Bigger Savings
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          <Link to="/" className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950">
            Home
          </Link>
          <Link to="/shop" className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950">
            Shop
          </Link>

          {showCategories && (
            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                className="flex items-center gap-1 py-2 text-sm font-medium text-slate-700 hover:text-slate-950"
              >
                Categories
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
              {catOpen && (
                <div className="absolute left-0 top-full w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                      onClick={() => setCatOpen(false)}
                      className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-amber-700"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <Link to="/pricing" className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950">
            Pricing
          </Link>
          <Link to="/about-us" className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950">
            About Us
          </Link>
          <Link to="/contact-us" className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-950">
            Contact
          </Link>
          <Link to="/admin" className="text-xs font-semibold text-slate-500 transition-colors hover:text-amber-700">
            Admin
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {searchOpen ? (
            <form onSubmit={handleSearchSubmit} className="hidden items-center gap-1.5 sm:flex">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bundles..."
                autoFocus
                className="h-9 w-44 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => setSearchOpen(false)} aria-label="Close search">
                <X className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex"
              aria-label="Search products"
            >
              <Search className="h-4 w-4" />
            </Button>
          )}

          <Button variant="ghost" size="sm" asChild className="hidden md:inline-flex">
            <Link to="/order-lookup">
              <Download className="h-4 w-4" />
              My Downloads
            </Link>
          </Button>

          <Link
            to="/cart"
            className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="h-4 w-4 text-amber-600" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-600 px-1.5 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-6 pt-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search bundles..."
              className="h-10 flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>

          <div className="flex flex-col space-y-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Home
            </Link>
            <Link
              to="/shop"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Shop All Bundles
            </Link>
            {showCategories &&
              categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-6 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  {cat.name}
                </Link>
              ))}
            <Link
              to="/pricing"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Pricing
            </Link>
            <Link
              to="/order-lookup"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50"
            >
              My Downloads / Order Lookup
            </Link>
            <Link
              to="/about-us"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              About Us
            </Link>
            <Link
              to="/contact-us"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Contact Us
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50"
            >
              Admin Dashboard (Preview)
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
