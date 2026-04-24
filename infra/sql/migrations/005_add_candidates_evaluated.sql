-- Migration 005: add candidates_evaluated to runs
-- Tracks the total number of candidate model configurations evaluated by ARAMIS.
-- Populated by the worker via PATCH /runs/:id/progress once the binary reports it.
-- Displayed in ResultsHero when available (NC-011).
-- Blocked on OD-002 (worker output format) for the parser integration.

ALTER TABLE runs ADD COLUMN IF NOT EXISTS candidates_evaluated INTEGER DEFAULT NULL;
