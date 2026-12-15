import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Download, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName } from '@/lib/utils';

export function Navbar() {
  const { settings, categories } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [catOpen, setCatOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          {settings.logo_url ? (
            <img
              src={settings.logo_url}
              alt={businessName}
              className="h-9 w-auto object-contain"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary,#1E293B)] text-sm font-extrabold text-white">
              {businessName.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'DS'}
            </div>
          )}
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            {businessName}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          <Link to="/" className="text-sm font-medium text-slate-700 hover:text-slate-950">
            Home
          </Link>
          <Link to="/shop" className="text-sm font-medium text-slate-700 hover:text-slate-950">
            Shop
          </Link>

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
            {catOpen && categories.length > 0 && (
              <div className="absolute left-0 top-full w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    onClick={() => setCatOpen(false)}
                    className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/pricing" className="text-sm font-medium text-slate-700 hover:text-slate-950">
            Pricing
          </Link>
          <Link to="/about-us" className="text-sm font-medium text-slate-700 hover:text-slate-950">
            About Us
          </Link>
          <Link to="/contact-us" className="text-sm font-medium text-slate-700 hover:text-slate-950">
            Contact
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {searchOpen ? (
            <form onSubmit={handleSearchSubmit} className="hidden items-center gap-1.5 sm:flex">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bundles, worksheets..."
                autoFocus
                className="h-9 w-48 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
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
            className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            aria-label="Shopping Cart"
          >
            <ShoppingBag className="h-4 w-4 text-indigo-600" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white">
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
              placeholder="Search products..."
              className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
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
              Shop All Products
            </Link>
            {categories.map((cat) => (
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
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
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
              Contact
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
