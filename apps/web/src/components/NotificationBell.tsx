'use client';

import { useState } from 'react';
import { useNotifications } from '@/contexts/NotificationsContext';

const TYPE_COLORS = {
  info: 'text-primary',
  success: 'text-tertiary',
  warning: 'text-warning',
  error: 'text-error',
};

export function NotificationBell() {
  const { notifications, unreadCount, markAllRead, dismiss } = useNotifications();
  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    setOpen((v) => !v);
    if (!open) markAllRead();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant/60 hover:bg-surface-container hover:text-on-surface transition-all"
      >
        <span className="material-symbols-outlined text-xl" aria-hidden="true">notifications</span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[9px] font-bold text-on-error">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-xl border border-outline-variant/10 bg-surface-container-low shadow-xl">
          <div className="flex items-center justify-between border-b border-outline-variant/10 px-4 py-3">
            <span className="text-sm font-semibold text-on-surface">Notifications</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-on-surface-variant/60 hover:text-on-surface"
              aria-label="Close"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">close</span>
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-on-surface-variant">No notifications</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="flex items-start gap-3 border-b border-outline-variant/5 px-4 py-3 last:border-0">
                  <span className={`material-symbols-outlined mt-0.5 text-base ${TYPE_COLORS[n.type]}`} aria-hidden="true">
                    {n.type === 'success' ? 'check_circle' : n.type === 'error' ? 'error' : n.type === 'warning' ? 'warning' : 'info'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-on-surface">{n.message}</p>
                    <p className="mt-0.5 text-[10px] text-on-surface-variant/50">
                      {new Date(n.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(n.id)}
                    className="shrink-0 text-on-surface-variant/40 hover:text-on-surface"
                    aria-label="Dismiss"
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">close</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
