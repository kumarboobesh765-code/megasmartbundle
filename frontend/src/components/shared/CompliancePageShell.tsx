import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Badge } from '@/components/ui/Badge';

interface CompliancePageShellProps {
  title: string;
  seoTitle?: string;
  description: string;
  canonicalPath: string;
  badge?: string;
  subtitle?: string;
  maxWidth?: 'narrow' | 'wide';
  children: React.ReactNode;
}

export function CompliancePageShell({
  title,
  seoTitle,
  description,
  canonicalPath,
  badge,
  subtitle,
  maxWidth = 'narrow',
  children,
}: CompliancePageShellProps) {
  const containerWidth = maxWidth === 'wide' ? 'max-w-6xl' : 'max-w-4xl';

  return (
    <>
      <SeoHead title={seoTitle || title} description={description} canonicalPath={canonicalPath} />

      <section className="border-b border-slate-200/80 bg-white py-10 sm:py-14">
        <div className={`container-page ${containerWidth}`}>
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
            <Link to="/" className="hover:text-slate-900">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="min-w-0 break-words text-slate-900">{title}</span>
          </nav>

          {badge && <Badge className="mb-3">{badge}</Badge>}

          <h1 className="break-words font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            {title}
          </h1>

          {subtitle && (
            <p className="mt-3 max-w-3xl break-words text-base leading-relaxed text-slate-600 sm:text-lg">
              {subtitle}
            </p>
          )}
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className={`container-page ${containerWidth}`}>{children}</div>
      </section>
    </>
  );
}
