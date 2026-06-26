const { getPool } = require('./src/db');

async function migrate() {
  try {
    const pool = await getPool();
    await pool.request().query(`
      ALTER TABLE reports DROP CONSTRAINT chk_reports_status;
      ALTER TABLE reports ADD CONSTRAINT chk_reports_status CHECK ([status] IN ('pending', 'approved', 'rejected', 'dispatched', 'PENDING', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'));
      PRINT 'Constraint updated successfully';
    `);
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    process.exit(0);
  }
}

migrate();
