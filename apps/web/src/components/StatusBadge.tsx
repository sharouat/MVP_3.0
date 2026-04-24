// SURFACE [global] — StatusBadge | Criterion addressed: 2
// Unified badge — replaces all inline STATUS_COLORS maps in pages.
'use client';

export type RunStatusValue =
  | 'CREATED'
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

const STATUS_CONFIG: Record<RunStatusValue, { bg: string; text: string; label: string }> = {
  CREATED:   { bg: 'bg-on-surface-variant/10', text: 'text-on-surface-variant',   label: 'Created' },
  QUEUED:    { bg: 'bg-secondary/10',          text: 'text-secondary',            label: 'Queued' },
  RUNNING:   { bg: 'bg-primary/10',            text: 'text-primary',              label: 'Running' },
  COMPLETED: { bg: 'bg-tertiary/10',           text: 'text-tertiary',             label: 'Completed' },
  FAILED:    { bg: 'bg-error/10',              text: 'text-error',                label: 'Failed' },
  CANCELLED: { bg: 'bg-on-surface-variant/10', text: 'text-on-surface-variant/60', label: 'Cancelled' },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status as RunStatusValue] ?? {
    bg: 'bg-on-surface-variant/10',
    text: 'text-on-surface-variant',
    label: status,
  };

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${cfg.bg} ${cfg.text} ${className}`}
    >
      {cfg.label}
    </span>
  );
}
