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

-- 3. Remove preview gallery rows if previously inserted
DELETE FROM public.product_images
WHERE image_url LIKE '/previews/%';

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
  ('Can I get a refund?', 'All products are digital downloads with instant delivery, so purchases are final and non-refundable. See our Refund & Cancellation Policy for duplicate charges.', 6)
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
  ('Can I get a refund?', 'All products are digital downloads with instant delivery, so purchases are final and non-refundable. See our Refund & Cancellation Policy for duplicate charges.', 6)
) AS v(q, a, ord)
WHERE slug = 'youtube-thumbnail-template-bundle';

-- 5. Make store_settings.privacy_policy summary gateway-neutral
UPDATE public.store_settings
SET privacy_policy = REPLACE(privacy_policy, 'verify payments via Razorpay', 'verify payments via our payment gateway partner')
WHERE privacy_policy ILIKE '%verify payments via Razorpay%';
