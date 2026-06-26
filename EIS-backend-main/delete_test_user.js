const { getPool } = require('./src/db');
async function run() {
  const pool = await getPool();
  await pool.request().query(`
    DECLARE @userId INT = (SELECT id FROM users WHERE phone = '0790765368');
    IF @userId IS NOT NULL
    BEGIN
        DELETE FROM emergency_alerts WHERE driver_id = @userId;
        DELETE FROM users WHERE id = @userId;
        PRINT 'Test user and alerts deleted';
    END
    ELSE
    BEGIN
        PRINT 'User not found';
    END
  `);
  console.log('Done');
  process.exit(0);
}
run();
