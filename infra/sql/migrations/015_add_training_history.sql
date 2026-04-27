-- Migration 015: Add training_history JSONB column to runs
ALTER TABLE runs
  ADD COLUMN IF NOT EXISTS training_history JSONB;

COMMENT ON COLUMN runs.training_history IS
  'JSON array of per-iteration metrics: [{ iteration, score, std, phase }]';
