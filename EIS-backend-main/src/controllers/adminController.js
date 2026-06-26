'use strict';
const { getPool, sql }             = require('../db');
const { sendDispatchNotification } = require('../services/emailService');

// ── GET /admin/reports/pending ────────────────────────────────────────────────
exports.listPendingReports = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin role required' });

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('status', sql.NVarChar(50), 'pending');

    const result = await request.query(`
      SELECT TOP 100
        r.*, u.first_name, u.last_name, u.phone, u.emergency_contact_phone, u.vehicle_plate
      FROM reports r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.status = @status
      ORDER BY r.created_at DESC
    `);

    return res.json({ reports: result.recordset });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── GET /admin/reports/:reportId ──────────────────────────────────────────────
exports.getReportDetail = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin role required' });

  const { reportId } = req.params;
  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('reportId', sql.Int, reportId);

    const result = await request.query(`
      SELECT r.*, u.first_name, u.last_name, u.phone, u.photo_url,
             u.emergency_contact, u.emergency_contact_name,
             u.emergency_contact_phone, u.emergency_contact_relationship,
             u.medical_conditions, u.blood_type, u.chronic_disease,
             u.medical_notes, u.vehicle_plate
      FROM reports r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = @reportId
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }
    return res.json({ report: result.recordset[0] });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── POST /admin/dispatch ──────────────────────────────────────────────────────
exports.dispatchReport = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin role required' });

  const { reportId, agencies } = req.body;
  if (!reportId || !Array.isArray(agencies) || agencies.length === 0) {
    return res.status(400).json({ error: 'reportId and agencies are required' });
  }

  try {
    const pool = await getPool();

    // Fetch report + user
    const reportReq = pool.request();
    reportReq.input('reportId', sql.Int, reportId);
    const reportResult = await reportReq.query(`
      SELECT r.*, u.first_name, u.last_name, u.phone, u.emergency_contact
      FROM reports r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = @reportId
    `);
    const report = reportResult.recordset[0];
    if (!report) return res.status(404).json({ error: 'Report not found' });

    // Insert dispatches for each agency
    const dispatches = [];
    for (const agency of agencies) {
      const dispReq = pool.request();
      dispReq.input('reportId',   sql.Int,          reportId);
      dispReq.input('agency',     sql.NVarChar(50), agency);
      dispReq.input('status',     sql.NVarChar(50), 'notified');

      const dispResult = await dispReq.query(`
        INSERT INTO dispatches (report_id, agency, status, notified_at)
        OUTPUT INSERTED.*
        VALUES (@reportId, @agency, @status, SYSDATETIMEOFFSET())
      `);
      dispatches.push(dispResult.recordset[0]);
    }

    // Send notifications
    await Promise.all(agencies.map((agency) => sendDispatchNotification(agency, report)));

    // Update report status
    const updateReq = pool.request();
    updateReq.input('status',   sql.NVarChar(50), 'dispatched');
    updateReq.input('reportId', sql.Int,          reportId);
    await updateReq.query(`
      UPDATE reports
      SET status     = @status,
          updated_at = SYSDATETIMEOFFSET()
      WHERE id = @reportId
    `);

    return res.json({ message: 'Report dispatched to agencies', dispatches, agencies });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── POST /admin/approve ───────────────────────────────────────────────────────
exports.approveReport = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin role required' });

  const { reportId } = req.body;
  if (!reportId) return res.status(400).json({ error: 'reportId is required' });

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('status',   sql.NVarChar(50), 'approved');
    request.input('reportId', sql.Int,          reportId);

    const result = await request.query(`
      UPDATE reports
      SET status     = @status,
          updated_at = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.*
      WHERE id = @reportId
    `);
    return res.json({ report: result.recordset[0] });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── POST /admin/reject ────────────────────────────────────────────────────────
exports.rejectReport = async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin role required' });

  const { reportId, reason } = req.body;
  if (!reportId) return res.status(400).json({ error: 'reportId is required' });

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('status',          sql.NVarChar(50),     'rejected');
    request.input('rejectionReason', sql.NVarChar(sql.MAX), reason || null);
    request.input('reportId',        sql.Int,              reportId);

    const result = await request.query(`
      UPDATE reports
      SET status           = @status,
          rejection_reason = @rejectionReason,
          updated_at       = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.*
      WHERE id = @reportId
    `);
    return res.json({ report: result.recordset[0], rejectionReason: reason || null });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
