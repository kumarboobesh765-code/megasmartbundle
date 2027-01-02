import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

type PolicyType = 'privacy' | 'terms' | 'refund' | 'delivery';

const POLICY_META: Record<
  PolicyType,
  { title: string; subtitle: string; badge: string; canonicalPath: string }
> = {
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Terms governing access to MegaSmartBundle.com and purchase of our original digital products.',
    badge: 'Legal Terms',
    canonicalPath: '/terms-and-conditions',
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How MegaSmartBundle collects, uses, stores, and protects your personal information.',
    badge: 'Data & Privacy',
    canonicalPath: '/privacy-policy',
  },
  refund: {
    title: 'Refund and Cancellation Policy',
    subtitle: 'All digital product sales are final due to instant online delivery.',
    badge: 'No Refund Policy',
    canonicalPath: '/refund-policy',
  },
  delivery: {
    title: 'Digital Product Delivery Policy',
    subtitle: 'How instant digital downloads and Google Drive access links are delivered after payment verification.',
    badge: 'Instant Digital Delivery',
    canonicalPath: '/delivery-policy',
  },
};

export function PolicyPage({ type }: { type: PolicyType }) {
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
  const lastUpdated = settings.policies_last_updated?.trim() || '22 December 2026';

  const meta = POLICY_META[type];

  const tocByType: Record<PolicyType, Array<{ id: string; label: string }>> = {
    terms: [
      { id: 'terms-1', label: '1. About Us' },
      { id: 'terms-2', label: '2. Digital Delivery' },
      { id: 'terms-3', label: '3. Products Offered' },
      { id: 'terms-4', label: '4. Pricing & Payments' },
      { id: 'terms-5', label: '5. Order Confirmation' },
      { id: 'terms-6', label: '6. Refund Policy' },
      { id: 'terms-7', label: '7. Intellectual Property & Licence' },
      { id: 'terms-8', label: '8. Restrictions' },
      { id: 'terms-9', label: '9. Third-Party Software' },
      { id: 'terms-10', label: '10. Prohibited Activities' },
      { id: 'terms-11', label: '11. Access Security' },
      { id: 'terms-12', label: '12. Product Availability' },
      { id: 'terms-13', label: '13. Limitation of Liability' },
      { id: 'terms-14', label: '14. Governing Law' },
      { id: 'terms-15', label: '15. Grievance Officer' },
      { id: 'terms-16', label: '16. Changes to Terms' },
      { id: 'terms-17', label: '17. Contact Us' },
    ],
    privacy: [
      { id: 'priv-1', label: '1. Information We Collect' },
      { id: 'priv-2', label: '2. Payment Handling' },
      { id: 'priv-3', label: '3. How Information Is Used' },
      { id: 'priv-6', label: '4. Third-Party Providers' },
      { id: 'priv-analytics', label: '5. Advertising & Analytics' },
      { id: 'priv-8', label: '6. Digital Delivery' },
      { id: 'priv-10', label: '7. Security & Retention' },
      { id: 'priv-12', label: '8. Your Rights' },
      { id: 'priv-13', label: "9. Children's Privacy" },
      { id: 'priv-14', label: '10. Grievance Officer' },
      { id: 'priv-16', label: '11. Contact Us' },
    ],
    refund: [
      { id: 'ref-1', label: '1. No Refund Policy' },
      { id: 'ref-2', label: '2. No Cancellations' },
      { id: 'ref-3', label: '3. Duplicate & Failed Payments' },
      { id: 'ref-4', label: '4. Technical Delivery Help' },
      { id: 'ref-5', label: '5. Support Contact' },
    ],
    delivery: [
      { id: 'del-1', label: '1. Digital-Only Delivery' },
      { id: 'del-2', label: '2. Delivery Timeline' },
      { id: 'del-3', label: '3. Retrieving Lost Links' },
      { id: 'del-4', label: '4. Support Assistance' },
      { id: 'del-5', label: '5. Link Sharing Rules' },
    ],
  };

  return (
    <CompliancePageShell
      title={meta.title}
      badge={meta.badge}
      subtitle={meta.subtitle}
      description={`${meta.title} for ${businessName} (owned and operated by ${ownerName}).`}
      canonicalPath={meta.canonicalPath}
      maxWidth="wide"
    >
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Sticky Table of Contents */}
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24">
          <Card className="p-5 print:hidden">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              On This Page
            </p>
            <nav className="mt-3 flex flex-col space-y-1.5 text-xs">
              {tocByType[type].map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="rounded-lg px-2.5 py-1.5 font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4 w-full"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Page
            </Button>
          </Card>
        </aside>

        {/* Policy Body */}
        <div className="min-w-0 lg:col-span-9">
          <Card className="max-w-[760px] p-6 sm:p-10 space-y-6 text-sm leading-relaxed text-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 text-xs text-slate-500">
              <span>
                Owned &amp; Operated by <strong className="text-slate-900">{ownerName}</strong> ({businessName})
              </span>
              <span>
                Last Updated: <strong className="text-slate-900">{lastUpdated}</strong>
              </span>
            </div>

            {type === 'terms' && (
              <>
                <p>
                  These Terms and Conditions are an agreement between you and{' '}
                  <strong>{ownerName}</strong>, operating as <strong>{businessName}</strong>{' '}
                  (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;). By visiting
                  MegaSmartBundle.com or purchasing any product, you agree to these Terms.
                </p>

                <section id="terms-1" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">1. About {businessName}</h2>
                  <p>
                    MegaSmartBundle.com is owned and operated by <strong>{ownerName}</strong>, an
                    individual seller based in Bengaluru, Karnataka, India. Our operating address
                    is {address}. All products offered on this website are original digital products
                    created by {businessName}.
                  </p>
                </section>

                <section id="terms-2" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">2. Digital Products &amp; Delivery</h2>
                  <p>
                    All products sold on this website are digital downloadable products. No physical
                    item will be shipped. Delivery is provided via a Google Drive link shown on screen
                    after successful payment and sent to your checkout email address.
                  </p>
                </section>

                <section id="terms-3" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">3. Products Offered</h2>
                  <p>Currently, {businessName} offers the following two digital product bundles:</p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      <strong>Kids Educational Mega Bundle</strong> — printable worksheets, activities,
                      flashcards, puzzles, and colouring pages across 10 learning categories.
                    </li>
                    <li>
                      <strong>5,000+ YouTube Thumbnail Template Bundle</strong> — ready-made editable
                      thumbnail templates across gaming, trading, vlogs, education, business, tech,
                      and related niches.
                    </li>
                  </ul>
                </section>

                <section id="terms-4" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">4. Pricing &amp; Payments</h2>
                  <p>
                    All prices are listed in Indian Rupees (INR) and represent the final amount
                    payable with no hidden charges. Payments are processed securely by authorised
                    third-party payment gateway partners (for example, Razorpay or other
                    RBI-authorised payment aggregators), supporting UPI, Debit Cards, Credit Cards,
                    Net Banking, and supported wallets. Orders are confirmed only after server-side
                    payment verification.
                  </p>
                </section>

                <section id="terms-5" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">5. Order Confirmation &amp; Support</h2>
                  <p>
                    After verified payment, your order confirmation and Google Drive link are shown
                    on screen and emailed to you. If you do not receive your link within 1 hour of a
                    successful payment, contact{' '}
                    <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">
                      {supportEmail}
                    </a>{' '}
                    or WhatsApp {supportPhone}.
                  </p>
                </section>

                <section id="terms-6" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">6. Refund Policy</h2>
                  <p>
                    All products sold on {businessName} are 100% digital downloadable resources
                    delivered instantly after payment verification. Therefore, all sales are final
                    and non-refundable, and orders cannot be cancelled once delivered. Please read
                    our{' '}
                    <Link to="/refund-policy" className="font-semibold text-indigo-600 hover:underline">
                      Refund and Cancellation Policy
                    </Link>{' '}
                    for details on failed or duplicate transactions.
                  </p>
                </section>

                <section id="terms-7" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">7. Intellectual Property &amp; Licence</h2>
                  <p>
                    All digital files and website content are original works and the intellectual
                    property of {businessName}. Purchasing a product grants you a personal,
                    non-exclusive, non-transferable usage licence — it does not transfer copyright.
                    See our{' '}
                    <Link to="/licence" className="font-semibold text-indigo-600 hover:underline">
                      Licence &amp; Usage
                    </Link>{' '}
                    page for exact permissions for each bundle.
                  </p>
                </section>

                <section id="terms-8" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">8. Restrictions on Redistribution</h2>
                  <p>
                    You may not resell, share, redistribute, upload to public drives or marketplaces,
                    or bundle our digital files as your own products. Any violation terminates your
                    licence immediately without refund.
                  </p>
                </section>

                <section id="terms-9" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">9. Third-Party Software &amp; Trademarks</h2>
                  <p>
                    Certain files require third-party applications such as PDF viewers, Photoshop, or
                    Canva. Photoshop, Canva and YouTube are trademarks of their respective owners.{' '}
                    {businessName} is not affiliated with or endorsed by them.
                  </p>
                </section>

                <section id="terms-10" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">10. Prohibited Activities</h2>
                  <p>
                    You agree not to attempt unauthorised access to private storage, manipulate
                    checkout amounts, automate scraping, or submit fraudulent chargebacks or fake
                    verification details.
                  </p>
                </section>

                <section id="terms-11" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">11. Order Lookup &amp; Access Security</h2>
                  <p>
                    Customers can recover past purchases via{' '}
                    <Link to="/my-orders" className="font-semibold text-indigo-600 hover:underline">
                      My Orders
                    </Link>{' '}
                    using email one-time code verification. Please keep your order access links and
                    Google Drive link confidential.
                  </p>
                </section>

                <section id="terms-12" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">12. Product Availability &amp; Updates</h2>
                  <p>
                    We reserve the right to update product files, pricing, or discontinue products
                    from the store without prior notice; existing paid orders remain accessible
                    subject to these Terms.
                  </p>
                </section>

                <section id="terms-13" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">13. Limitation of Liability</h2>
                  <p>
                    To the maximum extent permitted by applicable law, {businessName}&apos;s total
                    liability for any claim arising out of a purchase shall not exceed the amount
                    actually paid by you for that digital product order.
                  </p>
                </section>

                <section id="terms-14" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">14. Governing Law and Jurisdiction</h2>
                  <p>
                    These Terms are governed by the laws of India. Courts located in Bengaluru,
                    Karnataka, India shall have jurisdiction over any disputes arising under these Terms.
                  </p>
                </section>

                <section id="terms-15" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">15. Grievance Officer</h2>
                  <p>
                    In accordance with Indian e-commerce rules, you may contact our Grievance Officer:
                    <br />
                    <strong>Name:</strong> {grievanceName}
                    <br />
                    <strong>Email:</strong>{' '}
                    <a href={`mailto:${grievanceEmail}`} className="font-semibold text-indigo-600 hover:underline">
                      {grievanceEmail}
                    </a>
                    <br />
                    <strong>Phone / WhatsApp:</strong> {grievancePhone}
                    <br />
                    Complaints are acknowledged within 48 hours and resolved within 30 days.
                  </p>
                </section>

                <section id="terms-16" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">16. Changes to These Terms</h2>
                  <p>
                    We may revise these Terms periodically. Updated versions take effect when
                    published on this page with an updated date.
                  </p>
                </section>

                <section id="terms-17" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">17. Contact Us</h2>
                  <p>
                    Email: <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">{supportEmail}</a> ·
                    WhatsApp/Phone: <a href={`https://wa.me/${waNumber}`} className="font-semibold text-indigo-600 hover:underline">{supportPhone}</a> ·
                    Hours: {workingHours}
                    <br />
                    Address: {address}
                  </p>
                </section>
              </>
            )}

            {type === 'privacy' && (
              <>
                <p>
                  This Privacy Policy explains how <strong>{ownerName}</strong>, operating as{' '}
                  <strong>{businessName}</strong> (MegaSmartBundle.com), collects, uses, and protects
                  your personal information.
                </p>

                <section id="priv-1" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">1. Information We Collect</h2>
                  <p>When you place an order or contact support, we collect only what is needed:</p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>Full name</li>
                    <li>Email address</li>
                    <li>Mobile / WhatsApp number</li>
                    <li>Order ID, purchased product details, and payment transaction references</li>
                    <li>Messages submitted through our support enquiry form</li>
                    <li>Temporary one-time verification codes when you use My Orders lookup</li>
                  </ul>
                  <p>We do not collect shipping addresses because no physical products are shipped.</p>
                </section>

                <section id="priv-2" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">2. Payment Information Handling</h2>
                  <p>
                    All payments are processed securely by our{' '}
                    <strong>authorised payment gateway partners (such as Razorpay or other RBI-authorised payment aggregators)</strong>.
                    We never see, collect, or store your full debit/credit card numbers, CVV, UPI PIN,
                    or net banking credentials.
                  </p>
                </section>

                <section id="priv-3" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">3. How Customer Information Is Used</h2>
                  <p>
                    Your details are used strictly to process checkout, verify payments with our
                    authorised payment gateway partner, deliver your Google Drive download links on
                    screen and by email, provide Order Lookup verification, process refunds, and
                    respond to support enquiries.
                  </p>
                </section>

                <section id="priv-6" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">4. Third-Party Service Providers</h2>
                  <p>We do not sell your personal information. We rely on trusted service providers:</p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li><strong>Payment gateway partners (such as Razorpay or other RBI-authorised payment aggregators)</strong> — online payment processing and verification</li>
                    <li><strong>Supabase</strong> — database storage of order and support records</li>
                    <li><strong>Vercel</strong> — web application and API hosting</li>
                    <li><strong>Resend</strong> — transactional order and support email delivery</li>
                    <li><strong>Google Drive</strong> — digital bundle delivery folders</li>
                    <li>Analytics tools, only when configured and enabled in store settings</li>
                  </ul>
                </section>

                <section id="priv-analytics" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">5. Advertising and Analytics</h2>
                  <p>
                    To understand how visitors browse our store and measure advertising
                    effectiveness, we use the following analytics and measurement tools in
                    production:
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5">
                    <li>
                      <strong>Meta Pixel &amp; Conversions API (Meta Platforms):</strong> Tracks
                      standard storefront events such as page views, product views, checkout
                      initiation, and verified purchases for ad measurement and optimisation. We
                      share limited, hashed (encrypted) contact information such as email and phone
                      number, together with purchase details, with Meta Platforms through its
                      Conversions API to measure and improve our advertising. You can manage ad
                      preferences in your Meta account settings. We never send unhashed email,
                      phone, or name in Meta Pixel or Conversions API payloads.
                    </li>
                    <li>
                      <strong>Microsoft Clarity:</strong> Provides anonymised usage analytics,
                      scroll/click heatmaps, and session recordings to help us improve usability.
                      Personal checkout details, order lookup forms, OTP fields, order identifiers,
                      and private delivery links are masked so Clarity does not record personal data.
                    </li>
                  </ul>
                  <p>
                    <strong>How to opt out:</strong> You can block cookies or tracking scripts in
                    your browser settings, enable your browser&apos;s privacy/Do Not Track controls,
                    or adjust ad personalisation settings in your{' '}
                    <a
                      href="https://www.facebook.com/adpreferences/ad_settings"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      Meta Ad Preferences
                    </a>
                    .
                  </p>
                </section>

                <section id="priv-8" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">6. Digital Product Delivery</h2>
                  <p>
                    Your verified email address receives the order confirmation and Google Drive
                    download link right after payment confirmation.
                  </p>
                </section>

                <section id="priv-10" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">7. Data Security &amp; Retention</h2>
                  <p>
                    We protect data in transit over HTTPS and store order records with role-based
                    access controls. Order records are retained for customer download recovery, refund
                    support, and financial recordkeeping as required by law.
                  </p>
                </section>

                <section id="priv-12" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">8. Your Privacy Rights</h2>
                  <p>
                    You may request access to, correction of, or deletion of your support enquiries
                    and personal contact records (subject to statutory transaction retention rules)
                    by emailing{' '}
                    <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">
                      {supportEmail}
                    </a>
                    .
                  </p>
                </section>

                <section id="priv-13" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">9. Children&apos;s Privacy</h2>
                  <p>
                    Our products are intended to be purchased by adults (parents, guardians, teachers,
                    and creators). We do not knowingly collect personal information from children
                    under 18 years of age. If you believe a child has submitted personal data to us,
                    please contact us and we will delete it promptly.
                  </p>
                </section>

                <section id="priv-14" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">10. Grievance Officer</h2>
                  <p>
                    <strong>Name:</strong> {grievanceName} · <strong>Email:</strong> {grievanceEmail} ·{' '}
                    <strong>Phone:</strong> {grievancePhone}
                    <br />
                    Complaints are acknowledged within 48 hours and resolved within 30 days.
                  </p>
                </section>

                <section id="priv-16" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">11. Contact Us</h2>
                  <p>
                    Email <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">{supportEmail}</a> ·
                    WhatsApp {supportPhone} · Address: {address}
                  </p>
                </section>
              </>
            )}

            {type === 'refund' && (
              <>
                <section id="ref-1" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">1. No Refund Policy (Digital Products)</h2>
                  <p>
                    All products sold on {businessName} are <strong>100% digital downloadable
                    resources</strong> that provide immediate access upon payment verification.
                    Because digital files cannot be returned once accessed,{' '}
                    <strong>all sales are final and non-refundable</strong>.
                  </p>
                </section>

                <section id="ref-2" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">2. No Order Cancellations</h2>
                  <p>
                    Because download access is generated and delivered automatically right after
                    payment confirmation, orders cannot be cancelled once completed.
                  </p>
                </section>

                <section id="ref-3" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">3. Failed, Cancelled &amp; Duplicate Payments</h2>
                  <ul className="list-disc space-y-1.5 pl-5">
                    <li>
                      <strong>Failed or interrupted payments:</strong> If money is debited during an
                      unconfirmed transaction where order confirmation was not issued, our payment
                      gateway partner and your bank automatically reverse the amount to your original
                      payment method (typically within 5–7 working days).
                    </li>
                    <li>
                      <strong>Duplicate payments:</strong> If you are accidentally charged more than
                      once for the exact same order, contact us with your Order ID and payment
                      references. After verifying the duplicate charge, we will initiate a refund of
                      the extra charge within 2 working days (credited by your bank within 5–7
                      working days).
                    </li>
                  </ul>
                </section>

                <section id="ref-4" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">4. Technical Download Assistance</h2>
                  <p>
                    If you completed a valid payment and did not receive your Google Drive link or
                    face any difficulty accessing your files, contact us with your Order ID and we
                    will promptly resend or restore working download access.
                  </p>
                </section>

                <section id="ref-5" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">5. Support Contact</h2>
                  <p>For billing enquiries, duplicate charges, or download help:</p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      Email:{' '}
                      <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">
                        {supportEmail}
                      </a>
                    </li>
                    <li>
                      WhatsApp:{' '}
                      <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 hover:underline">
                        {supportPhone}
                      </a>{' '}
                      ({workingHours})
                    </li>
                  </ul>
                </section>
              </>
            )}

            {type === 'delivery' && (
              <>
                <section id="del-1" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">1. 100% Digital Products — No Physical Shipping</h2>
                  <p>
                    All products sold on {businessName} are digital downloads (printable PDF bundles
                    and editable creator templates). Nothing is shipped physically and there are zero
                    shipping charges.
                  </p>
                </section>

                <section id="del-2" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">2. Delivery Process &amp; Timeline</h2>
                  <p>
                    After payment verification, your <strong>Google Drive download link</strong>{' '}
                    appears on screen immediately on the Payment Successful page and is emailed to the
                    address you entered at checkout.
                  </p>
                  <p>
                    Delivery is usually instant. In rare cases of bank or email server delays,
                    delivery may take up to <strong>1 hour</strong>.
                  </p>
                </section>

                <section id="del-3" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">3. Didn&apos;t Receive Your Link?</h2>
                  <p>
                    Please check your Spam or Promotions folder first. You can also visit{' '}
                    <Link to="/my-orders" className="font-semibold text-indigo-600 hover:underline">
                      My Orders
                    </Link>{' '}
                    and verify your checkout email (and optional Order ID) to view your orders and
                    Google Drive links again anytime.
                  </p>
                </section>

                <section id="del-4" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">4. Customer Support Assistance</h2>
                  <p>
                    Still need help? Email{' '}
                    <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">
                      {supportEmail}
                    </a>{' '}
                    or message{' '}
                    <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 hover:underline">
                      {supportPhone}
                    </a>{' '}
                    on WhatsApp with your Order ID during working hours ({workingHours}), and we will
                    resend your access link promptly.
                  </p>
                </section>

                <section id="del-5" className="space-y-2 scroll-mt-24">
                  <h2 className="text-base font-bold text-slate-950">5. Confidentiality of Download Links</h2>
                  <p>
                    Please do not share or publicly upload your Google Drive link. Sharing breaks our{' '}
                    <Link to="/licence" className="font-semibold text-indigo-600 hover:underline">
                      Licence &amp; Usage
                    </Link>{' '}
                    terms and may result in removal of access.
                  </p>
                </section>
              </>
            )}
          </Card>
        </div>
      </div>
    </CompliancePageShell>
  );
}
