'use client';

import { ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Show the back/forward/home navigation row. Defaults to true. */
  showNav?: boolean;
  /** Override the default "back" target. Otherwise uses router.back(). */
  backHref?: string;
  /** When provided, replaces the default back navigation with a custom handler. */
  onBack?: () => void;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  showNav = true,
  backHref,
  onBack,
}: PageHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === '/' || pathname === '/runs';

  const handleBack = () => {
    if (onBack) { onBack(); return; }
    if (backHref) { router.push(backHref); return; }
    router.back();
  };

  return (
    <div className="mb-8">
      {showNav && (
        <div className="mb-4 flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest transition"
            title="Back"
          >
            <span aria-hidden>←</span> Back
          </button>
          <button
            type="button"
            onClick={() => router.forward()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest transition"
            title="Forward"
          >
            <span aria-hidden>→</span> Forward
          </button>
          {!isHome && (
            <button
              type="button"
              onClick={() => router.push('/runs')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest transition"
              title="All runs"
            >
              <span aria-hidden>⌂</span> Runs
            </button>
          )}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-on-surface">{title}</h1>
          {subtitle && <p className="mt-2 text-on-surface-variant/60">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-4">{actions}</div>}
      </div>
    </div>
  );
}
