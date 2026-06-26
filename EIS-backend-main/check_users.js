const { getPool } = require('./src/db');
async function run() {
  const pool = await getPool();
  const res = await pool.request().query(`SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'users'`);
  console.log(res.recordset);
  process.exit(0);
}
run();
