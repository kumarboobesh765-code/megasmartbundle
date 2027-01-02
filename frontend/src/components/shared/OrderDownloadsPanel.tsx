import { useState } from 'react';
import { CheckCircle2, Download, ExternalLink, FileArchive, FileText, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import { formatBytes, formatINR } from '@/lib/utils';
import type { OrderAccessResponse, OrderFileItem } from '@/types';

interface OrderDownloadsPanelProps {
  data: OrderAccessResponse;
  token: string;
  onRefresh: () => Promise<void>;
  isSuccessPage?: boolean;
}

export function OrderDownloadsPanel({
  data,
  token,
  onRefresh,
  isSuccessPage = false,
}: OrderDownloadsPanelProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const { settings } = useStore();
  const supportEmail = settings.contact_email || 'megasmartbundle@gmail.com';
  const supportPhone = settings.support_phone || '+91 97313 59085';

  const { order, customer, items, signedUrlExpiryMinutes } = data;
  const allFiles = items.flatMap((item) => item.files);

  const triggerDownload = async (file: OrderFileItem) => {
    setError(null);
    setDownloadingId(file.id);
    try {
      const res = await apiRequest<{
        signedUrl: string;
        expiresInSeconds: number;
        fileName: string;
      }>(`/orders/${order.id}/download/${file.id}`, {
        method: 'POST',
        headers: { 'x-order-token': token },
        body: JSON.stringify({ token }),
      });

      const a = document.createElement('a');
      a.href = res.signedUrl;
      a.download = res.fileName;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();

      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate download link.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    setDownloadingAll(true);
    setError(null);
    try {
      for (const file of allFiles) {
        if (file.remaining_downloads > 0) {
          await triggerDownload(file);
        }
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  const handleResendEmail = async () => {
    setResendMsg(null);
    try {
      const res = await apiRequest<{ message: string }>(`/orders/by-token/${token}/resend-email`, {
        method: 'POST',
      });
      setResendMsg(res.message);
    } catch (err) {
      setResendMsg(err instanceof Error ? err.message : 'Could not resend email.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner (masked from session recordings as it displays customer name, Order ID & payment ref) */}
      <Card
        data-clarity-mask="true"
        className="border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <Badge variant="success" className="mb-1.5">
                Payment Verified ({order.payment_status.toUpperCase()})
              </Badge>
              <h1 className="break-words font-display text-2xl font-extrabold text-slate-950 sm:text-3xl">
                {isSuccessPage
                  ? 'Your Purchase Was Successful!'
                  : `Order ${order.order_number}`}
              </h1>
              <p className="mt-1 break-words text-sm text-slate-600">
                Thank you{customer?.full_name ? `, ${customer.full_name}` : ''}. Your digital products are ready to download.
              </p>
            </div>
          </div>

          {allFiles.length > 1 && (
            <Button onClick={handleDownloadAll} disabled={downloadingAll} className="shrink-0">
              <Download className="h-4 w-4" />
              {downloadingAll ? 'Preparing Links...' : 'Download All Files'}
            </Button>
          )}
        </div>

        <dl className="mt-6 grid gap-4 border-t border-emerald-200/60 pt-5 text-xs sm:grid-cols-4">
          <div className="min-w-0">
            <dt className="text-slate-500">Order ID</dt>
            <dd className="mt-0.5 break-all font-bold text-slate-900">{order.order_number}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-slate-500">Purchase Date</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {new Date(order.created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-slate-500">Amount Paid</dt>
            <dd className="mt-0.5 font-bold text-slate-900">{formatINR(order.total_amount)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-slate-500">Payment Reference</dt>
            <dd className="mt-0.5 truncate font-mono text-slate-700">
              {order.provider_payment_id || order.razorpay_payment_id || 'Verified'}
            </dd>
          </div>
        </dl>
      </Card>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Purchased Products & Files (masked from session recordings as it displays private Drive links) */}
      <div className="space-y-5" data-clarity-mask="true">
        {items.map((item) => (
          <Card key={item.id} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
              <div className="min-w-0">
                <h2 className="break-words font-display text-lg font-bold text-slate-950">
                  {item.product_name}
                </h2>
                <p className="text-xs text-slate-500">
                  Quantity: {item.quantity} • Temporary links expire in {signedUrlExpiryMinutes} minutes (click Download anytime to generate a fresh link)
                </p>
              </div>
              <span className="shrink-0 text-sm font-bold text-slate-900">{formatINR(item.line_total)}</span>
            </div>

            <div className="divide-y divide-slate-100">
              {item.delivery_url && (
                <div className="flex flex-col justify-between gap-4 bg-indigo-50/50 px-6 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-950">Google Drive Access Link</p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Open the link and click Download or Add shortcut to Drive. We have also emailed this link to you.
                    </p>
                  </div>
                  <Button asChild size="sm" className="shrink-0">
                    <a href={item.delivery_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Google Drive
                    </a>
                  </Button>
                </div>
              )}

              {item.files.length > 0 ? (
                item.files.map((file) => {
                  const exhausted = file.remaining_downloads <= 0;
                  const isZip = file.file_format.toUpperCase().includes('ZIP');
                  return (
                    <div
                      key={file.id}
                      className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          {isZip ? <FileArchive className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="break-all text-sm font-bold text-slate-900">{file.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {file.file_format} • {formatBytes(file.file_size)} •{' '}
                            <span className={exhausted ? 'text-red-600 font-semibold' : ''}>
                              {file.remaining_downloads} of {file.download_limit} downloads remaining
                            </span>
                          </p>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        className="shrink-0"
                        disabled={exhausted || downloadingId === file.id}
                        onClick={() => triggerDownload(file)}
                      >
                        {downloadingId === file.id ? (
                          <>
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" />
                            {exhausted ? 'Limit Reached' : 'Download'}
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })
              ) : !item.delivery_url ? (
                <div className="px-6 py-6 text-sm text-slate-500">
                  No active files are currently attached to this product. Please contact support at {supportEmail} or {supportPhone} with your Order ID.
                </div>
              ) : null}
            </div>
          </Card>
        ))}
      </div>

      {/* Email Access Helper & Support */}
      <Card className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
          <div className="min-w-0 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">Need this link in your inbox?</p>
            <p className="mt-0.5">
              We&apos;ve also emailed this link to <strong className="break-all">{customer?.email}</strong>. Covered by our 30-day{' '}
              <Link to="/refund-policy" className="font-semibold text-amber-700 hover:underline">Refund Policy</Link>. Need help? Email {supportEmail} or WhatsApp {supportPhone}.
            </p>
            {resendMsg && <p className="mt-1 font-semibold text-emerald-700">{resendMsg}</p>}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleResendEmail} className="shrink-0">
          <Mail className="h-3.5 w-3.5" />
          Resend Access Email
        </Button>
      </Card>
    </div>
  );
}
