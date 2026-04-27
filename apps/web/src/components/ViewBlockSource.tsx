'use client';

import { useState } from 'react';

interface ViewBlockSourceProps {
  label?: string;
  data: unknown;
}

export function ViewBlockSource({ label = 'View source', data }: ViewBlockSourceProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-[11px] font-mono text-on-surface-variant/50 hover:text-on-surface-variant transition-colors"
        aria-expanded={open}
      >
        <span className="material-symbols-outlined text-sm" aria-hidden="true">
          {open ? 'code_off' : 'data_object'}
        </span>
        {open ? 'hide' : label}
      </button>

      {open && (
        <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-surface-container-high p-4 text-[11px] text-on-surface-variant/80 font-mono leading-relaxed">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
