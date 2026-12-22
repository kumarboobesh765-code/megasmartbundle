-- >>> 001_initial_schema.sql
-- ==============================================================================
-- 001_initial_schema.sql
-- Digital Products E-Commerce Platform â€” Core PostgreSQL Schema
-- Currency: INR (integer paise for exact arithmetic with Razorpay)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. profiles (mirrors auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. admin_users (server-verified admin access)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'editor')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. product_categories
CREATE TABLE IF NOT EXISTS public.product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_categories_slug ON public.product_categories(slug);
CREATE INDEX IF NOT EXISTS idx_product_categories_active ON public.product_categories(is_active, display_order);

CREATE TRIGGER trg_product_categories_updated_at
  BEFORE UPDATE ON public.product_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. products
-- price & sale_price stored in integer paise (INR * 100). Nullable when in draft before admin configures pricing.
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  subtitle TEXT,
  headline TEXT,
  short_description TEXT,
  full_description TEXT,
  price INTEGER CHECK (price IS NULL OR price >= 0),
  sale_price INTEGER CHECK (sale_price IS NULL OR sale_price >= 0),
  category_id UUID REFERENCES public.product_categories(id) ON DELETE SET NULL,
  thumbnail TEXT,
  promotional_image TEXT,
  video_url TEXT,
  whats_included JSONB NOT NULL DEFAULT '[]'::jsonb,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  specifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  how_it_works JSONB NOT NULL DEFAULT '[]'::jsonb,
  file_formats TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  file_size_label TEXT,
  file_count INTEGER CHECK (file_count IS NULL OR file_count >= 0),
  download_limit INTEGER NOT NULL DEFAULT 5 CHECK (download_limit >= 1),
  allow_multiple_quantity BOOLEAN NOT NULL DEFAULT false,
  cta_label TEXT NOT NULL DEFAULT 'Buy Now',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_best_seller BOOLEAN NOT NULL DEFAULT false,
  meta_title TEXT,
  meta_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_sale_price_lte_price CHECK (
    sale_price IS NULL OR price IS NULL OR sale_price <= price
  ),
  CONSTRAINT chk_published_has_price CHECK (
    status <> 'published' OR (price IS NOT NULL AND price > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(status, is_featured);
CREATE INDEX IF NOT EXISTS idx_products_best_seller ON public.products(status, is_best_seller);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. product_images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path TEXT,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, display_order);

-- 6. product_files (private storage references)
CREATE TABLE IF NOT EXISTS public.product_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  display_name TEXT,
  file_format TEXT NOT NULL,
  file_size BIGINT NOT NULL CHECK (file_size >= 0),
  mime_type TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_files_product ON public.product_files(product_id, is_active, display_order);

-- 7. customers
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);

CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total_amount INTEGER NOT NULL CHECK (total_amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'authorized', 'paid', 'failed', 'refunded')),
  razorpay_order_id TEXT UNIQUE,
  access_token_hash TEXT UNIQUE,
  checkout_token_hash TEXT UNIQUE,
  access_token_expires_at TIMESTAMPTZ,
  accepted_terms_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_razorpay_order_id ON public.orders(razorpay_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_access_token_hash ON public.orders(access_token_hash);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. order_items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  product_slug TEXT NOT NULL,
  thumbnail TEXT,
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  unit_sale_price INTEGER CHECK (unit_sale_price IS NULL OR unit_sale_price >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  line_total INTEGER NOT NULL CHECK (line_total >= 0),
  download_limit INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items(product_id);

-- 10. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_order_id TEXT NOT NULL,
  razorpay_signature TEXT,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_status TEXT NOT NULL DEFAULT 'created' CHECK (payment_status IN ('created', 'authorized', 'captured', 'paid', 'failed', 'refunded')),
  payment_method TEXT,
  failure_reason TEXT,
  raw_payload JSONB,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_razorpay_order ON public.payments(razorpay_order_id);

-- 11. download_logs
CREATE TABLE IF NOT EXISTS public.download_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_file_id UUID NOT NULL REFERENCES public.product_files(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL CHECK (status IN ('issued', 'denied', 'expired', 'limit_reached')),
  signed_url_expires_at TIMESTAMPTZ,
  ip_address TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_download_logs_order_file ON public.download_logs(order_id, product_file_id, status);
CREATE INDEX IF NOT EXISTS idx_download_logs_customer ON public.download_logs(customer_id);

-- 12. testimonials
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_role TEXT,
  rating SMALLINT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  verified_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_status ON public.testimonials(status, is_featured);
CREATE INDEX IF NOT EXISTS idx_testimonials_product ON public.testimonials(product_id, status);

CREATE TRIGGER trg_testimonials_updated_at
  BEFORE UPDATE ON public.testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. product_faqs (product_id NULL = global store FAQ)
CREATE TABLE IF NOT EXISTS public.product_faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_faqs_product ON public.product_faqs(product_id, is_active, display_order);

-- 14. store_settings (singleton row)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL DEFAULT '[Your Business Name]',
  tagline TEXT NOT NULL DEFAULT 'Curated Digital Learning & Productivity Resources',
  logo_url TEXT,
  favicon_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#1E293B',
  secondary_color TEXT NOT NULL DEFAULT '#4F46E5',
  accent_color TEXT NOT NULL DEFAULT '#F59E0B',
  background_color TEXT NOT NULL DEFAULT '#FAF9F6',
  contact_email TEXT NOT NULL DEFAULT 'megasmartbundle@gmail.com',
  support_phone TEXT,
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  razorpay_key_id TEXT,
  email_from_name TEXT NOT NULL DEFAULT 'MegaSmartBundle',
  email_from_address TEXT NOT NULL DEFAULT 'orders@megasmartbundle.com',
  download_expiry_minutes INTEGER NOT NULL DEFAULT 15 CHECK (download_expiry_minutes BETWEEN 1 AND 1440),
  default_download_limit INTEGER NOT NULL DEFAULT 5 CHECK (default_download_limit >= 1),
  max_upload_size_mb INTEGER NOT NULL DEFAULT 2048 CHECK (max_upload_size_mb >= 10),
  privacy_policy TEXT,
  terms_and_conditions TEXT,
  refund_policy TEXT,
  delivery_policy TEXT,
  about_content TEXT,
  seo_default_title TEXT,
  seo_default_description TEXT,
  ga4_measurement_id TEXT,
  gtm_container_id TEXT,
  meta_pixel_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 15. email_logs
CREATE TABLE IF NOT EXISTS public.email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  email_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  resend_message_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed')),
  error_message TEXT,
  idempotency_key TEXT UNIQUE,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_logs_order ON public.email_logs(order_id);

-- 16. webhook_events
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  signature_valid BOOLEAN NOT NULL DEFAULT false,
  payload JSONB NOT NULL,
  processed BOOLEAN NOT NULL DEFAULT false,
  processing_error TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_order ON public.webhook_events(razorpay_order_id);

-- 17. order_otp_challenges (email verification for /order-lookup & /my-downloads)
CREATE TABLE IF NOT EXISTS public.order_otp_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_otp_email ON public.order_otp_challenges(email, created_at DESC);

-- 18. audit_logs (sensitive admin actions & reconciliation)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- 19. support_messages (contact form submissions)
CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  order_number TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- >>> 002_rls_policies.sql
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


-- >>> 003_storage_setup.sql
-- ==============================================================================
-- 003_storage_setup.sql
-- Supabase Storage Buckets & Policies
-- 1. product-files (PRIVATE): stores downloadable digital bundles, PDFs, ZIPs
-- 2. product-media (PUBLIC): stores product thumbnails, gallery images, logos
-- ==============================================================================

-- Private bucket for digital products (NEVER public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-files',
  'product-files',
  false,
  NULL, -- Uses your Supabase project tier's maximum file size limit automatically
  ARRAY[
    'application/zip',
    'application/x-zip-compressed',
    'application/octet-stream',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.ms-excel',
    'application/vnd.ms-powerpoint',
    'application/x-rar-compressed',
    'application/x-7z-compressed',
    'text/plain',
    'text/csv'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false;

-- Public bucket for product thumbnails, category images, store logo & favicon
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-media',
  'product-media',
  true,
  10485760, -- 10 MB per image
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/x-icon',
    'image/vnd.microsoft.icon'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true;

-- Storage policies for product-files (PRIVATE: only active admins or backend Service Role)
CREATE POLICY "Admins upload product files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'product-files' AND public.is_active_admin());

CREATE POLICY "Admins read product files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-files' AND public.is_active_admin());

CREATE POLICY "Admins update product files"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'product-files' AND public.is_active_admin());

CREATE POLICY "Admins delete product files"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'product-files' AND public.is_active_admin());

-- Storage policies for product-media (PUBLIC read; admin write)
CREATE POLICY "Public read product media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-media');

CREATE POLICY "Admins manage product media"
  ON storage.objects FOR ALL
  USING (bucket_id = 'product-media' AND public.is_active_admin())
  WITH CHECK (bucket_id = 'product-media' AND public.is_active_admin());


-- >>> 004_seed_initial_data.sql
-- ==============================================================================
-- 004_seed_initial_data.sql
-- Seeds default store settings, initial categories, global FAQs, and the
-- Seed store defaults and initial Kids Educational Mega Bundle in DRAFT status
-- without inventing any selling price, file size, file count, or fake reviews.
-- ==============================================================================

-- 1. Store Settings (singleton row with editable placeholders)
INSERT INTO public.store_settings (
  business_name,
  tagline,
  primary_color,
  secondary_color,
  accent_color,
  background_color,
  contact_email,
  email_from_name,
  email_from_address,
  download_expiry_minutes,
  default_download_limit,
  max_upload_size_mb,
  about_content,
  privacy_policy,
  terms_and_conditions,
  refund_policy,
  delivery_policy,
  seo_default_title,
  seo_default_description
)
SELECT
  'MegaSmartBundle',
  'Smart Digital Resources for Learning & Creating',
  '#1E293B',
  '#4F46E5',
  '#F59E0B',
  '#FAF9F6',
  'megasmartbundle@gmail.com',
  'MegaSmartBundle',
  'orders@megasmartbundle.com',
  15,
  5,
  2048,
  'We curate and deliver original downloadable educational bundles and creative template resources designed for parents, educators, and content creators.',
  'We collect only the customer name, email address, and mobile number necessary to process your digital order, verify payments via Razorpay, and deliver secure download links. We do not sell or share your personal data with third parties.',
  'All products sold on this platform are digital downloads. Purchasing a product grants a personal or classroom non-transferable licence as specified on our Licence & Usage page. Redistribution or commercial resale is prohibited.',
  'We offer a 30-day no-questions-asked refund policy on digital product purchases. Email megasmartbundle@gmail.com with your Order ID for refund assistance.',
  'Upon successful Razorpay payment verification, your digital download link appears on the Order Confirmation page and is emailed to your checkout email address. No physical item will be shipped.',
  'MegaSmartBundle â€” Smart Digital Resources for Learning & Creating',
  'Explore original digital bundles including Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle with instant digital delivery.'
WHERE NOT EXISTS (SELECT 1 FROM public.store_settings);

-- 2. Initial Product Categories
INSERT INTO public.product_categories (name, slug, description, display_order, is_active)
VALUES
  ('Educational Bundles', 'educational-bundles', 'Comprehensive multi-topic learning packs for kids, parents, and teachers.', 1, true),
  ('Worksheets', 'worksheets', 'Printable practice sheets for preschool, maths, English, science, and creativity.', 2, true),
  ('Learning Books', 'learning-books', 'Downloadable activity guides and structured reading materials.', 3, true),
  ('Digital Planners', 'digital-planners', 'Study planners, reward charts, habit trackers, and daily organisers.', 4, true),
  ('Learning Resources', 'learning-resources', 'Flashcards, Montessori tools, STEM kits, and classroom aids.', 5, true),
  ('Other Digital Products', 'other-digital-products', 'Templates, creative packs, and additional downloadable resources.', 6, true)
ON CONFLICT (slug) DO NOTHING;

-- 3. Initial Product: Kids Educational Mega Bundle
-- Seeded as 'draft' with price/file specs NULL so the business owner sets real pricing and uploads real files in /admin/products.
INSERT INTO public.products (
  name,
  slug,
  subtitle,
  headline,
  short_description,
  full_description,
  price,
  sale_price,
  category_id,
  whats_included,
  benefits,
  features,
  specifications,
  how_it_works,
  file_formats,
  file_size_label,
  file_count,
  download_limit,
  allow_multiple_quantity,
  cta_label,
  status,
  is_featured,
  is_best_seller,
  meta_title,
  meta_description
)
SELECT
  'Kids Educational Mega Bundle',
  'kids-educational-mega-bundle',
  'Printable Worksheets, Flashcards, Activities & Learning Resources',
  'Give Your Child a World of Learning!',
  'Make learning fun, creative and engaging with our massive collection of educational resources for kids.',
  'Make learning fun, creative and engaging with our massive collection of educational resources for kids. Explore an extensive collection of worksheets, activities, puzzles, flashcards, colouring resources and learning materials designed to make everyday learning enjoyable. Notice: This is a 100% digital downloadable product â€” no physical item will be shipped.',
  NULL, -- Admin sets actual price before publishing
  NULL, -- Admin sets optional discounted price
  (SELECT id FROM public.product_categories WHERE slug = 'educational-bundles' LIMIT 1),
  '[
    "Early Learning & Preschool Worksheets",
    "Maths & Number Practice",
    "English Grammar & Vocabulary",
    "Science & Nature Activities",
    "Colouring & Creative Worksheets",
    "Brain Games & Logical Reasoning",
    "General Knowledge & Geography",
    "Montessori & STEM Activities",
    "Flashcards, Puzzles & Printable Games",
    "Reward Charts & Learning Planners"
  ]'::jsonb,
  '[
    "Extensive educational resources.",
    "Fun and engaging learning activities.",
    "Supports creativity and problem-solving.",
    "Suitable for home learning and classroom activities.",
    "Convenient digital resources.",
    "Learn at your own pace."
  ]'::jsonb,
  '[
    "Instant digital access after verified payment",
    "Organised by subject and age-friendly topics",
    "Ready to print at home or view on tablets",
    "No physical shipping required"
  ]'::jsonb,
  '[]'::jsonb,
  '[
    "Select the Kids Educational Mega Bundle.",
    "Complete your secure payment.",
    "Receive your digital download.",
    "Download and start learning."
  ]'::jsonb,
  ARRAY[]::TEXT[],
  NULL, -- Admin configures actual file size
  NULL, -- Admin configures actual file count
  5,
  false,
  'Get Your Bundle Now',
  'draft',
  false,
  false,
  'Kids Educational Mega Bundle | MegaSmartBundle',
  'Make learning fun, creative and engaging with our collection of kids worksheets, flashcards, puzzles, STEM activities, and printable games.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.products WHERE slug = 'kids-educational-mega-bundle'
);

