// SURFACE [S13] - RunSummaryPanel | Criterion addressed: 1, 3
'use client';

import { useState } from 'react';
import { RUN_PROFILE_OPTIONS } from './wizard/run-form-contract';

interface RunSummaryPanelProps {
  datasetName?: string;
  rowCount?: number;
  columnCount?: number;
  targetColumn?: string;
  taskType?: string;
  metric?: string;
  modelFamilies?: string[];
  estimatedDurationMinutes?: number | null;
  onBack?: () => void;
  onLaunch?: () => void;
  isLaunching?: boolean;
  canLaunch?: boolean;
}

const PROFILE_DISPLAY = Object.fromEntries(
  RUN_PROFILE_OPTIONS.map((option) => [option.value, option.label])
);

export function RunSummaryPanel({
  datasetName,
  rowCount,
  columnCount,
  targetColumn,
  taskType,
  metric,
  modelFamilies = [],
  estimatedDurationMinutes,
  onBack,
  onLaunch,
  isLaunching = false,
  canLaunch = false,
}: RunSummaryPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const modelLabels = modelFamilies.map((family) => PROFILE_DISPLAY[family] ?? family).join(', ');

  return (
    <div className="sticky top-6 rounded-xl bg-surface-container-low">
      <button
        type="button"
        className="flex w-full items-center justify-between px-5 py-4 lg:hidden"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="run-summary-content"
      >
        <span className="text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
          Run Summary
        </span>
        <svg
          className={`h-4 w-4 text-on-surface-variant/60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div className="hidden px-5 pb-0 pt-5 lg:block">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
          Run Summary
        </h3>
      </div>

      <div id="run-summary-content" className={`${isOpen ? 'block' : 'hidden'} px-5 pb-5 lg:block`}>
        <div className="space-y-2 text-sm">
          <SummaryRow label="Dataset" value={datasetName} />
          {(rowCount || columnCount) && (
            <SummaryRow
              label=""
              value={[rowCount && `${rowCount.toLocaleString()} rows`, columnCount && `${columnCount} cols`]
                .filter(Boolean)
                .join(' · ')}
            />
          )}

          <div className="my-2 border-t border-white/5" />

          <SummaryRow label="Target" value={targetColumn} />
          <SummaryRow
            label="Task"
            value={taskType ? taskType.charAt(0).toUpperCase() + taskType.slice(1) : undefined}
          />
          <SummaryRow label="Metric" value={metric ? metric.toUpperCase() : undefined} />
          <SummaryRow label="Profile" value={modelLabels || undefined} />

          <div className="my-2 border-t border-white/5" />

          <SummaryRow
            label="Est. duration"
            value={
              estimatedDurationMinutes != null
                ? `~${estimatedDurationMinutes} min (estimate)`
                : undefined
            }
          />
        </div>

        {(onBack || onLaunch) && (
          <div className="mt-4 space-y-2">
            {onLaunch && (
              <button
                type="button"
                onClick={onLaunch}
                disabled={!canLaunch || isLaunching}
                aria-busy={isLaunching}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-container px-4 py-2.5 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
              >
                {isLaunching ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Launching...
                  </>
                ) : (
                  'Launch'
                )}
              </button>
            )}
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                disabled={isLaunching}
                aria-busy={isLaunching}
                className="w-full rounded-xl bg-surface-container-high px-4 py-2 text-sm text-on-surface-variant transition hover:bg-surface-container-highest disabled:opacity-40 active:scale-95"
              >
                Modify
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-2">
      {label && <span className="shrink-0 text-on-surface-variant/60">{label}</span>}
      <span
        className={`truncate text-right font-medium text-on-surface ${!label ? 'text-xs text-on-surface-variant/60' : ''}`}
      >
        {value ?? '—'}
      </span>
    </div>
  );
}
