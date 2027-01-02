import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { OrderDownloadsPanel } from '@/components/shared/OrderDownloadsPanel';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/Card';
import { useCart } from '@/context/CartContext';
import { trackVerifiedPurchaseOnce } from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import type { OrderAccessResponse } from '@/types';

export function PaymentSuccessPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();

  const initialToken =
    searchParams.get('token') || sessionStorage.getItem('last_verified_order_token') || '';
  const cfOrderId = searchParams.get('order_id') || '';
  const cfInternalOrderId = searchParams.get('internal_order_id') || '';
  const providerParam = (searchParams.get('provider') || '').toLowerCase();

  const [token, setToken] = useState(initialToken);
  const [data, setData] = useState<OrderAccessResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async (overrideToken?: string) => {
    const activeToken = overrideToken || token;
    if (!activeToken) {
      setLoading(false);
      setError('Missing verified order token. Use Order Lookup to retrieve your purchase.');
      return;
    }
    try {
      const res = await apiRequest<OrderAccessResponse>(
        `/orders/by-token/${encodeURIComponent(activeToken)}`
      );
      setData(res);
      trackVerifiedPurchaseOnce({
        orderId: res.order.id,
        orderNumber: res.order.order_number,
        totalPaise: res.order.total_amount,
        itemIds: res.items.map((i) => i.product_id),
        contentNames: res.items.map((i) => i.product_name),
        numItems: res.items.reduce((sum, i) => sum + i.quantity, 0),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify order access.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;

    async function resolveReturnOrLoad() {
      // Handle Cashfree return_url redirect (?provider=cashfree&order_id=...&internal_order_id=...)
      if (!searchParams.get('token') && cfOrderId && (providerParam === 'cashfree' || cfInternalOrderId)) {
        try {
          const verifyRes = await apiRequest<{
            verified: boolean;
            orderId: string;
            orderNumber: string;
            accessToken: string;
          }>('/checkout/verify-payment', {
            method: 'POST',
            body: JSON.stringify({
              ...(cfInternalOrderId ? { orderId: cfInternalOrderId } : {}),
              provider: 'cashfree',
              provider_order_id: cfOrderId,
            }),
          });

          if (!active) return;

          if (verifyRes.verified && verifyRes.accessToken) {
            sessionStorage.setItem('last_verified_order_token', verifyRes.accessToken);
            clearCart();
            setToken(verifyRes.accessToken);
            setSearchParams({ token: verifyRes.accessToken }, { replace: true });
            await loadOrder(verifyRes.accessToken);
            return;
          }
          navigate('/payment/failed', { replace: true });
          return;
        } catch (err) {
          if (!active) return;
          const reason = err instanceof Error ? err.message : 'Payment could not be verified.';
          navigate(`/payment/failed?reason=${encodeURIComponent(reason)}`, { replace: true });
          return;
        }
      }

      await loadOrder();
    }

    void resolveReturnOrLoad();
    return () => {
      active = false;
    };
  }, [cfOrderId, cfInternalOrderId, providerParam, searchParams, setSearchParams, navigate, clearCart, loadOrder]);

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
          <OrderDownloadsPanel
            data={data}
            token={token}
            onRefresh={() => loadOrder()}
            isSuccessPage
          />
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
