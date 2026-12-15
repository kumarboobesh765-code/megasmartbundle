import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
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
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={businessName}
                  className="h-8 w-auto object-contain"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                  {businessName.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'DS'}
                </div>
              )}
              <span className="font-display text-lg font-bold text-white">{businessName}</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">{settings.tagline}</p>

            {supportEmail && (
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Mail className="h-4 w-4 shrink-0 text-indigo-400" />
                <a href={`mailto:${supportEmail}`} className="hover:text-white break-all">
                  {supportEmail}
                </a>
              </div>
            )}

            {settings.support_phone && (
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Phone className="h-4 w-4 shrink-0 text-indigo-400" />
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
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <span className="whitespace-pre-line">{settings.business_address}</span>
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
                <Link to="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-white">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/about-us" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact-us" className="hover:text-white">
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
                <Link to="/privacy-policy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-white">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
              <li>
                <Link to="/delivery-policy" className="hover:text-white">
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
                <Link to="/pricing" className="hover:text-white">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/contact-us" className="hover:text-white">
                  Customer Support
                </Link>
              </li>
              <li>
                <Link to="/order-lookup" className="hover:text-white">
                  My Downloads / Order Lookup
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-white">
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

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {businessName}. All rights reserved.
          </p>
          <p>Digital Downloads Only — No physical items are shipped.</p>
        </div>
      </div>
    </footer>
  );
}
