-- Migration 014: Add preprocessing_summary JSONB column to runs
ALTER TABLE runs
  ADD COLUMN IF NOT EXISTS preprocessing_summary JSONB;

COMMENT ON COLUMN runs.preprocessing_summary IS
  'JSON object: { missing_values, encoded_columns, scaling_params }';