-- 4. Global Store FAQs (product_id IS NULL)
INSERT INTO public.product_faqs (product_id, question, answer, display_order, is_active)
SELECT NULL, q, a, ord, true
FROM (VALUES
  ('How do I receive my purchase?', 'Immediately after your Razorpay payment is verified, you are redirected to your Order Confirmation page with instant download buttons. We also email a secure order-access link to your verified email address.', 1),
  ('Is this a physical product?', 'No. All products in our store are 100% downloadable digital resources. No physical books, CDs, or packages will be shipped to your address.', 2),
  ('How do I download my files?', 'Click the Download button next to any file on your confirmation or order access page. Each click generates a fresh, private temporary download link for safe transfer.', 3),
  ('Can I download the files again?', 'Yes. You can revisit your emailed access link or use the Order Lookup page with email OTP verification to generate fresh temporary download links within your product''s download limit.', 4),
  ('What payment methods are supported?', 'We process payments securely via Razorpay, supporting UPI, Debit Cards, Credit Cards, Net Banking, and supported digital wallets.', 5),
  ('What happens if my payment fails?', 'If a payment fails or is cancelled, no digital files are unlocked and you can retry immediately. If any amount was debited during an interrupted attempt, Razorpay automatically reconciles or refunds it to your source account.', 6),
  ('How can I contact support?', 'You can reach us anytime via the Contact page or by emailing our support address listed in the footer with your Order ID.', 7)
) AS v(q, a, ord)
WHERE NOT EXISTS (SELECT 1 FROM public.product_faqs WHERE product_id IS NULL);


-- >>> 005_compliance_fields.sql
-- ==============================================================================
-- 005_compliance_fields.sql
-- Adds configurable business & Razorpay verification fields to store_settings
-- ==============================================================================

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS business_email TEXT,
  ADD COLUMN IF NOT EXISTS business_address TEXT,
  ADD COLUMN IF NOT EXISTS website_url TEXT,
  ADD COLUMN IF NOT EXISTS support_hours TEXT DEFAULT 'Monday to Saturday, 10:00 AM â€“ 6:00 PM IST',
  ADD COLUMN IF NOT EXISTS support_response_time TEXT DEFAULT 'Within 24 business hours';


-- >>> 006_megasmartbundle_upgrade.sql
-- ==============================================================================
-- 006_megasmartbundle_upgrade.sql
-- MegaSmartBundle Brand Config, 2-Product Catalog, Category Visibility Toggle,
-- Review Titles, Editable Policy Statuses, and Comprehensive Verified FAQs
-- ==============================================================================

-- 1. Extend store_settings for navigation/category visibility and policy publishing state
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS show_categories BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS policy_statuses JSONB NOT NULL DEFAULT '{
    "about": "published",
    "contact": "published",
    "pricing": "published",
    "terms": "draft",
    "privacy": "draft",
    "refund": "draft",
    "delivery": "draft"
  }'::jsonb;

-- 2. Extend testimonials with review title
ALTER TABLE public.testimonials
  ADD COLUMN IF NOT EXISTS title TEXT;

-- 3. Extend product_faqs with category label ('general' | 'product')
ALTER TABLE public.product_faqs
  ADD COLUMN IF NOT EXISTS faq_group TEXT NOT NULL DEFAULT 'general';

-- 4. Update store_settings with confirmed MegaSmartBundle details (no invented legal IDs)
UPDATE public.store_settings
SET
  business_name = 'MegaSmartBundle',
  tagline = 'Smart Digital Resources for Learning & Creating',
  logo_url = '/logo-megasmartbundle.jpg',
  favicon_url = '/logo-megasmartbundle.jpg',
  primary_color = '#0F172A',
  secondary_color = '#D97706',
  accent_color = '#F59E0B',
  background_color = '#FAF9F6',
  business_email = 'megasmartbundle@gmail.com',
  contact_email = 'megasmartbundle@gmail.com',
  support_phone = '+91 97313 59085',
  business_address = 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka â€“ 560047, India',
  website_url = 'https://megasmartbundle.com',
  support_hours = '9:00 AM â€“ 10:00 PM IST',
  support_response_time = 'Within 24 hours',
  email_from_name = 'MegaSmartBundle',
  show_categories = false,
  about_content = 'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, India. All products sold on this website are original works created by MegaSmartBundle, currently featuring the Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle.',
  seo_default_title = 'MegaSmartBundle â€” Smart Digital Resources for Learning & Creating',
  seo_default_description = 'Discover original digital bundles created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle.'
WHERE id IS NOT NULL;

-- 5. Update Product 1: Kids Educational Mega Bundle
UPDATE public.products
SET
  name = 'Kids Educational Mega Bundle',
  slug = 'kids-educational-mega-bundle',
  subtitle = 'Printable Worksheets, Flashcards, Puzzles & Creative Learning Pack',
  headline = 'Give Your Child a World of Creative & Engaging Learning!',
  short_description = 'A huge collection of printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories â€” delivered instantly online.',
  full_description = 'Make learning fun and engaging at home or in the classroom. The Kids Educational Mega Bundle is a large collection of printable learning resources created by MegaSmartBundle, organised into 10 easy-to-browse categories. Print what you need, when you need it â€” perfect for daily practice, holidays, homeschooling and classroom activities.',
  is_featured = true,
  is_best_seller = false,
  cta_label = 'Buy Now',
  meta_title = 'Kids Educational Mega Bundle | MegaSmartBundle',
  meta_description = 'Explore the Kids Educational Mega Bundle with printable worksheets, maths & English activities, flashcards, puzzles, and colouring pages.'
WHERE slug IN ('kids-educational-mega-bundle', 'kids-educational-bundle');

-- 6. Seed Product 2: 5,000+ YouTube Thumbnail Bundle (draft with price NULL until admin sets real INR price)
INSERT INTO public.products (
  name,
  slug,
  subtitle,
  headline,
  short_description,
  full_description,
  price,
  sale_price,
  category_id,
  whats_included,
  benefits,
  features,
  how_it_works,
  file_formats,
  download_limit,
  allow_multiple_quantity,
  cta_label,
  status,
  is_featured,
  is_best_seller,
  meta_title,
  meta_description
)
SELECT
  '5,000+ YouTube Thumbnail Bundle',
  'youtube-thumbnail-bundle',
  'Editable Creator Thumbnail Templates Across Multiple Niches',
  'Design High-Impact YouTube Thumbnails in Minutes',
  'A curated digital collection of 5,000+ YouTube thumbnail templates spanning multiple content niches to help creators save design time and maintain a consistent channel look.',
  'Speed up your YouTube publishing workflow with the 5,000+ YouTube Thumbnail Bundle from MegaSmartBundle. Built for video creators, educators, vloggers, gamers, tech reviewers, and marketers, this digital bundle provides ready-to-customise thumbnail layouts across popular nichesâ€”delivered digitally right after verified payment with zero physical shipping.',
  NULL,
  NULL,
  (SELECT id FROM public.product_categories WHERE slug = 'other-digital-products' LIMIT 1),
  '[
    "5,000+ organised YouTube thumbnail template layouts",
    "Multi-niche coverage (Tech, Education, Gaming, Vlogs, Finance & Business)",
    "Bold typography and high-contrast visual compositions",
    "Ready-to-customise thumbnail structures for faster publishing"
  ]'::jsonb,
  '[
    "Save hours designing thumbnails from scratch for every upload",
    "Maintain clean, eye-catching channel branding across videos",
    "Instant digital access after verified online payment",
    "Reusable across your upcoming YouTube video releases"
  ]'::jsonb,
  '[
    "100% digital download â€” no physical shipping involved",
    "Organised by creator niche for quick browsing",
    "Customisable text, colours, and visual elements (supported software configured by admin)"
  ]'::jsonb,
  '[
    "Select the 5,000+ YouTube Thumbnail Bundle.",
    "Complete secure online payment via Razorpay.",
    "Receive instant digital download access on-screen and by email.",
    "Download, customise for your channel, and publish."
  ]'::jsonb,
  ARRAY[]::TEXT[],
  5,
  false,
  'Buy Now',
  'draft',
  true,
  true,
  '5,000+ YouTube Thumbnail Bundle | MegaSmartBundle',
  'Save design time with 5,000+ editable YouTube thumbnail templates across tech, education, gaming, vlogs, and business niches.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.products WHERE slug = 'youtube-thumbnail-bundle'
);

