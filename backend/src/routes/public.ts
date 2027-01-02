import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { sendAdminSupportAlertEmail, sendSupportConfirmationEmail } from '../lib/resend.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../lib/supabase.js';
import { HttpError } from '../middleware/errorHandler.js';
import { otpLimiter } from '../middleware/rateLimit.js';
import { getActiveProviderName, getPaymentProvider } from '../payments/index.js';
import { extractRequestMetaContext, sendMetaEvent } from '../services/metaCapi.js';

export const publicRouter = Router();

const SLUG_ALIASES: Record<string, string> = {
  'kids-educational-bundle': 'kids-educational-mega-bundle',
  'youtube-thumbnail-bundle': 'youtube-thumbnail-template-bundle',
};

publicRouter.get('/health', (_req, res) => {
  const provider = getPaymentProvider();
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    supabaseConfigured: isSupabaseConfigured(),
    paymentProvider: getActiveProviderName(),
    paymentConfigured: provider.isConfigured(),
    razorpayConfigured: provider.isConfigured(),
  });
});

publicRouter.get('/geo', (req, res) => {
  const raw = req.headers['x-vercel-ip-country'];
  const headerValue = Array.isArray(raw) ? raw[0] : raw;
  const country =
    typeof headerValue === 'string' && /^[A-Za-z]{2}$/.test(headerValue.trim())
      ? headerValue.trim().toUpperCase()
      : null;
  res.json({ country });
});

/**
 * Public store settings (branding, colors, policies, analytics IDs, active payment config).
 * Never exposes private credentials.
 */
