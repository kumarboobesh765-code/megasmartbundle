import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { formatINR } from '@/lib/utils';

interface AdminCustomer {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  order_count: number;
  total_spent_paise: number;
  last_purchase_at: string | null;
}

export function AdminCustomersPage() {
  const { session } = useAuth();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session?.access_token) {
      setCustomers([]);
      setLoading(false);
      return;
    }
    apiRequest<{ customers: AdminCustomer[] }>('/admin/customers', { token: session.access_token })
      .then((res) => setCustomers(res.customers || []))
      .catch(() => setCustomers([]))
      .finally(() => setLoading(false));
  }, [session?.access_token]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">Customers</h1>
        <p className="text-sm text-slate-500">Customer directory and verified purchase totals.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Mobile</th>
                <th className="px-6 py-3">Paid Orders</th>
                <th className="px-6 py-3">Total Spent</th>
                <th className="px-6 py-3">Last Purchase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading customers...
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-3.5 font-semibold text-slate-900">{c.full_name}</td>
                    <td className="break-all px-6 py-3.5 text-slate-600">{c.email}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">{c.mobile}</td>
                    <td className="whitespace-nowrap px-6 py-3.5">{c.order_count}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-bold">{formatINR(c.total_spent_paise)}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-xs text-slate-500">
                      {c.last_purchase_at
                        ? new Date(c.last_purchase_at).toLocaleDateString('en-IN')
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
              {!loading && customers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No customers yet.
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
