// SURFACE [S8] — WizardStepper | Criterion addressed: 1, 2
// Vertical left-aligned step indicator for the create run wizard.
// Stitch dark Observatory aesthetic.
'use client';

export interface WizardStep {
  label: string;
  subtitle?: string;
  completed: boolean;
}

interface WizardStepperProps {
  steps: WizardStep[];
  currentStep: number;  // 0-indexed
  onStepClick?: (index: number) => void;
}

export function WizardStepper({ steps, currentStep, onStepClick }: WizardStepperProps) {
  return (
    <nav aria-label="Wizard steps" className="flex flex-col gap-2">
      {steps.map((step, idx) => {
        const isCurrent = idx === currentStep;
        const isCompleted = step.completed;
        const isClickable = isCompleted && !!onStepClick;

        return (
          <button
            key={idx}
            type="button"
            disabled={!isClickable}
            onClick={() => isClickable && onStepClick(idx)}
            aria-current={isCurrent ? 'step' : undefined}
            className={`flex items-start gap-4 p-3 rounded-lg text-left transition-all ${
              isCurrent
                ? 'bg-surface-container-high text-primary'
                : isCompleted
                  ? 'opacity-60 hover:opacity-80'
                  : 'opacity-40'
            } ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
          >
            {/* Step indicator circle */}
            <span
              aria-hidden="true"
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
                isCompleted
                  ? 'bg-tertiary text-surface'
                  : isCurrent
                    ? 'bg-primary-container text-on-primary-container shadow-[0_0_10px_rgba(67,97,238,0.4)]'
                    : 'border border-outline text-on-surface-variant'
              }`}
            >
              {isCompleted ? (
                <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
              ) : (
                String(idx + 1)
              )}
            </span>

            {/* Step text */}
            <div>
              <p className={`text-sm ${isCurrent ? 'font-bold' : 'font-semibold'}`}>
                {step.label}
              </p>
              {step.subtitle && (
                <p className={`text-[10px] ${
                  isCurrent ? 'text-primary/60' : 'text-on-surface-variant'
                }`}>
                  {step.subtitle}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
