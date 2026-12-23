import { Link } from 'react-router-dom';
import { Building2, Clock, CreditCard, Landmark, Mail, MapPin, MessageCircle, ShieldCheck, Smartphone } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

export function Footer() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const ownerName = settings.owner_name?.trim() || 'GURUPRASAD C';
  const supportEmail = getDisplaySupportEmail(settings.contact_email) || 'megasmartbundle@gmail.com';
  const supportPhone = settings.support_phone?.trim() || '+91 97313 59085';
  const waNumber = supportPhone.replace(/[^0-9]/g, '');
  const address =
    settings.business_address?.trim() ||
    'No. 9, 20th J Cross, Vivek Nagar Post, Ejipura, Bengaluru, Karnataka – 560047, India';
  const workingHours = settings.support_hours?.trim() || '9:00 AM – 10:00 PM IST';
  const socialEntries = Object.entries(settings.social_links || {}).filter(([, url]) => Boolean(url));

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="container-page py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Operator Column */}
          <div className="min-w-0 space-y-3.5">
            <div className="flex items-center gap-3">
              <img
                src={settings.logo_url || '/logo-megasmartbundle.jpg'}
                alt={businessName}
                className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-amber-500/40"
              />
              <div className="min-w-0">
                <span className="block break-words font-display text-lg font-bold text-white">
                  {businessName}
                </span>
                <span className="block break-words text-[11px] font-medium text-amber-400">
                  {settings.tagline || 'Smart Digital Resources for Learning & Creating'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-300">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span className="min-w-0 break-words">
                {businessName} is owned and operated by {ownerName}.
              </span>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-400">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span className="min-w-0 whitespace-pre-line break-words">{address}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Mail className="h-4 w-4 shrink-0 text-amber-400" />
              <a href={`mailto:${supportEmail}`} className="min-w-0 break-all hover:text-white">
                {supportEmail}
              </a>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-300">
              <MessageCircle className="h-4 w-4 shrink-0 text-amber-400" />
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                {supportPhone} (WhatsApp)
              </a>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-400">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span className="min-w-0 break-words">Working Hours: {workingHours}</span>
            </div>

            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialEntries.map(([name, url]) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-slate-800 px-2.5 py-1 text-xs capitalize text-slate-300 hover:border-slate-700 hover:text-white"
                  >
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* QUICK LINKS */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/shop" className="transition-colors hover:text-white">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/about-us" className="transition-colors hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact-us" className="transition-colors hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/faq" className="transition-colors hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="transition-colors hover:text-white">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/my-orders" className="transition-colors hover:text-white">
                  My Orders / Order Lookup
                </Link>
              </li>
            </ul>
          </div>

          {/* POLICIES */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              Policies &amp; Legal
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/licence" className="transition-colors hover:text-white">
                  Licence &amp; Usage
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="transition-colors hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="transition-colors hover:text-white">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
              <li>
                <Link to="/delivery-policy" className="transition-colors hover:text-white">
                  Digital Product Delivery Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="transition-colors hover:text-white">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>

          {/* PAYMENTS & SECURITY */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Payments &amp; Delivery
            </h4>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-emerald-400">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>100% Secure Payments</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-1">
                  <Smartphone className="h-3 w-3 text-amber-400" />
                  UPI
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-1">
                  <CreditCard className="h-3 w-3 text-amber-400" />
                  Visa / Mastercard / RuPay
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-1">
                  <Landmark className="h-3 w-3 text-amber-400" />
                  Net Banking
                </span>
              </div>
              <p className="leading-relaxed text-slate-400">
                All products are 100% digital downloads delivered via Google Drive link on screen and email. Nothing is shipped.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-8 text-center text-xs text-slate-400 md:flex-row md:text-left">
          <p>
            © {new Date().getFullYear()} {businessName}. All products are original works created by {businessName}.
          </p>
          <p className="text-slate-500">
            Owned and operated by {ownerName}, Bengaluru, India.
          </p>
        </div>
      </div>
    </footer>
  );
}
