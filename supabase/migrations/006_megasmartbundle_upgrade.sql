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
  business_address = 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India',
  website_url = 'https://megasmartbundle.com',
  support_hours = '9:00 AM – 10:00 PM IST',
  support_response_time = 'Within 24 hours',
  email_from_name = 'MegaSmartBundle',
  show_categories = false,
  about_content = 'MegaSmartBundle is owned and operated by Guruprasad, an individual seller based in Bengaluru, India. All products sold on this website are original works created by MegaSmartBundle, currently featuring the Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle.',
  seo_default_title = 'MegaSmartBundle — Smart Digital Resources for Learning & Creating',
  seo_default_description = 'Discover original digital bundles created by MegaSmartBundle: Kids Educational Mega Bundle and 5,000+ YouTube Thumbnail Template Bundle.'
WHERE id IS NOT NULL;

-- 5. Update Product 1: Kids Educational Mega Bundle
UPDATE public.products
SET
  name = 'Kids Educational Mega Bundle',
  slug = 'kids-educational-mega-bundle',
  subtitle = 'Printable Worksheets, Flashcards, Puzzles & Creative Learning Pack',
  headline = 'Give Your Child a World of Creative & Engaging Learning!',
  short_description = 'A huge collection of printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories — delivered instantly online.',
  full_description = 'Make learning fun and engaging at home or in the classroom. The Kids Educational Mega Bundle is a large collection of printable learning resources created by MegaSmartBundle, organised into 10 easy-to-browse categories. Print what you need, when you need it — perfect for daily practice, holidays, homeschooling and classroom activities.',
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
  'Speed up your YouTube publishing workflow with the 5,000+ YouTube Thumbnail Bundle from MegaSmartBundle. Built for video creators, educators, vloggers, gamers, tech reviewers, and marketers, this digital bundle provides ready-to-customise thumbnail layouts across popular niches—delivered digitally right after verified payment with zero physical shipping.',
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
    "100% digital download — no physical shipping involved",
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
  (NULL, 'general', 'What if my download link expires?', 'Temporary signed download links expire automatically for security. Revisit your order page and click Download again to generate a fresh link, or request a fresh link via Order Lookup.', 7, true),
  (NULL, 'general', 'What if payment succeeds but download access is missing?', 'Check your spam/promotions folder for the confirmation email, or try Order Lookup with the email used at checkout. If access is still missing, contact megasmartbundle@gmail.com or +91 9731359085 with your payment reference.', 8, true),
  (NULL, 'general', 'How do I contact support?', 'Email megasmartbundle@gmail.com, call +91 9731359085 during working hours (9:00 AM – 10:00 PM), or submit an enquiry on our Contact Us page.', 9, true);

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
