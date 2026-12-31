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
  ownerName: string;
  tagline: string;
  paymentPartnerLabel: string;
  logoUrl?: string | null;
  primaryColor: string;
  contactEmail: string;
  supportPhone: string;
  businessAddress: string;
  supportHours: string;
  websiteUrl: string;
  emailFrom: string;
}

const LEGACY_PLACEHOLDER_SUFFIX = ['@examp', 'le.com'].join('');

function isValidStoreValue(val: string | null | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.includes('[Your') || trimmed.includes('[CLIENT') || trimmed.endsWith(LEGACY_PLACEHOLDER_SUFFIX)) {
    return false;
  }
  return true;
}

async function getStoreBranding(): Promise<StoreBranding> {
  const defaultLogo = `${env.FRONTEND_URL.replace(/\/$/, '')}/logo-megasmartbundle.jpg`;
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('store_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    const settingsRow = data as Record<string, string | null | undefined> | null;
    const businessName = isValidStoreValue(settingsRow?.business_name)
      ? settingsRow.business_name
      : 'MegaSmartBundle';
    const ownerName = isValidStoreValue(settingsRow?.owner_name)
      ? settingsRow.owner_name
      : 'Guruprasad';
    const tagline = isValidStoreValue(settingsRow?.tagline)
      ? settingsRow.tagline
      : 'Smart Digital Resources for Learning & Creating';
    const fromName = isValidStoreValue(settingsRow?.email_from_name)
      ? settingsRow.email_from_name
      : businessName;
    const fromAddr = settingsRow?.email_from_address;
    const computedFrom = isValidStoreValue(fromAddr) ? `${fromName} <${fromAddr}>` : env.EMAIL_FROM;

    const contactEmail = isValidStoreValue(settingsRow?.contact_email)
      ? settingsRow.contact_email
      : isValidStoreValue(settingsRow?.business_email)
        ? settingsRow.business_email
        : 'megasmartbundle@gmail.com';

    const rawAddress = isValidStoreValue(settingsRow?.business_address)
      ? settingsRow.business_address
      : 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India';

    return {
      businessName,
      ownerName,
      tagline,
      paymentPartnerLabel: isValidStoreValue(settingsRow?.payment_partner_label)
        ? settingsRow.payment_partner_label
        : 'our secure payment partner',
      logoUrl: settingsRow?.logo_url || defaultLogo,
      primaryColor: settingsRow?.primary_color || '#0F172A',
      contactEmail,
      supportPhone: isValidStoreValue(settingsRow?.support_phone)
        ? settingsRow.support_phone
        : '+91 97313 59085',
      businessAddress: rawAddress,
      supportHours: isValidStoreValue(settingsRow?.support_hours)
        ? settingsRow.support_hours
        : '9:00 AM – 10:00 PM IST',
      websiteUrl: isValidStoreValue(settingsRow?.website_url)
        ? settingsRow.website_url
        : 'https://megasmartbundle.com',
      emailFrom: computedFrom,
    };
  } catch {
    return {
      businessName: 'MegaSmartBundle',
      ownerName: 'Guruprasad',
      tagline: 'Smart Digital Resources for Learning & Creating',
      paymentPartnerLabel: 'our secure payment partner',
      logoUrl: defaultLogo,
      primaryColor: '#0F172A',
      contactEmail: 'megasmartbundle@gmail.com',
      supportPhone: '+91 97313 59085',
      businessAddress: 'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India',
      supportHours: '9:00 AM – 10:00 PM IST',
      websiteUrl: 'https://megasmartbundle.com',
      emailFrom: env.EMAIL_FROM,
    };
  }
}

