'use client';

type DemoNoticeTone = 'demo' | 'decorative' | 'proxy' | 'estimated';

interface DemoNoticeProps {
  title: string;
  message: string;
  tone?: DemoNoticeTone;
  className?: string;
}

const TONE_STYLES: Record<DemoNoticeTone, { border: string; bg: string; text: string; icon: string }> = {
  demo: {
    border: 'border-yellow-400/20',
    bg: 'bg-yellow-400/5',
    text: 'text-yellow-400',
    icon: 'science',
  },
  decorative: {
    border: 'border-primary/20',
    bg: 'bg-primary/5',
    text: 'text-primary',
    icon: 'palette',
  },
  proxy: {
    border: 'border-tertiary/20',
    bg: 'bg-tertiary/5',
    text: 'text-tertiary',
    icon: 'conversion_path',
  },
  estimated: {
    border: 'border-secondary/20',
    bg: 'bg-secondary/5',
    text: 'text-secondary',
    icon: 'calculate',
  },
};

export function DemoNotice({
  title,
  message,
  tone = 'demo',
  className = '',
}: DemoNoticeProps) {
  const style = TONE_STYLES[tone];

  return (
    <div
      role="note"
      className={`rounded-xl border px-4 py-3 ${style.border} ${style.bg} ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className={`material-symbols-outlined text-lg ${style.text}`} aria-hidden="true">
          {style.icon}
        </span>
        <div>
          <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${style.text}`}>
            {title}
          </p>
          <p className="mt-1 text-sm text-on-surface-variant/80">{message}</p>
        </div>
      </div>
    </div>
  );
}
