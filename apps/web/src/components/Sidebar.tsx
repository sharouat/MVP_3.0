'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PRODUCT_EDITION, PRODUCT_NAME, PRODUCT_VERSION } from '@/lib/product';

interface NavItem {
  label: string;
  href: string;
  icon: string;
  /** Custom matcher — when absent, defaults to pathname.startsWith(href) */
  isActive?: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Runs',
    href: '/runs',
    icon: 'science',
    isActive: (p) => p === '/runs' || (p.startsWith('/runs/') && !p.startsWith('/runs/create')),
  },
  {
    label: 'Data Factory',
    href: '/datasets',
    icon: 'database',
  },
  {
    label: 'AutoML Wizard',
    href: '/runs/create',
    icon: 'magic_button',
    isActive: (p) => p.startsWith('/runs/create'),
  },
  {
    label: 'Monitoring',
    href: '/monitoring',
    icon: 'monitor_heart',
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: 'settings',
  },
];

const FOOTER_ITEMS: { label: string; icon: string; note: string }[] = [
  { label: 'Support', icon: 'help', note: 'Unavailable in demo' },
  { label: 'Documentation', icon: 'description', note: 'Unavailable in demo' },
];

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.isActive) return item.isActive(pathname);
  return pathname.startsWith(item.href);
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-low shadow-2xl shadow-black/20 flex flex-col py-6 font-headline font-medium z-40 hidden md:flex">
      {/* Logo */}
      <div className="px-6 mb-8 flex items-center gap-3">
        <div className="w-8 h-8 bg-primary-container rounded-lg flex items-center justify-center">
          <span
            className="material-symbols-outlined text-white text-base"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            network_intelligence
          </span>
        </div>
        <div>
          <h1 className="text-lg font-black text-slate-50 tracking-tighter">
            {PRODUCT_NAME}
          </h1>
          <p className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest">
            {PRODUCT_VERSION} - {PRODUCT_EDITION}
          </p>
        </div>
      </div>

      {/* New Experiment CTA */}
      <div className="px-4 mb-6">
        <Link
          href="/runs/create"
          className="w-full py-3 bg-primary-container text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-95"
        >
          <span className="material-symbols-outlined">add</span>
          New Experiment
        </Link>
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item, pathname);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={
                active
                  ? 'flex items-center gap-3 px-4 py-3 bg-surface-container-high text-primary-container rounded-lg mx-2 transition-all'
                  : 'flex items-center gap-3 px-4 py-3 text-on-surface-variant/60 hover:bg-surface-container-high/50 mx-2 rounded-lg hover:translate-x-1 transition-all'
              }
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer links */}
      <div className="mt-auto space-y-1 border-t border-white/5 pt-4">
        {FOOTER_ITEMS.map((item) => (
          <div
            key={item.label}
            aria-disabled="true"
            title={item.note}
            className="flex items-center justify-between gap-3 px-4 py-3 text-on-surface-variant/40 mx-2 rounded-lg cursor-not-allowed"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </div>
            <span className="text-[10px] uppercase tracking-widest">{item.note}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
