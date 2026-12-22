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

