import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { OrderDownloadsPanel } from '@/components/shared/OrderDownloadsPanel';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Card';
import { apiRequest } from '@/lib/api';
import type { OrderAccessResponse } from '@/types';

export function OrderAccessPage() {
  const { secureToken = '' } = useParams<{ secureToken: string }>();
  const [data, setData] = useState<OrderAccessResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!secureToken) return;
    try {
      const res = await apiRequest<OrderAccessResponse>(
        `/orders/by-token/${encodeURIComponent(secureToken)}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired order link.');
    } finally {
      setLoading(false);
    }
  }, [secureToken]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  return (
    <>
      <SeoHead title="Your Digital Downloads" noIndex />
      <div className="container-page max-w-4xl py-12">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : data ? (
          <OrderDownloadsPanel data={data} token={secureToken} onRefresh={loadOrder} />
        ) : (
          <EmptyState
            icon={<AlertCircle className="h-7 w-7 text-amber-600" />}
            title="Access Link Unavailable"
            description={error || 'This link may have expired. Request a new one via Order Lookup.'}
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
