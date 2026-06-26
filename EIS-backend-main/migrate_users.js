const { getPool } = require('./src/db');

async function migrate() {
  try {
    const pool = await getPool();
    await pool.request().query(`
      IF NOT EXISTS (
        SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = 'users' AND COLUMN_NAME = 'face_verified'
      )
      BEGIN
        ALTER TABLE users ADD face_verified BIT DEFAULT 0;
        ALTER TABLE users ADD face_verified_at DATETIMEOFFSET NULL;
        PRINT 'Migration successful: users columns added';
      END
      ELSE
      BEGIN
        PRINT 'Columns already exist';
      END
    `);
  } catch (error) {
    console.error('Migration error:', error);
  } finally {
    process.exit(0);
  }
}

migrate();
