-- Migration 009: Surface the rest of the ARAMIS truth.
--
-- holdout_score          : public_score from kaggle_score.txt (external leaderboard, not CV)
-- phase2_confirmed_count : # candidates that passed the Phase 2 stat-test
-- phase2_rejected_count  : # candidates rejected at Phase 2
-- failed_candidates_count: # candidates that errored during evaluation
-- diagnostics            : { excluded_count, failures_by_reason: {...}, exclusions_by_reason: {...} }

ALTER TABLE runs ADD COLUMN IF NOT EXISTS holdout_score NUMERIC;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS phase2_confirmed_count INTEGER;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS phase2_rejected_count INTEGER;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS failed_candidates_count INTEGER;
ALTER TABLE runs ADD COLUMN IF NOT EXISTS diagnostics JSONB;
