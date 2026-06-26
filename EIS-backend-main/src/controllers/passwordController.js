'use strict';
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { getPool, sql }             = require('../db');
const { sendPasswordResetEmail }   = require('../services/emailService');

// ── POST /password/forgot ─────────────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'phone is required' });

  try {
    const token     = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

    const pool    = await getPool();
    const request = pool.request();
    request.input('token',     sql.NVarChar(sql.MAX),   token);
    request.input('expiresAt', sql.DateTimeOffset,       expiresAt);
    request.input('phone',     sql.NVarChar(50),         phone);

    const result = await request.query(`
      UPDATE users
      SET password_reset_token      = @token,
          password_reset_expires_at = @expiresAt
      OUTPUT INSERTED.id, INSERTED.phone
      WHERE phone = @phone
    `);

    const user = result.recordset[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    await sendPasswordResetEmail(phone, token);
    return res.json({ message: 'Password reset token created. Use the returned token in dev to reset password.' });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── POST /password/reset ──────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  const { phone, token, newPassword } = req.body;
  if (!phone || !token || !newPassword) {
    return res.status(400).json({ error: 'phone, token, and newPassword are required' });
  }

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('phone', sql.NVarChar(50),     phone);
    request.input('token', sql.NVarChar(sql.MAX), token);

    const result = await request.query(`
      SELECT id, password_reset_expires_at
      FROM users
      WHERE phone = @phone AND password_reset_token = @token
    `);

    const user = result.recordset[0];
    if (!user) return res.status(401).json({ error: 'Invalid reset token' });
    if (new Date(user.password_reset_expires_at) < new Date()) {
      return res.status(400).json({ error: 'Token expired' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const updateReq = pool.request();
    updateReq.input('passwordHash', sql.NVarChar(sql.MAX), hashedPassword);
    updateReq.input('userId',       sql.Int,               user.id);
    await updateReq.query(`
      UPDATE users
      SET password_hash             = @passwordHash,
          password_reset_token      = NULL,
          password_reset_expires_at = NULL
      WHERE id = @userId
    `);

    return res.json({ message: 'Password updated successfully' });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── PUT /password/change ──────────────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: 'currentPassword, newPassword, and confirmPassword are required' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('userId', sql.Int, req.user.userId);

    const result = await request.query(
      'SELECT id, password_hash FROM users WHERE id = @userId'
    );
    const user = result.recordset[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updateReq = pool.request();
    updateReq.input('passwordHash', sql.NVarChar(sql.MAX), hashedPassword);
    updateReq.input('userId',       sql.Int,               user.id);
    await updateReq.query(
      'UPDATE users SET password_hash = @passwordHash WHERE id = @userId'
    );

    return res.json({ message: 'Password changed successfully' });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
