-- ==============================================================================
-- 002_rls_policies.sql
-- Row Level Security Policies
-- Principle: Public storefront reads only published catalog & safe settings.
-- Private tables (orders, customers, payments, product_files, email_logs,
-- webhook_events, download_logs) are locked down so browser clients cannot
-- read other customers' records or private storage paths.
-- Privileged operations execute via backend Express server using Service Role.
-- ==============================================================================

-- Helper: check if current authenticated Supabase user is an active admin
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
      AND is_active = true
  );
$$;

-- Explicit schema & table privileges (required when tables are created via SQL Editor)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;
GRANT SELECT ON
  public.store_settings,
  public.product_categories,
  public.products,
  public.product_images,
  public.testimonials,
  public.product_faqs
TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Enable RLS on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.download_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_otp_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_active_admin());

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- admin_users
CREATE POLICY "Admins read own admin record"
  ON public.admin_users FOR SELECT
  USING (auth.uid() = user_id);

-- product_categories (public read active categories; admins manage all)
CREATE POLICY "Public read active categories"
  ON public.product_categories FOR SELECT
  USING (is_active = true OR public.is_active_admin());

CREATE POLICY "Admins manage categories"
  ON public.product_categories FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- products (public read published products; admins manage all)
CREATE POLICY "Public read published products"
  ON public.products FOR SELECT
  USING (status = 'published' OR public.is_active_admin());

CREATE POLICY "Admins manage products"
  ON public.products FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- product_images (public read images of published products; admins manage all)
CREATE POLICY "Public read published product images"
  ON public.product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.status = 'published'
    )
    OR public.is_active_admin()
  );

CREATE POLICY "Admins manage product images"
  ON public.product_images FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- product_files (NEVER publicly readable! Only admins or backend service role)
CREATE POLICY "Admins manage product files"
  ON public.product_files FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- customers, orders, order_items, payments, download_logs, email_logs, webhook_events, order_otp_challenges, audit_logs
-- Strictly admin-only in browser RLS; customer access goes through verified backend endpoints with token/OTP verification
CREATE POLICY "Admins read customers"
  ON public.customers FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read orders"
  ON public.orders FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read order items"
  ON public.order_items FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read payments"
  ON public.payments FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read download logs"
  ON public.download_logs FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read email logs"
  ON public.email_logs FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read webhook events"
  ON public.webhook_events FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins read audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_active_admin());

CREATE POLICY "Admins manage support messages"
  ON public.support_messages FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- testimonials (public read approved only; admins manage all)
CREATE POLICY "Public read approved testimonials"
  ON public.testimonials FOR SELECT
  USING (status = 'approved' OR public.is_active_admin());

CREATE POLICY "Admins manage testimonials"
  ON public.testimonials FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- product_faqs (public read active FAQs for global or published products)
CREATE POLICY "Public read active FAQs"
  ON public.product_faqs FOR SELECT
  USING (
    (is_active = true AND (
      product_id IS NULL OR EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = product_id AND p.status = 'published'
      )
    ))
    OR public.is_active_admin()
  );

CREATE POLICY "Admins manage FAQs"
  ON public.product_faqs FOR ALL
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- store_settings (public read via API/safe columns; admins manage)
CREATE POLICY "Public read store settings"
  ON public.store_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins update store settings"
  ON public.store_settings FOR UPDATE
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());