-- 7. Refresh General & Product-Specific FAQs (non-fabricated, editable in Admin)
DELETE FROM public.product_faqs WHERE product_id IS NULL;

INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
VALUES
  (NULL, 'general', 'What products do you sell?', 'MegaSmartBundle currently offers two original digital bundles: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle.', 1, true),
  (NULL, 'general', 'Are your products digital?', 'Yes. All products sold on MegaSmartBundle are 100% downloadable digital files. No physical books, CDs, or printed parcels are shipped.', 2, true),
  (NULL, 'general', 'How do I purchase?', 'Choose a product, click Buy Now or Add to Cart, enter your name, email, and mobile number at checkout, accept the store terms, and complete payment securely via Razorpay.', 3, true),
  (NULL, 'general', 'Which payment methods are supported?', 'Payments are processed via Razorpay Checkout, supporting UPI, Credit Cards, Debit Cards, Net Banking, and supported digital wallets.', 4, true),
  (NULL, 'general', 'How do I receive my purchase?', 'Immediately after Razorpay payment verification, your confirmation page displays download buttons for your files, and a secure access link is sent to your email address.', 5, true),
  (NULL, 'general', 'Can I download my products again?', 'Yes. You can use the Order Access link in your confirmation email or visit the Order Lookup page to verify your email with a one-time code and download again within your order''s download limit.', 6, true),
  (NULL, 'general', 'What if I lose my download link?', 'Open My Orders, enter your email and Order ID, verify the one-time code and your Google Drive link will be shown again. You can also contact us on email or WhatsApp.', 7, true),
  (NULL, 'general', 'What if payment succeeds but download access is missing?', 'Check your spam/promotions folder for the confirmation email, or try Order Lookup with the email used at checkout. If access is still missing, contact megasmartbundle@gmail.com or +91 9731359085 with your payment reference.', 8, true),
  (NULL, 'general', 'How do I contact support?', 'Email megasmartbundle@gmail.com, call +91 9731359085 during working hours (9:00 AM â€“ 10:00 PM), or submit an enquiry on our Contact Us page.', 9, true);

-- Kids Educational Bundle FAQs
INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT id, 'kids', q, a, ord, true
FROM public.products,
(VALUES
  ('What does the bundle include?', 'It includes preschool & early learning worksheets, maths & number practice, English grammar & vocabulary, science & nature activities, colouring pages, puzzles, flashcards, brain games, Montessori/STEM activities, and reward charts.', 1),
  ('What age groups is it suitable for?', 'The collection spans early preschool foundations through primary-school practice levels so parents and educators can select age-appropriate sheets.', 2),
  ('What file formats are included?', 'Exact file formats and file specifications are shown in the Specifications section once uploaded and verified by the store administrator.', 3),
  ('Can I print the worksheets?', 'Yes. Printable worksheets and activity sheets are designed for home printing or tablet viewing as permitted by your personal or classroom license.', 4),
  ('How do I access the files?', 'After verified payment, click Download on the confirmation screen or via the secure link emailed to you to save the files directly to your computer, tablet, or phone.', 5),
  ('Can teachers use these resources?', 'Classroom and personal usage terms are defined by the store owner in the Terms & Conditions and product details.', 6)
) AS v(q, a, ord)
WHERE slug = 'kids-educational-bundle'
AND NOT EXISTS (SELECT 1 FROM public.product_faqs pf WHERE pf.product_id = public.products.id);

-- YouTube Thumbnail Bundle FAQs
INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT id, 'youtube', q, a, ord, true
FROM public.products,
(VALUES
  ('What is included?', 'The bundle includes a structured collection of ready-to-edit YouTube thumbnail templates across popular niches such as tech, education, gaming, vlogs, and business.', 1),
  ('How many thumbnails are included?', 'The collection is marketed as 5,000+ YouTube thumbnail templates; exact downloadable archive details appear in the product specifications once uploaded.', 2),
  ('Are the templates editable?', 'Yes, the templates are designed to be customised with your own video titles, colours, and channel branding.', 3),
  ('Which software is supported?', 'Exact compatible software formats (such as Canva or Photoshop files) are listed in the product specifications once finalised by MegaSmartBundle.', 4),
  ('Can I use the thumbnails for my YouTube channel?', 'Usage permissions for personal channels, client channels, and redistribution rules are specified in our Terms & Conditions once confirmed by the business owner.', 5),
  ('What are the usage rights?', 'Personal and commercial usage rights as well as redistribution restrictions are governed by MegaSmartBundle''s Terms & Conditions.', 6)
) AS v(q, a, ord)
WHERE slug = 'youtube-thumbnail-bundle'
AND NOT EXISTS (SELECT 1 FROM public.product_faqs pf WHERE pf.product_id = public.products.id);


-- >>> 007_thumbnails_reviews_refund.sql
-- ==============================================================================
-- 007_thumbnails_reviews_refund.sql
-- Sets default product thumbnails and updates policy baseline (superseded by 008).
-- Fake/unverified reviews removed per Razorpay KYC compliance.
-- ==============================================================================

-- 1. Attach product thumbnails
UPDATE public.products
SET thumbnail = '/kids-educational-bundle.jpg'
WHERE slug IN ('kids-educational-bundle', 'kids-educational-mega-bundle');

UPDATE public.products
SET thumbnail = '/youtube-thumbnail-bundle.jpg'
WHERE slug IN ('youtube-thumbnail-bundle', 'youtube-thumbnail-template-bundle');



-- >>> 008_razorpay_compliance_v2.sql
-- ==============================================================================
-- 008_razorpay_compliance_v2.sql
-- Full Razorpay KYC re-review compliance migration:
-- - Operator & Grievance Officer details (Guruprasad, Ejipura, Bengaluru)
-- - 30-day refund policy & digital delivery policy updates
-- - Product 1 renamed to "Kids Educational Mega Bundle" (/products/kids-educational-mega-bundle)
-- - Product 2 updated to "5,000+ YouTube Thumbnail Template Bundle" (/products/youtube-thumbnail-template-bundle)
-- - Private delivery_url (Google Drive) + optional public sample_file_url
-- - Column-level security preventing direct anon/authenticated reads of delivery_url
-- - Deletes unverified seeded testimonials so Reviews show only verified paid buyers
-- - Clears promotional highlight flags & updates verified FAQs
-- ==============================================================================

-- 1. Extend store_settings for single-source-of-truth compliance metadata
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS owner_name TEXT NOT NULL DEFAULT 'Guruprasad',
  ADD COLUMN IF NOT EXISTS grievance_officer_name TEXT NOT NULL DEFAULT 'Guruprasad',
  ADD COLUMN IF NOT EXISTS grievance_officer_email TEXT NOT NULL DEFAULT 'megasmartbundle@gmail.com',
  ADD COLUMN IF NOT EXISTS grievance_officer_phone TEXT NOT NULL DEFAULT '+91 97313 59085',
  ADD COLUMN IF NOT EXISTS show_compare_price BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS policies_last_updated TEXT DEFAULT '22 December 2026';

