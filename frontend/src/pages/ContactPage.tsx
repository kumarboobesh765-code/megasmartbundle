import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, Mail, MapPin, MessageCircle, Send, ShieldCheck } from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { useStore } from '@/context/StoreContext';
import { getMetaBrowserContext, trackLead } from '@/lib/analytics';
import { apiRequest } from '@/lib/api';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

export function ContactPage() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const ownerName = settings.owner_name?.trim() || 'Guruprasad';
  const supportEmail = getDisplaySupportEmail(settings.contact_email) || 'megasmartbundle@gmail.com';
  const supportPhone = settings.support_phone?.trim() || '+91 97313 59085';
  const waNumber = supportPhone.replace(/[^0-9]/g, '');
  const address =
    settings.business_address?.trim() ||
    'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India';
  const workingHours = settings.support_hours?.trim() || '9:00 AM – 10:00 PM IST';
  const grievanceName = settings.grievance_officer_name?.trim() || ownerName;
  const grievanceEmail = settings.grievance_officer_email?.trim() || supportEmail;
  const grievancePhone = settings.grievance_officer_phone?.trim() || supportPhone;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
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
      const res = await apiRequest<{ message: string; enquiryId?: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          orderNumber: orderNumber.trim() || undefined,
          message: message.trim(),
          website: website || undefined,
          meta: getMetaBrowserContext(),
        }),
      });
      setFeedback({ type: 'success', text: res.message });
      trackLead(res.enquiryId ? `lead_${res.enquiryId}` : undefined);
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
      subtitle="Have a question about a product, your payment or your download? We're happy to help."
      description={`Contact ${businessName} customer support for digital product orders, refunds, and Google Drive download help.`}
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
                  Operated By
                </p>
                <p className="mt-0.5 break-words text-base font-bold text-slate-950">{businessName}</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Owned &amp; operated by {ownerName} (individual seller, Bengaluru)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Support Email
                </p>
                <a
                  href={`mailto:${supportEmail}`}
                  className="mt-0.5 block text-sm font-bold text-indigo-600 hover:underline break-all"
                >
                  {supportEmail}
                </a>
                <p className="mt-0.5 text-xs text-slate-500">
                  Product questions, orders, payments, refunds &amp; general support.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  WhatsApp &amp; Phone
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{supportPhone}</p>
                <Button size="sm" variant="outline" className="mt-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50" asChild>
                  <a
                    href={`https://wa.me/${waNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat on WhatsApp
                  </a>
                </Button>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Address
                </p>
                <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-700">
                  {address}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 border-t border-slate-100 pt-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Working Hours
                </p>
                <p className="mt-0.5 break-words text-sm font-semibold text-slate-900">
                  {workingHours}
                </p>
                <p className="mt-0.5 break-words text-xs text-slate-600">
                  {settings.support_response_time || 'We aim to reply within 24 hours.'}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-2 border-slate-200 bg-slate-50/70">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <ShieldCheck className="h-4 w-4 text-amber-600" />
              Grievance Officer
            </div>
            <p className="text-xs text-slate-700">
              <strong>{grievanceName}</strong> ·{' '}
              <a href={`mailto:${grievanceEmail}`} className="text-indigo-600 hover:underline break-all">
                {grievanceEmail}
              </a>{' '}
              · {grievancePhone}
            </p>
            <p className="text-[11px] text-slate-500">
              Complaints are acknowledged within 48 hours and resolved within 30 days.
            </p>
          </Card>

          <Card className="p-5 text-xs text-slate-600">
            Looking for an existing purchase?{' '}
            <Link to="/my-orders" className="font-bold text-indigo-600 hover:underline">
              Open My Orders
            </Link>{' '}
            to verify your email and retrieve your Google Drive link instantly.
          </Card>
        </div>

        {/* Customer Enquiry Form */}
        <div className="min-w-0 lg:col-span-7">
          <Card className="p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-950">Send Us an Enquiry</h2>
            <p className="mt-1 text-xs text-slate-500">
              Include your Order ID if your enquiry relates to a payment, refund, or download link.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Honeypot */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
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
                    placeholder="Enter your email address"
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

            <p className="mt-6 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500">
              {businessName} — Smart Digital Resources for Learning &amp; Creating.
            </p>
          </Card>
        </div>
      </div>
    </CompliancePageShell>
  );
}
