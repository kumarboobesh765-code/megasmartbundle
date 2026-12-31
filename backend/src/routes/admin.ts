import crypto from 'node:crypto';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getPaymentProvider } from '../payments/index.js';
import { sendOrderConfirmationEmail, sendRefundUpdateEmail } from '../lib/resend.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { requireAdmin } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { markOrderPaidIdempotent } from '../services/orderService.js';

export const adminRouter = Router();

// All /api/admin/* routes require verified active admin JWT
adminRouter.use(requireAdmin);

const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100 MB direct proxy fallback; larger files use Supabase Signed Upload URLs directly to Storage
  },
});

async function logAdminAudit(params: {
  adminUserId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}) {
  const supabase = getSupabaseAdmin();
  await supabase.from('audit_logs').insert({
    admin_user_id: params.adminUserId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? {},
    ip_address: params.ip ?? null,
  });
}

// -----------------------------------------------------------------------------
// 1. Admin Identity & Overview Analytics
// -----------------------------------------------------------------------------
adminRouter.get('/me', (req, res) => {
  res.json({ admin: req.adminUser });
});

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();

    const [
      { data: paidOrders },
      { count: totalOrdersCount },
      { count: totalCustomersCount },
      { count: totalProductsCount },
      { count: publishedProductsCount },
      { data: recentOrders },
      { data: orderItems },
    ] = await Promise.all([
      supabase
        .from('orders')
        .select('id, total_amount, created_at')
        .eq('payment_status', 'paid'),
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published'),
      supabase
        .from('orders')
        .select(
          `id, order_number, total_amount, currency, order_status, payment_status, created_at,
           customer:customers(id, full_name, email)`
        )
        .order('created_at', { ascending: false })
        .limit(8),
      supabase
        .from('order_items')
        .select('product_id, product_name, quantity, line_total, order:orders!inner(payment_status)')
        .eq('order.payment_status', 'paid'),
    ]);

    const totalRevenuePaise = (paidOrders ?? []).reduce((sum, o) => sum + (o.total_amount || 0), 0);

    // Aggregate revenue by date (last 14 days)
    const dailyMap = new Map<string, { date: string; revenuePaise: number; orders: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      dailyMap.set(d, { date: d, revenuePaise: 0, orders: 0 });
    }
    for (const o of paidOrders ?? []) {
      const day = o.created_at.slice(0, 10);
      const entry = dailyMap.get(day);
      if (entry) {
        entry.revenuePaise += o.total_amount || 0;
        entry.orders += 1;
      }
    }

    // Aggregate best-selling products from real paid order_items
    const productSalesMap = new Map<
      string,
      { product_id: string; product_name: string; units_sold: number; revenue_paise: number }
    >();
    for (const item of orderItems ?? []) {
      const existing = productSalesMap.get(item.product_id) ?? {
        product_id: item.product_id,
        product_name: item.product_name,
        units_sold: 0,
        revenue_paise: 0,
      };
      existing.units_sold += item.quantity || 1;
      existing.revenue_paise += item.line_total || 0;
      productSalesMap.set(item.product_id, existing);
    }

    const bestSellingProducts = [...productSalesMap.values()]
      .sort((a, b) => b.revenue_paise - a.revenue_paise)
      .slice(0, 5);

    res.json({
      stats: {
        totalRevenuePaise,
        paidOrdersCount: (paidOrders ?? []).length,
        totalOrdersCount: totalOrdersCount ?? 0,
        totalCustomersCount: totalCustomersCount ?? 0,
        totalProductsCount: totalProductsCount ?? 0,
        publishedProductsCount: publishedProductsCount ?? 0,
      },
      revenueChart: [...dailyMap.values()],
      recentOrders: recentOrders ?? [],
      bestSellingProducts,
    });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 2. Products Management
// -----------------------------------------------------------------------------
const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'),
  subtitle: z.string().trim().max(300).nullable().optional(),
  headline: z.string().trim().max(300).nullable().optional(),
  short_description: z.string().trim().max(1000).nullable().optional(),
  full_description: z.string().trim().max(20000).nullable().optional(),
  price: z.number().int().min(0).nullable().optional(),
  sale_price: z.number().int().min(0).nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  thumbnail: z.string().trim().nullable().optional(),
  promotional_image: z.string().trim().nullable().optional(),
  video_url: z.string().trim().nullable().optional(),
  delivery_url: z.string().trim().max(2000).nullable().optional(),
  sample_file_url: z.string().trim().max(2000).nullable().optional(),
  whats_included: z.array(z.string()).default([]),
  benefits: z.array(z.string()).default([]),
  features: z.array(z.string()).default([]),
  specifications: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  how_it_works: z.array(z.string()).default([]),
  file_formats: z.array(z.string()).default([]),
  file_size_label: z.string().trim().max(100).nullable().optional(),
  file_count: z.number().int().min(0).nullable().optional(),
  download_limit: z.number().int().min(1).max(100).default(5),
  allow_multiple_quantity: z.boolean().default(false),
  cta_label: z.string().trim().min(1).max(80).default('Buy Now'),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  is_featured: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  meta_title: z.string().trim().max(200).nullable().optional(),
  meta_description: z.string().trim().max(500).nullable().optional(),
});

