-- Migration 003: add model_scores JSONB column to runs
-- Populated by the worker via POST /runs/:id/metrics when ARAMIS outputs
-- a model_scores dict (e.g. { "lightgbm": 0.876, "xgboost": 0.871 }).
-- Null when ARAMIS binary does not emit per-model scores.

ALTER TABLE runs ADD COLUMN IF NOT EXISTS model_scores JSONB DEFAULT NULL;
