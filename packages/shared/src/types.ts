/**
 * Core TypeScript types for ARAMIS
 */

// Run status enum
export enum RunStatus {
  CREATED = 'CREATED',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

// Task type for ML
export enum TaskType {
  CLASSIFICATION = 'classification',
  REGRESSION = 'regression',
}

// Parameter origin
export enum ParameterOrigin {
  AUTO_DETECTED = 'auto_detected',
  RECOMMENDED_DEFAULT = 'recommended_default',
  MANUAL_OVERRIDE = 'manual_override',
}

// Artefact types
export enum ArtefactType {
  REPORT = 'report',
  EXPORT_CSV = 'export_csv',
  LOG = 'log',
  SIDECAR_JSON = 'sidecar_json',
  DIAGNOSTIC = 'diagnostic',
  MODEL_FILE = 'model_file',
  PREVIEW = 'preview',
}

// ETA confidence levels
export enum ConfidenceLevel {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
  NONE = 'none',
}

// Error types
export enum ErrorType {
  VALIDATION_ERROR = 'validation_error',
  INPUT_ERROR = 'input_error',
  RUNTIME_ERROR = 'runtime_error',
  TIMEOUT = 'timeout',
  WORKER_CRASH = 'worker_crash',
  DB_UNAVAILABLE = 'db_unavailable',
  MISSING_ARTEFACT = 'missing_artefact',
  LOST_HEARTBEAT = 'lost_heartbeat',
}

// User model
export interface User {
  id: string;
  email: string;
  role: 'admin' | 'demo_user';
  created_at: Date;
}

// Dataset model
export interface Dataset {
  id: string;
  project_id: string;
  name: string;
  storage_key: string;
  row_count_estimate: number;
  column_count_estimate: number;
  is_demo: boolean;
  schema_json: DatasetSchema;
  created_at: Date;
}

export interface DatasetSchema {
  columns: ColumnInfo[];
  row_count?: number;
  inferred_task?: TaskType;
}

export interface ColumnInfo {
  name: string;
  type: 'numeric' | 'categorical' | 'text' | 'datetime';
  cardinality?: number;
  null_percentage?: number;
}

// Run model
export interface Run {
  id: string;
  project_id: string;
  created_by: string;
  status: RunStatus;
  task_type: TaskType;
  metric: string;
  progress_percent: number;
  eta_total_seconds: number | null;
  eta_remaining_seconds: number | null;
  eta_confidence: ConfidenceLevel;
  started_at: Date | null;
  finished_at: Date | null;
  current_phase: string | null;
  error_code: string | null;
  error_message: string | null;
  best_score: number | null;
  config_snapshot_json: Record<string, any>;
  created_at: Date;
}

// Run step (phase tracking)
export interface RunStep {
  id: string;
  run_id: string;
  phase_code: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  started_at: Date | null;
  finished_at: Date | null;
  duration_ms: number | null;
}

// Run event
export interface RunEvent {
  id: string;
  run_id: string;
  ts: Date;
  event_type: string;
  payload_json: Record<string, any>;
}

// Artefact model
export interface Artefact {
  id: string;
  run_id: string;
  artefact_type: ArtefactType;
  storage_key: string;
  content_type: string;
  size_bytes: number;
  created_at: Date;
  source_phase: string;
}

// ETA display model
export interface ETAState {
  percent_complete: number;
  elapsed_seconds: number;
  estimated_remaining_seconds: number | null;
  estimated_total_seconds: number | null;
  confidence: ConfidenceLevel;
  source: 'historical' | 'heuristic' | 'live_recalibration';
  last_updated: Date;
}

// Parameter with origin
export interface ParameterValue<T = any> {
  value: T;
  origin: ParameterOrigin;
  default_value: T;
  explanation?: string;
}

// Run error state
export interface RunErrorState {
  has_error: boolean;
  error_type: ErrorType | null;
  error_code: string | null;
  error_message: string | null;
  context: string | null;
  recovery_actions: ('retry' | 'duplicate' | 'view_diagnostics' | 'contact_support')[];
  preserved_state: {
    last_known_progress: number;
    artefacts_available: boolean;
    diagnostics_available: boolean;
  };
}
