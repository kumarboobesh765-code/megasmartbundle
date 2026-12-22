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
  refund_policy = 'We offer a 30-day no-questions-asked refund policy on all digital product purchases. To request a refund within 30 days of purchase, email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID. Refunds are initiated within 2 working days, and refunds are credited via the original payment method through our payment gateway partner, usually within 5–7 working days. Upon refund, download access and licence rights terminate.',
  delivery_policy = 'All products on MegaSmartBundle are digital downloads. Nothing is shipped and there are no shipping charges. After payment verification, your Google Drive download link (and/or secure order download portal) appears immediately on screen and is emailed to your checkout email address within 1 hour at most.'
WHERE id IS NOT NULL;

-- 4. Update products JSONB how_it_works & features to be gateway-neutral
UPDATE public.products
SET
  features = '[
    "Personal, family and classroom printable licence",
    "1 PDF with Google Drive access link(s) delivered after payment",
    "No physical item shipped — instant online access",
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
