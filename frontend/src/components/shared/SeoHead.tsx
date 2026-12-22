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
  const configuredSiteUrl =
    settings.website_url?.trim() ||
    (import.meta.env.VITE_SITE_URL as string | undefined) ||
    'https://megasmartbundle.com';
  const siteUrl = configuredSiteUrl.replace(/\/$/, '');

  const brand = settings.business_name?.trim() || 'MegaSmartBundle';
  const defaultTitle =
    settings.seo_default_title?.trim() ||
    `${brand} — ${settings.tagline || 'Smart Digital Resources for Learning & Creating'}`;
  const trimmedTitle = title?.trim();
  const fullTitle = !trimmedTitle
    ? defaultTitle
    : trimmedTitle.toLowerCase().includes(brand.toLowerCase())
      ? trimmedTitle
      : `${trimmedTitle} | ${brand}`;

  const finalDescription =
    description ||
    settings.seo_default_description ||
    'Original digital products created by MegaSmartBundle with instant digital delivery.';

  const canonicalUrl = canonicalPath ? `${siteUrl}${canonicalPath}` : undefined;
  const resolvedOgImage = ogImage
    ? ogImage.startsWith('http')
      ? ogImage
      : `${siteUrl}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`
    : `${siteUrl}/logo-megasmartbundle.jpg`;

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: brand,
    url: siteUrl,
    email: settings.contact_email || 'megasmartbundle@gmail.com',
    telephone: settings.support_phone || '+91 97313 59085',
    address: {
      '@type': 'PostalAddress',
      streetAddress:
        settings.business_address ||
        'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India',
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      postalCode: '560047',
      addressCountry: 'IN',
    },
  };

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={finalDescription} />
      {noIndex && <meta name="robots" content="noindex,nofollow" />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={brand} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={finalDescription} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      <meta property="og:image" content={resolvedOgImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={resolvedOgImage} />

      <script type="application/ld+json">{JSON.stringify(organizationLd)}</script>
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}
