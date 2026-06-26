'use strict';
require('dotenv').config();
const { getPool, sql } = require('../src/db');
const bcrypt = require('bcrypt');

async function seed() {
  try {
    const pool = await getPool();
    const countRes = await pool.request().query('SELECT COUNT(*) as count FROM admins');
    if (countRes.recordset[0].count === 0) {
      console.log('Seeding 5 admins...');
      const hash = await bcrypt.hash('gov2026', 10);
      const admins = [
        { name: 'Ahmad Al-Hassan', email: 'commander@nerc.gov', role: 'nationalCommander', region: 'National HQ' },
        { name: 'Rania Khalil', email: 'supervisor@nerc.gov', role: 'regionalSupervisor', region: 'Amman Region' },
        { name: 'Tariq Mansour', email: 'dispatch@nerc.gov', role: 'dispatchOfficer', region: 'North District' },
        { name: 'Layla Nasser', email: 'viewer@nerc.gov', role: 'viewer', region: 'South District' },
        { name: 'Khaled Omar', email: 'admin5@nerc.gov', role: 'dispatchOfficer', region: 'Aqaba' }
      ];
      
      for (const admin of admins) {
        await pool.request()
          .input('name', sql.NVarChar, admin.name)
          .input('email', sql.NVarChar, admin.email)
          .input('hash', sql.NVarChar, hash)
          .input('role', sql.NVarChar, admin.role)
          .input('region', sql.NVarChar, admin.region)
          .query('INSERT INTO admins (name, email, password_hash, role, region) VALUES (@name, @email, @hash, @role, @region)');
      }
      console.log('✅ 5 Admins successfully seeded with password: gov2026');
    } else {
      console.log('Admins already exist in the database.');
    }
  } catch (err) {
    console.error('Error seeding admins:', err);
  } finally {
    process.exit(0);
  }
}
seed();
