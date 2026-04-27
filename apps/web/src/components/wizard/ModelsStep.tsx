// SURFACE [S13-S14] - ModelsStep | Criterion addressed: 1, 2, 3
// Step 3 of the wizard - ARAMIS profile selection only.
'use client';

import type { AramisRunProfile } from '@aramis/shared/schemas';
import { ErrorAlert } from '../ErrorAlert';
import {
  RUN_PROFILE_OPTIONS,
  RUN_PROFILE_PRESETS,
  type RunFormDraftData,
  type ExpertDraftFields,
} from './run-form-contract';
import { ExpertPanel } from './ExpertPanel';

export type Preset = keyof typeof RUN_PROFILE_PRESETS | null;

export const PRESETS = RUN_PROFILE_PRESETS;

export interface ModelsStepProps {
  formData: RunFormDraftData;
  selectedPreset: Preset;
  validationErrors: Partial<Record<keyof RunFormDraftData, string>>;
  error?: string;
  isLoading: boolean;
  onApplyPreset: (preset: Exclude<Preset, null>) => void;
  onSelectProfile: (profile: AramisRunProfile) => void;
  onExpertChange: (patch: Partial<ExpertDraftFields>) => void;
  onBack: () => void;
  onNext: () => void;
}

export function ModelsStep({
  formData,
  selectedPreset,
  validationErrors,
  error,
  isLoading,
  onApplyPreset,
  onSelectProfile,
  onExpertChange,
  onBack,
  onNext,
}: ModelsStepProps) {
  const activeProfile = formData.modelFamilies[0] ?? null;

  return (
    <div className="space-y-10">
      <header>
        <h2 className="mb-1 text-3xl font-extrabold tracking-tight text-on-surface font-headline">
          Select ARAMIS Profile
        </h2>
        <p className="mt-1 text-on-surface-variant/80">
          Choose a supported ARAMIS search profile. Unsupported backend families stay out of the
          interactive contract until the worker maps them to real TOML capabilities.
        </p>
      </header>

      {error && (
        <div className="mb-4">
          <ErrorAlert title="Launch failed" message={error} />
        </div>
      )}

      <section className="space-y-4">
        <h3 className="px-1 text-xl font-bold font-headline">Training Presets</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(Object.entries(PRESETS) as Array<[Exclude<Preset, null>, (typeof PRESETS)[keyof typeof PRESETS]]>).map(
            ([key, preset]) => {
              const isSelected = selectedPreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onApplyPreset(key)}
                  aria-pressed={isSelected}
                  className={`group relative overflow-hidden rounded-xl p-6 text-left transition-all ${
                    isSelected
                      ? 'border-2 border-primary-container bg-surface-container-high shadow-lg shadow-primary-container/10'
                      : 'border border-transparent bg-surface-container-low hover:border-primary/30'
                  }`}
                >
                  {key === 'balanced' && !isSelected && (
                    <div className="absolute -top-3 left-6 rounded-full bg-primary-container px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-primary-container">
                      Recommended
                    </div>
                  )}
                  <div className="absolute right-0 top-0 p-4 opacity-10 transition-opacity group-hover:opacity-20">
                    <span className="material-symbols-outlined text-6xl" aria-hidden="true">
                      {preset.icon}
                    </span>
                  </div>
                  <h4 className="mb-2 text-lg font-extrabold text-on-surface font-headline">
                    {preset.label}
                  </h4>
                  <p className="mb-6 text-sm leading-relaxed text-on-surface-variant">
                    {preset.description}
                  </p>
                  <span
                    className={`inline-flex rounded px-2 py-1 text-xs font-mono ${
                      isSelected
                        ? 'bg-primary/20 text-primary'
                        : 'bg-surface-container-highest text-on-surface-variant'
                    }`}
                  >
                    {preset.profile}
                  </span>
                  <div className="mt-8 flex items-center justify-between">
                    <span className="text-xs font-medium text-on-surface-variant">
                      ~{preset.estimatedMinutes} min training
                    </span>
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">
                      {isSelected ? 'check_circle' : 'arrow_forward'}
                    </span>
                  </div>
                </button>
              );
            }
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 id="model-families-label" className="text-xl font-bold font-headline">
            Supported Profiles
          </h3>
          {activeProfile && (
            <span className="text-sm font-normal text-on-surface-variant/60">{activeProfile}</span>
          )}
        </div>
        <div
          className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-outline-variant/10 bg-outline-variant/10 md:grid-cols-3"
          role="radiogroup"
          aria-labelledby="model-families-label"
          aria-describedby={validationErrors.modelFamilies ? 'model-families-error' : undefined}
        >
          {RUN_PROFILE_OPTIONS.map((option) => {
            const active = activeProfile === option.value;

            return (
              <label
                key={option.value}
                className={`cursor-pointer bg-surface-container-low p-5 transition-colors ${
                  active ? 'ring-2 ring-inset ring-primary-container' : 'hover:bg-surface-container-high'
                }`}
              >
                <input
                  type="radio"
                  name="aramisProfile"
                  value={option.value}
                  checked={active}
                  onChange={() => onSelectProfile(option.value)}
                  className="sr-only"
                />
                <div className="mb-4 flex items-center gap-4">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'bg-surface-container-highest text-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {option.icon}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-on-surface">{option.label}</p>
                    <p className="text-xs font-mono text-on-surface-variant/60">{option.value}</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-on-surface-variant">{option.description}</p>
              </label>
            );
          })}
        </div>
        {validationErrors.modelFamilies && (
          <p id="model-families-error" role="alert" className="mt-2 text-xs text-error">
            {validationErrors.modelFamilies}
          </p>
        )}
      </section>

      <div className="rounded-xl border border-outline-variant/10 bg-surface-container-low p-5">
        <h4 className="mb-2 text-sm font-bold uppercase tracking-wider text-on-surface-variant/60">
          Unsupported Backends
        </h4>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          `xgboost`, `lightgbm`, `neural_network` and `svm` are intentionally not selectable here.
          The worker keeps their TOML flags disabled until ARAMIS exposes a real supported mapping.
        </p>
      </div>

      <ExpertPanel values={formData} onChange={onExpertChange} />

      <div className="flex items-center gap-6 pt-4">
        <button
          type="button"
          onClick={onNext}
          disabled={isLoading}
          className="rounded-xl bg-primary-container px-8 py-4 text-lg font-bold text-on-primary-container shadow-xl shadow-primary-container/30 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-40"
        >
          Review &amp; Launch
        </button>
        <button
          type="button"
          onClick={onBack}
          disabled={isLoading}
          className="px-8 py-4 font-semibold text-on-surface-variant transition-colors hover:text-on-surface disabled:opacity-40"
        >
          Back to Configuration
        </button>
      </div>
    </div>
  );
}
