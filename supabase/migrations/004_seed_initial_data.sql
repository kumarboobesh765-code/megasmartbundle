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
  'MegaSmartBundle — Smart Digital Resources for Learning & Creating',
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
  'Make learning fun, creative and engaging with our massive collection of educational resources for kids. Explore an extensive collection of worksheets, activities, puzzles, flashcards, colouring resources and learning materials designed to make everyday learning enjoyable. Notice: This is a 100% digital downloadable product — no physical item will be shipped.',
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
