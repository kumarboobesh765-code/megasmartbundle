import { useCallback, useEffect, useState } from 'react';
import { Eye, RefreshCw, Search } from 'lucide-react';
import { scrollAdminToTop } from '@/components/shared/ScrollToTop';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { formatINR } from '@/lib/utils';

interface AdminOrderRow {
  id: string;
  order_number: string;
  total_amount: number;
  payment_status: string;
  payment_provider?: string | null;
  provider_order_id?: string | null;
  razorpay_order_id: string | null;
  created_at: string;
  customer: { full_name: string; email: string; mobile: string } | null;
  items: Array<{ id: string; product_name: string; quantity: number; line_total: number }>;
  payments: Array<{
    payment_provider?: string | null;
    provider_payment_id?: string | null;
    razorpay_payment_id: string | null;
    payment_method: string | null;
  }>;
}

interface OrderDetailResponse {
  order: AdminOrderRow & {
    subtotal: number;
    discount: number;
    payments: Array<{
      id: string;
      payment_provider?: string | null;
      provider_payment_id?: string | null;
      razorpay_payment_id: string | null;
      payment_status: string;
      payment_method: string | null;
      verified_at: string | null;
    }>;
  };
  downloadLogs: Array<{
    id: string;
    status: string;
    downloaded_at: string;
    file: { original_filename: string; file_format: string } | null;
  }>;
}

export function AdminOrdersPage() {
  const { session } = useAuth();
  const token = session?.access_token || '';

  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetailResponse | null>(null);
  const [reconciling, setReconciling] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!token) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter) qs.set('status', statusFilter);
      const res = await apiRequest<{ orders: AdminOrderRow[] }>(
        `/admin/orders?${qs.toString()}`,
        { token }
      );
      setOrders(res.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [token, search, statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const viewOrderDetail = async (id: string) => {
    setFeedback(null);
    const res = await apiRequest<OrderDetailResponse>(`/admin/orders/${id}`, { token });
    setSelectedOrder(res);
    scrollAdminToTop();
  };

  const handleReconcile = async (id: string) => {
    setReconciling(true);
    setFeedback(null);
    try {
      await apiRequest(`/admin/orders/${id}/reconcile`, { method: 'POST', token });
      setFeedback('Order reconciled directly with payment provider API and marked PAID.');
      await loadOrders();
      await viewOrderDetail(id);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Reconciliation failed');
    } finally {
      setReconciling(false);
    }
  };

  const handleResendDeliveryEmail = async (id: string) => {
    setResendingEmail(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/orders/${id}/resend-email`, {
        method: 'POST',
        token,
      });
      setFeedback(res.message || 'Delivery email resent to customer.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to resend delivery email');
    } finally {
      setResendingEmail(false);
    }
  };

  const handleRefundOrder = async (id: string) => {
    const confirmed = window.confirm(
      'Mark this order as REFUNDED and permanently disable the customer download / Drive link access?'
    );
    if (!confirmed) return;
    setRefunding(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>(`/admin/orders/${id}/refund`, {
        method: 'POST',
        token,
        body: JSON.stringify({ reason: '30-day refund policy request' }),
      });
      setFeedback(res.message || 'Order marked refunded.');
      await loadOrders();
      await viewOrderDetail(id);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to process refund update');
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">Orders</h1>
        <p className="text-sm text-slate-500">
          Inspect verified purchases, payment provider IDs, and download activity logs.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or provider order ID"
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {selectedOrder && (
        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="min-w-0">
              <h2 className="break-all text-lg font-bold text-slate-950">
                Order {selectedOrder.order.order_number}
              </h2>
              <p className="break-words text-xs text-slate-500">
                {selectedOrder.order.customer?.full_name} (<span className="break-all">{selectedOrder.order.customer?.email}</span>) •{' '}
                {selectedOrder.order.customer?.mobile}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {selectedOrder.order.payment_status === 'paid' && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={resendingEmail}
                    onClick={() => void handleResendDeliveryEmail(selectedOrder.order.id)}
                  >
                    {resendingEmail ? 'Sending...' : 'Resend Delivery Email'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-200 text-red-700 hover:bg-red-50"
                    disabled={refunding}
                    onClick={() => void handleRefundOrder(selectedOrder.order.id)}
                  >
                    {refunding ? 'Updating...' : 'Mark Refunded'}
                  </Button>
                </>
              )}
              {selectedOrder.order.payment_status !== 'paid' && selectedOrder.order.payment_status !== 'refunded' && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reconciling}
                  onClick={() => void handleReconcile(selectedOrder.order.id)}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${reconciling ? 'animate-spin' : ''}`} />
                  Reconcile Payment
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setSelectedOrder(null)}>
                Close
              </Button>
            </div>
          </div>

          {feedback && (
            <div className="mb-4 rounded-xl bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-800">
              {feedback}
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="min-w-0">
              <h3 className="text-xs font-bold uppercase text-slate-500">Items &amp; Payment</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {selectedOrder.order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-2">
                    <span className="min-w-0 break-words">
                      {item.product_name} (x{item.quantity})
                    </span>
                    <span className="shrink-0 font-semibold">{formatINR(item.line_total)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                <p className="break-all">
                  Payment provider:{' '}
                  <span className="font-semibold uppercase">
                    {selectedOrder.order.payments[0]?.payment_provider ||
                      selectedOrder.order.payment_provider ||
                      'razorpay'}
                  </span>
                </p>
                <p className="break-all">
                  Provider Order ID:{' '}
                  {selectedOrder.order.provider_order_id ||
                    selectedOrder.order.razorpay_order_id ||
                    '—'}
                </p>
                <p className="break-all">
                  Provider Payment ID:{' '}
                  {selectedOrder.order.payments[0]?.provider_payment_id ||
                    selectedOrder.order.payments[0]?.razorpay_payment_id ||
                    '—'}
                </p>
              </div>
            </div>

            <div className="min-w-0">
              <h3 className="text-xs font-bold uppercase text-slate-500">Download Activity</h3>
              {selectedOrder.downloadLogs.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-xs">
                  {selectedOrder.downloadLogs.map((log) => (
                    <li key={log.id} className="flex justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5">
                      <span className="min-w-0 truncate">
                        {log.file?.original_filename || 'File'} ({log.status})
                      </span>
                      <span className="shrink-0 text-slate-500">
                        {new Date(log.downloaded_at).toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-500">No download attempts yet.</p>
              )}
            </div>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Products</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading orders...
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs font-bold">{o.order_number}</td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900">{o.customer?.full_name || '—'}</p>
                      <p className="break-all text-xs text-slate-500">{o.customer?.email}</p>
                    </td>
                    <td className="min-w-[160px] px-6 py-3.5 text-xs text-slate-600">
                      {o.items.map((i) => i.product_name).join(', ')}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-bold">{formatINR(o.total_amount)}</td>
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <Badge
                        variant={
                          o.payment_status === 'paid'
                            ? 'success'
                            : o.payment_status === 'failed'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {o.payment_status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-right">
                      <Button size="sm" variant="ghost" onClick={() => void viewOrderDetail(o.id)}>
                        <Eye className="h-4 w-4" />
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
