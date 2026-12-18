import { Resend } from 'resend';
import { env } from '../config/env.js';
import { getSupabaseAdmin } from './supabase.js';

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  if (!env.RESEND_API_KEY) return null;
  if (!resendClient) {
    resendClient = new Resend(env.RESEND_API_KEY);
  }
  return resendClient;
}

export function formatINRFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface StoreBranding {
  businessName: string;
  logoUrl?: string | null;
  primaryColor: string;
  contactEmail: string;
  supportPhone: string;
  businessAddress: string;
  emailFrom: string;
}

function isValidStoreValue(val: string | null | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.includes('[Your') || trimmed.endsWith('@example.com')) return false;
  return true;
}

async function getStoreBranding(): Promise<StoreBranding> {
  const defaultLogo = `${env.FRONTEND_URL.replace(/\/$/, '')}/logo-megasmartbundle.jpg`;
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('store_settings')
      .select(
        'business_name, logo_url, primary_color, business_email, contact_email, support_phone, business_address, email_from_name, email_from_address'
      )
      .limit(1)
      .maybeSingle();

    const businessName = isValidStoreValue(data?.business_name)
      ? data.business_name
      : 'MegaSmartBundle';
    const fromName = isValidStoreValue(data?.email_from_name)
      ? data.email_from_name
      : businessName;
    const fromAddr = data?.email_from_address;
    const computedFrom = isValidStoreValue(fromAddr) ? `${fromName} <${fromAddr}>` : env.EMAIL_FROM;

    const contactEmail = isValidStoreValue(data?.contact_email)
      ? data.contact_email
      : isValidStoreValue(data?.business_email)
        ? data.business_email
        : 'megasmartbundle@gmail.com';

    return {
      businessName,
      logoUrl: data?.logo_url || defaultLogo,
      primaryColor: data?.primary_color || '#0F172A',
      contactEmail,
      supportPhone: isValidStoreValue(data?.support_phone)
        ? data.support_phone
        : '+91 9731359085',
      businessAddress: isValidStoreValue(data?.business_address)
        ? data.business_address
        : 'H No. 9, Bangalore, Karnataka, India',
      emailFrom: computedFrom,
    };
  } catch {
    return {
      businessName: 'MegaSmartBundle',
      logoUrl: defaultLogo,
      primaryColor: '#0F172A',
      contactEmail: 'megasmartbundle@gmail.com',
      supportPhone: '+91 9731359085',
      businessAddress: 'H No. 9, Bangalore, Karnataka, India',
      emailFrom: env.EMAIL_FROM,
    };
  }
}

