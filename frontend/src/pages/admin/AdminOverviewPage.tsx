import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, Package, ShoppingCart, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, Skeleton } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { formatINR } from '@/lib/utils';

interface OverviewResponse {
  stats: {
    totalRevenuePaise: number;
    paidOrdersCount: number;
    totalOrdersCount: number;
    totalCustomersCount: number;
    totalProductsCount: number;
    publishedProductsCount: number;
  };
  revenueChart: Array<{ date: string; revenuePaise: number; orders: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    total_amount: number;
    payment_status: string;
    created_at: string;
    customer: { full_name: string; email: string } | null;
  }>;
  bestSellingProducts: Array<{
    product_id: string;
    product_name: string;
    units_sold: number;
    revenue_paise: number;
  }>;
}

export function AdminOverviewPage() {
  const { session } = useAuth();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.access_token) {
      setData({
        stats: {
          totalRevenuePaise: 0,
          paidOrdersCount: 0,
          totalOrdersCount: 0,
          totalCustomersCount: 0,
          totalProductsCount: 2,
          publishedProductsCount: 0,
        },
        revenueChart: Array.from({ length: 14 }, (_, i) => ({
          date: new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10),
          revenuePaise: 0,
          orders: 0,
        })),
        recentOrders: [],
        bestSellingProducts: [],
      });
      setLoading(false);
      return;
    }
    apiRequest<OverviewResponse>('/admin/overview', { token: session.access_token })
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [session?.access_token]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const stats = data?.stats;
  const maxDayRev = Math.max(1, ...(data?.revenueChart ?? []).map((d) => d.revenuePaise));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">Store Overview</h1>
        <p className="text-sm text-slate-500">Live metrics pulled directly from your database.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Revenue</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-950">
            {formatINR(stats?.totalRevenuePaise ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{stats?.paidOrdersCount ?? 0} verified paid orders</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Orders</span>
            <ShoppingCart className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-950">{stats?.totalOrdersCount ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">Across all payment statuses</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Customers</span>
            <Users className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-950">
            {stats?.totalCustomersCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Unique buyer records</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Products</span>
            <Package className="h-4 w-4 text-slate-700" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-950">
            {stats?.publishedProductsCount ?? 0} / {stats?.totalProductsCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Published / Total products</p>
        </Card>
      </div>

      {/* 14-day Revenue Chart + Best Sellers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="min-w-0 p-6 lg:col-span-8">
          <h2 className="text-base font-bold text-slate-950">14-Day Revenue Trend</h2>
          <div className="overflow-x-auto pb-1">
            <div className="mt-6 flex h-52 min-w-[460px] items-end gap-2">
              {(data?.revenueChart ?? []).map((day) => {
                const heightPct = Math.max(4, Math.round((day.revenuePaise / maxDayRev) * 100));
                return (
                  <div key={day.date} className="group flex flex-1 flex-col items-center gap-1.5">
                    <div className="relative flex h-44 w-full items-end justify-center">
                      <div
                        title={`${day.date}: ${formatINR(day.revenuePaise)} (${day.orders} orders)`}
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[28px] rounded-t-lg bg-indigo-600/85 transition-colors group-hover:bg-indigo-600"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">{day.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="min-w-0 p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-slate-950">Best-Selling Products</h2>
          {data?.bestSellingProducts && data.bestSellingProducts.length > 0 ? (
            <div className="mt-4 space-y-3">
              {data.bestSellingProducts.map((p) => (
                <div key={p.product_id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 last:border-0">
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{p.product_name}</p>
                    <p className="text-xs text-slate-500">{p.units_sold} sold</p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-slate-900">{formatINR(p.revenue_paise)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No paid sales recorded yet.</p>
          )}
        </Card>
      </div>

      {/* Recent Orders */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-950">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-indigo-600 hover:underline">
            View all orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-6 py-3">Order</th>
                <th className="whitespace-nowrap px-6 py-3">Customer</th>
                <th className="whitespace-nowrap px-6 py-3">Amount</th>
                <th className="whitespace-nowrap px-6 py-3">Status</th>
                <th className="whitespace-nowrap px-6 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentOrders ?? []).map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs font-bold text-slate-900">
                    {o.order_number}
                  </td>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">{o.customer?.full_name || '—'}</p>
                    <p className="break-all text-xs text-slate-500">{o.customer?.email || ''}</p>
                  </td>
                  <td className="whitespace-nowrap px-6 py-3.5 font-semibold">{formatINR(o.total_amount)}</td>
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
                  <td className="whitespace-nowrap px-6 py-3.5 text-xs text-slate-500">
                    {new Date(o.created_at).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
              {(!data?.recentOrders || data.recentOrders.length === 0) && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-500">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
