-- Migration 016: Add model_curves JSONB column to runs
ALTER TABLE runs
  ADD COLUMN IF NOT EXISTS model_curves JSONB;

COMMENT ON COLUMN runs.model_curves IS
  'JSON object keyed by modelKey: { [modelKey]: { roc_curve: {fpr[], tpr[]}, pr_curve: {precision[], recall[]} } }';
