/**
 * Database Migrations
 *
 * Applies SQL migration files in lexicographic order, exactly once each.
 * A `schema_migrations` table records which filenames have been applied so
 * subsequent startups skip them — this prevents re-running statements that
 * may have side effects or be slow on large tables.
 */

import { readFileSync, readdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { db } from './client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Split a SQL file into individual statements while respecting single-quoted
 * strings and dollar-quoted bodies (e.g. DO $$ ... $$ blocks). A naive split on
 * ';' would corrupt such blocks, so we walk the text character-by-character.
 */
function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let buf = '';
  let inSingle = false;
  let dollarTag: string | null = null;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];

    if (dollarTag) {
      buf += ch;
      if (ch === '$' && sql.slice(i, i + dollarTag.length) === dollarTag) {
        buf += sql.slice(i + 1, i + dollarTag.length);
        i += dollarTag.length - 1;
        dollarTag = null;
      }
      continue;
    }

    if (inSingle) {
      buf += ch;
      if (ch === "'") inSingle = false;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      buf += ch;
      continue;
    }

    if (ch === '$') {
      const m = sql.slice(i).match(/^\$[A-Za-z0-9_]*\$/);
      if (m) {
        dollarTag = m[0];
        buf += dollarTag;
        i += dollarTag.length - 1;
        continue;
      }
    }

    if (ch === ';') {
      if (buf.trim()) out.push(buf.trim());
      buf = '';
      continue;
    }

    buf += ch;
  }

  if (buf.trim()) out.push(buf.trim());
  return out;
}

/**
 * Ensure the schema_migrations tracking table exists.
 */
async function ensureMigrationTable(): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function getAppliedMigrations(): Promise<Set<string>> {
  const res = await db.query('SELECT filename FROM schema_migrations');
  return new Set(res.rows.map((r: { filename: string }) => r.filename));
}

/**
 * Run all pending migration files in lexicographic order.
 */
export async function runMigrations(): Promise<void> {
  console.log('Running database migrations...');

  try {
    await ensureMigrationTable();
    const applied = await getAppliedMigrations();

    const migrationsDir = resolve(__dirname, '../../../../infra/sql/migrations');
    const files = readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    let ran = 0;
    for (const file of files) {
      if (applied.has(file)) continue;

      const sql = readFileSync(resolve(migrationsDir, file), 'utf-8');
      const statements = splitStatements(sql);

      for (const statement of statements) {
        await db.query(statement);
      }

      await db.query(
        'INSERT INTO schema_migrations (filename) VALUES ($1)',
        [file]
      );
      console.log(`  ✓ applied ${file}`);
      ran++;
    }

    if (ran === 0) {
      console.log('✓ Migrations up to date (nothing to apply)');
    } else {
      console.log(`✓ Applied ${ran} migration(s)`);
    }
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}