-- 2. Extend products with admin-only delivery_url (Google Drive) and optional public sample_file_url
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS delivery_url TEXT,
  ADD COLUMN IF NOT EXISTS sample_file_url TEXT;

-- 3. Extend orders for audited 30-day refund handling
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS refund_reason TEXT;

-- 4. Never expose delivery_url directly to anon or authenticated browser clients
REVOKE SELECT ON public.products FROM anon, authenticated;
GRANT SELECT (
  id,
  name,
  slug,
  subtitle,
  headline,
  short_description,
  full_description,
  price,
  sale_price,
  category_id,
  thumbnail,
  promotional_image,
  video_url,
  sample_file_url,
  whats_included,
  benefits,
  features,
  specifications,
  how_it_works,
  file_formats,
  file_size_label,
  file_count,
  download_limit,
  allow_multiple_quantity,
  cta_label,
  status,
  is_featured,
  is_best_seller,
  meta_title,
  meta_description,
  created_at,
  updated_at
) ON public.products TO anon, authenticated;

-- 5. Remove all unverified / seeded placeholder testimonials
DELETE FROM public.testimonials
WHERE verified_order_id IS NULL;

-- 6. Update store_settings with confirmed MegaSmartBundle compliance details
UPDATE public.store_settings
SET
  business_name = 'MegaSmartBundle',
  tagline = 'Smart Digital Resources for Learning & Creating',
  owner_name = 'Guruprasad',
  logo_url = '/logo-megasmartbundle.jpg',
  favicon_url = '/logo-megasmartbundle.jpg',
  primary_color = '#0F172A',
  secondary_color = '#D97706',
  accent_color = '#F59E0B',
  background_color = '#FAF9F6',
  business_email = 'megasmartbundle@gmail.com',
  contact_email = 'megasmartbundle@gmail.com',
  support_phone = '+91 97313 59085',
  business_address = 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka â€“ 560047, India',
  website_url = 'https://megasmartbundle.com',
  support_hours = '9:00 AM â€“ 10:00 PM IST',
  support_response_time = 'Within 24 hours',
  grievance_officer_name = 'Guruprasad',
  grievance_officer_email = 'megasmartbundle@gmail.com',
  grievance_officer_phone = '+91 97313 59085',
  show_compare_price = true,
  show_categories = false,
  policies_last_updated = '22 December 2026',
  email_from_name = 'MegaSmartBundle',
  email_from_address = COALESCE(NULLIF(email_from_address, ''), 'orders@megasmartbundle.com'),
  policy_statuses = '{
    "about": {"published": true},
    "contact": {"published": true},
    "pricing": {"published": true},
    "terms": {"published": true},
    "privacy": {"published": true},
    "refund": {"published": true},
    "delivery": {"published": true},
    "licence": {"published": true},
    "disclaimer": {"published": true},
    "faq": {"published": true}
  }'::jsonb,
  refund_policy = 'We offer a 30-day no-questions-asked refund policy on all digital product purchases. To request a refund within 30 days of purchase, email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID. Refunds are initiated within 2 working days, and Razorpay typically credits the amount back to your original payment method within 5â€“7 working days depending on your bank. Upon refund, download access and licence rights terminate.',
  delivery_policy = 'All products on MegaSmartBundle are digital downloads. Nothing is shipped and there are no shipping charges. After your payment is verified via Razorpay, your Google Drive download link (and/or secure order download portal) appears immediately on screen and is emailed to your checkout email address within 1 hour at most.',
  about_content = 'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, Karnataka, India. Every product sold on this website is an original digital work created by MegaSmartBundle, currently offering the Kids Educational Mega Bundle and the 5,000+ YouTube Thumbnail Template Bundle.',
  seo_default_title = 'MegaSmartBundle â€” Smart Digital Resources for Learning & Creating',
  seo_default_description = 'Original digital products created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle with instant digital delivery.'
WHERE id IS NOT NULL;

-- 7. Update Product 1: Kids Educational Mega Bundle (INR 199, MRP INR 299)
UPDATE public.products
SET
  name = 'Kids Educational Mega Bundle',
  slug = 'kids-educational-mega-bundle',
  subtitle = 'Printable Worksheets, Activities, Flashcards, Puzzles & Colouring Pages',
  headline = 'Printable Learning Resources Across 10 Categories',
  short_description = 'A huge collection of printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories â€” delivered instantly online.',
  full_description = 'Make learning fun and engaging at home or in the classroom. The Kids Educational Mega Bundle is a large collection of printable learning resources created by MegaSmartBundle, organised into 10 easy-to-browse categories. Print what you need, when you need it â€” perfect for daily practice, holidays, homeschooling and classroom activities.',
  price = 29900,
  sale_price = 19900,
  thumbnail = '/kids-educational-bundle.jpg',
  whats_included = '[
    "Early Learning",
    "Maths and Numbers",
    "English and Grammar",
    "Science and Nature",
    "Creative Activities",
    "Brain Games",
    "General Knowledge",
    "Montessori and STEM",
    "Flashcards and Puzzles",
    "Learning Planners"
  ]'::jsonb,
  benefits = '[
    "Saves preparation time",
    "Ready to print",
    "Covers many subjects in one place",
    "Use again and again",
    "Instant digital delivery"
  ]'::jsonb,
  features = '[
    "Personal, family and classroom printable licence",
    "1 shared Google Drive folder link / PDF access after payment",
    "No physical item shipped â€” instant online access",
    "30-day no-questions-asked refund guarantee"
  ]'::jsonb,
  specifications = '[
    {"label": "Product type", "value": "Digital download (printable)"},
    {"label": "Delivery", "value": "Google Drive link by email + on-screen after payment"},
    {"label": "Delivered as", "value": "1 PDF with access link(s)"},
    {"label": "File format", "value": "PDF (printable)"},
    {"label": "Total size", "value": "Varies by bundle version"},
    {"label": "Physical product", "value": "No â€” nothing is shipped"},
    {"label": "Licence", "value": "Personal, family and classroom use (see Licence & Usage)"}
  ]'::jsonb,
  how_it_works = '[
    "Choose the Kids Educational Mega Bundle.",
    "Complete secure payment via Razorpay (UPI, cards, net banking).",
    "Receive your Google Drive access link immediately on screen and by email.",
    "Open the link, download or print the worksheets you need."
  ]'::jsonb,
  file_formats = ARRAY['PDF (printable)']::TEXT[],
  file_size_label = COALESCE(NULLIF(file_size_label, ''), 'Varies by bundle version'),
  is_featured = true,
  is_best_seller = false,
  status = 'published',
  cta_label = 'Buy Now',
  meta_title = 'Kids Educational Mega Bundle',
  meta_description = 'Printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories â€” delivered instantly online by MegaSmartBundle.'
WHERE slug IN ('kids-educational-mega-bundle', 'kids-educational-bundle');

