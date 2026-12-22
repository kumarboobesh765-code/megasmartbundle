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
  business_address = 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India',
  website_url = 'https://megasmartbundle.com',
  support_hours = '9:00 AM – 10:00 PM IST',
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
  refund_policy = 'We offer a 30-day no-questions-asked refund policy on all digital product purchases. To request a refund within 30 days of purchase, email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID. Refunds are initiated within 2 working days, and Razorpay typically credits the amount back to your original payment method within 5–7 working days depending on your bank. Upon refund, download access and licence rights terminate.',
  delivery_policy = 'All products on MegaSmartBundle are digital downloads. Nothing is shipped and there are no shipping charges. After your payment is verified via Razorpay, your Google Drive download link (and/or secure order download portal) appears immediately on screen and is emailed to your checkout email address within 1 hour at most.',
  about_content = 'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, Karnataka, India. Every product sold on this website is an original digital work created by MegaSmartBundle, currently offering the Kids Educational Mega Bundle and the 5,000+ YouTube Thumbnail Template Bundle.',
  seo_default_title = 'MegaSmartBundle — Smart Digital Resources for Learning & Creating',
  seo_default_description = 'Original digital products created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle with instant digital delivery.'
WHERE id IS NOT NULL;

-- 7. Update Product 1: Kids Educational Mega Bundle (INR 199, MRP INR 299)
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
    "No physical item shipped — instant online access",
    "30-day no-questions-asked refund guarantee"
  ]'::jsonb,
  specifications = '[
    {"label": "Product type", "value": "Digital download (printable)"},
    {"label": "Delivery", "value": "Google Drive link by email + on-screen after payment"},
    {"label": "Delivered as", "value": "1 PDF with access link(s)"},
    {"label": "File format", "value": "PDF (printable)"},
    {"label": "Total size", "value": "Varies by bundle version"},
    {"label": "Physical product", "value": "No — nothing is shipped"},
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
  meta_title = 'Kids Educational Mega Bundle | MegaSmartBundle',
  meta_description = 'Printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories — delivered instantly online by MegaSmartBundle.'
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
    {"label": "Physical product", "value": "No — nothing is shipped"},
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
  meta_title = '5,000+ YouTube Thumbnail Template Bundle | MegaSmartBundle',
  meta_description = '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more — instant digital delivery.'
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
  ('Can I use the templates for client videos?', 'Yes, you may make finished thumbnail images for your own channels and client videos. Reselling or sharing the editable template files is prohibited — see our Licence & Usage page.', 3),
  ('Is this a physical product?', 'No. It is a digital product; nothing is shipped.', 4),
  ('What if I don''t receive my link?', 'Check spam/promotions, or use My Orders to look up your purchase. You can also contact megasmartbundle@gmail.com or WhatsApp +91 97313 59085.', 5),
  ('Can I get a refund?', 'Yes, within 30 days. See our Refund Policy.', 6)
) AS v(q, a, ord)
WHERE slug = 'youtube-thumbnail-template-bundle';
