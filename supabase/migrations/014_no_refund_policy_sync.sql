-- ==============================================================================
-- 014_no_refund_policy_sync.sql
-- Sync database store_settings, products.features, and product_faqs to reflect
-- non-refundable digital sales policy due to instant digital delivery.
-- ==============================================================================

UPDATE public.store_settings
SET refund_policy = 'All products sold on MegaSmartBundle are 100% digital downloadable resources delivered instantly after payment verification. Therefore, all sales are final and non-refundable, and orders cannot be cancelled once delivered. If you experience a duplicate charge or an unconfirmed debit, contact megasmartbundle@gmail.com or WhatsApp +91 97313 59085 with your Order ID.'
WHERE id IS NOT NULL;

UPDATE public.products
SET features = '[
  "Personal, family and classroom printable licence",
  "1 PDF with Google Drive access link(s) delivered after payment",
  "No physical item shipped — instant online access",
  "Non-refundable digital delivery (all sales final once accessed)"
]'::jsonb
WHERE slug = 'kids-educational-mega-bundle';

UPDATE public.products
SET features = '[
  "Use for your own channels and client video thumbnails",
  "Customisable text, colours and imagery",
  "1 shared folder link delivered immediately after payment",
  "Non-refundable digital delivery (all sales final once accessed)"
]'::jsonb
WHERE slug = 'youtube-thumbnail-template-bundle';

UPDATE public.product_faqs
SET answer = 'All products on MegaSmartBundle are digital downloads delivered immediately after payment verification, so all sales are final and non-refundable. If you experience a duplicate charge or download trouble, email megasmartbundle@gmail.com with your Order ID.'
WHERE question ILIKE '%refund%';
