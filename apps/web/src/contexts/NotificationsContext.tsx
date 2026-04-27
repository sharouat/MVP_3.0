'use client';

import { createContext, useCallback, useContext, useState } from 'react';

export interface Notification {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  createdAt: string;
}

interface NotificationsContextValue {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (message: string, type?: Notification['type']) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [readCount, setReadCount] = useState(0);

  const addNotification = useCallback((message: string, type: Notification['type'] = 'info') => {
    const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotifications((prev) => [
      { id, message, type, createdAt: new Date().toISOString() },
      ...prev,
    ].slice(0, 50));
  }, []);

  const markAllRead = useCallback(() => {
    setReadCount((prev) => prev + notifications.length - readCount);
  }, [notifications.length, readCount]);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const unreadCount = Math.max(0, notifications.length - readCount);

  return (
    <NotificationsContext.Provider value={{ notifications, unreadCount, addNotification, markAllRead, dismiss }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationsProvider');
  return ctx;
}
