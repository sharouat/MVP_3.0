-- Migration 013: Project membership for row-level authorization
-- Every user-facing resource access is gated by project_members.

CREATE TABLE IF NOT EXISTS project_members (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL DEFAULT 'member'
               CHECK (role IN ('owner', 'member', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, user_id)
);

-- Seed: grant existing users access to any projects that already exist
-- so legacy data is not orphaned. In production, membership is managed explicitly.
INSERT INTO project_members (project_id, user_id, role)
SELECT p.id, u.id, 'member'
FROM   projects p
CROSS  JOIN users u
ON CONFLICT (project_id, user_id) DO NOTHING;

COMMENT ON TABLE project_members IS
  'Row-level authorization: a user may only access runs/datasets in projects they are a member of.';
