import { useState } from 'react';
import { Mail, Phone, Send } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          subject,
          orderNumber: orderNumber || undefined,
          message,
        }),
      });
      setFeedback({ type: 'success', text: res.message });
      setName('');
      setEmail('');
      setSubject('');
      setOrderNumber('');
      setMessage('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Contact & Support" canonicalPath="/contact" />
      <div className="container-page max-w-5xl py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Support</span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950">
              How Can We Help?
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Need help with a download link, payment verification, or product question? Send us a message with your Order ID if applicable.
            </p>

            <div className="mt-8 space-y-4">
              <Card className="flex items-center gap-3.5 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Email Support</p>
                  <a href={`mailto:${settings.contact_email}`} className="text-sm font-bold text-slate-900">
                    {settings.contact_email}
                  </a>
                </div>
              </Card>

              {settings.support_phone && (
                <Card className="flex items-center gap-3.5 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Support Phone</p>
                    <p className="text-sm font-bold text-slate-900">{settings.support_phone}</p>
                  </div>
                </Card>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <Card className="p-6 sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <Input required value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <Input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Subject *
                    </label>
                    <Input required value={subject} onChange={(e) => setSubject(e.target.value)} />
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
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Message *
                  </label>
                  <Textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your question or issue..."
                  />
                </div>

                {feedback && (
                  <div
                    className={`rounded-xl px-4 py-3 text-sm font-medium ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <Button type="submit" size="lg" disabled={submitting}>
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
