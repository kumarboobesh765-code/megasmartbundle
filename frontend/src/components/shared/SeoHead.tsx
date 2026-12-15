import { Helmet } from 'react-helmet-async';
import { useStore } from '@/context/StoreContext';

interface SeoHeadProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string | null;
  jsonLd?: Record<string, unknown>;
  noIndex?: boolean;
}

export function SeoHead({
  title,
  description,
  canonicalPath,
  ogImage,
  jsonLd,
  noIndex = false,
}: SeoHeadProps) {
  const { settings } = useStore();
  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '') || '';

  const finalTitle = title
    ? `${title} | ${settings.business_name}`
    : settings.seo_default_title || settings.business_name;

  const finalDescription =
    description ||
    settings.seo_default_description ||
    'Curated downloadable digital products and educational bundles.';

  const canonicalUrl = canonicalPath && siteUrl ? `${siteUrl}${canonicalPath}` : undefined;

  return (
    <Helmet>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      {noIndex && <meta name="robots" content="noindex,nofollow" />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:type" content="website" />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {ogImage && <meta property="og:image" content={ogImage} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      {ogImage && <meta name="twitter:image" content={ogImage} />}

      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
}
