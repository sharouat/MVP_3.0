-- Migration 006: Align artefact_type CHECK constraint with output-parser values.
-- The parser emits 'model' and 'other' but the original CHECK only allowed
-- 'model_file'. This migration drops the old constraint and creates a wider one.

ALTER TABLE artefacts DROP CONSTRAINT IF EXISTS artefacts_artefact_type_check;

ALTER TABLE artefacts ADD CONSTRAINT artefacts_artefact_type_check
  CHECK (artefact_type IN (
    'report',
    'export_csv',
    'log',
    'sidecar_json',
    'diagnostic',
    'model_file',
    'model',
    'preview',
    'other'
  ));