-- 8. Update Product 2: 5,000+ YouTube Thumbnail Template Bundle (INR 299, MRP INR 499)
UPDATE public.products
SET
  name = '5,000+ YouTube Thumbnail Template Bundle',
  slug = 'youtube-thumbnail-template-bundle',
  subtitle = 'Ready-Made Editable Creator Templates Across Popular Video Niches',
  headline = 'Create Eye-Catching YouTube Thumbnails in Minutes',
  short_description = '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more.',
  full_description = 'Spend more time creating content and less time designing thumbnails. This bundle includes 5,000+ ready-made thumbnail templates created by MegaSmartBundle across popular content styles. Customise text, colours and images in tools such as Photoshop and Canva, and publish eye-catching thumbnails in minutes.',
  price = 49900,
  sale_price = 29900,
  thumbnail = '/youtube-thumbnail-bundle.jpg',
  whats_included = '[
    "Gaming",
    "Trading & Finance",
    "Vlogs",
    "Education",
    "Business",
    "Tech",
    "Motivation",
    "Lifestyle & Reviews"
  ]'::jsonb,
  benefits = '[
    "Saves design time",
    "Consistent, professional look",
    "Easy to customise",
    "Works for many niches",
    "Instant digital delivery"
  ]'::jsonb,
  features = '[
    "Use for your own channels and client video thumbnails",
    "Customisable text, colours and imagery",
    "1 shared folder link delivered immediately after payment",
    "30-day no-questions-asked refund guarantee"
  ]'::jsonb,
  specifications = '[
    {"label": "Product type", "value": "Digital download (editable templates)"},
    {"label": "Delivery", "value": "Google Drive link by email + on-screen after payment"},
    {"label": "Delivered as", "value": "1 shared folder link"},
    {"label": "Compatible with", "value": "Photoshop and Canva"},
    {"label": "Total size", "value": "Varies by bundle version"},
    {"label": "Physical product", "value": "No â€” nothing is shipped"},
    {"label": "Licence", "value": "Own channels and client thumbnails; no resale of templates (see Licence & Usage)"}
  ]'::jsonb,
  how_it_works = '[
    "Choose the 5,000+ YouTube Thumbnail Template Bundle.",
    "Complete secure payment via Razorpay (UPI, cards, net banking).",
    "Receive your Google Drive access link immediately on screen and by email.",
    "Open and customise templates in Photoshop or Canva."
  ]'::jsonb,
  file_formats = ARRAY['Photoshop (PSD)', 'Canva Templates']::TEXT[],
  file_size_label = COALESCE(NULLIF(file_size_label, ''), 'Varies by bundle version'),
  is_featured = true,
  is_best_seller = false,
  status = 'published',
  cta_label = 'Buy Now',
  meta_title = '5,000+ YouTube Thumbnail Template Bundle',
  meta_description = '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more â€” instant digital delivery.'
WHERE slug IN ('youtube-thumbnail-template-bundle', 'youtube-thumbnail-bundle');

-- 9. Refresh Global & Product FAQs (compliant, accurate, non-misleading)
DELETE FROM public.product_faqs;

INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
VALUES
  (NULL, 'general', 'What do I get when I purchase?', 'You receive instant digital access to the original downloadable bundle you ordered, delivered as a Google Drive link on screen after verified payment and by email.', 1, true),
  (NULL, 'general', 'How is the product delivered?', 'Delivery is 100% digital. Right after Razorpay confirms your payment, your download link appears on the Payment Successful page and is sent to your checkout email address (usually instantly, and within 1 hour at most).', 2, true),
  (NULL, 'general', 'Is this a physical product?', 'No. All products on MegaSmartBundle are digital downloads. Nothing is physically shipped and there are no shipping charges.', 3, true),
  (NULL, 'general', 'Which payment methods are supported?', 'Payments are processed securely via Razorpay using UPI, Debit Cards, Credit Cards, Net Banking, and supported wallets.', 4, true),
  (NULL, 'general', 'Is my payment secure?', 'Yes. All transactions are processed directly by Razorpay over encrypted connections. MegaSmartBundle never sees or stores your full card number, UPI PIN, or bank credentials.', 5, true),
  (NULL, 'general', 'What is your refund policy?', 'We offer a 30-day no-questions-asked refund policy. Email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID within 30 days of purchase.', 6, true),
  (NULL, 'general', 'What are the licence and usage terms?', 'Purchases include a non-transferable usage licence for personal, family, classroom, or creator channel use as stated on our Licence & Usage page. Reselling or redistributing the original files or links is not permitted.', 7, true),
  (NULL, 'general', 'What if I lose my download link?', 'Open My Orders, enter your email and Order ID, verify the one-time code and your Google Drive link will be shown again. You can also contact us on email or WhatsApp.', 8, true),
  (NULL, 'general', 'How do I contact support?', 'Email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp between 9:00 AM and 10:00 PM IST. We aim to respond within 24 hours.', 9, true);

-- Product 1 FAQs (Kids Educational Mega Bundle)
INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT id, 'kids', q, a, ord, true
FROM public.products,
(VALUES
  ('How will I receive the bundle?', 'Right after your payment is confirmed, you''ll see your Google Drive link on screen and receive it by email.', 1),
  ('Is this a physical product?', 'No. It is a digital product; nothing is shipped.', 2),
  ('Can I print the pages more than once?', 'Yes, for your own family or classroom.', 3),
  ('Can I resell or share the files?', 'No. See our Licence & Usage page.', 4),
  ('What if I don''t receive my link?', 'Check spam/promotions, then contact us by email at megasmartbundle@gmail.com or WhatsApp +91 97313 59085 with your order ID.', 5),
  ('Can I get a refund?', 'Yes, within 30 days. See our Refund Policy.', 6)
) AS v(q, a, ord)
WHERE slug = 'kids-educational-mega-bundle';

-- Product 2 FAQs (YouTube Thumbnail Template Bundle)
INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT id, 'youtube', q, a, ord, true
FROM public.products,
(VALUES
  ('How will I receive the bundle?', 'Right after your payment is confirmed, you''ll see your Google Drive link on screen and receive it by email.', 1),
  ('Which software do I need?', 'The templates are designed to work with Photoshop and Canva so you can easily edit text, colours, and images.', 2),
  ('Can I use the templates for client videos?', 'Yes, you may make finished thumbnail images for your own channels and client videos. Reselling or sharing the editable template files is prohibited â€” see our Licence & Usage page.', 3),
  ('Is this a physical product?', 'No. It is a digital product; nothing is shipped.', 4),
  ('What if I don''t receive my link?', 'Check spam/promotions, or use My Orders to look up your purchase. You can also contact megasmartbundle@gmail.com or WhatsApp +91 97313 59085.', 5),
  ('Can I get a refund?', 'Yes, within 30 days. See our Refund Policy.', 6)
) AS v(q, a, ord)
WHERE slug = 'youtube-thumbnail-template-bundle';


-- >>> 009_cleanup_legacy_db_strings.sql
-- ==============================================================================
-- 009_cleanup_legacy_db_strings.sql
-- Complete, standalone SQL update + audit script for Production Supabase:
-- 1. Sets every name-like column on products for the Kids bundle to
--    "Kids Educational Mega Bundle", updates YouTube bundle slug/name, clears
--    is_best_seller flags, and removes "5,00,000+" from any text column across
--    every public table.
-- 2. Deletes unverified testimonials so Reviews stay hidden until genuine
--    verified buyers submit feedback.
-- 3. Replaces FAQ "What if my download link expires?" with
--    "What if I lose my download link?" + exact answer.
-- 4. Updates store_settings tagline, site title, SEO title, OG title, address,
--    operator, grievance officer, and 30-day refund/delivery policies.
-- 5. Runs a final verification query across EVERY table in public confirming
--    zero remaining rows for '5,00,000', 'Smart Choices', or 'link expires'.
-- ==============================================================================

-- 1. Ensure 008 schema columns exist cleanly (safe if already added)
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS owner_name TEXT NOT NULL DEFAULT 'Guruprasad',
  ADD COLUMN IF NOT EXISTS grievance_officer_name TEXT NOT NULL DEFAULT 'Guruprasad',
  ADD COLUMN IF NOT EXISTS grievance_officer_email TEXT NOT NULL DEFAULT 'megasmartbundle@gmail.com',
  ADD COLUMN IF NOT EXISTS grievance_officer_phone TEXT NOT NULL DEFAULT '+91 97313 59085',
  ADD COLUMN IF NOT EXISTS show_compare_price BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS policies_last_updated TEXT DEFAULT '22 December 2026';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS delivery_url TEXT,
  ADD COLUMN IF NOT EXISTS sample_file_url TEXT;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS refund_reason TEXT;

