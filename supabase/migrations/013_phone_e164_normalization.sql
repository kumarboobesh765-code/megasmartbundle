-- ==============================================================================
-- 013_phone_e164_normalization.sql
-- Store normalized E.164 phone numbers and ISO country codes cleanly:
-- - Add phone_e164, phone_country, phone_invalid on public.customers
-- - Add phone_e164, phone_country on public.orders
-- - Backfill valid 10-digit Indian numbers to +91XXXXXXXXXX and flag invalid rows
-- ==============================================================================

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS phone_e164 TEXT,
  ADD COLUMN IF NOT EXISTS phone_country TEXT,
  ADD COLUMN IF NOT EXISTS phone_invalid BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS phone_e164 TEXT,
  ADD COLUMN IF NOT EXISTS phone_country TEXT;

-- Normalize existing customers.mobile values cleanly
WITH cleaned AS (
  SELECT
    id,
    mobile,
    regexp_replace(COALESCE(mobile, ''), '[^0-9+]', '', 'g') AS compact
  FROM public.customers
),
normalized AS (
  SELECT
    id,
    CASE
      -- Plain 10-digit Indian mobile starting with 6-9
      WHEN compact ~ '^[6-9][0-9]{9}$' THEN '+91' || compact
      -- 0 + 10-digit Indian mobile
      WHEN compact ~ '^0[6-9][0-9]{9}$' THEN '+91' || substring(compact FROM 2)
      -- 91 + 10-digit Indian mobile
      WHEN compact ~ '^91[6-9][0-9]{9}$' THEN '+' || compact
      -- +91 + 10-digit Indian mobile
      WHEN compact ~ '^\+91[6-9][0-9]{9}$' THEN compact
      -- Already valid E.164 international number (7 to 15 digits after +)
      WHEN compact ~ '^\+[1-9][0-9]{6,14}$' AND compact !~ '^\+91' THEN compact
      ELSE NULL
    END AS next_e164,
    CASE
      WHEN compact ~ '^(\+?91|0)?[6-9][0-9]{9}$' THEN 'IN'
      ELSE NULL
    END AS next_country
  FROM cleaned
)
UPDATE public.customers c
SET
  phone_e164 = n.next_e164,
  phone_country = n.next_country,
  phone_invalid = (n.next_e164 IS NULL)
FROM normalized n
WHERE c.id = n.id
  AND (c.phone_e164 IS NULL OR c.phone_e164 = '');

-- Backfill orders.phone_e164 and orders.phone_country from linked customers
UPDATE public.orders o
SET
  phone_e164 = c.phone_e164,
  phone_country = c.phone_country
FROM public.customers c
WHERE o.customer_id = c.id
  AND o.phone_e164 IS NULL
  AND c.phone_e164 IS NOT NULL;
