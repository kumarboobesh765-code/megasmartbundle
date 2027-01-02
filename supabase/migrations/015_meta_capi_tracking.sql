-- ==============================================================================
-- 015_meta_capi_tracking.sql
-- Store browser attribution identifiers (fbp, fbc, client_ip, user_agent,
-- event_source_url) on orders for Meta Conversions API (CAPI) matching, and
-- track idempotent server-side Purchase delivery via meta_purchase_sent_at.
-- ==============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS fbp TEXT,
  ADD COLUMN IF NOT EXISTS fbc TEXT,
  ADD COLUMN IF NOT EXISTS client_ip TEXT,
  ADD COLUMN IF NOT EXISTS user_agent TEXT,
  ADD COLUMN IF NOT EXISTS event_source_url TEXT,
  ADD COLUMN IF NOT EXISTS meta_purchase_sent_at TIMESTAMPTZ;
