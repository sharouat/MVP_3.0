// SURFACE [S11-S12] - ConfigureStep | Criterion addressed: 1, 2, 3
// Step 2 of the wizard: target column, task type, metric, CV strategy contract.
'use client';

import { METRICS } from '../run-form-utils';
import { READ_ONLY_CV_STRATEGY } from './run-form-contract';
import type { RunFormDraftData } from './run-form-contract';

export interface ConfigureStepProps {
  formData: RunFormDraftData;
  activeColumns: string[];
  validationErrors: Partial<Record<keyof RunFormDraftData, string>>;
  datasetLabel: string;
  isLoading: boolean;
  onTargetColumnChange: (col: string) => void;
  onMetricChange: (metric: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function ConfigureStep({
  formData,
  activeColumns,
  validationErrors,
  datasetLabel,
  isLoading,
  onTargetColumnChange,
  onMetricChange,
  onBack,
  onNext,
}: ConfigureStepProps) {
  return (
    <div className="max-w-4xl space-y-12">
      <header>
        <h2 className="mb-2 text-4xl font-extrabold tracking-tighter text-on-surface font-headline">
          Configure Run
        </h2>
        <p className="max-w-xl text-on-surface-variant">
          Define your target outcome and optimization parameters. Dataset:{' '}
          <span className="font-mono font-bold text-on-surface">{datasetLabel}</span>
        </p>
      </header>

      <section>
        <label
          htmlFor="target-column"
          className="mb-4 block text-sm font-bold uppercase tracking-wider text-primary"
        >
          Target Column
        </label>
        <div className="group relative">
          <select
            id="target-column"
            value={formData.targetColumn}
            onChange={(event) => onTargetColumnChange(event.target.value)}
            disabled={isLoading || activeColumns.length === 0}
            aria-invalid={Boolean(validationErrors.targetColumn)}
            aria-describedby={validationErrors.targetColumn ? 'target-column-error' : undefined}
            className={`w-full appearance-none rounded-xl border-none bg-surface-container-low px-6 py-4 text-on-surface transition-all focus:ring-2 focus:ring-primary-container disabled:opacity-50 ${
              validationErrors.targetColumn ? 'ring-2 ring-error' : ''
            }`}
          >
            <option value="">Select target column...</option>
            {activeColumns.map((column) => (
              <option key={column} value={column}>
                {column}
              </option>
            ))}
          </select>
          <span
            className="material-symbols-outlined pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 text-on-surface-variant"
            aria-hidden="true"
          >
            expand_more
          </span>
        </div>
        {validationErrors.targetColumn && (
          <p id="target-column-error" role="alert" className="mt-2 text-xs text-error">
            {validationErrors.targetColumn}
          </p>
        )}
        {formData.targetColumn && (
          <div className="mt-3 flex items-center gap-2 text-xs text-tertiary">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">
              check_circle
            </span>
            {formData.taskType === 'classification'
              ? 'Categorical detected (Classification Task)'
              : 'Continuous values detected (Regression Task)'}
          </div>
        )}
      </section>

      {formData.targetColumn ? (
        <section>
          <label className="mb-4 block text-sm font-bold uppercase tracking-wider text-primary">
            Primary Optimization Metric
          </label>
          <div className="flex flex-wrap gap-3" role="group" aria-label="Metric">
            {(METRICS[formData.taskType] ?? []).map((metric) => (
              <button
                key={metric}
                type="button"
                onClick={() => onMetricChange(metric)}
                aria-pressed={formData.metric === metric}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  formData.metric === metric
                    ? 'border border-transparent bg-primary-container text-on-primary-container shadow-lg shadow-primary-container/20'
                    : 'border border-transparent bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {metric === 'f1' ? 'F1 Score (Weighted)' : metric.toUpperCase()}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-dashed border-outline-variant/30 bg-surface-container-lowest/50 px-6 py-8 text-center">
          <span className="material-symbols-outlined mb-2 text-3xl text-on-surface-variant/30" aria-hidden="true">ads_click</span>
          <p className="text-sm text-on-surface-variant/50">Select a target column above to see available metrics.</p>
        </section>
      )}

      <section>
        <label className="mb-4 block text-sm font-bold uppercase tracking-wider text-primary">
          Cross-Validation Strategy
        </label>
        <div className="rounded-xl border border-outline-variant/20 bg-surface-container-low p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container/20 text-primary">
              <span className="material-symbols-outlined" aria-hidden="true">
                settings_suggest
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-bold text-on-surface">Automatic</h4>
                <span className="rounded-full bg-primary-container/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-primary">
                  Read only
                </span>
              </div>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                The shared web/API/worker contract currently supports only the deterministic
                automatic setting. ARAMIS selects the effective split strategy internally from the
                supported pipeline configuration.
              </p>
              <p className="text-[11px] font-mono text-on-surface-variant/60">
                Value sent to API: {formData.cvStrategy || READ_ONLY_CV_STRATEGY}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-6 pt-4">
        <button
          type="button"
          onClick={onNext}
          className="rounded-xl bg-primary-container px-8 py-4 text-lg font-bold text-on-primary-container shadow-xl shadow-primary-container/30 transition-all hover:scale-[1.02] active:scale-95"
        >
          Continue to Training
        </button>
        <button
          type="button"
          onClick={onBack}
          className="px-8 py-4 font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
        >
          Back to Data Selection
        </button>
      </div>
    </div>
  );
}
