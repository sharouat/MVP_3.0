-- Migration 008: Store ranked feature importance from ARAMIS phase1_top20.txt.
-- top_features is an ordered JSON array:
--   [{ "rank": 1, "name": "...", "scenario": "ADD", "delta_cv": 0.0905, "model": "lasso_classifier" }, ...]

ALTER TABLE runs ADD COLUMN IF NOT EXISTS top_features JSONB;
