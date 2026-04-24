// SURFACE [global] — ConfirmDialog | Criterion addressed: 1, 2
// M-05: entry/exit animation (scale-95↔scale-100, opacity-0↔opacity-100, 150ms)
// M-04: focus trap — Tab/Shift+Tab cycle is confined within the dialog (WCAG 2.1 §2.4.3)
'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';

const FOCUSABLE_SELECTORS =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';


interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string | ReactNode;
  confirmText?: string;
  cancelText?: string;
  isDangerous?: boolean;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDangerous = false,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Animation state: mounted keeps the DOM alive during exit animation
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      // Trigger enter animation on next frame
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setVisible(false);
      // Unmount after exit animation completes (75ms — matches close duration)
      const t = setTimeout(() => setMounted(false), 75);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // Focus the Cancel button on open (spec 6.2)
  useEffect(() => {
    if (visible) {
      cancelRef.current?.focus();
    }
  }, [visible]);

  // Close on Escape + focus trap on Tab/Shift+Tab (spec 6.2, WCAG 2.1 §2.4.3)
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS)
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!mounted) return null;

  const confirmButtonClass = isDangerous
    ? 'bg-error-container text-on-error-container hover:opacity-90 active:scale-95'
    : 'bg-primary-container text-white hover:opacity-90 active:scale-95';

  const dialogId = 'confirm-dialog-title';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={dialogId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Overlay — fades with the dialog */}
      <div
        className={`absolute inset-0 bg-black transition-opacity ${visible ? 'duration-100' : 'duration-75'} ${
          visible ? 'bg-opacity-50' : 'bg-opacity-0'
        }`}
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Content — scales and fades */}
      <div
        ref={dialogRef}
        className={`relative bg-surface-container-high rounded-xl max-w-md w-full p-6 transition-all ${visible ? 'duration-100' : 'duration-75'} ${
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        style={{ boxShadow: '0 10px 40px -5px rgba(0,0,0,0.4)' }}
      >
        <h2 id={dialogId} className="text-xl font-bold text-on-surface mb-4">
          {title}
        </h2>

        <div className="text-on-surface-variant mb-6">
          {typeof message === 'string' ? <p>{message}</p> : message}
        </div>

        <div className="flex gap-3 justify-end">
          <button
            ref={cancelRef}
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 text-on-surface-variant bg-surface-container-highest rounded-xl hover:bg-surface-bright transition disabled:opacity-50 active:scale-95"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 rounded-xl transition disabled:opacity-50 ${confirmButtonClass}`}
          >
            {isLoading ? 'Processing…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
