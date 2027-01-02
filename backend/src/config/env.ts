import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  BACKEND_URL: z.string().url().default('http://localhost:4000'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),

  SUPABASE_URL: z.string().default(''),
  SUPABASE_ANON_KEY: z.string().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(''),

  PAYMENT_PROVIDER: z.string().trim().min(1).default('razorpay'),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),

  CASHFREE_APP_ID: z.string().default(''),
  CASHFREE_SECRET_KEY: z.string().default(''),
  CASHFREE_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  CASHFREE_WEBHOOK_SECRET: z.string().default(''),

  RESEND_API_KEY: z.string().default(''),
  EMAIL_FROM: z.string().default('MegaSmartBundle <orders@megasmartbundle.com>'),

  META_PIXEL_ID: z.string().default(''),
  META_CAPI_ACCESS_TOKEN: z.string().default(''),
  META_GRAPH_API_VERSION: z.string().trim().min(1).default('v21.0'),
  META_TEST_EVENT_CODE: z.string().default(''),

  ORDER_ACCESS_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(365),
  SIGNED_URL_EXPIRY_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
  OTP_EXPIRY_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().min(10).default(2048),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed;
  }
}

export const env = {
  ...parsed.data,
  SUPABASE_URL: normalizeSupabaseUrl(parsed.data.SUPABASE_URL),
};

export const allowedCorsOrigins = env.CORS_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
