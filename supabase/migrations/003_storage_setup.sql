-- ==============================================================================
-- 003_storage_setup.sql
-- Supabase Storage Buckets & Policies
-- 1. product-files (PRIVATE): stores downloadable digital bundles, PDFs, ZIPs
-- 2. product-media (PUBLIC): stores product thumbnails, gallery images, logos
-- ==============================================================================

-- Private bucket for digital products (NEVER public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-files',
  'product-files',
  false,
  2147483648, -- 2 GB limit per file (configurable in Supabase dashboard / plan limits)
  ARRAY[
    'application/zip',
    'application/x-zip-compressed',
    'application/octet-stream',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.ms-excel',
    'application/vnd.ms-powerpoint',
    'application/x-rar-compressed',
    'application/x-7z-compressed',
    'text/plain',
    'text/csv'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false;

-- Public bucket for product thumbnails, category images, store logo & favicon
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-media',
  'product-media',
  true,
  10485760, -- 10 MB per image
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/x-icon',
    'image/vnd.microsoft.icon'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true;

-- Storage policies for product-files (PRIVATE: only active admins or backend Service Role)
CREATE POLICY "Admins upload product files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'product-files' AND public.is_active_admin());

CREATE POLICY "Admins read product files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-files' AND public.is_active_admin());

CREATE POLICY "Admins update product files"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'product-files' AND public.is_active_admin());

CREATE POLICY "Admins delete product files"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'product-files' AND public.is_active_admin());

-- Storage policies for product-media (PUBLIC read; admin write)
CREATE POLICY "Public read product media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-media');

CREATE POLICY "Admins manage product media"
  ON storage.objects FOR ALL
  USING (bucket_id = 'product-media' AND public.is_active_admin())
  WITH CHECK (bucket_id = 'product-media' AND public.is_active_admin());
