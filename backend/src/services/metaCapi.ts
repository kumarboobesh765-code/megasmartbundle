import crypto from 'node:crypto';
import type { Request } from 'express';
import { env } from '../config/env.js';

export interface MetaCapiUserDataInput {
  email?: string | null;
  phoneE164?: string | null;
  fullName?: string | null;
  country?: string | null;
  customerId?: string | null;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
}

export interface MetaCapiCustomData {
  currency?: string;
  value?: number;
  content_ids?: string[];
  content_name?: string;
  content_type?: string;
  num_items?: number;
  order_id?: string;
}

export interface SendMetaEventParams {
  eventName: string;
  eventId: string;
  eventTime?: number;
  eventSourceUrl?: string | null;
  userData: MetaCapiUserDataInput;
  customData?: MetaCapiCustomData;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key || !val) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function extractRequestMetaContext(
  req: Request,
  bodyMeta?: { fbp?: string | null; fbc?: string | null; eventSourceUrl?: string | null }
): {
  fbp: string | null;
  fbc: string | null;
  clientIp: string | null;
  userAgent: string | null;
  eventSourceUrl: string | null;
} {
  const xff = req.headers['x-forwarded-for'];
  const xffStr = Array.isArray(xff) ? xff[0] : xff;
  const xRealIp = req.headers['x-real-ip'];
  const realIpStr = Array.isArray(xRealIp) ? xRealIp[0] : xRealIp;
  const rawIp = xffStr?.split(',')[0]?.trim() || realIpStr?.trim() || req.ip || null;

  const cookies = parseCookies(req.headers.cookie);
  const fbp = bodyMeta?.fbp?.trim() || cookies._fbp || null;
  const fbc = bodyMeta?.fbc?.trim() || cookies._fbc || null;
  const userAgent = req.get('user-agent')?.trim() || null;
  const eventSourceUrl =
    bodyMeta?.eventSourceUrl?.trim() ||
    req.get('referer')?.trim() ||
    env.FRONTEND_URL.replace(/\/$/, '');

  return {
    fbp,
    fbc,
    clientIp: rawIp,
    userAgent,
    eventSourceUrl,
  };
}

export function buildMetaUserData(input: MetaCapiUserDataInput): Record<string, unknown> {
  const userData: Record<string, unknown> = {};

  const email = input.email?.trim().toLowerCase();
  if (email) {
    userData.em = [sha256Hex(email)];
  }

  const phoneDigits = input.phoneE164?.replace(/\D/g, '');
  if (phoneDigits) {
    userData.ph = [sha256Hex(phoneDigits)];
  }

  const nameParts = (input.fullName || '').trim().split(/\s+/).filter(Boolean);
  if (nameParts.length >= 1) {
    userData.fn = [sha256Hex(nameParts[0].toLowerCase())];
  }
  if (nameParts.length >= 2) {
    userData.ln = [sha256Hex(nameParts.slice(1).join(' ').toLowerCase())];
  }

  const country = input.country?.trim().toLowerCase();
  if (country) {
    userData.country = [sha256Hex(country)];
  }

  const externalRaw = input.customerId?.trim() || email;
  if (externalRaw) {
    userData.external_id = [sha256Hex(externalRaw)];
  }

  if (input.clientIpAddress?.trim()) {
    userData.client_ip_address = input.clientIpAddress.trim();
  }
  if (input.clientUserAgent?.trim()) {
    userData.client_user_agent = input.clientUserAgent.trim();
  }
  if (input.fbp?.trim()) {
    userData.fbp = input.fbp.trim();
  }
  if (input.fbc?.trim()) {
    userData.fbc = input.fbc.trim();
  }

  return userData;
}

export function getMetaCapiStartupStatusMessage(): string {
  const pixelId = (process.env.META_PIXEL_ID ?? env.META_PIXEL_ID).trim();
  const accessToken = (process.env.META_CAPI_ACCESS_TOKEN ?? env.META_CAPI_ACCESS_TOKEN).trim();
  const enabled = Boolean(pixelId && accessToken);
  const testMode = Boolean(process.env.META_TEST_EVENT_CODE?.trim());
  return `Meta CAPI: ${enabled ? 'enabled' : 'disabled'}, test mode: ${testMode ? 'on' : 'off'}`;
}

let startupStatusLogged = false;

export function logMetaCapiStartupStatus(): void {
  if (startupStatusLogged || env.NODE_ENV === 'test') return;
  startupStatusLogged = true;
  console.log(getMetaCapiStartupStatusMessage());
}

export function buildMetaEventPayload(params: SendMetaEventParams): Record<string, unknown> {
  const testCode = process.env.META_TEST_EVENT_CODE?.trim() || '';
  const eventRecord: Record<string, unknown> = {
    event_name: params.eventName,
    event_time: params.eventTime ?? Math.floor(Date.now() / 1000),
    event_id: params.eventId,
    action_source: 'website',
    user_data: buildMetaUserData(params.userData),
  };

  if (params.eventSourceUrl?.trim()) {
    eventRecord.event_source_url = params.eventSourceUrl.trim();
  }

  if (params.customData) {
    const cleanedCustom: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(params.customData)) {
      if (v !== undefined && v !== null && v !== '') {
        cleanedCustom[k] = v;
      }
    }
    if (Object.keys(cleanedCustom).length > 0) {
      eventRecord.custom_data = cleanedCustom;
    }
  }

  return {
    data: [eventRecord],
    ...(testCode ? { test_event_code: testCode } : {}),
  };
}

/**
 * Sends a single server-side event to Meta Conversions API.
 * Uses a 3-second timeout and 1 automatic retry; never throws or blocks checkout/payments.
 */
export async function sendMetaEvent(params: SendMetaEventParams): Promise<boolean> {
  const pixelId = (process.env.META_PIXEL_ID ?? env.META_PIXEL_ID).trim();
  const accessToken = (process.env.META_CAPI_ACCESS_TOKEN ?? env.META_CAPI_ACCESS_TOKEN).trim();
  const testCode = process.env.META_TEST_EVENT_CODE?.trim() || '';
  const nodeEnv = process.env.NODE_ENV || env.NODE_ENV;

  if (!pixelId || !accessToken) {
    return false;
  }

  if (nodeEnv !== 'production' && !testCode) {
    return false;
  }

  const version = env.META_GRAPH_API_VERSION.trim() || 'v21.0';
  const url = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
  const body = JSON.stringify(buildMetaEventPayload(params));

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(3000),
      });

      if (response.ok) {
        return true;
      }

      const errBody = await response.text().catch(() => '');
      console.error(
        `[Meta CAPI] HTTP ${response.status} sending ${params.eventName} (${params.eventId}) [attempt ${attempt}]:`,
        errBody.slice(0, 300)
      );
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        return false;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown network error';
      console.error(
        `[Meta CAPI] Error sending ${params.eventName} (${params.eventId}) [attempt ${attempt}]:`,
        msg
      );
    }
  }

  return false;
}
