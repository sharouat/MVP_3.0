-- Migration 002: Add baseline_score to runs table
-- baseline_score is the performance of a trivial model (majority-class classifier /
-- mean-predictor regressor) computed by ARAMIS before its main pipeline.
-- NULL when not available (older runs, or ARAMIS binary hasn't emitted it yet).

ALTER TABLE runs ADD COLUMN IF NOT EXISTS baseline_score FLOAT DEFAULT NULL;
