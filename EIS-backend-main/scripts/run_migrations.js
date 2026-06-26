const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { Pool } = require('pg');

const migrationsDir = path.join(__dirname, '..', 'sql', 'migrations');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL not set in environment. Aborting.');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  try {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sqlPath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(sqlPath, 'utf8');
      console.log('Applying migration:', sqlPath);
      await pool.query(sql);
    }

    console.log('Migrations applied successfully.');
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message || err);
    await pool.end();
    process.exit(1);
  }
})();
