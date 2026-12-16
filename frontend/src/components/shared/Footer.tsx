import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { getDisplayBusinessName, getDisplaySupportEmail } from '@/lib/utils';

export function Footer() {
  const { settings } = useStore();
  const businessName = getDisplayBusinessName(settings.business_name);
  const supportEmail = getDisplaySupportEmail(settings.contact_email);
  const socialEntries = Object.entries(settings.social_links || {}).filter(([, url]) => Boolean(url));

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="container-page py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="min-w-0 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logo_url || '/logo-megasmartbundle.jpg'}
                alt={businessName}
                className="h-11 w-11 rounded-full object-cover ring-1 ring-amber-500/40 shrink-0"
              />
              <div className="min-w-0">
                <span className="block break-words font-display text-lg font-bold text-white">
                  {businessName}
                </span>
                <span className="block break-words text-[11px] font-medium text-amber-400">
                  {settings.tagline}
                </span>
              </div>
            </div>

            {supportEmail && (
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Mail className="h-4 w-4 shrink-0 text-amber-400" />
                <a href={`mailto:${supportEmail}`} className="min-w-0 break-all hover:text-white">
                  {supportEmail}
                </a>
              </div>
            )}

            {settings.support_phone && (
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Phone className="h-4 w-4 shrink-0 text-amber-400" />
                <a
                  href={`tel:${settings.support_phone.replace(/\s+/g, '')}`}
                  className="hover:text-white"
                >
                  {settings.support_phone}
                </a>
              </div>
            )}

            {settings.business_address && (
              <div className="flex items-start gap-2 text-xs text-slate-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span className="min-w-0 whitespace-pre-line break-words">{settings.business_address}</span>
              </div>
            )}

            {settings.support_hours && (
              <div className="flex items-start gap-2 text-xs text-slate-400">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span className="min-w-0 break-words">Working Hours: {settings.support_hours}</span>
              </div>
            )}

            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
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
                <Link to="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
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
            </ul>
          </div>

          {/* POLICIES */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              Policies
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/privacy-policy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="transition-colors hover:text-white">
                  Terms &amp; Conditions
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
            </ul>
          </div>

          {/* OTHER */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-white">
              Other
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/pricing" className="transition-colors hover:text-white">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/contact-us" className="transition-colors hover:text-white">
                  Customer Support
                </Link>
              </li>
              <li>
                <Link to="/order-lookup" className="transition-colors hover:text-white">
                  My Downloads / Order Lookup
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="transition-colors hover:text-white">
                  FAQ
                </Link>
              </li>
            </ul>
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2.5 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Secured by Razorpay Checkout. 100% digital delivery.</span>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-8 text-center text-xs text-slate-500 md:flex-row md:text-left">
          <p>
            © {new Date().getFullYear()} {businessName}. All rights reserved.
          </p>
          <p>
            Website crafted by{' '}
            <a
              href="https://www.clixhora.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-400 transition-colors hover:text-amber-300 hover:underline"
            >
              Clixhora Digital Marketing Agency
            </a>
          </p>
          <p>Digital Downloads Only — No physical items are shipped.</p>
        </div>
      </div>
    </footer>
  );
}