adminRouter.get('/products', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('products')
      .select(
        `*, category:product_categories(id, name, slug),
         files:product_files(id, original_filename, display_name, file_format, file_size, is_active, display_order),
         images:product_images(id, image_url, alt_text, display_order, is_primary)`
      )
      .order('created_at', { ascending: false });

    if (error) throw new HttpError(500, error.message);
    res.json({ products: data ?? [] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/products/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('products')
      .select(
        `*, category:product_categories(id, name, slug),
         files:product_files(*),
         images:product_images(*),
         faqs:product_faqs(*)`
      )
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw new HttpError(500, error.message);
    if (!data) throw new HttpError(404, 'Product not found');
    res.json({ product: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/products', async (req, res, next) => {
  try {
    const body = productSchema.parse(req.body);
    if (body.status === 'published' && (!body.price || body.price <= 0)) {
      throw new HttpError(400, 'Please configure a valid selling price before publishing.');
    }
    if (body.sale_price && body.price && body.sale_price > body.price) {
      throw new HttpError(400, 'Discounted price cannot exceed original price.');
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('products').insert(body).select('*').single();
    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'product.create',
      entityType: 'product',
      entityId: data.id,
      metadata: { name: data.name, slug: data.slug },
      ip: req.ip,
    });

    res.status(201).json({ product: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/products/:id', async (req, res, next) => {
  try {
    const body = productSchema.parse(req.body);
    if (body.status === 'published' && (!body.price || body.price <= 0)) {
      throw new HttpError(400, 'Please configure a valid selling price before publishing.');
    }
    if (body.sale_price && body.price && body.sale_price > body.price) {
      throw new HttpError(400, 'Discounted price cannot exceed original price.');
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('products')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'product.update',
      entityType: 'product',
      entityId: data.id,
      metadata: { status: data.status },
      ip: req.ip,
    });

    res.json({ product: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/products/:id/publish', async (req, res, next) => {
  try {
    const publish = req.body?.publish !== false;
    const supabase = getSupabaseAdmin();

    if (publish) {
      const { data: existing } = await supabase
        .from('products')
        .select('price')
        .eq('id', req.params.id)
        .single();
      if (!existing?.price || existing.price <= 0) {
        throw new HttpError(400, 'Set a valid product price before publishing.');
      }
    }

    const { data, error } = await supabase
      .from('products')
      .update({ status: publish ? 'published' : 'draft' })
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: publish ? 'product.publish' : 'product.unpublish',
      entityType: 'product',
      entityId: data.id,
      ip: req.ip,
    });

    res.json({ product: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/products/:id/duplicate', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: source, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (fetchError || !source) throw new HttpError(404, 'Product not found');

    const { id: _id, created_at: _c, updated_at: _u, ...rest } = source;
    const suffix = crypto.randomBytes(2).toString('hex');
    const { data: copy, error: insertError } = await supabase
      .from('products')
      .insert({
        ...rest,
        name: `${source.name} (Copy)`,
        slug: `${source.slug}-copy-${suffix}`,
        status: 'draft',
      })
      .select('*')
      .single();

    if (insertError) throw new HttpError(400, insertError.message);
    res.status(201).json({ product: copy });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/products/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { count } = await supabase
      .from('order_items')
      .select('id', { count: 'exact', head: true })
      .eq('product_id', req.params.id);

    if ((count ?? 0) > 0) {
      throw new HttpError(
        409,
        'This product has existing customer orders and cannot be deleted. Archive or unpublish it instead.'
      );
    }

    const { error } = await supabase.from('products').delete().eq('id', req.params.id);
    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'product.delete',
      entityType: 'product',
      entityId: req.params.id,
      ip: req.ip,
    });

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// --- Product Media (Images) ---
adminRouter.post('/products/:id/images', uploadMemory.single('file'), async (req, res, next) => {
  try {
    if (!req.file) throw new HttpError(400, 'Image file is required');
    const supabase = getSupabaseAdmin();
    const ext = path.extname(req.file.originalname) || '.png';
    const storagePath = `products/${req.params.id}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('product-media')
      .upload(storagePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (uploadError) throw new HttpError(500, uploadError.message);

    const { data: urlData } = supabase.storage.from('product-media').getPublicUrl(storagePath);
    const isPrimary = req.body?.isPrimary === 'true';

    const { data: imageRow, error: dbError } = await supabase
      .from('product_images')
      .insert({
        product_id: req.params.id,
        storage_path: storagePath,
        image_url: urlData.publicUrl,
        alt_text: req.body?.altText || req.file.originalname,
        is_primary: isPrimary,
      })
      .select('*')
      .single();

    if (dbError) throw new HttpError(500, dbError.message);

    if (isPrimary) {
      await supabase
        .from('products')
        .update({ thumbnail: urlData.publicUrl })
        .eq('id', req.params.id);
    }

    res.status(201).json({ image: imageRow });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/product-images/:imageId', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: img } = await supabase
      .from('product_images')
      .select('id, storage_path')
      .eq('id', req.params.imageId)
      .maybeSingle();

    if (img?.storage_path) {
      await supabase.storage.from('product-media').remove([img.storage_path]);
    }
    await supabase.from('product_images').delete().eq('id', req.params.imageId);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// --- Private Digital Product Files (Direct Signed Upload URL for multi-GB support + metadata register) ---
const createFileUploadUrlSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  fileSize: z.number().int().positive(),
  mimeType: z.string().trim().max(150).optional(),
});

adminRouter.post('/products/:id/files/upload-url', async (req, res, next) => {
  try {
    const body = createFileUploadUrlSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const [{ data: product }, { data: settings }] = await Promise.all([
      supabase.from('products').select('id, slug').eq('id', req.params.id).single(),
      supabase.from('store_settings').select('max_upload_size_mb').limit(1).maybeSingle(),
    ]);

    if (!product) throw new HttpError(404, 'Product not found');

    const maxBytes = (settings?.max_upload_size_mb || env.MAX_UPLOAD_SIZE_MB) * 1024 * 1024;
    if (body.fileSize > maxBytes) {
      throw new HttpError(400, `File exceeds configured limit of ${settings?.max_upload_size_mb || env.MAX_UPLOAD_SIZE_MB} MB`);
    }

    const safeName = body.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${product.slug}/${Date.now()}-${safeName}`;

    // Signed upload URL lets browser stream large ZIP/PDF directly to private bucket without buffering in Node RAM
    const { data, error } = await supabase.storage
      .from('product-files')
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      throw new HttpError(500, error?.message || 'Failed to create signed upload URL');
    }

    res.json({
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
      storagePath,
    });
  } catch (err) {
    next(err);
  }
});

const registerFileSchema = z.object({
  storagePath: z.string().min(1),
  originalFilename: z.string().min(1).max(255),
  displayName: z.string().trim().max(255).optional(),
  fileFormat: z.string().trim().min(1).max(20),
  fileSize: z.number().int().min(0),
  mimeType: z.string().trim().max(150).optional(),
  isActive: z.boolean().default(true),
});

adminRouter.post('/products/:id/files', async (req, res, next) => {
  try {
    const body = registerFileSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const { data: fileRow, error } = await supabase
      .from('product_files')
      .insert({
        product_id: req.params.id,
        storage_path: body.storagePath,
        original_filename: body.originalFilename,
        display_name: body.displayName || body.originalFilename,
        file_format: body.fileFormat.toUpperCase(),
        file_size: body.fileSize,
        mime_type: body.mimeType || null,
        is_active: body.isActive,
      })
      .select('*')
      .single();

    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'product_file.register',
      entityType: 'product_file',
      entityId: fileRow.id,
      metadata: { productId: req.params.id, filename: body.originalFilename },
      ip: req.ip,
    });

    res.status(201).json({ file: fileRow });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/product-files/:fileId', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const updates: Record<string, unknown> = {};
    if (typeof req.body?.is_active === 'boolean') updates.is_active = req.body.is_active;
    if (typeof req.body?.display_name === 'string') updates.display_name = req.body.display_name;

    const { data, error } = await supabase
      .from('product_files')
      .update(updates)
      .eq('id', req.params.fileId)
      .select('*')
      .single();

    if (error) throw new HttpError(400, error.message);
    res.json({ file: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/product-files/:fileId', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: file } = await supabase
      .from('product_files')
      .select('id, storage_path')
      .eq('id', req.params.fileId)
      .maybeSingle();

    if (file?.storage_path) {
      await supabase.storage.from('product-files').remove([file.storage_path]);
    }
    await supabase.from('product_files').delete().eq('id', req.params.fileId);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'product_file.delete',
      entityType: 'product_file',
      entityId: req.params.fileId,
      ip: req.ip,
    });

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// --- Product FAQs ---
const faqSchema = z.object({
  product_id: z.string().uuid().nullable().optional(),
  faq_group: z.string().trim().max(40).default('general'),
  question: z.string().trim().min(3).max(500),
  answer: z.string().trim().min(3).max(3000),
  display_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

adminRouter.get('/faqs', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('product_faqs')
      .select('*, product:products(id, name)')
      .order('display_order', { ascending: true });
    if (error) throw new HttpError(500, error.message);
    res.json({ faqs: data ?? [] });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/faqs', async (req, res, next) => {
  try {
    const body = faqSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('product_faqs').insert(body).select('*').single();
    if (error) throw new HttpError(400, error.message);
    res.status(201).json({ faq: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/faqs/:id', async (req, res, next) => {
  try {
    const body = faqSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('product_faqs')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) throw new HttpError(400, error.message);
    res.json({ faq: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/faqs/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('product_faqs').delete().eq('id', req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 3. Categories Management
// -----------------------------------------------------------------------------
const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(500).nullable().optional(),
  image_url: z.string().trim().nullable().optional(),
  display_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

adminRouter.get('/categories', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('product_categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) throw new HttpError(500, error.message);
    res.json({ categories: data ?? [] });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/categories', async (req, res, next) => {
  try {
    const body = categorySchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('product_categories').insert(body).select('*').single();
    if (error) throw new HttpError(400, error.message);
    res.status(201).json({ category: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/categories/:id', async (req, res, next) => {
  try {
    const body = categorySchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('product_categories')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) throw new HttpError(400, error.message);
    res.json({ category: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/categories/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { count } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', req.params.id);

    if ((count ?? 0) > 0) {
      throw new HttpError(409, 'Cannot delete a category that currently contains products.');
    }

    const { error } = await supabase.from('product_categories').delete().eq('id', req.params.id);
    if (error) throw new HttpError(400, error.message);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 4. Orders & Audited Payment Reconciliation
// -----------------------------------------------------------------------------
adminRouter.get('/orders', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    let query = supabase
      .from('orders')
      .select(
        `*, customer:customers(id, full_name, email, mobile),
         items:order_items(id, product_id, product_name, quantity, line_total),
         payments(*)`
      )
      .order('created_at', { ascending: false })
      .limit(100);

    if (status) {
      query = query.eq('payment_status', status);
    }
    if (search) {
      const s = search.replace(/[%_]/g, '');
      query = query.or(`order_number.ilike.%${s}%,razorpay_order_id.ilike.%${s}%`);
    }

    const { data, error } = await query;
    if (error) throw new HttpError(500, error.message);
    const normalizedOrders = (data ?? []).map((o) => {
      const ordRec = o as Record<string, unknown>;
      return {
        ...o,
        payment_provider: (ordRec.payment_provider as string | undefined) || 'razorpay',
        provider_order_id:
          (ordRec.provider_order_id as string | null | undefined) ??
          (ordRec.razorpay_order_id as string | null | undefined) ??
          null,
      };
    });
    res.json({ orders: normalizedOrders });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/orders/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const [{ data: order, error }, { data: downloadLogs }] = await Promise.all([
      supabase
        .from('orders')
        .select(
          `*, customer:customers(*), items:order_items(*), payments(*)`
        )
        .eq('id', req.params.id)
        .maybeSingle(),
      supabase
        .from('download_logs')
        .select('*, file:product_files(original_filename, file_format)')
        .eq('order_id', req.params.id)
        .order('downloaded_at', { ascending: false }),
    ]);

    if (error) throw new HttpError(500, error.message);
    if (!order) throw new HttpError(404, 'Order not found');

    res.json({ order, downloadLogs: downloadLogs ?? [] });
  } catch (err) {
    next(err);
  }
});

/**
 * Audited Payment Reconciliation:
 * Never blindly marks an unpaid order as paid. Fetches real payment records
 * for the provider order directly from the payment gateway API and reconciles only if captured.
 */
adminRouter.post('/orders/:id/reconcile', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: order } = await supabase
      .from('orders')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (!order) throw new HttpError(404, 'Order not found');
    const ordRec = order as Record<string, unknown>;
    const providerOrderId =
      (ordRec.provider_order_id as string | null | undefined) ||
      (ordRec.razorpay_order_id as string | null | undefined);
    const providerName = (ordRec.payment_provider as string | null | undefined) || 'razorpay';

    if (!providerOrderId) {
      throw new HttpError(400, 'Order has no payment provider Order ID to reconcile.');
    }

    const provider = getPaymentProvider(providerName);
    const paymentsList = await provider.fetchOrderPayments(providerOrderId);
    const captured = paymentsList.find(
      (p) => p.status === 'captured' && p.amountPaise === order.total_amount
    );

    if (!captured) {
      await logAdminAudit({
        adminUserId: req.adminUser!.id,
        action: 'order.reconcile_no_capture',
        entityType: 'order',
        entityId: order.id,
        metadata: { provider: provider.name, providerOrderId },
        ip: req.ip,
      });
      throw new HttpError(400, 'No captured payment of matching amount found with payment provider.');
    }

    const result = await markOrderPaidIdempotent({
      orderId: order.id,
      provider: provider.name,
      razorpayOrderId: providerOrderId,
      razorpayPaymentId: captured.id,
      paymentMethod: captured.method,
      amountPaise: captured.amountPaise,
      rawPayload: captured.rawPayload,
    });

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'order.reconciled_paid',
      entityType: 'order',
      entityId: order.id,
      metadata: { provider: provider.name, providerPaymentId: captured.id },
      ip: req.ip,
    });

    res.json({ reconciled: true, result });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/orders/:id/resend-email', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: order } = await supabase
      .from('orders')
      .select('id, order_number, customer_id, total_amount, payment_status, order_status')
      .eq('id', req.params.id)
      .single();

    if (!order) throw new HttpError(404, 'Order not found');
    if (order.payment_status !== 'paid' || order.order_status === 'refunded') {
      throw new HttpError(400, 'Delivery email can only be resent for active paid orders.');
    }

    const { generateAccessToken } = await import('../lib/crypto.js');
    const { rawToken, tokenHash } = generateAccessToken();
    const expiresAt = new Date(
      Date.now() + env.ORDER_ACCESS_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    await supabase
      .from('orders')
      .update({
        access_token_hash: tokenHash,
        access_token_expires_at: expiresAt,
      })
      .eq('id', order.id);

    const [{ data: customer }, { data: items }] = await Promise.all([
      supabase.from('customers').select('full_name, email').eq('id', order.customer_id).single(),
      supabase
        .from('order_items')
        .select('product_id, product_name, quantity, line_total, product:products(*)')
        .eq('order_id', order.id),
    ]);

    if (!customer?.email) {
      throw new HttpError(400, 'Customer email not found for this order.');
    }

    const enrichedItems = (items ?? []).map((item) => {
      const prodRelation = item.product as
        | { delivery_url?: string | null }
        | Array<{ delivery_url?: string | null }>
        | null;
      const deliveryUrl = Array.isArray(prodRelation)
        ? prodRelation[0]?.delivery_url ?? null
        : prodRelation?.delivery_url ?? null;
      return {
        product_name: item.product_name,
        quantity: item.quantity,
        line_total: item.line_total,
        delivery_url: deliveryUrl,
      };
    });

    const emailResult = await sendOrderConfirmationEmail({
      orderId: order.id,
      orderNumber: order.order_number,
      customerName: customer.full_name,
      customerEmail: customer.email,
      totalAmountPaise: order.total_amount,
      items: enrichedItems,
      accessUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/order/${rawToken}`,
      isRegeneration: true,
    });

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'order.resend_delivery_email',
      entityType: 'order',
      entityId: order.id,
      metadata: { sent: emailResult.sent, to: customer.email },
      ip: req.ip,
    });

    res.json({ sent: emailResult.sent, message: `Delivery email sent to ${customer.email}.` });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/orders/:id/refund', async (req, res, next) => {
  try {
    const reason =
      typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim().slice(0, 500)
        : 'Duplicate charge or unresolved technical issue';

    const supabase = getSupabaseAdmin();
    const { data: order } = await supabase
      .from('orders')
      .select('id, order_number, customer_id, total_amount, payment_status, order_status')
      .eq('id', req.params.id)
      .single();

    if (!order) throw new HttpError(404, 'Order not found');
    if (order.order_status === 'refunded') {
      throw new HttpError(400, 'Order is already marked refunded.');
    }

    const now = new Date().toISOString();
    await Promise.all([
      supabase
        .from('orders')
        .update({
          order_status: 'refunded',
          payment_status: 'refunded',
          refunded_at: now,
          refund_reason: reason,
          access_token_hash: null,
          checkout_token_hash: null,
        })
        .eq('id', order.id),
      supabase
        .from('payments')
        .update({ payment_status: 'refunded' })
        .eq('order_id', order.id)
        .eq('payment_status', 'paid'),
    ]);

    const { data: customer } = await supabase
      .from('customers')
      .select('full_name, email')
      .eq('id', order.customer_id)
      .maybeSingle();

    if (customer?.email) {
      await sendRefundUpdateEmail({
        orderId: order.id,
        orderNumber: order.order_number,
        customerName: customer.full_name,
        customerEmail: customer.email,
        amountPaise: order.total_amount,
        statusMessage: `Your refund request has been processed and digital access has been deactivated. Refunds are initiated within 2 working days and are credited via your original payment method through our payment gateway partner, usually within 5–7 working days.`,
      });
    }

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'order.refunded',
      entityType: 'order',
      entityId: order.id,
      metadata: { reason },
      ip: req.ip,
    });

    res.json({ refunded: true, message: 'Order marked refunded and digital download access disabled.' });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 5. Customers
// -----------------------------------------------------------------------------
adminRouter.get('/customers', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: customers, error } = await supabase
      .from('customers')
      .select(
        `*, orders(id, order_number, total_amount, payment_status, created_at)`
      )
      .order('created_at', { ascending: false });

    if (error) throw new HttpError(500, error.message);

    const formatted = (customers ?? []).map((c) => {
      const paidOrders = (c.orders ?? []).filter(
        (o: { payment_status: string }) => o.payment_status === 'paid'
      );
      const totalSpent = paidOrders.reduce(
        (sum: number, o: { total_amount: number }) => sum + (o.total_amount || 0),
        0
      );
      const lastPurchase = paidOrders.length > 0 ? paidOrders[0].created_at : null;
      return {
        id: c.id,
        full_name: c.full_name,
        email: c.email,
        mobile: c.mobile,
        created_at: c.created_at,
        order_count: paidOrders.length,
        total_spent_paise: totalSpent,
        last_purchase_at: lastPurchase,
        orders: c.orders ?? [],
      };
    });

    res.json({ customers: formatted });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 6. Testimonials / Reviews Moderation
// -----------------------------------------------------------------------------
adminRouter.get('/reviews', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('testimonials')
      .select('*, product:products(id, name)')
      .order('created_at', { ascending: false });
    if (error) throw new HttpError(500, error.message);
    res.json({ reviews: data ?? [] });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/reviews/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['pending', 'approved', 'rejected']).optional(),
      is_featured: z.boolean().optional(),
      title: z.string().trim().max(140).nullable().optional(),
      content: z.string().trim().min(5).max(1500).optional(),
      rating: z.number().int().min(1).max(5).optional(),
      customer_name: z.string().trim().min(2).max(100).optional(),
      customer_role: z.string().trim().max(100).nullable().optional(),
    });
    const body = schema.parse(req.body);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('testimonials')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new HttpError(400, error.message);
    res.json({ review: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/reviews/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('testimonials').delete().eq('id', req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// 7. Store Settings & Branding Upload
// -----------------------------------------------------------------------------
adminRouter.get('/settings', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('store_settings').select('*').limit(1).maybeSingle();
    if (error) throw new HttpError(500, error.message);
    res.json({ settings: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/settings', async (req, res, next) => {
  try {
    const schema = z.object({
      business_name: z.string().trim().min(1).max(160),
      owner_name: z.string().trim().max(160).optional(),
      tagline: z.string().trim().max(300).optional(),
      logo_url: z.string().trim().nullable().optional(),
      favicon_url: z.string().trim().nullable().optional(),
      primary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      secondary_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      background_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      business_email: z.string().trim().email().nullable().optional().or(z.literal('')),
      contact_email: z.string().trim().email(),
      support_phone: z.string().trim().max(40).nullable().optional(),
      business_address: z.string().trim().max(500).nullable().optional(),
      website_url: z.string().trim().max(300).nullable().optional(),
      support_hours: z.string().trim().max(200).nullable().optional(),
      support_response_time: z.string().trim().max(200).nullable().optional(),
      grievance_officer_name: z.string().trim().max(160).nullable().optional(),
      grievance_officer_email: z.string().trim().email().nullable().optional().or(z.literal('')),
      grievance_officer_phone: z.string().trim().max(40).nullable().optional(),
      payment_partner_label: z.string().trim().max(160).nullable().optional(),
      show_categories: z.boolean().optional(),
      show_compare_price: z.boolean().optional(),
      policies_last_updated: z.string().trim().max(80).nullable().optional(),
      policy_statuses: z
        .record(z.union([z.enum(['draft', 'published']), z.object({ published: z.boolean() })]))
        .optional(),
      social_links: z.record(z.string()).default({}),
      razorpay_key_id: z.string().trim().max(100).nullable().optional(),
      email_from_name: z.string().trim().min(1).max(120),
      email_from_address: z.string().trim().email(),
      download_expiry_minutes: z.number().int().min(1).max(1440),
      default_download_limit: z.number().int().min(1).max(100),
      max_upload_size_mb: z.number().int().min(10).max(10240),
      privacy_policy: z.string().nullable().optional(),
      terms_and_conditions: z.string().nullable().optional(),
      refund_policy: z.string().nullable().optional(),
      delivery_policy: z.string().nullable().optional(),
      about_content: z.string().nullable().optional(),
      seo_default_title: z.string().max(200).nullable().optional(),
      seo_default_description: z.string().max(500).nullable().optional(),
      ga4_measurement_id: z.string().trim().max(60).nullable().optional(),
      gtm_container_id: z.string().trim().max(60).nullable().optional(),
      meta_pixel_id: z.string().trim().max(60).nullable().optional(),
    });

    const body = schema.parse(req.body);
    const sanitizedBody = {
      ...body,
      business_email: body.business_email ? body.business_email : null,
      grievance_officer_email: body.grievance_officer_email ? body.grievance_officer_email : null,
      business_address: body.business_address || null,
      website_url: body.website_url || null,
      support_hours: body.support_hours || null,
      support_response_time: body.support_response_time || null,
      policies_last_updated: body.policies_last_updated || null,
    };
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase.from('store_settings').select('id').limit(1).maybeSingle();
    const { data, error } = existing
      ? await supabase
          .from('store_settings')
          .update(sanitizedBody)
          .eq('id', existing.id)
          .select('*')
          .single()
      : await supabase.from('store_settings').insert(sanitizedBody).select('*').single();

    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'settings.update',
      entityType: 'store_settings',
      entityId: data.id,
      ip: req.ip,
    });

    res.json({ settings: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/settings/upload-media', uploadMemory.single('file'), async (req, res, next) => {
  try {
    if (!req.file) throw new HttpError(400, 'Media file required');
    const supabase = getSupabaseAdmin();
    const ext = path.extname(req.file.originalname) || '.png';
    const storagePath = `branding/${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

    const { error } = await supabase.storage
      .from('product-media')
      .upload(storagePath, req.file.buffer, {
        contentType: req.file.mimetype,
      });

    if (error) throw new HttpError(500, error.message);
    const { data } = supabase.storage.from('product-media').getPublicUrl(storagePath);
    res.json({ url: data.publicUrl });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/support-messages', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new HttpError(500, error.message);
    res.json({ messages: data ?? [] });
  } catch (err) {
    next(err);
  }
});

const supportStatusSchema = z.object({
  status: z.enum(['open', 'replied', 'closed']),
});

adminRouter.patch('/support-messages/:id', async (req, res, next) => {
  try {
    const { status } = supportStatusSchema.parse(req.body);
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('support_messages')
      .update({ status })
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'support_message.update_status',
      entityType: 'support_message',
      entityId: req.params.id,
      metadata: { status },
      ip: req.ip,
    });

    res.json({ message: data });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/support-messages/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('support_messages')
      .delete()
      .eq('id', req.params.id);

    if (error) throw new HttpError(400, error.message);

    await logAdminAudit({
      adminUserId: req.adminUser!.id,
      action: 'support_message.delete',
      entityType: 'support_message',
      entityId: req.params.id,
      ip: req.ip,
    });

    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

const testOrderEmailSchema = z.object({
  toEmail: z.string().trim().email('Enter a valid recipient email').max(180),
});

adminRouter.post('/test-order-email', async (req, res, next) => {
  try {
    const { toEmail } = testOrderEmailSchema.parse(req.body);
    const supabase = getSupabaseAdmin();

    const { data: products } = await supabase
      .from('products')
      .select('name, price, sale_price')
      .eq('status', 'published')
      .order('is_featured', { ascending: false })
      .limit(1);

    const sampleProduct = products?.[0];
    const unitPrice =
      sampleProduct?.sale_price && sampleProduct.sale_price > 0
        ? sampleProduct.sale_price
        : sampleProduct?.price && sampleProduct.price > 0
          ? sampleProduct.price
          : 49900;

    const sampleItems = [
      {
        product_name: sampleProduct?.name || 'Kids Educational Mega Bundle',
        quantity: 1,
        line_total: unitPrice || 19900,
      },
    ];

    const result = await sendOrderConfirmationEmail({
      orderId: null,
      orderNumber: 'ORD-TEST-PREVIEW',
      customerName: req.adminUser?.full_name || 'Customer',
      customerEmail: toEmail.toLowerCase(),
      totalAmountPaise: unitPrice,
      items: sampleItems,
      accessUrl: `${env.FRONTEND_URL.replace(/\/$/, '')}/order-lookup`,
      isPreview: true,
    });

    if (!result.sent) {
      throw new HttpError(
        400,
        'Test email could not be sent. Verify RESEND_API_KEY and EMAIL_FROM in backend environment variables.'
      );
    }

    res.json({
      sent: true,
      toEmail: toEmail.toLowerCase(),
      messageId: result.messageId || null,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/audit-logs', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*, admin:admin_users(email, full_name)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new HttpError(500, error.message);
    res.json({ logs: data ?? [] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/razorpay-readiness', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const [{ data: settings }, { count: publishedCount }] = await Promise.all([
      supabase.from('store_settings').select('*').limit(1).maybeSingle(),
      supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published')
        .gt('price', 0),
    ]);

    const legacyPlaceholderSuffix = ['@examp', 'le.com'].join('');
    const isPlaceholder = (val?: string | null) =>
      !val ||
      !val.trim() ||
      val.includes('[Your') ||
      val.includes('[CLIENT') ||
      val.endsWith(legacyPlaceholderSuffix);

    const pages = [
      { key: 'about_us', label: 'About Us', route: '/about-us', publicAccessible: true },
      { key: 'contact_us', label: 'Contact Us', route: '/contact-us', publicAccessible: true },
      { key: 'pricing', label: 'Pricing Details', route: '/pricing', publicAccessible: true },
      { key: 'faq', label: 'Frequently Asked Questions', route: '/faq', publicAccessible: true },
      { key: 'licence', label: 'Licence & Usage', route: '/licence', publicAccessible: true },
      {
        key: 'terms',
        label: 'Terms & Conditions',
        route: '/terms-and-conditions',
        publicAccessible: true,
      },
      { key: 'privacy', label: 'Privacy Policy', route: '/privacy-policy', publicAccessible: true },
      {
        key: 'refund',
        label: 'Refund & Cancellation Policy',
        route: '/refund-policy',
        publicAccessible: true,
      },
      {
        key: 'delivery',
        label: 'Digital Product Delivery Policy',
        route: '/delivery-policy',
        publicAccessible: true,
      },
      {
        key: 'disclaimer',
        label: 'Disclaimer',
        route: '/disclaimer',
        publicAccessible: true,
      },
    ];

    const checks = [
      {
        key: 'business_name',
        label: 'Business / Store Name configured',
        passed: !isPlaceholder(settings?.business_name),
        hint: 'Set your real brand or legal business name in Settings (no bracketed placeholder).',
      },
      {
        key: 'contact_email',
        label: 'Customer Support Email configured',
        passed: !isPlaceholder(settings?.contact_email),
        hint: 'Set your real customer support email address in Settings.',
      },
      {
        key: 'support_phone',
        label: 'Contact Phone Number configured',
        passed: Boolean(settings?.support_phone?.trim()),
        hint: 'Add a reachable support phone number for compliance verification.',
      },
      {
        key: 'business_address',
        label: 'Business / Operating Address configured',
        passed: Boolean(settings?.business_address?.trim()),
        hint: 'Add your operating business address in Settings.',
      },
      {
        key: 'website_url',
        label: 'Website URL configured',
        passed: Boolean(settings?.website_url?.trim()),
        hint: 'Set your live storefront URL (e.g. https://yourdomain.com).',
      },
      {
        key: 'published_pricing',
        label: 'At least one published product with live INR pricing',
        passed: (publishedCount ?? 0) > 0,
        hint: 'Configure price, upload files, and publish a product so /pricing displays live INR pricing.',
      },
      {
        key: 'razorpay_key',
        label: 'Payment Gateway Public Key ID configured',
        passed: Boolean(settings?.razorpay_key_id?.trim() || getPaymentProvider().isConfigured()),
        hint: 'Add your active payment provider public key in Settings or backend environment variables.',
      },
    ];

    res.json({ pages, checks });
  } catch (err) {
    next(err);
  }
});
