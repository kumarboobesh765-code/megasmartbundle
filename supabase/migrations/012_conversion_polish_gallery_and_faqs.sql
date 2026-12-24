-- ==============================================================================
-- 012_conversion_polish_gallery_and_faqs.sql
-- Conversion polish without fake reviews, urgency timers, or free samples:
-- 1. Add preview gallery images to product_images for both bundles
-- 2. Populate product specifications if empty
-- 3. Replace unfinished "once uploaded/finalised" FAQ wording with clear answers
-- 4. Clean legacy gateway name in store_settings.privacy_policy summary
-- ==============================================================================

-- 1. Ensure sample_file_url is NULL and specifications are populated on Kids bundle
UPDATE public.products
SET
  sample_file_url = NULL,
  specifications = '[
    {"label": "Product type", "value": "Digital download (printable)"},
    {"label": "Delivery", "value": "Google Drive link by email + on-screen after payment"},
    {"label": "Delivered as", "value": "1 PDF with access link(s)"},
    {"label": "File format", "value": "PDF (printable)"},
    {"label": "Total size", "value": "Varies by bundle version"},
    {"label": "Physical product", "value": "No — nothing is shipped"},
    {"label": "Licence", "value": "Personal, family and classroom use (see Licence & Usage)"}
  ]'::jsonb
WHERE slug = 'kids-educational-mega-bundle';

-- 2. Ensure sample_file_url is NULL and specifications are populated on YouTube bundle
UPDATE public.products
SET
  sample_file_url = NULL,
  specifications = '[
    {"label": "Product type", "value": "Digital download (editable templates)"},
    {"label": "Delivery", "value": "Google Drive link by email + on-screen after payment"},
    {"label": "Delivered as", "value": "1 shared folder link"},
    {"label": "Compatible with", "value": "Photoshop and Canva"},
    {"label": "Total size", "value": "Varies by bundle version"},
    {"label": "Physical product", "value": "No — nothing is shipped"},
    {"label": "Licence", "value": "Own channels and client thumbnails; no resale of templates (see Licence & Usage)"}
  ]'::jsonb
WHERE slug = 'youtube-thumbnail-template-bundle';

-- 3. Insert multi-image preview gallery rows idempotently
INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT p.id, v.image_url, v.alt_text, v.display_order, false
FROM public.products p
CROSS JOIN (
  VALUES
    ('/previews/kids-preview-worksheets.jpg', 'Kids Educational Mega Bundle — Alphabet tracing, counting, and shape worksheets preview', 1),
    ('/previews/kids-preview-activities.jpg', 'Kids Educational Mega Bundle — Flashcards, maze puzzle, colouring pages, and reward chart preview', 2)
) AS v(image_url, alt_text, display_order)
WHERE p.slug = 'kids-educational-mega-bundle'
  AND NOT EXISTS (
    SELECT 1 FROM public.product_images pi
    WHERE pi.product_id = p.id AND pi.image_url = v.image_url
  );

INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT p.id, v.image_url, v.alt_text, v.display_order, false
FROM public.products p
CROSS JOIN (
  VALUES
    ('/previews/youtube-preview-layouts.jpg', '5,000+ YouTube Thumbnail Template Bundle — Tech, Finance, Business & Education layouts preview', 1),
    ('/previews/youtube-preview-niches.jpg', '5,000+ YouTube Thumbnail Template Bundle — Gaming, Vlogs, Tutorial & Motivation layouts preview', 2)
) AS v(image_url, alt_text, display_order)
WHERE p.slug = 'youtube-thumbnail-template-bundle'
  AND NOT EXISTS (
    SELECT 1 FROM public.product_images pi
    WHERE pi.product_id = p.id AND pi.image_url = v.image_url
  );

-- 4. Refresh product FAQs with clear, confident answers
DELETE FROM public.product_faqs
WHERE faq_group IN ('kids', 'youtube');

INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT id, 'kids', q, a, ord, true
FROM public.products,
(VALUES
  ('How will I receive the bundle?', 'Right after your payment is confirmed, you''ll see your Google Drive link on screen and receive it by email.', 1),
  ('What file formats are included?', 'Printable PDF files delivered via a Google Drive folder link, ready to view or print on any phone, tablet, or computer.', 2),
  ('What age groups is it suitable for?', 'The collection spans early preschool foundations through primary-school practice levels so parents and teachers can choose age-appropriate sheets.', 3),
  ('Can teachers and parents print the worksheets more than once?', 'Yes. You can print and use the pages as many times as needed for your own family or classroom under our Licence & Usage terms.', 4),
  ('Can I resell or share the files?', 'No. All files are for personal, family, or classroom use only. Reselling or redistributing the files or links is not permitted.', 5),
  ('Can I get a refund?', 'Yes, within 30 days of purchase. See our Refund & Cancellation Policy or email megasmartbundle@gmail.com with your Order ID.', 6)
) AS v(q, a, ord)
WHERE slug = 'kids-educational-mega-bundle';

INSERT INTO public.product_faqs (product_id, faq_group, question, answer, display_order, is_active)
SELECT id, 'youtube', q, a, ord, true
FROM public.products,
(VALUES
  ('How will I receive the bundle?', 'Right after your payment is confirmed, you''ll see your Google Drive link on screen and receive it by email.', 1),
  ('Which software is supported?', 'Templates are designed to work cleanly with Adobe Photoshop (PSD) and Canva so you can edit headlines, colours, and images in minutes.', 2),
  ('What categories are included in the 5,000+ bundle?', 'It covers Gaming, Trading & Finance, Tech, Vlogs, Education, Business, Motivation, and more.', 3),
  ('Can I use the thumbnails for my YouTube channel and client videos?', 'Yes. You can customise and export finished thumbnail images for your own channels and client projects. Reselling the editable template files is not allowed.', 4),
  ('Is this a physical product?', 'No. It is 100% digital; nothing is physically shipped.', 5),
  ('Can I get a refund?', 'Yes, within 30 days of purchase. See our Refund & Cancellation Policy or email megasmartbundle@gmail.com with your Order ID.', 6)
) AS v(q, a, ord)
WHERE slug = 'youtube-thumbnail-template-bundle';

-- 5. Make store_settings.privacy_policy summary gateway-neutral
UPDATE public.store_settings
SET privacy_policy = REPLACE(privacy_policy, 'verify payments via Razorpay', 'verify payments via our payment gateway partner')
WHERE privacy_policy ILIKE '%verify payments via Razorpay%';
