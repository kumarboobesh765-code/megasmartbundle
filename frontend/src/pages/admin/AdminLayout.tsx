import { Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  ExternalLink,
  FileText,
  FolderTree,
  HelpCircle,
  Inbox,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName } from '@/lib/utils';

export function AdminLayout() {
  const { adminProfile, adminStatus, loading, signOut } = useAuth();
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
      mainRef.current.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname]);

  if (loading || (adminStatus === 'checking' && !adminProfile)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Verifying administrator session...
      </div>
    );
  }

  if (!adminProfile) {
    return <Navigate to="/admin/login" replace />;
  }

  const navItems = [
    { to: '/admin', label: 'Overview', icon: BarChart3, exact: true },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
    { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    ...(settings.show_categories
      ? [{ to: '/admin/categories', label: 'Categories', icon: FolderTree }]
      : []),
    { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
    { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
    { to: '/admin/policies', label: 'Policy Pages', icon: FileText },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const sidebarContent = (
    <div className="flex min-h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={settings.logo_url || '/logo-megasmartbundle.jpg'}
              alt={businessName}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-amber-400/50 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-white truncate">
                {businessName}
              </p>
              <p className="text-[11px] text-amber-400">Admin Console</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-slate-400 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to, item.exact);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-4">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          View Storefront
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <div className="px-3.5 py-1 text-[11px] text-slate-400 truncate">
          {adminProfile.email}
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-950/50 hover:text-red-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-slate-100">
      {/* Desktop Sidebar (independent scroller, hidden scrollbar) */}
      <aside className="no-scrollbar hidden h-full w-64 shrink-0 overflow-y-auto bg-slate-950 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="no-scrollbar h-full w-64 overflow-y-auto bg-slate-950">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content (independent scroller) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <span className="truncate text-xs font-semibold uppercase tracking-wider text-slate-500">
              Role: {adminProfile.role}
            </span>
          </div>
          <Button variant="outline" size="sm" asChild className="shrink-0">
            <Link to="/">Back to Storefront</Link>
          </Button>
        </header>

        <main
          id="admin-main-scroll"
          ref={mainRef}
          style={{ overflowAnchor: 'none' }}
          className="no-scrollbar min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8"
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="min-w-0"
          >
            <Suspense
              fallback={
                <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
                  Loading...
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