-- Protect admin-only delivery_url from direct PostgREST browser reads
REVOKE SELECT ON public.products FROM anon, authenticated;
GRANT SELECT (
  id, name, slug, subtitle, headline, short_description, full_description,
  price, sale_price, category_id, thumbnail, promotional_image, video_url,
  sample_file_url, whats_included, benefits, features, specifications,
  how_it_works, file_formats, file_size_label, file_count, download_limit,
  allow_multiple_quantity, cta_label, status, is_featured, is_best_seller,
  meta_title, meta_description, created_at, updated_at
) ON public.products TO anon, authenticated;

-- 2. Replace "5,00,000+" / "500000" across ALL text/varchar/jsonb columns in ALL public tables
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND data_type IN ('text', 'character varying')
  LOOP
    EXECUTE format(
      'UPDATE public.%I SET %I = regexp_replace(%I, ''5,00,000\+\s*|500000\+\s*|5,00,000\s*|500000\s*'', '''', ''gi'') WHERE %I ~* ''5,00,000|500000''',
      rec.table_name, rec.column_name, rec.column_name, rec.column_name
    );
  END LOOP;

  FOR rec IN
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND data_type = 'jsonb'
  LOOP
    EXECUTE format(
      'UPDATE public.%I SET %I = regexp_replace(%I::text, ''5,00,000\+\s*|500000\+\s*|5,00,000\s*|500000\s*'', '''', ''gi'')::jsonb WHERE %I::text ~* ''5,00,000|500000''',
      rec.table_name, rec.column_name, rec.column_name, rec.column_name
    );
  END LOOP;
END $$;

-- 3. Update every name-like column that exists on public.products for the Kids bundle
DO $$
DECLARE
  col_name TEXT;
BEGIN
  FOREACH col_name IN ARRAY ARRAY['name', 'title', 'card_title', 'display_name', 'short_name', 'seo_title', 'meta_title', 'og_title']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'products' AND column_name = col_name
    ) THEN
      EXECUTE format(
        'UPDATE public.products SET %I = ''Kids Educational Mega Bundle'' WHERE slug IN (''kids-educational-mega-bundle'', ''kids-educational-bundle'') OR lower(name) LIKE ''%%kids educational%%''',
        col_name
      );
    END IF;
  END LOOP;
END $$;

UPDATE public.products
SET
  name = 'Kids Educational Mega Bundle',
  slug = 'kids-educational-mega-bundle',
  subtitle = 'Printable Worksheets, Activities, Flashcards, Puzzles & Colouring Pages',
  headline = 'Printable Learning Resources Across 10 Categories',
  short_description = 'A huge collection of printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories â€” delivered instantly online.',
  full_description = 'Make learning fun and engaging at home or in the classroom. The Kids Educational Mega Bundle is a large collection of printable learning resources created by MegaSmartBundle, organised into 10 easy-to-browse categories. Print what you need, when you need it â€” perfect for daily practice, holidays, homeschooling and classroom activities.',
  price = 29900,
  sale_price = 19900,
  thumbnail = '/kids-educational-bundle.jpg',
  file_formats = ARRAY['PDF (printable)']::TEXT[],
  file_size_label = 'Varies by bundle version',
  is_featured = true,
  is_best_seller = false,
  status = 'published',
  cta_label = 'Buy Now',
  meta_title = 'Kids Educational Mega Bundle',
  meta_description = 'Printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories â€” delivered instantly online by MegaSmartBundle.'
WHERE slug IN ('kids-educational-mega-bundle', 'kids-educational-bundle')
   OR lower(name) LIKE '%kids educational%';

UPDATE public.products
SET
  name = '5,000+ YouTube Thumbnail Template Bundle',
  slug = 'youtube-thumbnail-template-bundle',
  subtitle = 'Ready-Made Editable Creator Templates Across Popular Video Niches',
  headline = 'Create Eye-Catching YouTube Thumbnails in Minutes',
  short_description = '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more.',
  full_description = 'Spend more time creating content and less time designing thumbnails. This bundle includes 5,000+ ready-made thumbnail templates created by MegaSmartBundle across popular content styles. Customise text, colours and images in tools such as Photoshop and Canva, and publish eye-catching thumbnails in minutes.',
  price = 49900,
  sale_price = 29900,
  thumbnail = '/youtube-thumbnail-bundle.jpg',
  file_formats = ARRAY['Photoshop (PSD)', 'Canva Templates']::TEXT[],
  file_size_label = 'Varies by bundle version',
  is_featured = true,
  is_best_seller = false,
  status = 'published',
  cta_label = 'Buy Now',
  meta_title = '5,000+ YouTube Thumbnail Template Bundle',
  meta_description = '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more â€” instant digital delivery.'
WHERE slug IN ('youtube-thumbnail-template-bundle', 'youtube-thumbnail-bundle')
   OR lower(name) LIKE '%youtube thumbnail%';

-- 4. Remove unverified seeded reviews
DELETE FROM public.testimonials
WHERE verified_order_id IS NULL;

-- 5. Update FAQ table(s): replace "What if my download link expires?"
UPDATE public.product_faqs
SET
  question = 'What if I lose my download link?',
  answer = 'Open My Orders, enter your email and Order ID, verify the one-time code and your Google Drive link will be shown again. You can also contact us on email or WhatsApp.'
WHERE question ILIKE '%link expires%'
   OR question ILIKE '%lose my download link%';

INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT NULL, 'general', 'What if I lose my download link?',
       'Open My Orders, enter your email and Order ID, verify the one-time code and your Google Drive link will be shown again. You can also contact us on email or WhatsApp.',
       8, true
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_faqs WHERE question = 'What if I lose my download link?'
);

-- 6. Update store_settings tagline, site title, SEO title, OG title & compliance fields
DO $$
DECLARE
  col_name TEXT;
BEGIN
  FOREACH col_name IN ARRAY ARRAY['tagline', 'site_title', 'seo_default_title', 'seo_title', 'og_title']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'store_settings' AND column_name = col_name
    ) THEN
      IF col_name = 'tagline' THEN
        EXECUTE 'UPDATE public.store_settings SET tagline = ''Smart Digital Resources for Learning & Creating'' WHERE id IS NOT NULL';
      ELSE
        EXECUTE format(
          'UPDATE public.store_settings SET %I = ''MegaSmartBundle â€” Smart Digital Resources for Learning & Creating'' WHERE id IS NOT NULL',
          col_name
        );
      END IF;
    END IF;
  END LOOP;
END $$;

UPDATE public.store_settings
SET
  business_name = 'MegaSmartBundle',
  owner_name = 'Guruprasad',
  tagline = 'Smart Digital Resources for Learning & Creating',
  business_email = 'megasmartbundle@gmail.com',
  contact_email = 'megasmartbundle@gmail.com',
  support_phone = '+91 97313 59085',
  business_address = 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka â€“ 560047, India',
  website_url = 'https://megasmartbundle.com',
  support_hours = '9:00 AM â€“ 10:00 PM IST',
  support_response_time = 'Within 24 hours',
  grievance_officer_name = 'Guruprasad',
  grievance_officer_email = 'megasmartbundle@gmail.com',
  grievance_officer_phone = '+91 97313 59085',
  show_categories = false,
  show_compare_price = true,
  policies_last_updated = '22 December 2026',
  seo_default_title = 'MegaSmartBundle â€” Smart Digital Resources for Learning & Creating',
  seo_default_description = 'Original digital products created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle with instant digital delivery.',
  about_content = 'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, Karnataka, India. Every product sold on this website is an original digital work created by MegaSmartBundle, currently offering the Kids Educational Mega Bundle and the 5,000+ YouTube Thumbnail Template Bundle.',
  refund_policy = 'We offer a 30-day no-questions-asked refund policy on all digital product purchases. To request a refund within 30 days of purchase, email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID. Refunds are initiated within 2 working days, and Razorpay typically credits the amount back to your original payment method within 5â€“7 working days depending on your bank. Upon refund, download access and licence rights terminate.',
  delivery_policy = 'All products on MegaSmartBundle are digital downloads. Nothing is shipped and there are no shipping charges. After your payment is verified via Razorpay, your Google Drive download link (and/or secure order download portal) appears immediately on screen and is emailed to your checkout email address within 1 hour at most.'
