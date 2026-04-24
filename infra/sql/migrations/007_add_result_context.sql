-- Migration 007: Add cross-fold variance and evaluation context columns.
-- Correction 1: model_stds stores per-model standard deviation of CV scores.
-- Correction 2: n_train, n_test, repro_seed from ARAMIS final_report.txt.

ALTER TABLE runs ADD COLUMN IF NOT EXISTS model_stds JSONB;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS n_train INTEGER;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS n_test INTEGER;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS repro_seed BIGINT;
