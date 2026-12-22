-- ==============================================================================
-- 011_clean_product_meta_titles.sql
-- Removes trailing " | MegaSmartBundle" from products SEO/meta title columns so
-- SeoHead appends the store brand exactly once.
-- ==============================================================================

DO $$
DECLARE
  col_name TEXT;
BEGIN
  FOREACH col_name IN ARRAY ARRAY['meta_title', 'seo_title', 'og_title']
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'products' AND column_name = col_name
    ) THEN
      EXECUTE format(
        'UPDATE public.products SET %I = regexp_replace(%I, ''\s*\|\s*MegaSmartBundle\s*$'', '''', ''i'') WHERE %I ~* ''\|\s*MegaSmartBundle\s*$''',
        col_name, col_name, col_name
      );
    END IF;
  END LOOP;
END $$;

UPDATE public.products
SET meta_title = 'Kids Educational Mega Bundle'
WHERE slug IN ('kids-educational-mega-bundle', 'kids-educational-bundle')
   OR lower(name) LIKE '%kids educational%';

UPDATE public.products
SET meta_title = '5,000+ YouTube Thumbnail Template Bundle'
WHERE slug IN ('youtube-thumbnail-template-bundle', 'youtube-thumbnail-bundle')
   OR lower(name) LIKE '%youtube thumbnail%';