WHERE id IS NOT NULL;

-- Clean historical order_items
UPDATE public.order_items
SET
  product_name = 'Kids Educational Mega Bundle',
  product_slug = 'kids-educational-mega-bundle'
WHERE product_slug IN ('kids-educational-bundle', 'kids-educational-mega-bundle')
   OR lower(product_name) LIKE '%kids educational%';

-- 7. Verification query: checks every leaf cell across ALL public tables (must return 0 rows)
SELECT
  t.table_name,
  node::text AS matching_value
FROM information_schema.tables t,
LATERAL unnest(
  xpath(
    '//*[not(*)]',
    query_to_xml(format('SELECT * FROM public.%I', t.table_name), false, false, '')
  )
) AS node
WHERE t.table_schema = 'public'
  AND t.table_type = 'BASE TABLE'
  AND node::text ~* '5,00,000|500000|Smart Choices|link expires';


-- >>> 010_payment_provider_neutrality.sql
-- ==============================================================================
-- 010_payment_provider_neutrality.sql
-- Makes customer-facing payment copy gateway-neutral while keeping Razorpay
-- as the default configured payment provider, and adds generic provider columns.
-- ==============================================================================

-- 1. Add configurable payment partner label to store_settings
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS payment_partner_label TEXT NOT NULL DEFAULT 'our secure payment partner';

-- 2. Add provider-agnostic columns to orders & payments while preserving razorpay_* data
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'razorpay',
  ADD COLUMN IF NOT EXISTS provider_order_id TEXT;

UPDATE public.orders
SET
  payment_provider = COALESCE(NULLIF(payment_provider, ''), 'razorpay'),
  provider_order_id = COALESCE(provider_order_id, razorpay_order_id)
WHERE razorpay_order_id IS NOT NULL AND provider_order_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_orders_provider_order_id ON public.orders(provider_order_id);

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'razorpay',
  ADD COLUMN IF NOT EXISTS provider_order_id TEXT,
  ADD COLUMN IF NOT EXISTS provider_payment_id TEXT;

UPDATE public.payments
SET
  payment_provider = COALESCE(NULLIF(payment_provider, ''), 'razorpay'),
  provider_order_id = COALESCE(provider_order_id, razorpay_order_id),
  provider_payment_id = COALESCE(provider_payment_id, razorpay_payment_id)
WHERE provider_order_id IS NULL OR provider_payment_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_payments_provider_order ON public.payments(provider_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider_payment ON public.payments(provider_payment_id);

-- 3. Update store_settings customer-facing refund & delivery policy copy
UPDATE public.store_settings
SET
  payment_partner_label = COALESCE(NULLIF(payment_partner_label, ''), 'our secure payment partner'),
  refund_policy = 'We offer a 30-day no-questions-asked refund policy on all digital product purchases. To request a refund within 30 days of purchase, email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID. Refunds are initiated within 2 working days, and refunds are credited via the original payment method through our payment gateway partner, usually within 5â€“7 working days. Upon refund, download access and licence rights terminate.',
  delivery_policy = 'All products on MegaSmartBundle are digital downloads. Nothing is shipped and there are no shipping charges. After payment verification, your Google Drive download link (and/or secure order download portal) appears immediately on screen and is emailed to your checkout email address within 1 hour at most.'
WHERE id IS NOT NULL;

-- 4. Update products JSONB how_it_works & features to be gateway-neutral
UPDATE public.products
SET
  features = '[
    "Personal, family and classroom printable licence",
    "1 PDF with Google Drive access link(s) delivered after payment",
    "No physical item shipped â€” instant online access",
    "30-day no-questions-asked refund guarantee"
  ]'::jsonb,
  how_it_works = '[
    "Choose the Kids Educational Mega Bundle.",
    "Complete secure online payment (UPI, cards, net banking).",
    "Receive your Google Drive access link immediately on screen and by email.",
    "Download and print the worksheets you need."
  ]'::jsonb
WHERE slug IN ('kids-educational-mega-bundle', 'kids-educational-bundle');

UPDATE public.products
SET
  features = '[
    "Use for your own channels and client video thumbnails",
    "Customisable text, colours and imagery",
    "1 shared folder link delivered immediately after payment",
    "30-day no-questions-asked refund guarantee"
  ]'::jsonb,
  how_it_works = '[
    "Choose the 5,000+ YouTube Thumbnail Template Bundle.",
    "Complete secure online payment (UPI, cards, net banking).",
    "Receive your Google Drive access link immediately on screen and by email.",
    "Open and customise templates in Photoshop or Canva."
  ]'::jsonb
WHERE slug IN ('youtube-thumbnail-template-bundle', 'youtube-thumbnail-bundle');

-- 5. Update general FAQs to be payment-gateway neutral
UPDATE public.product_faqs
SET answer = 'Delivery is 100% digital. Right after payment verification, your download link appears on the Payment Successful page and is sent to your checkout email address (usually instantly, and within 1 hour at most).'
WHERE product_id IS NULL AND question = 'How is the product delivered?';

UPDATE public.product_faqs
SET answer = 'We accept UPI, Credit Cards, Debit Cards, Net Banking, and supported digital wallets.'
WHERE product_id IS NULL AND question = 'Which payment methods are supported?';

UPDATE public.product_faqs
SET answer = 'Yes. All transactions are processed over encrypted connections by our RBI-authorised payment partner. MegaSmartBundle never sees or stores your full card number, UPI PIN, or bank credentials.'
WHERE product_id IS NULL AND question = 'Is my payment secure?';


-- >>> 011_clean_product_meta_titles.sql
-- ==============================================================================
-- 011_clean_product_meta_titles.sql
-- Removes trailing " | MegaSmartBundle" from products SEO/meta title columns so
-- SeoHead appends the store brand exactly once.
-- ==============================================================================

DO $$
DECLARE
  col_name TEXT;
BEGIN
  FOREACH col_name IN ARRAY ARRAY['meta_title', 'seo_title', 'og_title']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'products' AND column_name = col_name
    ) THEN
      EXECUTE format(
        'UPDATE public.products SET %I = regexp_replace(%I, ''\s*\|\s*MegaSmartBundle\s*$'', '''', ''i'') WHERE %I ~* ''\|\s*MegaSmartBundle\s*$''',
        col_name, col_name, col_name
      );
    END IF;
  END LOOP;
END $$;

UPDATE public.products
SET meta_title = 'Kids Educational Mega Bundle'
WHERE slug IN ('kids-educational-mega-bundle', 'kids-educational-bundle')
   OR lower(name) LIKE '%kids educational%';

UPDATE public.products
SET meta_title = '5,000+ YouTube Thumbnail Template Bundle'
WHERE slug IN ('youtube-thumbnail-template-bundle', 'youtube-thumbnail-bundle')
   OR lower(name) LIKE '%youtube thumbnail%';

