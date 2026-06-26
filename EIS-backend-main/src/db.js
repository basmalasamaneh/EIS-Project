'use strict';
/**
 * SQL Server connection pool — singleton.
 *
 * Exports:
 *   getPool()   → resolves to the connected mssql ConnectionPool
 *   sql         → the mssql module (use sql.NVarChar, sql.Int, etc.)
 *   query()     → thin helper: query(sqlText, paramsObj) → recordset[]
 *
 * paramsObj format:  { paramName: { type: sql.NVarChar, value: 'hello' } }
 * or shorthand:      { paramName: value }   (type is inferred as NVarChar(MAX) / Int / Float / Bit)
 */

require('dotenv').config();
const sql = require('mssql');

// ── Build connection config from .env ─────────────────────────────────────────
function buildConfig() {
  const authType = (process.env.DB_AUTH_TYPE || 'sql').toLowerCase();

  const base = {
    server:   process.env.DB_SERVER   || 'localhost',
    port:     parseInt(process.env.DB_PORT || '1433', 10),
    database: process.env.DB_NAME     || 'EIS_DB',
    options: {
      encrypt:               process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false', // default true for local
      enableArithAbort:      true,
      connectTimeout:        30000,
      requestTimeout:        30000,
    },
    pool: {
      max:               10,
      min:               0,
      idleTimeoutMillis: 30000,
    },
  };

  if (authType === 'windows') {
    // Windows Authentication (Trusted Connection)
    base.options.trustedConnection = true;
    console.log('🔐 DB Auth: Windows Authentication (Trusted Connection)');
  } else {
    // SQL Server Authentication (default)
    base.user     = process.env.DB_USER     || 'sa';
    base.password = process.env.DB_PASSWORD || '';
    console.log(`🔐 DB Auth: SQL Server Authentication (user: ${base.user})`);
  }

  return base;
}

// ── Singleton pool ─────────────────────────────────────────────────────────────
let _pool = null;

async function getPool() {
  if (_pool && _pool.connected) return _pool;

  if (_pool && _pool.connecting) {
    // Wait up to 10 s for the in-progress connection
    for (let i = 0; i < 100; i++) {
      await new Promise((r) => setTimeout(r, 100));
      if (_pool.connected) return _pool;
    }
    throw new Error('DB pool did not connect within 10 seconds');
  }

  const config = buildConfig();
  _pool = new sql.ConnectionPool(config);

  _pool.on('error', (err) => {
    console.error('❌ SQL Server pool error:', err.message);
  });

  await _pool.connect();
  console.log(`✅ Connected to SQL Server → ${config.server}:${config.port}/${config.database}`);
  return _pool;
}

// ── Convenience query helper ───────────────────────────────────────────────────
/**
 * Run a parameterized query.
 *
 * @param {string} sqlText   - SQL string with @paramName placeholders
 * @param {Object} params    - { paramName: value }  OR
 *                             { paramName: { type: sql.TYPE, value: v } }
 * @returns {{ recordset: any[], rowsAffected: number[] }}
 */
async function query(sqlText, params = {}) {
  const pool = await getPool();
  const request = pool.request();

  for (const [name, entry] of Object.entries(params)) {
    if (entry !== null && typeof entry === 'object' && 'type' in entry && 'value' in entry) {
      request.input(name, entry.type, entry.value);
    } else {
      // Auto-type inference
      request.input(name, inferType(entry), entry);
    }
  }

  return request.query(sqlText);
}

/** Infer a basic mssql type from a JS value (used for shorthand params) */
function inferType(value) {
  if (value === null || value === undefined) return sql.NVarChar(sql.MAX);
  if (typeof value === 'boolean')           return sql.Bit;
  if (typeof value === 'number') {
    return Number.isInteger(value) ? sql.Int : sql.Float;
  }
  return sql.NVarChar(sql.MAX);
}

module.exports = { getPool, sql, query };