publicRouter.get('/settings', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const provider = getPaymentProvider();
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);

    res.json({
      settings: data
        ? {
            business_name: data.business_name,
            owner_name: (data as Record<string, unknown>).owner_name ?? 'Guruprasad',
            tagline: data.tagline,
            logo_url: data.logo_url,
            favicon_url: data.favicon_url,
            primary_color: data.primary_color,
            secondary_color: data.secondary_color,
            accent_color: data.accent_color,
            background_color: data.background_color,
            business_email: data.business_email,
            contact_email: data.contact_email,
            support_phone: data.support_phone,
            business_address: data.business_address,
            website_url: data.website_url,
            support_hours: data.support_hours,
            support_response_time: data.support_response_time,
            grievance_officer_name:
              (data as Record<string, unknown>).grievance_officer_name ?? 'Guruprasad',
            grievance_officer_email:
              (data as Record<string, unknown>).grievance_officer_email ?? data.contact_email,
            grievance_officer_phone:
              (data as Record<string, unknown>).grievance_officer_phone ?? data.support_phone,
            payment_partner_label:
              ((data as Record<string, unknown>).payment_partner_label as string | undefined) ||
              'our secure payment partner',
            payment_provider: provider.name,
            payment_mode: provider.getCheckoutMode ? provider.getCheckoutMode() : 'production',
            checkout_script_url: provider.checkoutScriptUrl,
            show_categories: data.show_categories,
            show_compare_price:
              (data as Record<string, unknown>).show_compare_price ?? true,
            policies_last_updated:
              (data as Record<string, unknown>).policies_last_updated ?? '22 December 2026',
            policy_statuses: data.policy_statuses,
            social_links: data.social_links,
            razorpay_key_id: data.razorpay_key_id || env.RAZORPAY_KEY_ID || null,
            download_expiry_minutes: data.download_expiry_minutes,
            default_download_limit: data.default_download_limit,
            privacy_policy: data.privacy_policy,
            terms_and_conditions: data.terms_and_conditions,
            refund_policy: data.refund_policy,
            delivery_policy: data.delivery_policy,
            about_content: data.about_content,
            seo_default_title: data.seo_default_title,
            seo_default_description: data.seo_default_description,
            ga4_measurement_id: data.ga4_measurement_id,
            gtm_container_id: data.gtm_container_id,
            meta_pixel_id: data.meta_pixel_id,
          }
        : {
            payment_partner_label: 'our secure payment partner',
            payment_provider: provider.name,
            payment_mode: provider.getCheckoutMode ? provider.getCheckoutMode() : 'production',
            checkout_script_url: provider.checkoutScriptUrl,
            razorpay_key_id: env.RAZORPAY_KEY_ID || null,
          },
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/categories', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('product_categories')
      .select('id, name, slug, description, image_url, display_order')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) throw new HttpError(500, error.message);
    res.json({ categories: data ?? [] });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/products', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const featured = req.query.featured === 'true';
    const bestSeller = req.query.bestSeller === 'true';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));
    const offset = (page - 1) * limit;

    let categoryIdFilter: string | null = null;
    if (categorySlug) {
      const { data: cat } = await supabase
        .from('product_categories')
        .select('id')
        .eq('slug', categorySlug)
        .eq('is_active', true)
        .maybeSingle();
      if (!cat) {
        res.json({ products: [], total: 0, page, limit });
        return;
      }
      categoryIdFilter = cat.id;
    }

    let query = supabase
      .from('products')
      .select(
        `id, name, slug, subtitle, headline, short_description, price, sale_price, category_id,
         thumbnail, whats_included, file_formats, file_size_label, file_count, allow_multiple_quantity,
         cta_label, is_featured, is_best_seller, created_at,
         category:product_categories(id, name, slug)`,
        { count: 'exact' }
      )
      .eq('status', 'published');

    if (categoryIdFilter) {
      query = query.eq('category_id', categoryIdFilter);
    }
    if (featured) {
      query = query.eq('is_featured', true);
    }
    if (bestSeller) {
      query = query.eq('is_best_seller', true);
    }
    if (search) {
      const sanitized = search.replace(/[%_]/g, '');
      query = query.or(
        `name.ilike.%${sanitized}%,short_description.ilike.%${sanitized}%,headline.ilike.%${sanitized}%`
      );
    }
    if (minPrice !== null && !Number.isNaN(minPrice)) {
      query = query.gte('price', Math.round(minPrice * 100));
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice)) {
      query = query.lte('price', Math.round(maxPrice * 100));
    }

    if (sort === 'price_asc') {
      query = query.order('sale_price', { ascending: true, nullsFirst: false }).order('price', { ascending: true });
    } else if (sort === 'price_desc') {
      query = query.order('price', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw new HttpError(500, error.message);

    res.json({
      products: data ?? [],
      total: count ?? 0,
      page,
      limit,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/products/:slug', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { slug } = req.params;
    const resolvedSlug = SLUG_ALIASES[slug] || slug;

    const { data: product, error } = await supabase
      .from('products')
      .select('*, category:product_categories(id, name, slug)')
      .eq('slug', resolvedSlug)
      .eq('status', 'published')
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);
    if (!product) throw new HttpError(404, 'Product not found');

    // Never return admin-only delivery_url in any public response
    const { delivery_url: _omitDeliveryUrl, ...publicProduct } = product as Record<string, unknown>;

    const [
      { data: images },
      { data: faqs },
      { data: reviews },
      { data: filesSummary },
      { data: related },
    ] = await Promise.all([
      supabase
        .from('product_images')
        .select('id, image_url, alt_text, display_order, is_primary')
        .eq('product_id', product.id)
        .order('display_order', { ascending: true }),
      supabase
        .from('product_faqs')
        .select('id, question, answer, display_order')
        .eq('product_id', product.id)
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('testimonials')
        .select('id, customer_name, customer_role, title, rating, content, verified_order_id, created_at')
        .eq('product_id', product.id)
        .eq('status', 'approved')
        .not('verified_order_id', 'is', null)
        .order('created_at', { ascending: false }),
      // Only expose file format & size metadata publicly (never storage_path or internal filenames before purchase)
      supabase
        .from('product_files')
        .select('id, file_format, file_size')
        .eq('product_id', product.id)
        .eq('is_active', true)
        .order('display_order', { ascending: true }),
      supabase
        .from('products')
        .select('id, name, slug, short_description, price, sale_price, thumbnail, category:product_categories(id, name, slug)')
        .eq('status', 'published')
        .neq('id', product.id)
        .limit(4),
    ]);

    res.json({
      product: publicProduct,
      canonicalSlug: resolvedSlug,
      images: images ?? [],
      faqs: faqs ?? [],
      reviews: reviews ?? [],
      filesSummary: (filesSummary ?? []).map((f) => ({
        id: f.id,
        file_format: f.file_format,
        file_size: f.file_size,
      })),
      relatedProducts: related ?? [],
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/faqs', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('product_faqs')
      .select('id, product_id, faq_group, question, answer, display_order')
      .is('product_id', null)
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) throw new HttpError(500, error.message);
    res.json({ faqs: data ?? [] });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/testimonials', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const featuredOnly = req.query.featured === 'true';

    let query = supabase
      .from('testimonials')
      .select(
        'id, product_id, customer_name, customer_role, title, rating, content, verified_order_id, is_featured, created_at, product:products(id, name, slug)'
      )
      .eq('status', 'approved')
      .not('verified_order_id', 'is', null)
      .order('created_at', { ascending: false });

    if (featuredOnly) {
      query = query.eq('is_featured', true);
    }

    const { data, error } = await query.limit(12);
    if (error) throw new HttpError(500, error.message);
    res.json({ testimonials: data ?? [] });
  } catch (err) {
    next(err);
  }
});

const reviewSchema = z.object({
  productId: z.string().uuid().optional(),
  customerName: z.string().trim().min(2).max(100),
  customerRole: z.string().trim().max(100).optional(),
  title: z.string().trim().min(2).max(140).optional(),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(10).max(1500),
  orderNumber: z.string().trim().min(3, 'Verified Order ID is required').max(64),
});

publicRouter.post('/reviews', otpLimiter, async (req, res, next) => {
  try {
    const body = reviewSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const { data: ord } = await supabase
      .from('orders')
      .select('id, payment_status, order_status')
      .eq('order_number', body.orderNumber)
      .eq('payment_status', 'paid')
      .neq('order_status', 'refunded')
      .maybeSingle();

    if (!ord) {
      throw new HttpError(400, 'Please enter a valid, paid Order ID to submit verified buyer feedback.');
    }

    const verifiedOrderId = ord.id;

    const { error } = await supabase.from('testimonials').insert({
      product_id: body.productId ?? null,
      customer_name: body.customerName,
      customer_role: body.customerRole ?? null,
      title: body.title ?? null,
      rating: body.rating,
      content: body.content,
      status: 'pending', // Always moderated by admin before display
      is_featured: false,
      verified_order_id: verifiedOrderId,
    });

    if (error) throw new HttpError(500, error.message);
    res.status(201).json({
      message: 'Thank you for your feedback! Your review has been submitted for verification.',
    });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  subject: z.string().trim().min(3).max(200),
  orderNumber: z.string().trim().max(64).optional(),
  message: z.string().trim().min(10).max(4000),
  website: z.string().max(200).optional(), // Honeypot
  meta: z
    .object({
      fbp: z.string().max(200).optional(),
      fbc: z.string().max(300).optional(),
      eventSourceUrl: z.string().max(1000).optional(),
    })
    .optional(),
});

publicRouter.post('/contact', otpLimiter, async (req, res, next) => {
  try {
    const body = contactSchema.parse(req.body);
    if (body.website && body.website.trim().length > 0) {
      res.status(201).json({ message: 'Your support request has been received.' });
      return;
    }
    const supabase = getSupabaseAdmin();

    const { data: savedEnquiry, error } = await supabase
      .from('support_messages')
      .insert({
        name: body.name,
        email: body.email.toLowerCase(),
        subject: body.subject,
        order_number: body.orderNumber || null,
        message: body.message,
      })
      .select('id')
      .single();

    if (error || !savedEnquiry) throw new HttpError(500, error?.message || 'Unable to save message');

    const metaCtx = extractRequestMetaContext(req, body.meta);
    void sendMetaEvent({
      eventName: 'Lead',
      eventId: `lead_${savedEnquiry.id}`,
      eventSourceUrl: metaCtx.eventSourceUrl,
      userData: {
        email: body.email.toLowerCase(),
        fullName: body.name,
        country: 'IN',
        clientIpAddress: metaCtx.clientIp,
        clientUserAgent: metaCtx.userAgent,
        fbp: metaCtx.fbp,
        fbc: metaCtx.fbc,
      },
      customData: {
        content_name: 'Customer Support Enquiry',
      },
    });

    await Promise.allSettled([
      sendSupportConfirmationEmail({
        name: body.name,
        email: body.email.toLowerCase(),
        subject: body.subject,
      }),
      sendAdminSupportAlertEmail({
        name: body.name,
        email: body.email.toLowerCase(),
        subject: body.subject,
        orderNumber: body.orderNumber || null,
        message: body.message,
      }),
    ]);

    res.status(201).json({
      message: 'Your support request has been received.',
      enquiryId: savedEnquiry.id,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const siteUrl = env.FRONTEND_URL.replace(/\/$/, '');
    let productSlugs: Array<{ slug: string; updated_at: string }> = [];
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdmin();
      const { data } = await supabase
        .from('products')
        .select('slug, updated_at')
        .eq('status', 'published');
      productSlugs = data ?? [];
    }

    const staticRoutes = [
      '/',
      '/shop',
      '/pricing',
      '/faq',
      '/about-us',
      '/contact-us',
      '/my-orders',
      '/order-lookup',
      '/my-downloads',
      '/privacy-policy',
      '/terms-and-conditions',
      '/refund-policy',
      '/delivery-policy',
      '/licence',
      '/disclaimer',
    ];

    const urls = [
      ...staticRoutes.map(
        (path) => `<url><loc>${siteUrl}${path}</loc><changefreq>weekly</changefreq></url>`
      ),
      ...productSlugs.map(
        (p) =>
          `<url><loc>${siteUrl}/products/${p.slug}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod><changefreq>weekly</changefreq></url>`
      ),
    ].join('\n  ');

    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls}
</urlset>`);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/robots.txt', (_req, res) => {
  const siteUrl = env.FRONTEND_URL.replace(/\/$/, '');
  res.type('text/plain').send(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /order/
Disallow: /payment/

Sitemap: ${siteUrl}/api/sitemap.xml
`);
});
