import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { apiRequest } from '@/lib/api';
import { formatINR } from '@/lib/utils';

interface VerifiedOrderSummary {
  id: string;
  order_number: string;
  total_amount: number;
  created_at: string;
  accessToken: string;
  items: Array<{ id: string; product_name: string; quantity: number }>;
}

export function OrderLookupPage() {
  const [step, setStep] = useState<'email' | 'otp' | 'orders'>('email');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<VerifiedOrderSummary[]>([]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await apiRequest<{ message: string }>('/orders/lookup/request-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          orderNumber: orderNumber.trim() || undefined,
        }),
      });
      setInfo(res.message);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        customer: { full_name: string; email: string } | null;
        orders: VerifiedOrderSummary[];
      }>('/orders/lookup/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });
      setOrders(res.orders || []);
      setStep('orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SeoHead
        title="My Downloads & Order Lookup"
        description="Verify your email to retrieve your purchased digital downloads and generate fresh download links."
        canonicalPath="/order-lookup"
      />
      <div className="container-page max-w-2xl py-14">
        <div className="text-center mb-8">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-slate-950">
            Access Your Digital Downloads
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Verify your purchase email with a one-time code to view your orders and generate fresh download links.
          </p>
        </div>

        {step === 'email' && (
          <Card className="p-6 sm:p-8" data-clarity-mask="true">
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Purchase Email Address *
                </label>
                <Input
                  required
                  type="email"
                  placeholder="Enter the email used at checkout"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Order ID (Optional)
                </label>
                <Input
                  placeholder="e.g., ORD-2026..."
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                />
              </div>
              {error && <p className="text-sm font-medium text-red-600">{error}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <Mail className="h-4 w-4" />
                {loading ? 'Sending Code...' : 'Send Verification Code'}
              </Button>
            </form>
          </Card>
        )}

        {step === 'otp' && (
          <Card className="p-6 sm:p-8" data-clarity-mask="true">
            {info && (
              <div className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-xs text-indigo-900">
                {info}
              </div>
            )}
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block break-words text-xs font-semibold text-slate-700">
                  6-Digit Verification Code sent to <span className="break-all">{email}</span>
                </label>
                <Input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="text-center text-lg font-bold tracking-[0.35em]"
                />
              </div>
              {error && <p className="text-sm font-medium text-red-600">{error}</p>}
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                <KeyRound className="h-4 w-4" />
                {loading ? 'Verifying...' : 'Verify & Show My Purchases'}
              </Button>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Use a different email address
              </button>
            </form>
          </Card>
        )}

        {step === 'orders' && (
          <div className="space-y-4" data-clarity-mask="true">
            {orders.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="break-words text-sm text-slate-600">
                  No completed paid orders were found for <strong className="break-all">{email}</strong>.
                </p>
                <Button className="mt-4" variant="outline" onClick={() => setStep('email')}>
                  Try Another Email
                </Button>
              </Card>
            ) : (
              orders.map((ord) => (
                <Card key={ord.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-bold text-slate-950">{ord.order_number}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {new Date(ord.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      • {formatINR(ord.total_amount)}
                    </p>
                    <p className="mt-1.5 break-words text-xs font-medium text-slate-700">
                      {ord.items.map((i) => i.product_name).join(', ')}
                    </p>
                  </div>
                  <Button asChild size="sm" className="shrink-0">
                    <Link to={`/order/${ord.accessToken}`}>
                      Open Downloads
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );
}
