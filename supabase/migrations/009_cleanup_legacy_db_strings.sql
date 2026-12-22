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
  short_description = 'A huge collection of printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories — delivered instantly online.',
  full_description = 'Make learning fun and engaging at home or in the classroom. The Kids Educational Mega Bundle is a large collection of printable learning resources created by MegaSmartBundle, organised into 10 easy-to-browse categories. Print what you need, when you need it — perfect for daily practice, holidays, homeschooling and classroom activities.',
  price = 29900,
  sale_price = 19900,
  thumbnail = '/kids-educational-bundle.jpg',
  file_formats = ARRAY['PDF (printable)']::TEXT[],
  file_size_label = 'Varies by bundle version',
  is_featured = true,
  is_best_seller = false,
  status = 'published',
  cta_label = 'Buy Now',
  meta_title = 'Kids Educational Mega Bundle | MegaSmartBundle',
  meta_description = 'Printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories — delivered instantly online by MegaSmartBundle.'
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
  meta_title = '5,000+ YouTube Thumbnail Template Bundle | MegaSmartBundle',
  meta_description = '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more — instant digital delivery.'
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
          'UPDATE public.store_settings SET %I = ''MegaSmartBundle — Smart Digital Resources for Learning & Creating'' WHERE id IS NOT NULL',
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
  business_address = 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India',
  website_url = 'https://megasmartbundle.com',
  support_hours = '9:00 AM – 10:00 PM IST',
  support_response_time = 'Within 24 hours',
  grievance_officer_name = 'Guruprasad',
  grievance_officer_email = 'megasmartbundle@gmail.com',
  grievance_officer_phone = '+91 97313 59085',
  show_categories = false,
  show_compare_price = true,
  policies_last_updated = '22 December 2026',
  seo_default_title = 'MegaSmartBundle — Smart Digital Resources for Learning & Creating',
  seo_default_description = 'Original digital products created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle with instant digital delivery.',
  about_content = 'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, Karnataka, India. Every product sold on this website is an original digital work created by MegaSmartBundle, currently offering the Kids Educational Mega Bundle and the 5,000+ YouTube Thumbnail Template Bundle.',
  refund_policy = 'We offer a 30-day no-questions-asked refund policy on all digital product purchases. To request a refund within 30 days of purchase, email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID. Refunds are initiated within 2 working days, and Razorpay typically credits the amount back to your original payment method within 5–7 working days depending on your bank. Upon refund, download access and licence rights terminate.',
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
