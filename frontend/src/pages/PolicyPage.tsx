import React from 'react';
import { Link } from 'react-router-dom';
import { CompliancePageShell } from '@/components/shared/CompliancePageShell';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

type PolicyType = 'privacy' | 'terms' | 'refund' | 'delivery';

interface PolicySection {
  title: string;
  body: React.ReactNode;
}

function SectionList({ sections }: { sections: PolicySection[] }) {
  return (
    <div className="space-y-6">
      {sections.map((section, idx) => (
        <Card key={section.title} className="p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold text-slate-950 sm:text-xl">
            {idx + 1}. {section.title}
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
            {section.body}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function PolicyPage({ type }: { type: PolicyType }) {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const supportEmail = getDisplaySupportEmail(settings.contact_email);
  const expiryMinutes = settings.download_expiry_minutes || 15;
  const defaultDownloadLimit = settings.default_download_limit || 5;

  const contactBlock = (
    <div className="space-y-1.5">
      <p>
        For questions or requests regarding this policy, please contact{' '}
        <strong>{businessName}</strong>:
      </p>
      {supportEmail && (
        <p>
          Support Email:{' '}
          <a href={`mailto:${supportEmail}`} className="font-semibold text-indigo-600 hover:underline">
            {supportEmail}
          </a>
        </p>
      )}
      {settings.support_phone && <p>Phone: {settings.support_phone}</p>}
      {settings.business_address && (
        <p className="whitespace-pre-line">Address: {settings.business_address}</p>
      )}
      <p>
        Enquiry Page:{' '}
        <Link to="/contact-us" className="font-semibold text-indigo-600 hover:underline">
          Contact Us
        </Link>
      </p>
    </div>
  );

  if (type === 'terms') {
    const sections: PolicySection[] = [
      {
        title: 'Acceptance of Terms',
        body: (
          <p>
            By accessing or purchasing digital products from <strong>{businessName}</strong>, you
            agree to be bound by these Terms &amp; Conditions and all referenced policies, including
            our Privacy Policy, Refund &amp; Cancellation Policy, and Digital Product Delivery Policy.
            If you do not agree with any part of these terms, please discontinue use of the website.
          </p>
        ),
      },
      {
        title: 'Website Usage',
        body: (
          <p>
            You agree to use this website solely for lawful personal, family, or authorised
            educational purposes. You must provide accurate contact information during checkout so
            that order confirmations and secure download access links can be delivered properly.
          </p>
        ),
      },
      {
        title: 'Product Descriptions',
        body: (
          <p>
            We make every effort to describe our downloadable digital products—such as the{' '}
            <em>5,00,000+ Kids Educational Mega Bundle</em>, printable worksheets, e-books, digital
            planners, and templates—accurately, including supported file formats and included
            topics. All items are digital files; no physical books, discs, or printed copies are
            shipped unless explicitly stated.
          </p>
        ),
      },
      {
        title: 'Pricing and Payments',
        body: (
          <p>
            All product prices are listed in Indian Rupees (INR) and are validated server-side
            against our product database prior to payment initiation. Payments are processed
            securely via <strong>Razorpay</strong> (supporting UPI, Debit Cards, Credit Cards, Net
            Banking, and eligible wallets). Prices and promotional discounts may be updated by the
            store administrator at any time prior to order placement.
          </p>
        ),
      },
      {
        title: 'Order Confirmation',
        body: (
          <p>
            An order is confirmed and marked as paid only after server-side payment signature and
            status verification through Razorpay. Upon verification, you will receive an Order ID on
            the confirmation page and via your registered email address.
          </p>
        ),
      },
      {
        title: 'Digital Product Delivery',
        body: (
          <p>
            Download access is provided immediately after verified payment through our Order
            Confirmation page and via a secure, single-purpose access link emailed to you. Detailed
            delivery rules are outlined in our{' '}
            <Link to="/delivery-policy" className="font-semibold text-indigo-600 hover:underline">
              Digital Product Delivery Policy
            </Link>
            .
          </p>
        ),
      },
      {
        title: 'Intellectual Property Rights',
        body: (
          <p>
            All digital files, worksheets, illustrations, layouts, guides, and website content
            remain the intellectual property of {businessName} or its respective content licensors.
            Purchasing a digital product grants you a limited, non-exclusive, non-transferable
            license to download and use the files—it does not transfer copyright or ownership.
          </p>
        ),
      },
      {
        title: 'Personal Use and Restrictions on Redistribution',
        body: (
          <p>
            Unless a product explicitly includes a multi-seat or classroom license, purchased
            downloads are licensed for personal, household, or single-educator instructional use.
            You may not resell, redistribute, upload to file-sharing websites, bundle for commercial
            sale, or share private download links publicly.
          </p>
        ),
      },
      {
        title: 'Prohibited Activities',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Attempting to bypass payment verification or manipulate checkout amounts.</li>
            <li>Sharing, scraping, or automating bulk downloads beyond authorised limits.</li>
            <li>Attempting unauthorised access to private storage buckets, order records, or admin endpoints.</li>
            <li>Using our digital content for unlawful, deceptive, or infringing purposes.</li>
          </ul>
        ),
      },
      {
        title: 'Limitation of Liability',
        body: (
          <p>
            To the extent permitted by applicable law, {businessName} shall not be liable for any
            indirect, incidental, or consequential damages arising from your use of, or inability to
            download or open, digital files due to incompatible local software, device limitations,
            or third-party network interruptions. Our maximum liability for any verified order claim
            shall not exceed the amount paid for that specific order.
          </p>
        ),
      },
      {
        title: 'Changes to Terms',
        body: (
          <p>
            We may revise these Terms &amp; Conditions periodically to reflect operational,
            product, or legal updates. Updated terms take effect once published on this page.
          </p>
        ),
      },
      {
        title: 'Contact Information',
        body: contactBlock,
      },
    ];

    return (
      <CompliancePageShell
        title="Terms & Conditions"
        seoTitle="Terms & Conditions"
        badge="Legal Terms"
        subtitle={`Please read these Terms & Conditions carefully before purchasing digital products from ${businessName}.`}
        description={`Terms & Conditions governing website usage, INR pricing, Razorpay payments, digital licenses, and delivery on ${businessName}.`}
        canonicalPath="/terms-and-conditions"
      >
        <div className="space-y-6">
          {settings.terms_and_conditions && (
            <Card className="border-indigo-200 bg-indigo-50/50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Store-Specific Terms Addendum
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {settings.terms_and_conditions}
              </p>
            </Card>
          )}
          <SectionList sections={sections} />
        </div>
      </CompliancePageShell>
    );
  }

  if (type === 'privacy') {
    const sections: PolicySection[] = [
      {
        title: 'Introduction',
        body: (
          <p>
            This Privacy Policy explains how <strong>{businessName}</strong> collects, uses,
            stores, and protects the information you share when browsing our store, submitting an
            enquiry, or purchasing downloadable digital products.
          </p>
        ),
      },
      {
        title: 'Information Collected',
        body: (
          <p>
            Because we sell digital downloads only, we do not ask for physical shipping addresses.
            We collect only the details needed to process orders, verify payments, deliver digital
            files, and provide customer support.
          </p>
        ),
      },
      {
        title: 'Personal Information',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Checkout Details:</strong> Full name, email address, and mobile number.
            </li>
            <li>
              <strong>Order &amp; Download Records:</strong> Order numbers, purchased product IDs,
              payment status, and file download timestamps.
            </li>
            <li>
              <strong>Support Enquiries:</strong> Name, email, optional order number, and message
              content submitted on our Contact Us page.
            </li>
          </ul>
        ),
      },
      {
        title: 'Payment Information Handling',
        body: (
          <p>
            All online payments are processed securely by <strong>Razorpay</strong>. This website
            does <strong>not</strong> collect, process, or store your full debit/credit card
            numbers, CVV, bank login credentials, or UPI PINs. We store only Razorpay order IDs,
            payment reference IDs, payment status, and payment method category for order verification
            and reconciliation.
          </p>
        ),
      },
      {
        title: 'How Customer Information Is Used',
        body: (
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To verify payments and generate secure temporary download links.</li>
            <li>To send transactional order confirmations and OTP recovery codes.</li>
            <li>To respond to customer support requests and resolve billing/download issues.</li>
            <li>To prevent fraudulent access, duplicate deliveries, or abusive requests.</li>
          </ul>
        ),
      },
      {
        title: 'Data Storage and Security',
        body: (
          <p>
            Order data and digital product files are stored in managed cloud infrastructure with
            access controls, Row Level Security policies, encrypted transport (HTTPS), and hashed
            access tokens. While we follow industry-standard safeguards, no internet transmission or
            storage mechanism can be guaranteed 100% immune from risk.
          </p>
        ),
      },
      {
        title: 'Third-Party Services',
        body: (
          <p>
            We rely on trusted infrastructure providers strictly to operate the store: Razorpay
            (payment gateway), Supabase (database and private file storage), and Resend
            (transactional email delivery). We do not sell or rent customer personal data to third
            parties.
          </p>
        ),
      },
      {
        title: 'Cookies and Analytics',
        body: (
          <p>
            We use essential browser storage (such as local cart state and session deduplication) to
            keep your cart working properly. If enabled by the store administrator, analytics tools
            (such as Google Analytics 4, Google Tag Manager, or Meta Pixel) may measure aggregate
            traffic and conversion events without transmitting personal payment credentials.
          </p>
        ),
      },
      {
        title: 'Customer Data Rights',
        body: (
          <p>
            You may contact us to request access to, correction of, or deletion of your personal
            contact information, subject to statutory financial and tax record-keeping obligations.
          </p>
        ),
      },
      {
        title: 'Data Retention',
        body: (
          <p>
            We retain order, payment reference, and download audit records for as long as required to
            provide repeat download access, resolve support requests, and satisfy applicable
            accounting or legal obligations.
          </p>
        ),
      },
      {
        title: 'Policy Updates',
        body: (
          <p>
            We may update this Privacy Policy periodically as our services or legal obligations
            evolve. Any changes take effect immediately when posted on this page.
          </p>
        ),
      },
      {
        title: 'Contact Details',
        body: contactBlock,
      },
    ];

    return (
      <CompliancePageShell
        title="Privacy Policy"
        seoTitle="Privacy Policy"
        badge="Data & Privacy"
        subtitle={`How ${businessName} collects, uses, and protects your personal details during digital checkout and delivery.`}
        description={`Privacy Policy for ${businessName} explaining customer data collection, Razorpay payment handling, storage, and customer rights.`}
        canonicalPath="/privacy-policy"
      >
        <div className="space-y-6">
          {settings.privacy_policy && (
            <Card className="border-indigo-200 bg-indigo-50/50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Store Privacy Statement
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {settings.privacy_policy}
              </p>
            </Card>
          )}
          <SectionList sections={sections} />
        </div>
      </CompliancePageShell>
    );
  }

  if (type === 'refund') {
    const sections: PolicySection[] = [
      {
        title: 'Refund Eligibility',
        body: (
          <p>
            Because digital products provide immediate electronic access upon payment verification,
            refund eligibility is evaluated fairly on a case-by-case basis. You may be eligible for a
            refund or replacement if: (a) a downloaded file is corrupted, incomplete, or technically
            unusable and our support team cannot provide a working replacement within a reasonable
            time; (b) you were charged more than once for the same order; (c) the product materially
            differs from its published description; or (d) a refund is required under applicable
            consumer protection laws.
          </p>
        ),
      },
      {
        title: 'Cancellation Conditions',
        body: (
          <p>
            You may cancel a checkout at any time prior to completing payment in Razorpay without
            charge. Once payment is verified and digital download access has been generated,
            automated self-service cancellation is not available, though eligible refund requests
            will be reviewed promptly by our support team.
          </p>
        ),
      },
      {
        title: 'Duplicate Payment Handling',
        body: (
          <p>
            If an accidental duplicate payment occurs for the same product or order, please notify
            us with both Razorpay payment reference IDs or your registered email address. Once
            verified in our payment logs, the duplicate charge will be refunded in full to the
            original payment method.
          </p>
        ),
      },
      {
        title: 'Failed Payment Handling',
        body: (
          <p>
            If your payment fails or is interrupted before confirmation, no digital files are
            unlocked. If funds were debited from your bank account, card, or UPI app during a failed
            transaction, Razorpay automatically reconciles and reverses the debited amount back to
            your source account within standard banking settlement timelines.
          </p>
        ),
      },
      {
        title: 'Incorrect Transaction Handling',
        body: (
          <p>
            If a transaction shows as debited on your bank statement while your order status remains
            pending on our site, contact us with your Order ID and payment reference. Our team can
            reconcile your transaction directly against Razorpay records and either activate your
            digital downloads or initiate a refund where applicable.
          </p>
        ),
      },
      {
        title: 'Technical Download Issues',
        body: (
          <p>
            If you face difficulty extracting a ZIP archive, opening a PDF, or accessing an expired
            temporary link, please reach out before assuming a file is defective. In most cases we
            can issue a fresh download link, provide alternative extraction guidance, or re-verify the
            file immediately.
          </p>
        ),
      },
      {
        title: 'Refund Request Procedure',
        body: (
          <p>
            To submit a refund or billing review request, please contact us via our{' '}
            <Link to="/contact-us" className="font-semibold text-indigo-600 hover:underline">
              Contact Us
            </Link>{' '}
            page or support email within 7 days of purchase, including your{' '}
            <strong>Order ID</strong>, registered email address, Razorpay payment reference (if
            available), and a brief explanation of the issue.
          </p>
        ),
      },
      {
        title: 'Refund Processing Timelines',
        body: (
          <p>
            Support requests are reviewed promptly during business hours. Once a refund is approved
            and initiated through Razorpay, funds are typically credited back to your original UPI,
            card, or bank account within <strong>5–7 business days</strong>, depending on your bank
            or payment issuer’s processing schedule.
          </p>
        ),
      },
      {
        title: 'Customer Support Details',
        body: contactBlock,
      },
    ];

    return (
      <CompliancePageShell
        title="Refund & Cancellation Policy"
        seoTitle="Refund & Cancellation Policy"
        badge="Fair Billing & Refunds"
        subtitle={`Transparent refund, cancellation, duplicate charge, and failed payment resolution terms for digital purchases on ${businessName}.`}
        description={`Refund & Cancellation Policy for ${businessName} covering digital product eligibility, duplicate/failed payments, timelines, and support.`}
        canonicalPath="/refund-policy"
      >
        <div className="space-y-6">
          {settings.refund_policy && (
            <Card className="border-indigo-200 bg-indigo-50/50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Store Refund Terms Summary
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {settings.refund_policy}
              </p>
            </Card>
          )}
          <SectionList sections={sections} />
        </div>
      </CompliancePageShell>
    );
  }

  // Delivery Policy
  const deliverySections: PolicySection[] = [
    {
      title: 'All Products Are Digital',
      body: (
        <p>
          Every product offered on <strong>{businessName}</strong>—including educational bundles,
          printable worksheets, e-books, digital planners, and learning templates—is an electronic,
          downloadable digital product.
        </p>
      ),
    },
    {
      title: 'No Physical Shipping Is Involved',
      body: (
        <p>
          No physical books, printed sheets, USB drives, CDs, or courier parcels are shipped. For
          this reason, we do not collect a shipping address at checkout and zero shipping or
          courier fees are charged.
        </p>
      ),
    },
    {
      title: 'Delivery Starts After Successful Payment Verification',
      body: (
        <p>
          Digital delivery is triggered automatically only after your payment is verified
          server-side through Razorpay. Pending, cancelled, or failed transactions do not unlock
          downloadable files.
        </p>
      ),
    },
    {
      title: 'Access Through Website and Registered Email',
      body: (
        <p>
          Immediately upon payment verification, you are redirected to our Order Confirmation page
          with direct download buttons. Simultaneously, an order confirmation email containing your
          Order ID and a private access link is sent to the email address you entered at checkout.
        </p>
      ),
    },
    {
      title: 'Secure Download Links',
      body: (
        <p>
          All downloadable files are stored in private storage and are never exposed via public
          unauthenticated URLs. Each time you click <strong>Download</strong>, our server verifies
          your order token and generates a dedicated temporary signed URL for safe transfer.
        </p>
      ),
    },
    {
      title: 'Temporary Download Link Expiry',
      body: (
        <p>
          For security, each generated file download link expires automatically after{' '}
          <strong>{expiryMinutes} minutes</strong>. If a link expires before you finish downloading,
          simply revisit your order access page and click <strong>Download</strong> again to
          generate a fresh temporary link (subject to the configured download limit of{' '}
          {defaultDownloadLimit} downloads per file unless specified otherwise on the product page).
        </p>
      ),
    },
    {
      title: 'Multiple Downloadable Files',
      body: (
        <p>
          Large educational collections—such as multi-topic bundles—may be organised into multiple
          downloadable PDF or ZIP parts. Every file belonging to your purchased product is listed
          individually on your download page, along with its format and file size, and you can
          download files one by one or use <strong>Download All Files</strong> where available.
        </p>
      ),
    },
    {
      title: 'Instructions for Downloading ZIP and PDF Files',
      body: (
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>PDF Files:</strong> Open directly in any modern browser, Adobe Acrobat Reader,
            or mobile PDF viewer, and print at home or view on tablets.
          </li>
          <li>
            <strong>ZIP Archives (Windows / macOS):</strong> Save the `.zip` file, then right-click
            and choose <em>Extract All</em> (Windows) or double-click (macOS) to access the folders
            inside.
          </li>
          <li>
            <strong>ZIP Archives (Android / iOS):</strong> Open the downloaded `.zip` using the
            built-in <em>Files</em> app to extract worksheets and resources.
          </li>
        </ul>
      ),
    },
    {
      title: 'What to Do If a Download Fails',
      body: (
        <p>
          If a large download is interrupted due to weak connectivity or browser timeout, verify
          your internet connection and free device storage, then click <strong>Download</strong>{' '}
          again to obtain a fresh temporary signed URL. If a file still fails to complete, note your
          Order ID and contact our support team.
        </p>
      ),
    },
    {
      title: 'How to Request a Fresh Download Link',
      body: (
        <p>
          Lost your confirmation tab or email? Visit our{' '}
          <Link to="/order-lookup" className="font-semibold text-indigo-600 hover:underline">
            Order Lookup / My Downloads
          </Link>{' '}
          page, enter the email address used at checkout, verify the 6-digit one-time code sent to
          your inbox, and regain immediate access to your purchased orders and fresh download links.
        </p>
      ),
    },
    {
      title: 'Customer Support Contact Details',
      body: contactBlock,
    },
  ];

  return (
    <CompliancePageShell
      title="Digital Product Delivery Policy"
      seoTitle="Digital Product Delivery Policy"
      badge="Instant Digital Delivery"
      subtitle={`Complete details on how ${businessName} delivers downloadable files instantly after Razorpay payment verification.`}
      description={`Digital Product Delivery Policy for ${businessName}: instant downloads, no physical shipping, ZIP/PDF instructions, link expiry, and order recovery.`}
      canonicalPath="/delivery-policy"
    >
      <div className="space-y-6">
        {settings.delivery_policy && (
          <Card className="border-indigo-200 bg-indigo-50/50 p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Store Delivery Summary
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {settings.delivery_policy}
            </p>
          </Card>
        )}
        <SectionList sections={deliverySections} />
      </div>
    </CompliancePageShell>
  );
}
