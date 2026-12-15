import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { OrderDownloadsPanel } from '@/components/shared/OrderDownloadsPanel';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Card';
import { trackVerifiedPurchaseOnce } from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import type { OrderAccessResponse } from '@/types';

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const token =
    searchParams.get('token') || sessionStorage.getItem('last_verified_order_token') || '';

  const [data, setData] = useState<OrderAccessResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!token) {
      setLoading(false);
      setError('Missing verified order token. Use Order Lookup to retrieve your purchase.');
      return;
    }
    try {
      const res = await apiRequest<OrderAccessResponse>(`/orders/by-token/${encodeURIComponent(token)}`);
      setData(res);
      trackVerifiedPurchaseOnce({
        orderNumber: res.order.order_number,
        totalPaise: res.order.total_amount,
        itemIds: res.items.map((i) => i.product_id),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify order access.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  return (
    <>
      <SeoHead title="Purchase Successful" canonicalPath="/payment/success" noIndex />
      <div className="container-page max-w-4xl py-12">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : data ? (
          <OrderDownloadsPanel data={data} token={token} onRefresh={loadOrder} isSuccessPage />
        ) : (
          <EmptyState
            icon={<AlertCircle className="h-7 w-7 text-amber-600" />}
            title="Could Not Load Order"
            description={error || 'Use Order Lookup with your email address to access your downloads.'}
            action={
              <Button asChild>
                <Link to="/order-lookup">Go to Order Lookup</Link>
              </Button>
            }
          />
        )}
      </div>
    </>
  );
}
