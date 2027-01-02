import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { HelmetProvider } from 'react-helmet-async';
import { Layout } from '@/components/shared/Layout';
import { ScrollToTop } from '@/components/shared/ScrollToTop';
import { trackPageView } from '@/lib/analytics';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { StoreProvider } from '@/context/StoreContext';
import { AboutPage } from '@/pages/AboutPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { ContactPage } from '@/pages/ContactPage';
import { DisclaimerPage } from '@/pages/DisclaimerPage';
import { FaqPage } from '@/pages/FaqPage';
import { HomePage } from '@/pages/HomePage';
import { LicencePage } from '@/pages/LicencePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OrderAccessPage } from '@/pages/OrderAccessPage';
import { OrderLookupPage } from '@/pages/OrderLookupPage';
import { PaymentFailedPage } from '@/pages/PaymentFailedPage';
import { PaymentSuccessPage } from '@/pages/PaymentSuccessPage';
import { PolicyPage } from '@/pages/PolicyPage';
import { PricingPage } from '@/pages/PricingPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { ShopPage } from '@/pages/ShopPage';

// Lazy-load admin bundle for fast public storefront initial load
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('@/pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminFaqsPage = lazy(() =>
  import('@/pages/admin/AdminFaqsPage').then((m) => ({ default: m.AdminFaqsPage }))
);
const AdminPoliciesPage = lazy(() =>
  import('@/pages/admin/AdminPoliciesPage').then((m) => ({ default: m.AdminPoliciesPage }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminProductsPage = lazy(() =>
  import('@/pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminEnquiriesPage = lazy(() =>
  import('@/pages/admin/AdminEnquiriesPage').then((m) => ({ default: m.AdminEnquiriesPage }))
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminReviewsPage = lazy(() =>
  import('@/pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
      Loading...
    </div>
  );
}

function AnalyticsPageTracker() {
  const location = useLocation();
  const lastLocationRef = useRef<string | null>(null);

  useEffect(() => {
    const fullPath = `${location.pathname}${location.search}`;
    if (lastLocationRef.current === fullPath) return;
    lastLocationRef.current = fullPath;
    trackPageView(fullPath);
  }, [location.pathname, location.search]);

  return null;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HelmetProvider>
        <StoreProvider>
          <AuthProvider>
            <CartProvider>
              <BrowserRouter>
                <ScrollToTop />
                <AnalyticsPageTracker />
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    {/* Admin Routes */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<AdminOverviewPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="enquiries" element={<AdminEnquiriesPage />} />
                      <Route path="customers" element={<AdminCustomersPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                      <Route path="faqs" element={<AdminFaqsPage />} />
                      <Route path="reviews" element={<AdminReviewsPage />} />
                      <Route path="policies" element={<AdminPoliciesPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                    </Route>

                  {/* Public Storefront Routes */}
                  <Route
                    path="/*"
                    element={
                      <Layout>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/shop" element={<ShopPage />} />
                          <Route path="/product/:slug" element={<ProductDetailPage />} />
                          <Route path="/products/:slug" element={<ProductDetailPage />} />
                          <Route path="/cart" element={<CartPage />} />
                          <Route path="/checkout" element={<CheckoutPage />} />
                          <Route path="/payment/success" element={<PaymentSuccessPage />} />
                          <Route path="/payment/failed" element={<PaymentFailedPage />} />
                          <Route path="/my-orders" element={<OrderLookupPage />} />
                          <Route path="/order-lookup" element={<OrderLookupPage />} />
                          <Route path="/my-downloads" element={<OrderLookupPage />} />
                          <Route path="/order/:secureToken" element={<OrderAccessPage />} />
                          <Route path="/faq" element={<FaqPage />} />
                          <Route path="/about" element={<AboutPage />} />
                          <Route path="/about-us" element={<AboutPage />} />
                          <Route path="/contact" element={<ContactPage />} />
                          <Route path="/contact-us" element={<ContactPage />} />
                          <Route path="/pricing" element={<PricingPage />} />
                          <Route path="/licence" element={<LicencePage />} />
                          <Route path="/disclaimer" element={<DisclaimerPage />} />
                          <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
                          <Route path="/terms-and-conditions" element={<PolicyPage type="terms" />} />
                          <Route path="/refund-policy" element={<PolicyPage type="refund" />} />
                          <Route path="/delivery-policy" element={<PolicyPage type="delivery" />} />
                          <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                      </Layout>
                    }
                  />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </StoreProvider>
    </HelmetProvider>
    </MotionConfig>
  );
}

export default App;
