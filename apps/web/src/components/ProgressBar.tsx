/**
 * Progress Bar
 * Displays global run progress with ETA and confidence.
 * ETA countdown is driven by the parent (useRunMonitoring) — no local timer (spec §7.3).
 */

import { getPhaseLabel } from '@/lib/phaseLabels';

interface ProgressBarProps {
  progress_percent?: number;
  current_phase?: string;
  status: string;
  eta_remaining_seconds?: number | null;
  eta_total_seconds?: number | null;
  eta_confidence?: 'high' | 'medium' | 'low' | 'none' | null;
}

function formatSeconds(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || isNaN(sec) || sec < 0) return '—';
  if (sec < 60) return `${Math.round(sec)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m < 60) return `${m}m ${s}s`;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h}h ${mm}m`;
}

function confidenceLabel(conf: string | null | undefined): { text: string; cls: string; badgeCls: string } {
  switch (conf) {
    case 'high':
      return { text: 'High', cls: 'text-tertiary', badgeCls: 'bg-tertiary/10 text-tertiary' };
    case 'medium':
      return { text: 'Medium', cls: 'text-secondary', badgeCls: 'bg-secondary/10 text-secondary' };
    case 'low':
      return { text: 'Low', cls: 'text-error', badgeCls: 'bg-error/10 text-error' };
    default:
      return { text: 'No estimate', cls: 'text-on-surface-variant/60', badgeCls: 'bg-surface-container-high text-on-surface-variant/60' };
  }
}

export function ProgressBar({
  progress_percent = 0,
  current_phase,
  status,
  eta_remaining_seconds,
  eta_total_seconds,
  eta_confidence,
}: ProgressBarProps) {
  if (status !== 'RUNNING') return null;

  const displayPhase = current_phase ? getPhaseLabel(current_phase) : 'Processing…';

  const conf = confidenceLabel(eta_confidence);

  return (
    <div className="bg-surface-container-low p-6 rounded-xl">
      <div className="mb-3">
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-sm font-semibold text-on-surface-variant">Overall Progress</span>
          <span className="text-2xl font-bold text-primary">{progress_percent || 0}%</span>
        </div>

        <div className="w-full bg-surface-container-high rounded-full h-3 overflow-hidden">
          <div
            role="progressbar"
            aria-valuenow={progress_percent || 0}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall run progress"
            className="bg-primary-container h-full transition-all duration-500"
            style={{ width: `${progress_percent || 0}%` }}
          />
        </div>
      </div>

      {/* Phase label + ETA + confidence badge — all inline (spec §3.5) */}
      <div className="flex items-center justify-between mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="font-semibold capitalize text-on-surface-variant">{displayPhase}</span>
        </div>

        {eta_remaining_seconds !== null && eta_remaining_seconds !== undefined && (
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-primary">
              ETA {formatSeconds(eta_remaining_seconds)}
            </span>
            {eta_confidence && eta_confidence !== 'none' && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${conf.badgeCls}`}>
                {conf.text}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
