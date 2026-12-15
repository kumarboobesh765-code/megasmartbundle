# Deployment Guide

## 1. Supabase Setup (Database, Auth & Private Storage)
1. Create a Supabase project at https://supabase.com.
2. Open the **SQL Editor** and run the migration files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_storage_setup.sql`
   - `supabase/migrations/004_seed_initial_data.sql`
   - `supabase/migrations/005_compliance_fields.sql`
   - `supabase/migrations/006_megasmartbundle_upgrade.sql`
   - `supabase/migrations/007_thumbnails_reviews_refund.sql`
3. Verify in **Storage** that:
   - `product-files` exists and is **Private** (`public = false`).
   - `product-media` exists and is **Public** (`public = true`).
4. Create your Admin User:
   - In **Authentication → Users**, create a user with your admin email & password.
   - Copy that user's UUID and insert it into `public.admin_users`:
     ```sql
     INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
     VALUES ('<AUTH_USER_UUID>', 'admin@yourdomain.com', 'Store Owner', 'super_admin', true);
     ```

## 2. Razorpay Configuration
1. Log into Razorpay Dashboard (start in **Test Mode**).
2. Generate API Key ID (`rzp_test_...`) and Key Secret.
3. Add a Webhook pointing to:
   - `https://api.yourdomain.com/api/webhooks/razorpay`
   - Events: `payment.captured`, `order.paid`, `payment.failed`
   - Copy the Webhook Secret (`RAZORPAY_WEBHOOK_SECRET`).

## 3. Resend Email Configuration
1. Create an API key in Resend (https://resend.com).
2. Verify your sending domain and set `EMAIL_FROM` (e.g. `Your Store <orders@yourdomain.com>`).

## 4. Backend Deployment (Render / Railway)
1. Deploy the `backend/` directory.
   - Build command: `npm install && npm run build`
   - Start command: `npm start`
2. Configure environment variables from `.env.example`:
   - `PORT`, `NODE_ENV=production`, `FRONTEND_URL`, `BACKEND_URL`, `CORS_ORIGINS`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `RESEND_API_KEY`, `EMAIL_FROM`

## 5. Frontend Deployment (Vercel / Netlify)
1. Deploy the `frontend/` directory.
   - Build command: `npm install && npm run build`
   - Output directory: `dist`
2. Configure environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_URL=https://api.yourdomain.com/api`
   - `VITE_SITE_URL=https://yourdomain.com`
   - `VITE_RAZORPAY_KEY_ID=rzp_live_...` (or `rzp_test_...` for staging)

## 6. Post-Deploy Initial Store Setup
1. Sign in at `/admin/login`.
2. Go to `/admin/settings` and set your Business Name, Logo, Brand Colors, Support Email, Policies, and Analytics IDs.
3. Go to `/admin/products`, edit **5,00,000+ Kids Educational Mega Bundle**, set the actual selling price & original price, upload product images and private ZIP/PDF files, and click **Publish**.
4. Run a Razorpay Test Mode purchase end-to-end before switching to Live credentials.
