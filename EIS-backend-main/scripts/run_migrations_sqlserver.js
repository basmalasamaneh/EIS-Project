'use strict';
/**
 * SQL Server Migration Runner
 * Usage: npm run migrate:sqlserver
 *
 * - Connects to SQL Server using .env config
 * - Creates schema_migrations tracking table if needed
 * - Reads SQL files from sqlserver/migrations/ in order
 * - Executes each file once (skips already-applied migrations)
 * - Stops on any error
 */

require('dotenv').config();
const fs   = require('fs');
const path = require('path');
const sql  = require('mssql');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'sqlserver', 'migrations');

// ── Build connection config ───────────────────────────────────────────────────
function buildConfig() {
  const authType = (process.env.DB_AUTH_TYPE || 'sql').toLowerCase();

  const config = {
    server:   process.env.DB_SERVER   || 'localhost',
    port:     parseInt(process.env.DB_PORT || '1433', 10),
    database: process.env.DB_NAME     || 'EIS_DB',
    options: {
      encrypt:               process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
      enableArithAbort:      true,
      connectTimeout:        30000,
      requestTimeout:        60000,
    },
    pool: { max: 2, min: 0, idleTimeoutMillis: 10000 },
  };

  if (authType === 'windows') {
    config.options.trustedConnection = true;
  } else {
    config.user     = process.env.DB_USER     || 'sa';
    config.password = process.env.DB_PASSWORD || '';
  }

  return config;
}

// ── Split a SQL file into GO-delimited batches ────────────────────────────────
function splitBatches(sqlText) {
  return sqlText
    .split(/^\s*GO\s*$/im)
    .map((b) => b.trim())
    .filter(Boolean);
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  const config = buildConfig();

  console.log('');
  console.log('========================================');
  console.log('  EIS SQL Server Migration Runner');
  console.log('========================================');
  console.log(`  Server  : ${config.server}:${config.port}`);
  console.log(`  Database: ${config.database}`);
  console.log('');

  let pool;
  try {
    pool = await sql.connect(config);
    console.log('✅ Connected to SQL Server\n');
  } catch (err) {
    console.error('❌ Cannot connect to SQL Server:', err.message);
    console.error('   Check DB_SERVER, DB_PORT, DB_USER, DB_PASSWORD in .env');
    process.exit(1);
  }

  // ── Create schema_migrations table if missing ─────────────────────────────
  try {
    await pool.request().query(`
      IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'schema_migrations')
      BEGIN
        CREATE TABLE schema_migrations (
          id          INT IDENTITY(1,1) PRIMARY KEY,
          filename    NVARCHAR(255) NOT NULL UNIQUE,
          executed_at DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
        );
        PRINT 'Created schema_migrations tracking table';
      END
    `);
    console.log('📋 schema_migrations table ready\n');
  } catch (err) {
    console.error('❌ Failed to create schema_migrations:', err.message);
    await sql.close();
    process.exit(1);
  }

  // ── Load already-applied migrations ──────────────────────────────────────
  const appliedResult = await pool.request().query(
    'SELECT filename FROM schema_migrations'
  );
  const applied = new Set(appliedResult.recordset.map((r) => r.filename));

  // ── Read migration files ──────────────────────────────────────────────────
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.error(`❌ Migrations directory not found: ${MIGRATIONS_DIR}`);
    await sql.close();
    process.exit(1);
  }

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('⚠️  No migration files found in', MIGRATIONS_DIR);
    await sql.close();
    process.exit(0);
  }

  let newCount = 0;

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`⏭️  Skip (already applied): ${file}`);
      continue;
    }

    console.log(`▶️  Applying: ${file} ...`);
    const filePath = path.join(MIGRATIONS_DIR, file);
    const sqlText  = fs.readFileSync(filePath, 'utf8');
    const batches  = splitBatches(sqlText);

    try {
      for (const batch of batches) {
        await pool.request().query(batch);
      }

      // Record this migration as applied
      await pool.request()
        .input('filename', sql.NVarChar(255), file)
        .query('INSERT INTO schema_migrations (filename) VALUES (@filename)');

      console.log(`✅ Applied: ${file}`);
      newCount++;
    } catch (err) {
      console.error(`\n❌ Migration failed: ${file}`);
      console.error('   Error:', err.message);
      await sql.close();
      process.exit(1);
    }
  }

  console.log('');
  console.log('========================================');
  if (newCount === 0) {
    console.log('  ✅ Already up to date — no new migrations.');
  } else {
    console.log(`  ✅ Done — ${newCount} migration(s) applied.`);
  }
  console.log('========================================\n');

  await sql.close();
  process.exit(0);
})();
