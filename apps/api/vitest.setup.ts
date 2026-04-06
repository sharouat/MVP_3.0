/**
 * Vitest Setup
 * Provides test environment variables for integration tests
 */

// Set default test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/aramis_test';
process.env.R2_ENDPOINT = 'https://test.r2.cloudflarestorage.com';
process.env.R2_BUCKET = 'aramis-test';
process.env.R2_ACCESS_KEY_ID = 'test-access-key';
process.env.R2_SECRET_ACCESS_KEY = 'test-secret-key';
process.env.SESSION_SECRET = 'test-session-secret-at-least-32chars!';
process.env.APP_BASE_URL = 'http://localhost:3000';
process.env.ARAMIS_BINARY_PATH = '/usr/local/bin/aramis';
process.env.WORKER_POLL_INTERVAL_MS = '1000';
process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:3001';
process.env.NEXT_PUBLIC_APP_NAME = 'ARAMIS';
