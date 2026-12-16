import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, Globe, Mail, MapPin, Phone, Send } from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useStore } from '@/context/StoreContext';
import { apiRequest } from '@/lib/api';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

export function ContactPage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const supportEmail = getDisplaySupportEmail(settings.contact_email);
  const businessEmail = getDisplaySupportEmail(settings.business_email);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (subject.trim().length < 3) {
      setFeedback({ type: 'error', text: 'Please enter a descriptive subject.' });
      return;
    }
    if (message.trim().length < 10) {
      setFeedback({
        type: 'error',
        text: 'Please provide at least 10 characters in your message so our team can assist you.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          orderNumber: orderNumber.trim() || undefined,
          message: message.trim(),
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
    <CompliancePageShell
      title="Contact Us"
      seoTitle="Contact Us"
      badge="Customer Support"
      subtitle="Reach our team for order assistance, download link recovery, billing queries, or product information."
      description={`Contact ${businessName} customer support for digital product downloads, payment questions, and order help.`}
      canonicalPath="/contact-us"
      maxWidth="wide"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Business & Contact Details */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <Card className="p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Store Name
                </p>
                <p className="mt-0.5 break-words text-base font-bold text-slate-950">{businessName}</p>
              </div>
            </div>

            {supportEmail && (
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Customer Support Email
                  </p>
                  <a
                    href={`mailto:${supportEmail}`}
                    className="mt-0.5 block text-sm font-bold text-indigo-600 hover:underline break-all"
                  >
                    {supportEmail}
                  </a>
                  {businessEmail && businessEmail !== supportEmail && (
                    <p className="mt-1 text-xs text-slate-500">
                      Business inquiries:{' '}
                      <a href={`mailto:${businessEmail}`} className="break-all font-semibold text-slate-700 hover:underline">
                        {businessEmail}
                      </a>
                    </p>
                  )}
                </div>
              </div>
            )}

            {settings.support_phone && (
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Contact Phone
                  </p>
                  <a
                    href={`tel:${settings.support_phone.replace(/\s+/g, '')}`}
                    className="mt-0.5 block text-sm font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {settings.support_phone}
                  </a>
                </div>
              </div>
            )}

            {settings.business_address && (
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Business Address
                  </p>
                  <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-700">
                    {settings.business_address}
                  </p>
                </div>
              </div>
            )}

            {settings.website_url && (
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Globe className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Website
                  </p>
                  <a
                    href={settings.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 block text-sm font-semibold text-indigo-600 hover:underline break-all"
                  >
                    {settings.website_url}
                  </a>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3.5 border-t border-slate-100 pt-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Support Availability &amp; Response Time
                </p>
                <p className="mt-0.5 break-words text-sm font-semibold text-slate-900">
                  {settings.support_hours || 'Monday to Saturday, 10:00 AM – 6:00 PM IST'}
                </p>
                <p className="mt-0.5 break-words text-xs text-slate-600">
                  Typical response time:{' '}
                  {settings.support_response_time || 'Within 24 business hours'}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-5 text-xs text-slate-600">
            Looking for an existing purchase?{' '}
            <Link to="/order-lookup" className="font-bold text-indigo-600 hover:underline">
              Use Order Lookup
            </Link>{' '}
            to verify your email and retrieve fresh download links instantly.
          </Card>
        </div>

        {/* Customer Enquiry Form */}
        <div className="min-w-0 lg:col-span-7">
          <Card className="p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-950">Send Us an Enquiry</h2>
            <p className="mt-1 text-xs text-slate-500">
              Include your Order ID if your enquiry relates to a payment or digital download.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <Input
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Email Address *
                  </label>
                  <Input
                    required
                    type="email"
                    maxLength={180}
                    placeholder="you@example.com"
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
                  <Input
                    required
                    minLength={3}
                    maxLength={200}
                    placeholder="How can we help?"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Order ID (Optional)
                  </label>
                  <Input
                    maxLength={64}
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
                  minLength={10}
                  maxLength={4000}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question, order issue, or support request..."
                />
              </div>

              {feedback && (
                <div
                  className={`break-words rounded-xl px-4 py-3 text-sm font-medium ${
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
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </CompliancePageShell>
  );
}
