'use strict';
const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const { getPool, sql } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev';

// ── Register (Admin / Dashboard user) ────────────────────────────────────────
exports.register = async (req, res) => {
  const { firstName, lastName, phone, password, role } = req.body;
  if (!firstName || !lastName || !phone || !password) {
    return res.status(400).json({ error: 'missing fields' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const userRole = role || 'admin';

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('firstName',       sql.NVarChar(255), firstName);
    request.input('lastName',        sql.NVarChar(255), lastName);
    request.input('phone',           sql.NVarChar(50),  phone);
    request.input('passwordHash',    sql.NVarChar(sql.MAX), hashedPassword);
    request.input('role',            sql.NVarChar(50),  userRole);
    request.input('completedSteps',  sql.NVarChar(sql.MAX), '[]');

    const result = await request.query(`
      INSERT INTO users (first_name, last_name, phone, password_hash, role, completed_steps)
      OUTPUT INSERTED.id, INSERTED.first_name, INSERTED.last_name, INSERTED.phone, INSERTED.role
      VALUES (@firstName, @lastName, @phone, @passwordHash, @role, @completedSteps)
    `);

    const user  = result.recordset[0];
    const token = jwt.sign(
      { userId: user.id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    return res.json({ user, token });

  } catch (error) {
    // SQL Server unique constraint violation: 2627 (primary key) or 2601 (unique index)
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ error: 'Phone already registered' });
    }
    return res.status(500).json({ error: error.message });
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ error: 'missing fields' });
  }

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('phone', sql.NVarChar(50), phone);

    const result = await request.query(
      'SELECT id, phone, password_hash, role FROM users WHERE phone = @phone'
    );
    const user = result.recordset[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { userId: user.id, phone: user.phone, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    return res.json({ token, userId: user.id, phone: user.phone, role: user.role });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
