import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isSupportedCountry, type CountryCode } from 'libphonenumber-js';
import { Lock, ShieldCheck, ShoppingBag } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import {
  getMetaBrowserContext,
  trackAddPaymentInfo,
  trackBeginCheckout,
} from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import {
  detectBrowserPhoneCountry,
  getSavedPhoneCountry,
  savePhoneCountry,
  validateCheckoutPhone,
} from '@/lib/phone';
import { formatINR, getEffectivePrice } from '@/lib/utils';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: {
        paymentSessionId: string;
        redirectTarget?: '_modal' | '_self' | '_blank';
      }) => Promise<{ error?: { message?: string }; redirect?: boolean; paymentDetails?: unknown }>;
    };
  }
}

function loadCheckoutScript(srcUrl: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!srcUrl) {
      resolve(false);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${srcUrl}"]`);
    if (existing && (window.Razorpay || window.Cashfree || existing.dataset.loaded === 'true')) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = srcUrl;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve(true);
    };
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { settings, loading: storeLoading } = useStore();
  const { items, subtotalPaise, discountPaise, totalPaise, clearCart } = useCart();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<CountryCode>(
    () => getSavedPhoneCountry() || detectBrowserPhoneCountry()
  );
  const [phoneTouched, setPhoneTouched] = useState(false);
  const userPickedCountryRef = useRef(false);
  const trackedCheckoutVisitRef = useRef(false);
  const isUuidClientOrderIdRef = useRef<boolean>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
  );
  const clientOrderIdRef = useRef<string>(
    isUuidClientOrderIdRef.current
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
  const initiateCheckoutEventIdRef = useRef<string>(`ic_${clientOrderIdRef.current}`);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneValidation = validateCheckoutPhone(mobile, phoneCountry);

  useEffect(() => {
    const saved = getSavedPhoneCountry();
    if (saved) return;

    let active = true;
    apiRequest<{ country: string | null }>('/geo')
      .then((res) => {
        if (!active || userPickedCountryRef.current) return;
        const headerCountry = res.country?.trim().toUpperCase();
        if (headerCountry && isSupportedCountry(headerCountry)) {
          setPhoneCountry(headerCountry as CountryCode);
        }
      })
      .catch(() => {
        // fallback already initialized from browser hint / IN
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (trackedCheckoutVisitRef.current) return;
    if (storeLoading || items.length === 0 || totalPaise <= 0) return;
    const allItemsReady = items.every((i) => Boolean(i.product?.id && i.product?.price));
    if (!allItemsReady) return;

    trackedCheckoutVisitRef.current = true;
    trackBeginCheckout(
      totalPaise,
      items.map((i) => i.product.id),
      items.reduce((sum, i) => sum + i.quantity, 0),
      initiateCheckoutEventIdRef.current
    );
  }, [items, totalPaise, storeLoading]);

  if (items.length === 0) {
    return (
      <>
        <SeoHead title="Checkout" canonicalPath="/checkout" noIndex />
        <div className="container-page py-16">
          <EmptyState
            icon={<ShoppingBag className="h-7 w-7" />}
            title="Nothing in your checkout"
            description="Select a digital product from the store before proceeding to checkout."
            action={
              <Button asChild>
                <Link to="/shop">Browse Digital Products</Link>
              </Button>
            }
          />
        </div>
      </>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPhoneTouched(true);

    if (!phoneValidation.valid || !phoneValidation.e164) {
      setError(phoneValidation.error || 'Please enter a valid mobile number.');
      return;
    }

    if (!acceptedTerms) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }

    setSubmitting(true);
    trackAddPaymentInfo(
      totalPaise,
      items.map((i) => i.product.id),
      items.reduce((sum, i) => sum + i.quantity, 0)
    );
    try {
      const orderRes = await apiRequest<{
        orderId: string;
        orderNumber: string;
        provider: string;
        providerOrderId: string;
        paymentSessionId?: string | null;
        checkoutMode?: 'sandbox' | 'production';
        checkoutScriptUrl: string;
        publicKey: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        keyId: string;
        businessName: string;
        prefill: { name: string; email: string; contact: string };
      }>('/checkout/create-order', {
        method: 'POST',
        body: JSON.stringify({
          customer: {
            fullName: fullName.trim(),
            email: email.trim(),
            mobile: phoneValidation.e164,
            phoneCountry: phoneValidation.country,
          },
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
          acceptedTerms: true,
          ...(isUuidClientOrderIdRef.current ? { clientOrderId: clientOrderIdRef.current } : {}),
          initiateCheckoutEventId: initiateCheckoutEventIdRef.current,
          meta: getMetaBrowserContext(),
        }),
      });

      const scriptUrl = orderRes.checkoutScriptUrl || settings.checkout_script_url || '';
      const scriptLoaded = await loadCheckoutScript(scriptUrl);
      if (!scriptLoaded) {
        throw new Error('Could not load secure payment checkout. Please check your internet connection.');
      }

      const activeProvider = (orderRes.provider || settings.payment_provider || 'razorpay').toLowerCase();
      const providerOrderId = orderRes.providerOrderId || orderRes.razorpayOrderId;

      if (activeProvider === 'cashfree') {
        if (!window.Cashfree || !orderRes.paymentSessionId) {
          throw new Error('Could not initialize Cashfree checkout session.');
        }

        const cashfree = window.Cashfree({
          mode: orderRes.checkoutMode || settings.payment_mode || 'production',
        });

        const cfResult = await cashfree.checkout({
          paymentSessionId: orderRes.paymentSessionId,
          redirectTarget: '_modal',
        });

        if (cfResult?.error) {
          const reason = cfResult.error.message || 'Payment could not be completed.';
          try {
            await apiRequest('/checkout/mark-failed', {
              method: 'POST',
              body: JSON.stringify({
                orderId: orderRes.orderId,
                provider_order_id: providerOrderId,
                reason,
              }),
            });
          } catch {
            // non-blocking
          }
          setError(reason);
          setSubmitting(false);
          return;
        }

        if (cfResult?.redirect) {
          return;
        }

        try {
          const verifyRes = await apiRequest<{
            verified: boolean;
            orderId: string;
            orderNumber: string;
            accessToken: string;
          }>('/checkout/verify-payment', {
            method: 'POST',
            body: JSON.stringify({
              orderId: orderRes.orderId,
              provider: 'cashfree',
              provider_order_id: providerOrderId,
            }),
          });

          if (verifyRes.verified && verifyRes.accessToken) {
            sessionStorage.setItem('last_verified_order_token', verifyRes.accessToken);
            clearCart();
            navigate(`/payment/success?token=${encodeURIComponent(verifyRes.accessToken)}`);
          } else {
            navigate('/payment/failed');
          }
        } catch (verifyErr) {
          const msg = verifyErr instanceof Error ? verifyErr.message : 'Verification failed';
          navigate(`/payment/failed?reason=${encodeURIComponent(msg)}`);
        }
        return;
      }

      const publicKey = orderRes.publicKey || orderRes.keyId || settings.razorpay_key_id;
      if (!publicKey) {
        throw new Error('Payment gateway key is not configured yet.');
      }

      if (activeProvider !== 'razorpay' || !window.Razorpay) {
        throw new Error(`Unsupported or unavailable checkout provider: ${activeProvider}`);
      }

      const checkoutClient = new window.Razorpay({
        key: publicKey,
        amount: orderRes.amount,
        currency: orderRes.currency,
        name: orderRes.businessName || settings.business_name,
        description: `Digital Order ${orderRes.orderNumber}`,
        order_id: providerOrderId,
        prefill: orderRes.prefill,
        theme: {
          color: settings.secondary_color || '#4F46E5',
        },
        modal: {
          ondismiss: async () => {
            try {
              await apiRequest('/checkout/mark-failed', {
                method: 'POST',
                body: JSON.stringify({
                  orderId: orderRes.orderId,
                  provider_order_id: providerOrderId,
                  reason: 'Checkout modal closed before completing payment',
                }),
              });
            } catch {
              // non-blocking
            }
            setSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await apiRequest<{
              verified: boolean;
              orderId: string;
              orderNumber: string;
              accessToken: string;
            }>('/checkout/verify-payment', {
              method: 'POST',
              body: JSON.stringify({
                orderId: orderRes.orderId,
                provider: activeProvider,
                provider_order_id: response.razorpay_order_id,
                provider_payment_id: response.razorpay_payment_id,
                provider_signature: response.razorpay_signature,
              }),
            });

            if (verifyRes.verified && verifyRes.accessToken) {
              sessionStorage.setItem('last_verified_order_token', verifyRes.accessToken);
              clearCart();
              navigate(`/payment/success?token=${encodeURIComponent(verifyRes.accessToken)}`);
            } else {
              navigate('/payment/failed');
            }
          } catch (verifyErr) {
            const msg = verifyErr instanceof Error ? verifyErr.message : 'Verification failed';
            navigate(`/payment/failed?reason=${encodeURIComponent(msg)}`);
          }
        },
      });

      checkoutClient.on('payment.failed', async (failResp: Record<string, unknown>) => {
        const errObj = (failResp.error as Record<string, unknown> | undefined) || {};
        const reason = String(errObj.description || 'Payment failed');
        try {
          await apiRequest('/checkout/mark-failed', {
            method: 'POST',
            body: JSON.stringify({
              orderId: orderRes.orderId,
              provider_order_id: providerOrderId,
              reason,
            }),
          });
        } catch {
          // ignore
        }
        navigate(`/payment/failed?reason=${encodeURIComponent(reason)}`);
      });

      checkoutClient.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Secure Checkout" canonicalPath="/checkout" noIndex />
      <div className="container-page max-w-5xl py-12">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-extrabold text-slate-950">Secure Checkout</h1>
          <p className="mt-1 text-sm text-slate-600">
            Instant digital delivery — no shipping address required.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Mobile Compact Order Summary (keeps bundle & savings visible above form) */}
          <Card className="border-amber-200/80 bg-amber-50/40 p-4 lg:hidden">
            <div className="flex items-center justify-between gap-2 border-b border-amber-200/60 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Order Summary ({items.length} {items.length === 1 ? 'bundle' : 'bundles'})
              </span>
              <span className="text-base font-extrabold text-slate-950">
                {formatINR(totalPaise)}
              </span>
            </div>
            <div className="mt-2.5 space-y-2">
              {items.map(({ product, quantity }) => {
                const effective = getEffectivePrice(product.price, product.sale_price);
                return (
                  <div key={product.id} className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {product.thumbnail && (
                        <img
                          src={product.thumbnail}
                          alt={product.name}
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <span className="truncate font-semibold text-slate-900">
                        {product.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-900">
                      {formatINR(effective * quantity)}
                    </span>
                  </div>
                );
              })}
              {discountPaise > 0 && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  You save {formatINR(discountPaise)} on MRP · Instant Google Drive delivery
                </p>
              )}
            </div>
          </Card>

          {/* Customer Details Form */}
          <Card className="min-w-0 p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-lg font-bold text-slate-950">Customer Delivery Details</h2>
            <p className="mt-1 text-xs text-slate-500">
              Your download access link and receipt will be sent to this email address.
            </p>

            <form onSubmit={handleCheckout} data-clarity-mask="true" className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <Input
                  required
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address *
                </label>
                <Input
                  required
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-mobile"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Mobile Number *
                </label>
                <PhoneInput
                  id="checkout-mobile"
                  value={mobile}
                  country={phoneCountry}
                  disabled={submitting}
                  error={phoneValidation.error}
                  showError={(phoneTouched || mobile.length > 0) && !phoneValidation.valid}
                  onChange={(nextValue, nextCountry) => {
                    if (nextCountry !== phoneCountry) {
                      userPickedCountryRef.current = true;
                      setPhoneCountry(nextCountry);
                    }
                    setMobile(nextValue);
                  }}
                  onCountrySelect={(nextCountry) => {
                    userPickedCountryRef.current = true;
                    setPhoneCountry(nextCountry);
                    savePhoneCountry(nextCountry);
                  }}
                  onBlur={() => setPhoneTouched(true)}
                />
              </div>

              <label className="flex items-start gap-2.5 pt-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms-and-conditions" target="_blank" className="font-semibold text-indigo-600 underline">
                    Terms &amp; Conditions
                  </Link>
                  ,{' '}
                  <Link to="/refund-policy" target="_blank" className="font-semibold text-indigo-600 underline">
                    Refund Policy
                  </Link>
                  ,{' '}
                  <Link to="/licence" target="_blank" className="font-semibold text-indigo-600 underline">
                    Licence &amp; Usage
                  </Link>
                  , and{' '}
                  <Link to="/privacy-policy" target="_blank" className="font-semibold text-indigo-600 underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-950">
                <p className="font-semibold">
                  Instant Google Drive link on screen &amp; by email · Digital downloads are non-refundable
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-800">
                  Supports UPI (GPay, PhonePe, Paytm), Cards, Net Banking &amp; Wallets
                </p>
              </div>

              <Button
                type="submit"
                size="lg"
                className="h-auto min-h-12 w-full whitespace-normal py-2.5 text-center"
                disabled={submitting || !phoneValidation.valid}
              >
                <Lock className="h-4 w-4 shrink-0" />
                {submitting
                  ? 'Opening Secure Checkout...'
                  : `Pay ${formatINR(totalPaise)} Securely`}
              </Button>

              <p className="text-center text-[11px] text-slate-500">
                By paying, you agree to our{' '}
                <Link to="/terms-and-conditions" className="underline hover:text-slate-800">Terms</Link>,{' '}
                <Link to="/refund-policy" className="underline hover:text-slate-800">Refund Policy</Link> and{' '}
                <Link to="/licence" className="underline hover:text-slate-800">Licence</Link>.
              </p>

              <div className="flex items-center justify-center gap-2 pt-1 text-center text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Secure payment · Your card/UPI details are never stored by us</span>
              </div>
            </form>
          </Card>

          {/* Order Summary */}
          <div className="min-w-0 lg:col-span-5">
            <Card className="p-6">
              <h2 className="text-lg font-bold text-slate-950">Order Summary</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {items.map(({ product, quantity }) => {
                  const effective = getEffectivePrice(product.price, product.sale_price);
                  return (
                    <div key={product.id} className="flex items-center gap-3 py-3.5">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {product.thumbnail ? (
                          <img
                            src={product.thumbnail}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-slate-400">
                            Digital
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{product.name}</p>
                        <p className="text-xs text-slate-500">Qty: {quantity}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-slate-900">
                          {formatINR(effective * quantity)}
                        </p>
                        {product.sale_price && product.price && product.sale_price < product.price && (
                          <p className="text-xs text-slate-400 line-through">
                            {formatINR(product.price * quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <dl className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-600">Subtotal</dt>
                  <dd className="font-medium text-slate-900">{formatINR(subtotalPaise)}</dd>
                </div>
                {discountPaise > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Discount</dt>
                    <dd className="font-semibold">−{formatINR(discountPaise)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-950">
                  <dt>Final Payable Amount</dt>
                  <dd>{formatINR(totalPaise)}</dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
