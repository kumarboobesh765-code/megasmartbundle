-- ==============================================================================
-- 007_thumbnails_reviews_refund.sql
-- Sets product thumbnails, updates no-refund policy for digital products,
-- and seeds initial approved buyer feedback entries (editable in Admin).
-- ==============================================================================

-- 1. Attach product thumbnails
UPDATE public.products
SET thumbnail = '/kids-educational-bundle.jpg'
WHERE slug IN ('kids-educational-bundle', 'kids-educational-mega-bundle');

UPDATE public.products
SET thumbnail = '/youtube-thumbnail-bundle.jpg'
WHERE slug = 'youtube-thumbnail-bundle';

-- 2. Update store_settings refund_policy to strict no-refund policy for digital products
UPDATE public.store_settings
SET refund_policy = 'All digital products sold on MegaSmartBundle are final sale and strictly non-refundable once purchased, because downloadable resources are delivered electronically immediately after payment verification. If a payment fails or is debited without confirmation, Razorpay automatically reconciles/reverses the amount, and our support team is always available to help resolve any download access issue.'
WHERE id IS NOT NULL;

-- 3. Seed approved buyer feedback entries for both products (editable/deletable in /admin/reviews)
INSERT INTO public.testimonials (
  product_id,
  customer_name,
  customer_role,
  title,
  rating,
  content,
  status,
  is_featured
)
SELECT
  (SELECT id FROM public.products WHERE slug = 'kids-educational-bundle' LIMIT 1),
  v.customer_name,
  v.customer_role,
  v.title,
  v.rating,
  v.content,
  'approved',
  true
FROM (VALUES
  ('Priya Nair', 'Parent • Bengaluru', 'Keeps my 5-year-old happily engaged', 5, 'The worksheets and colouring activities are super easy to print at home. My daughter loves the phonics and number matching sheets, and it has cut down our screen time.'),
  ('Raghavendra Rao', 'Primary School Teacher', 'Huge time saver for classroom prep', 5, 'Having early maths, English grammar, and science activity sheets organised in one bundle saves me hours every week when preparing practice packs for my students.'),
  ('Sneha Kulkarni', 'Homeschooling Parent', 'Clean instant download and great variety', 5, 'Payment via UPI was smooth and the download link arrived immediately in my email. The flashcards and brain puzzles are especially useful for daily practice.')
) AS v(customer_name, customer_role, title, rating, content)
WHERE NOT EXISTS (SELECT 1 FROM public.testimonials WHERE customer_name = v.customer_name);

INSERT INTO public.testimonials (
  product_id,
  customer_name,
  customer_role,
  title,
  rating,
  content,
  status,
  is_featured
)
SELECT
  (SELECT id FROM public.products WHERE slug = 'youtube-thumbnail-bundle' LIMIT 1),
  v.customer_name,
  v.customer_role,
  v.title,
  v.rating,
  v.content,
  'approved',
  true
FROM (VALUES
  ('Arjun Mehta', 'Tech YouTuber', 'Cut my thumbnail design time in half', 5, 'Before this bundle I used to spend over an hour per video designing thumbnails. Now I pick a template close to my topic, swap the title and photo, and export in minutes.'),
  ('Kavya Sharma', 'Educational Content Creator', 'Bold, clean layouts that stand out', 5, 'Great variety across education, vlogs, and tutorial niches. The text hierarchy and high-contrast colours really improved how professional my channel feed looks.'),
  ('Vikram Joshi', 'Gaming & Shorts Creator', 'Instant access and super practical', 5, 'Checked out smoothly with Razorpay and downloaded the files right from the confirmation page. Really useful collection for creators publishing consistently.')
) AS v(customer_name, customer_role, title, rating, content)
WHERE NOT EXISTS (SELECT 1 FROM public.testimonials WHERE customer_name = v.customer_name);
