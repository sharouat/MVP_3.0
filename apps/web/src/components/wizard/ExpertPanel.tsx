'use client';

import { useState } from 'react';
import type { ExpertDraftFields } from './run-form-contract';

interface ExpertPanelProps {
  values: ExpertDraftFields;
  onChange: (patch: Partial<ExpertDraftFields>) => void;
}

export function ExpertPanel({ values, onChange }: ExpertPanelProps) {
  const [showExpert, setShowExpert] = useState(false);

  return (
    <div className="rounded-xl border border-outline-variant/10 bg-surface-container-low">
      <button
        type="button"
        onClick={() => setShowExpert((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
        aria-expanded={showExpert}
      >
        <span className="flex items-center gap-2">
          <span className="material-symbols-outlined text-base" aria-hidden="true">tune</span>
          Expert Parameters
        </span>
        <span className="material-symbols-outlined text-base" aria-hidden="true">
          {showExpert ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {showExpert && (
        <div className="grid grid-cols-1 gap-5 px-5 pb-5 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant/60">
              Seed
            </label>
            <input
              title="Random seed for reproducibility. Use the same seed to get identical results across runs."
              type="number"
              value={values.seed ?? ''}
              onChange={(e) => onChange({ seed: e.target.value ? parseInt(e.target.value) : undefined })}
              placeholder="e.g. 42"
              className="w-full rounded-lg border border-outline-variant/20 bg-surface-container px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant/60">
              Time Budget (minutes)
            </label>
            <input
              title="Maximum wall-clock time budget. ARAMIS will stop searching for new candidates when this limit is reached."
              type="number"
              value={values.time_budget_minutes ?? ''}
              onChange={(e) => onChange({ time_budget_minutes: e.target.value ? parseFloat(e.target.value) : undefined })}
              placeholder="e.g. 30"
              min={1}
              className="w-full rounded-lg border border-outline-variant/20 bg-surface-container px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-on-surface-variant/60">
              CV Folds (n_folds)
            </label>
            <input
              title="Number of cross-validation folds (2–20). More folds give a more robust score estimate but increase training time."
              type="number"
              value={values.n_folds ?? ''}
              onChange={(e) => onChange({ n_folds: e.target.value ? parseInt(e.target.value) : undefined })}
              placeholder="e.g. 5"
              min={2}
              max={20}
              className="w-full rounded-lg border border-outline-variant/20 bg-surface-container px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-3 pt-1">
            <label
              title="Combine multiple models into a stacked ensemble to improve robustness and final score."
              className="flex cursor-pointer items-center gap-3"
            >
              <input
                type="checkbox"
                checked={values.enable_ensemble ?? false}
                onChange={(e) => onChange({ enable_ensemble: e.target.checked })}
                className="h-4 w-4 rounded accent-primary"
              />
              <span className="text-sm text-on-surface">Enable Ensemble</span>
            </label>

            <div className="flex items-center gap-3 opacity-40 cursor-not-allowed" title="Pseudo-labeling is not yet implemented in the current ARAMIS worker version.">
              <input
                type="checkbox"
                disabled
                className="h-4 w-4 rounded accent-primary"
              />
              <span className="text-sm text-on-surface">Enable Pseudo-Labeling</span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-on-surface-variant/50 ml-1">not yet implemented</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
