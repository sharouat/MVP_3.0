// SURFACE [global] — ConnectionStatus | Criterion addressed: 1
'use client';

import { useEffect, useState } from 'react';

interface ConnectionStatusProps {
  isConnected: boolean;
  isReconnecting?: boolean;
  lastUpdateAt?: Date | null;
  label?: string;
}

function formatAgo(d: Date): string {
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 5) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const m = Math.floor(sec / 60);
  return `${m}m ago`;
}

export function ConnectionStatus({
  isConnected,
  isReconnecting = false,
  lastUpdateAt = null,
  label = 'Real-time',
}: ConnectionStatusProps) {
  // Tick every second so the "X ago" label stays current
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!lastUpdateAt) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [lastUpdateAt]);

  const agoLabel = lastUpdateAt ? ` · ${formatAgo(lastUpdateAt)}` : '';

  // Keep a single aria-live container always mounted so state transitions are
  // announced correctly — a region that unmounts before its content changes
  // will not trigger screen-reader announcements.
  return (
    <div className="flex items-center gap-2" aria-live="polite" aria-atomic="true">
      {isConnected ? (
        <>
          <div className="w-2 h-2 rounded-full bg-tertiary animate-pulse" aria-hidden="true" />
          <span className="text-xs font-medium text-tertiary">
            {label} connected{agoLabel}
          </span>
        </>
      ) : isReconnecting ? (
        <>
          <div className="w-2 h-2 rounded-full bg-secondary animate-pulse" aria-hidden="true" />
          <span className="text-xs font-medium text-secondary">Reconnecting…</span>
        </>
      ) : (
        <>
          <div className="w-2 h-2 rounded-full bg-on-surface-variant/40" aria-hidden="true" />
          <span className="text-xs font-medium text-on-surface-variant/60">
            Snapshot only{lastUpdateAt ? ` · ${formatAgo(lastUpdateAt)}` : ''}
          </span>
        </>
      )}
    </div>
  );
}
