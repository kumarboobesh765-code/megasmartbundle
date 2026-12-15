-- ==============================================================================
-- 005_compliance_fields.sql
-- Adds configurable business & Razorpay verification fields to store_settings
-- ==============================================================================

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS business_email TEXT,
  ADD COLUMN IF NOT EXISTS business_address TEXT,
  ADD COLUMN IF NOT EXISTS website_url TEXT,
  ADD COLUMN IF NOT EXISTS support_hours TEXT DEFAULT 'Monday to Saturday, 10:00 AM – 6:00 PM IST',
  ADD COLUMN IF NOT EXISTS support_response_time TEXT DEFAULT 'Within 24 business hours';
