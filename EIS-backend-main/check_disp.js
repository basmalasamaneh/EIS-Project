const { getPool } = require('./src/db');
async function run() {
  const pool = await getPool();
  const res = await pool.request().query(`SELECT definition FROM sys.check_constraints WHERE name = 'chk_dispatches_status'`);
  console.log(res.recordset);
  process.exit(0);
}
run();
