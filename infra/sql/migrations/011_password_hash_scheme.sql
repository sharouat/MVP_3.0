-- Migration 011: Add password_scheme column to users table
-- Tracks whether a stored hash is legacy 'sha256' or the new 'scrypt'.
-- Existing rows default to 'sha256' and will be rehashed to 'scrypt' on next login.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_scheme TEXT NOT NULL DEFAULT 'sha256';

-- Index for future analytical queries (not on the hot read path)
COMMENT ON COLUMN users.password_scheme IS
  'Hash algorithm: ''sha256'' = legacy unsalted hex (migration target), ''scrypt'' = secure scrypt hash';
