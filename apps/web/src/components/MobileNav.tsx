'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PRODUCT_EDITION, PRODUCT_NAME } from '@/lib/product';

const NAV_ITEMS = [
  { label: 'Runs', href: '/runs', icon: 'science', isActive: (p: string) => p === '/runs' || (p.startsWith('/runs/') && !p.startsWith('/runs/create')) },
  { label: 'Data Factory', href: '/datasets', icon: 'database' },
  { label: 'Monitoring', href: '/monitoring', icon: 'monitor_heart' },
  { label: 'Settings', href: '/settings', icon: 'settings' },
] as const;

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="md:hidden fixed top-4 left-4 z-40 w-10 h-10 flex items-center justify-center rounded-xl bg-surface-container-low text-on-surface-variant shadow-lg"
        aria-label="Open navigation"
      >
        <span className="material-symbols-outlined" aria-hidden="true">menu</span>
      </button>

      <dialog
        ref={dialogRef}
        className="m-0 h-full w-72 max-h-full bg-surface-container-lowest p-0 border-r border-outline-variant/10 backdrop:bg-black/50"
        onClose={() => setOpen(false)}
        aria-label="Navigation drawer"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-5 py-5 border-b border-outline-variant/10">
            <span className="font-headline font-extrabold text-on-surface tracking-tighter">{PRODUCT_NAME}</span>
            <span className="text-[9px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-2 py-0.5 rounded-full">{PRODUCT_EDITION}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="ml-2 w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant/60 hover:text-on-surface hover:bg-surface-container transition-all"
              aria-label="Close navigation"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">close</span>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = 'isActive' in item ? item.isActive(pathname) : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-primary-container/15 text-primary font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-xl" aria-hidden="true">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </dialog>
    </>
  );
}