function wrapEmailLayout(branding: StoreBranding, title: string, bodyHtml: string): string {
  const logoHtml = branding.logoUrl
    ? `<img src="${escapeHtml(branding.logoUrl)}" alt="${escapeHtml(branding.businessName)}" style="max-height:56px;width:auto;border-radius:9999px;display:block;margin:0 auto 10px;" />`
    : '';
  const baseUrl = branding.websiteUrl.replace(/\/$/, '');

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
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">${escapeHtml(branding.tagline)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#fafafa;padding:20px 28px;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;text-align:center;">
              <p style="margin:0 0 6px;font-weight:600;color:#52525b;">${escapeHtml(branding.businessName)} is owned and operated by ${escapeHtml(branding.ownerName)}.</p>
              <p style="margin:0 0 6px;">${escapeHtml(branding.businessAddress)}</p>
              <p style="margin:0 0 8px;">Support Email: <a href="mailto:${escapeHtml(branding.contactEmail)}" style="color:#d97706;text-decoration:none;font-weight:600;">${escapeHtml(branding.contactEmail)}</a> · WhatsApp / Phone: ${escapeHtml(branding.supportPhone)} (${escapeHtml(branding.supportHours)})</p>
              <p style="margin:0 0 8px;">
                <a href="${escapeHtml(baseUrl)}/refund-policy" style="color:#52525b;text-decoration:underline;">Refund Policy</a> ·
                <a href="${escapeHtml(baseUrl)}/delivery-policy" style="color:#52525b;text-decoration:underline;">Delivery Policy</a> ·
                <a href="${escapeHtml(baseUrl)}/licence" style="color:#52525b;text-decoration:underline;">Licence &amp; Usage</a>
              </p>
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
  items: Array<{
    product_name: string;
    quantity: number;
    line_total: number;
    delivery_url?: string | null;
  }>;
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
      ? `Your Kids Educational Mega Bundle Is Ready — Order ${params.orderNumber}`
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

  const driveItems = params.items.filter((i) => i.delivery_url && i.delivery_url.trim().length > 0);
  const driveSection =
    driveItems.length > 0
      ? `<div style="background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px;padding:16px;margin:20px 0;">
          <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:#1e1b4b;">Your Google Drive Download Link${driveItems.length > 1 ? 's' : ''}</p>
          ${driveItems
            .map(
              (item) => `<div style="margin:0 0 10px;">
                <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#312e81;">${escapeHtml(item.product_name)}</p>
                <a href="${escapeHtml(item.delivery_url!)}" style="display:inline-block;background-color:#4f46e5;color:#ffffff;font-weight:600;font-size:13px;padding:10px 18px;border-radius:6px;text-decoration:none;">
                  Open Google Drive Folder
                </a>
              </div>`
            )
            .join('')}
          <p style="margin:6px 0 0;font-size:12px;color:#4338ca;">Open the link &rarr; click <strong>Download</strong> or <strong>Add shortcut to Drive</strong>. Please do not share this link.</p>
        </div>`
      : '';

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;color:#18181b;">Thank you, ${escapeHtml(params.customerName)}!</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3f3f46;">
      Your payment has been verified and your digital products are ready for instant access.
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

    ${driveSection}

    <div style="text-align:center;margin:24px 0;">
      <a href="${escapeHtml(params.accessUrl)}" style="display:inline-block;background-color:#0f172a;color:#ffffff;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;text-decoration:none;">
        Open Order Access Portal
      </a>
    </div>

    <h3 style="margin:0 0 8px;font-size:15px;color:#18181b;">Download Instructions</h3>
    <ol style="margin:0 0 16px;padding-left:20px;font-size:14px;line-height:1.6;color:#52525b;">
      <li>Open your Google Drive link above (or click <strong>Open Order Access Portal</strong>).</li>
      <li>Select <strong>Download</strong> or <strong>Add to Drive</strong> to save files to your device.</li>
      <li>All products are digital downloads with instant delivery and are non-refundable once accessed — view our <a href="${escapeHtml(branding.websiteUrl.replace(/\/$/, ''))}/refund-policy" style="color:#d97706;">Refund &amp; Cancellation Policy</a> for details on duplicate or failed charges.</li>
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
      If any amount was debited, ${escapeHtml(branding.paymentPartnerLabel)} automatically reconciles or refunds it to your bank/UPI within standard processing timelines. You can safely retry your purchase below.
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
