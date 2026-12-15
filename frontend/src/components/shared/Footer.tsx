import { Link } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function Footer() {
  const { settings, categories } = useStore();
  const socialEntries = Object.entries(settings.social_links || {}).filter(([, url]) => Boolean(url));

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.business_name}
                  className="h-8 w-auto object-contain"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                  {settings.business_name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'DS'}
                </div>
              )}
              <span className="font-display text-lg font-bold text-white">
                {settings.business_name}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">{settings.tagline}</p>
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Mail className="h-4 w-4 text-indigo-400" />
              <a href={`mailto:${settings.contact_email}`} className="hover:text-white">
                {settings.contact_email}
              </a>
            </div>
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1">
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

          <div>
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Explore</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/shop" className="hover:text-white">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/order-lookup" className="hover:text-white">
                  My Downloads / Order Lookup
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="hover:text-white">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Categories</h4>
            <ul className="space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    className="hover:text-white"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Policies</h4>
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
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/delivery-policy" className="hover:text-white">
                  Digital Product Delivery Policy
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
            © {new Date().getFullYear()} {settings.business_name}. All rights reserved.
          </p>
          <p>Digital Downloads Only — No physical items are shipped.</p>
        </div>
      </div>
    </footer>
  );
}
