#!/usr/bin/env node
/**
 * Ensure-DB - Verifies the PostgreSQL connection and creates the target
 * database if it does not exist. Used by start.ps1 to make the bootstrap
 * idempotent and resilient to fresh installs.
 *
 * Usage:   node scripts/ensure-db.js <DATABASE_URL>
 * Output:  one of  OK_EXISTS | OK_CREATED  on stdout (success)
 *          ERROR:<reason>                  on stdout (failure, exit 1)
 */
const { Client } = require('pg');

const dbUrlRaw = process.argv[2] || process.env.DATABASE_URL;
if (!dbUrlRaw) {
  console.log('ERROR:DATABASE_URL not provided');
  process.exit(1);
}

(async () => {
  let url;
  try {
    url = new URL(dbUrlRaw);
  } catch (e) {
    console.log('ERROR:Invalid DATABASE_URL format');
    process.exit(1);
  }

  const targetDb = (url.pathname || '').replace(/^\//, '') || 'aramis';
  const safeDb = targetDb.replace(/"/g, '""');

  // Connect to the admin "postgres" database to query/create the target DB
  const adminUrl = new URL(dbUrlRaw);
  adminUrl.pathname = '/postgres';

  const client = new Client({
    connectionString: adminUrl.toString(),
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
  });

  try {
    await client.connect();
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/password authentication failed/i.test(msg)) {
      console.log('ERROR:AUTH:' + msg);
    } else if (/ECONNREFUSED|connect ETIMEDOUT/i.test(msg)) {
      console.log('ERROR:NETWORK:' + msg);
    } else if (/database "postgres" does not exist/i.test(msg)) {
      console.log('ERROR:NO_ADMIN_DB:' + msg);
    } else {
      console.log('ERROR:CONNECT:' + msg);
    }
    process.exit(1);
  }

  try {
    const r = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDb]
    );
    if (r.rows.length > 0) {
      console.log('OK_EXISTS');
    } else {
      // CREATE DATABASE cannot be parameterized, so we quote the safe name
      await client.query(`CREATE DATABASE "${safeDb}"`);
      console.log('OK_CREATED');
    }
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    console.log('ERROR:QUERY:' + msg);
    process.exit(1);
  } finally {
    try { await client.end(); } catch (_) {}
  }
})().catch((err) => {
  console.log('ERROR:UNEXPECTED:' + (err && err.message ? err.message : String(err)));
  process.exit(1);
});