function wrapEmailLayout(branding: StoreBranding, title: string, bodyHtml: string): string {
  const logoHtml = branding.logoUrl
    ? `<img src="${escapeHtml(branding.logoUrl)}" alt="${escapeHtml(branding.businessName)}" style="max-height:56px;width:auto;border-radius:9999px;display:block;margin:0 auto 10px;" />`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
          <tr>
            <td style="background-color:${escapeHtml(branding.primaryColor)};padding:28px 24px;text-align:center;">
              ${logoHtml}
              <div style="font-size:20px;font-weight:700;color:#fbbf24;letter-spacing:-0.02em;">${escapeHtml(branding.businessName)}</div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Smart Choices • Bigger Savings</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#fafafa;padding:20px 28px;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;text-align:center;">
              <p style="margin:0 0 6px;">Need help? Email <a href="mailto:${escapeHtml(branding.contactEmail)}" style="color:#d97706;text-decoration:none;font-weight:600;">${escapeHtml(branding.contactEmail)}</a> or call ${escapeHtml(branding.supportPhone)} (9:00 AM – 10:00 PM)</p>
              <p style="margin:0 0 6px;">${escapeHtml(branding.businessAddress)}</p>
              <p style="margin:0;">This is an automated digital delivery email from ${escapeHtml(branding.businessName)}. No physical product will be shipped.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendAndLogEmail(params: {
  orderId?: string | null;
  to: string;
  replyTo?: string;
  emailType: string;
  subject: string;
  html: string;
  idempotencyKey?: string;
}): Promise<{ sent: boolean; messageId?: string; skipped?: boolean }> {
  const supabase = getSupabaseAdmin();

  if (params.idempotencyKey) {
    const { data: existing } = await supabase
      .from('email_logs')
      .select('id, status')
      .eq('idempotency_key', params.idempotencyKey)
      .maybeSingle();

    if (existing && existing.status === 'sent') {
      return { sent: true, skipped: true };
    }
  }

  const branding = await getStoreBranding();
  const resend = getResend();

  const { data: logRow } = await supabase
    .from('email_logs')
    .upsert(
      {
        order_id: params.orderId ?? null,
        recipient_email: params.to,
        email_type: params.emailType,
        subject: params.subject,
        status: 'queued',
        idempotency_key: params.idempotencyKey ?? null,
      },
      { onConflict: 'idempotency_key' }
    )
    .select('id')
    .maybeSingle();

  if (!resend) {
    if (logRow?.id) {
      await supabase
        .from('email_logs')
        .update({
          status: 'failed',
          error_message: 'RESEND_API_KEY not configured',
        })
        .eq('id', logRow.id);
    }
    return { sent: false };
  }

  try {
    const result = await resend.emails.send({
      from: branding.emailFrom,
      to: params.to,
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      subject: params.subject,
      html: params.html,
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    if (logRow?.id) {
      await supabase
        .from('email_logs')
        .update({
          status: 'sent',
          resend_message_id: result.data?.id ?? null,
          sent_at: new Date().toISOString(),
        })
        .eq('id', logRow.id);
    }

    return { sent: true, messageId: result.data?.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown email error';
    if (env.NODE_ENV !== 'test') {
      console.error('[Resend Email Error]', params.emailType, params.to, message);
    }
    if (logRow?.id) {
      await supabase
        .from('email_logs')
        .update({
          status: 'failed',
          error_message: message,
        })
        .eq('id', logRow.id);
    }
    return { sent: false };
  }
}

export async function sendOrderConfirmationEmail(params: {
  orderId?: string | null;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalAmountPaise: number;
  items: Array<{ product_name: string; quantity: number; line_total: number }>;
  accessUrl: string;
  isRegeneration?: boolean;
  isPreview?: boolean;
}) {
  const branding = await getStoreBranding();
  const hasMegaBundle = params.items.some((item) =>
    item.product_name.toLowerCase().includes('kids educational')
  );

  const baseSubject = params.isRegeneration
    ? `Your Fresh Download Link — Order ${params.orderNumber}`
    : hasMegaBundle
      ? 'Your Kids Educational Mega Bundle Is Ready!'
      : `Your Digital Purchase Is Ready — Order ${params.orderNumber}`;
  const subject = params.isPreview ? `[Test Preview] ${baseSubject}` : baseSubject;

  const itemRows = params.items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f4f4f5;font-size:14px;">${escapeHtml(i.product_name)} (x${i.quantity})</td>
        <td style="padding:10px 0;border-bottom:1px solid #f4f4f5;font-size:14px;text-align:right;font-weight:600;">${escapeHtml(formatINRFromPaise(i.line_total))}</td>
      </tr>`
    )
    .join('');

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;color:#18181b;">Thank you, ${escapeHtml(params.customerName)}!</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Your payment has been verified and your digital products are ready for instant download.
    </p>

    <div style="background:#f9fafb;border:1px solid #e4e4e7;border-radius:8px;padding:16px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:13px;color:#71717a;">Order ID</p>
      <p style="margin:0 0 12px;font-size:16px;font-weight:700;color:#18181b;">${escapeHtml(params.orderNumber)}</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        ${itemRows}
        <tr>
          <td style="padding:12px 0 0;font-size:15px;font-weight:700;">Total Paid</td>
          <td style="padding:12px 0 0;font-size:15px;font-weight:700;text-align:right;">${escapeHtml(formatINRFromPaise(params.totalAmountPaise))}</td>
        </tr>
      </table>
    </div>

    <div style="text-align:center;margin:28px 0;">
      <a href="${escapeHtml(params.accessUrl)}" style="display:inline-block;background-color:#4f46e5;color:#ffffff;font-weight:600;font-size:15px;padding:14px 28px;border-radius:8px;text-decoration:none;">
        Access Your Digital Downloads
      </a>
    </div>

    <h3 style="margin:0 0 8px;font-size:15px;color:#18181b;">Download Instructions</h3>
    <ol style="margin:0 0 20px;padding-left:20px;font-size:14px;line-height:1.6;color:#52525b;">
      <li>Click the secure access button above to open your order page.</li>
      <li>Select any file and click <strong>Download</strong> to generate a fresh temporary download link.</li>
      <li>Bookmark this email or use the Order Lookup page anytime if a temporary link expires.</li>
    </ol>
  `;

  return sendAndLogEmail({
    orderId: params.isPreview ? null : (params.orderId ?? null),
    to: params.customerEmail,
    emailType: params.isPreview
      ? 'order_confirmation_preview'
      : params.isRegeneration
        ? 'download_link_regeneration'
        : 'order_confirmation',
    subject,
    html: wrapEmailLayout(branding, subject, body),
    idempotencyKey:
      params.isPreview || params.isRegeneration || !params.orderId
        ? undefined
        : `order-paid-${params.orderId}`,
  });
}

export async function sendPaymentFailedEmail(params: {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  reason?: string;
  retryUrl: string;
}) {
  const branding = await getStoreBranding();
  const subject = `Payment Incomplete for Order ${params.orderNumber}`;
  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:#18181b;">Hi ${escapeHtml(params.customerName)},</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Your payment attempt for order <strong>${escapeHtml(params.orderNumber)}</strong> could not be completed.
      ${params.reason ? `<br/>Reason: ${escapeHtml(params.reason)}` : ''}
    </p>
    <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#52525b;">
      If any amount was debited, Razorpay automatically reconciles or refunds it to your bank/UPI within standard processing timelines. You can safely retry your purchase below.
    </p>
    <div style="text-align:center;">
      <a href="${escapeHtml(params.retryUrl)}" style="display:inline-block;background-color:#18181b;color:#ffffff;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none;">
        Return to Store
      </a>
    </div>
  `;

  return sendAndLogEmail({
    orderId: params.orderId,
    to: params.customerEmail,
    emailType: 'payment_failed',
    subject,
    html: wrapEmailLayout(branding, subject, body),
    idempotencyKey: `payment-failed-${params.orderId}`,
  });
}

export async function sendOrderLookupOtpEmail(params: {
  email: string;
  otp: string;
  expiryMinutes: number;
}) {
  const branding = await getStoreBranding();
  const subject = `Your Order Access Verification Code: ${params.otp}`;
  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:#18181b;">Verify Your Email</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Use this one-time verification code to access your purchased digital downloads:
    </p>
    <div style="background:#f4f4f5;border-radius:8px;padding:18px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#18181b;margin-bottom:20px;">
      ${escapeHtml(params.otp)}
    </div>
    <p style="margin:0;font-size:13px;color:#71717a;">
      This code expires in ${params.expiryMinutes} minutes. If you did not request this, you can safely ignore this email.
    </p>
  `;

  return sendAndLogEmail({
    to: params.email,
    emailType: 'order_lookup_otp',
    subject,
    html: wrapEmailLayout(branding, subject, body),
  });
}

export async function sendSupportConfirmationEmail(params: {
  name: string;
  email: string;
  subject: string;
}) {
  const branding = await getStoreBranding();
  const emailSubject = `We Received Your Message: ${params.subject}`;
  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:#18181b;">Hi ${escapeHtml(params.name)},</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Thank you for contacting ${escapeHtml(branding.businessName)}. We have received your enquiry regarding <strong>${escapeHtml(params.subject)}</strong> and aim to respond as quickly as possible during our working hours (9:00 AM – 10:00 PM).
    </p>
  `;

  return sendAndLogEmail({
    to: params.email,
    emailType: 'support_confirmation',
    subject: emailSubject,
    html: wrapEmailLayout(branding, emailSubject, body),
  });
}

export async function sendAdminSupportAlertEmail(params: {
  name: string;
  email: string;
  subject: string;
  orderNumber?: string | null;
  message: string;
}) {
  const branding = await getStoreBranding();
  if (!branding.contactEmail) return { sent: false };

  const adminUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/admin/enquiries`;
  const emailSubject = `[New Enquiry] ${params.subject}`;
  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:#18181b;">New Customer Support Enquiry</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#3f3f46;">
      A customer submitted a support enquiry on ${escapeHtml(branding.businessName)}. Hit Reply to respond directly to the customer.
    </p>
    <div style="background:#f9fafb;border:1px solid #e4e4e7;border-radius:8px;padding:16px;margin-bottom:20px;font-size:14px;color:#27272a;">
      <p style="margin:0 0 6px;"><strong>From:</strong> ${escapeHtml(params.name)} (<a href="mailto:${escapeHtml(params.email)}" style="color:#d97706;">${escapeHtml(params.email)}</a>)</p>
      <p style="margin:0 0 6px;"><strong>Subject:</strong> ${escapeHtml(params.subject)}</p>
      ${
        params.orderNumber
          ? `<p style="margin:0 0 6px;"><strong>Order ID:</strong> ${escapeHtml(params.orderNumber)}</p>`
          : ''
      }
      <p style="margin:12px 0 4px;"><strong>Message:</strong></p>
      <p style="margin:0;white-space:pre-line;line-height:1.6;">${escapeHtml(params.message)}</p>
    </div>
    <div style="text-align:center;margin:20px 0;">
      <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background-color:#18181b;color:#ffffff;font-weight:600;font-size:13px;padding:10px 20px;border-radius:8px;text-decoration:none;">
        View in Admin Enquiries
      </a>
    </div>
  `;

  return sendAndLogEmail({
    to: branding.contactEmail,
    replyTo: params.email,
    emailType: 'admin_support_alert',
    subject: emailSubject,
    html: wrapEmailLayout(branding, emailSubject, body),
  });
}

export async function sendDownloadExpiryAssistanceEmail(params: {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  lookupUrl: string;
}) {
  const branding = await getStoreBranding();
  const subject = `Download Link Assistance — Order ${params.orderNumber}`;
  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:#18181b;">Hi ${escapeHtml(params.customerName)},</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Temporary download links for your order <strong>${escapeHtml(params.orderNumber)}</strong> expire automatically for security. You can generate fresh temporary download links anytime using Order Lookup below.
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${escapeHtml(params.lookupUrl)}" style="display:inline-block;background-color:#d97706;color:#ffffff;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none;">
        Generate Fresh Download Link
      </a>
    </div>
  `;

  return sendAndLogEmail({
    orderId: params.orderId,
    to: params.customerEmail,
    emailType: 'download_expiry_assistance',
    subject,
    html: wrapEmailLayout(branding, subject, body),
  });
}

export async function sendRefundUpdateEmail(params: {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  amountPaise: number;
  statusMessage: string;
}) {
  const branding = await getStoreBranding();
  const subject = `Refund Update for Order ${params.orderNumber}`;
  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:#18181b;">Hi ${escapeHtml(params.customerName)},</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Here is an update regarding your refund for order <strong>${escapeHtml(params.orderNumber)}</strong> (${escapeHtml(formatINRFromPaise(params.amountPaise))}):
    </p>
    <div style="background:#f9fafb;border:1px solid #e4e4e7;border-radius:8px;padding:16px;margin-bottom:20px;font-size:14px;color:#27272a;">
      ${escapeHtml(params.statusMessage)}
    </div>
  `;

  return sendAndLogEmail({
    orderId: params.orderId,
    to: params.customerEmail,
    emailType: 'refund_update',
    subject,
    html: wrapEmailLayout(branding, subject, body),
  });
}
