const { getPool } = require('./src/db');

async function migrate() {
  try {
    const pool = await getPool();
    await pool.request().query(`
      ALTER TABLE dispatches DROP CONSTRAINT chk_dispatches_status;
      ALTER TABLE dispatches ADD CONSTRAINT chk_dispatches_status CHECK ([status] IN ('pending', 'notified', 'completed', 'failed', 'PENDING', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'));
      PRINT 'Constraint updated successfully';
    `);
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    process.exit(0);
  }
}

migrate();
