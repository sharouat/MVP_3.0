-- Migration 004: add started_at to runs
-- Tracks the actual execution start time (first phase audit entry received from worker).
-- Distinct from created_at (run creation) and updated_at (last state change).
-- Used by GET /runs/:id/results to compute accurate execution duration in ResultsHero.
-- Set once via COALESCE in PATCH /runs/:id/progress — never overwritten.

ALTER TABLE runs ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT NULL;
