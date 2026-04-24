-- ARAMIS Database Schema - Wave 0 Foundations
-- All tables required per spec + MD enrichments

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'demo_user')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);

-- Datasets table
CREATE TABLE IF NOT EXISTS datasets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  storage_key VARCHAR(512) NOT NULL,
  row_count_estimate INT NOT NULL,
  column_count_estimate INT NOT NULL,
  schema_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_datasets_project ON datasets(project_id);
CREATE INDEX IF NOT EXISTS idx_datasets_name ON datasets(name);

-- Runs table (core run record)
CREATE TABLE IF NOT EXISTS runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  train_dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE RESTRICT,
  test_dataset_id UUID REFERENCES datasets(id) ON DELETE RESTRICT,
  target_column VARCHAR(255) NOT NULL,
  id_column VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'CREATED'
    CHECK (status IN ('CREATED', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
  task_type VARCHAR(50) NOT NULL CHECK (task_type IN ('classification', 'regression')),
  metric VARCHAR(255) NOT NULL,
  cv_strategy VARCHAR(100) NOT NULL,
  model_families TEXT[] NOT NULL,
  progress_percent INT NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  eta_total_seconds BIGINT,
  eta_remaining_seconds BIGINT,
  eta_confidence VARCHAR(50) DEFAULT 'none' CHECK (eta_confidence IN ('high', 'medium', 'low', 'none')),
  started_at TIMESTAMP WITH TIME ZONE,
  finished_at TIMESTAMP WITH TIME ZONE,
  current_phase VARCHAR(255),
  error_code VARCHAR(100),
  error_message TEXT,
  best_score FLOAT,
  config_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_runs_project ON runs(project_id);
CREATE INDEX IF NOT EXISTS idx_runs_created_by ON runs(created_by);
CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
CREATE INDEX IF NOT EXISTS idx_runs_created_at ON runs(created_at DESC);

-- Run steps table (phase tracking)
CREATE TABLE IF NOT EXISTS run_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  phase_code VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'completed', 'failed', 'skipped')),
  started_at TIMESTAMP WITH TIME ZONE,
  finished_at TIMESTAMP WITH TIME ZONE,
  duration_ms BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_run_steps_run ON run_steps(run_id);
CREATE INDEX IF NOT EXISTS idx_run_steps_phase ON run_steps(phase_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_run_steps_run_phase ON run_steps(run_id, phase_code);

-- Run events table (event log for progress tracking)
CREATE TABLE IF NOT EXISTS run_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_run_events_run ON run_events(run_id);
CREATE INDEX IF NOT EXISTS idx_run_events_ts ON run_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_run_events_type ON run_events(event_type);

-- Artefacts table (file metadata for outputs)
CREATE TABLE IF NOT EXISTS artefacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  artefact_type VARCHAR(50) NOT NULL
    CHECK (artefact_type IN ('report', 'export_csv', 'log', 'sidecar_json', 'diagnostic', 'model_file', 'preview')),
  storage_key VARCHAR(512) NOT NULL,
  content_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  source_phase VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_artefacts_run ON artefacts(run_id);
CREATE INDEX IF NOT EXISTS idx_artefacts_type ON artefacts(artefact_type);

-- Queued jobs table (job queue for background execution)
CREATE TABLE IF NOT EXISTS queued_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'started', 'completed', 'failed')),
  error_code VARCHAR(100),
  error_message TEXT,
  attempts INT NOT NULL DEFAULT 0,
  locked_by VARCHAR(255),
  locked_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  available_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_queued_jobs_run ON queued_jobs(run_id);
CREATE INDEX IF NOT EXISTS idx_queued_jobs_status ON queued_jobs(status);
CREATE INDEX IF NOT EXISTS idx_queued_jobs_available_at ON queued_jobs(available_at);

-- ETA history table (MD enrichment: for calibration and analytics)
CREATE TABLE IF NOT EXISTS eta_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  row_count INT NOT NULL,
  column_count INT NOT NULL,
  task_type VARCHAR(50) NOT NULL,
  metric VARCHAR(255) NOT NULL,
  model_families TEXT[] NOT NULL,
  actual_total_duration_ms BIGINT NOT NULL,
  phase_durations_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_eta_history_run ON eta_history(run_id);
CREATE INDEX IF NOT EXISTS idx_eta_history_task_type ON eta_history(task_type);

-- Sessions table (MD enrichment: for session management)
CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(255) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
