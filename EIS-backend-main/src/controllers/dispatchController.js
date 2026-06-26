'use strict';
const { getPool, sql } = require('../db');
const { sendDispatchAssignmentNotification } = require('../services/telegramService');

exports.getPendingDispatch = async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT 
        r.id as reportId,
        r.title,
        r.description,
        r.severity,
        r.status,
        r.created_at as createdAt,
        r.address as locationName,
        r.latitude,
        r.longitude,
        r.video_url as videoUrl,
        r.ai_results as aiResults,
        r.accident_confidence as accidentConfidence,
        r.detected_people as detectedPeople,
        r.requester_snapshot as requesterSnapshot,
        r.matched_driver_id as matchedDriverId,
        r.driver_session_id as driverSessionId,
        r.plate_number as plateNumber,
        r.camera_id as cameraId,
        r.driver_match_confidence as driverMatchConfidence,
        r.driver_identified_by as driverIdentifiedBy,
        d.id as dispatchId,
        d.assigned_unit_id as assignedUnitId,
        d.assigned_unit_type as assignedUnitType,
        d.assigned_at as assignedAt,
        d.en_route_at as enRouteAt
      FROM reports r
      LEFT JOIN dispatches d ON d.report_id = r.id
      WHERE r.source = 'ai'
      ORDER BY r.created_at DESC
    `);

    const reports = result.recordset.map(row => {
      let aiResults = null;
      let detectedPeople = null;
      let requesterSnapshot = null;
      try { aiResults = JSON.parse(row.aiResults); } catch(e){}
      try { detectedPeople = JSON.parse(row.detectedPeople); } catch(e){}
      try { requesterSnapshot = JSON.parse(row.requesterSnapshot); } catch(e){}

      return { ...row, aiResults, detectedPeople, requesterSnapshot };
    });

    return res.json({ success: true, data: reports });
  } catch (error) {
    console.error('Dispatch Get Error:', error);
    return res.status(500).json({ error: error.message });
  }
};

exports.updateStatus = async (req, res) => {
  const { reportId } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'status is required' });
  }

  try {
    const pool = await getPool();
    
    const result = await pool.request()
      .input('id', sql.Int, reportId)
      .input('status', sql.NVarChar, status)
      .query(`
        UPDATE reports
        SET status = @status, updated_at = SYSDATETIMEOFFSET()
        OUTPUT INSERTED.*
        WHERE id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    await pool.request()
      .input('reportId', sql.Int, reportId)
      .input('status', sql.NVarChar, status)
      .query(`
        UPDATE dispatches
        SET status = @status
        WHERE report_id = @reportId
      `);

    return res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    console.error('Dispatch Update Error:', error);
    return res.status(500).json({ error: error.message });
  }
};

exports.assignUnit = async (req, res) => {
  const { reportId } = req.params;
  const { unitId, unitType } = req.body;

  if (!unitId || !unitType) {
    return res.status(400).json({ error: 'unitId and unitType are required' });
  }

  try {
    const pool = await getPool();
    const status = 'EN_ROUTE';

    // 1. Update reports status
    const reportResult = await pool.request()
      .input('id', sql.Int, reportId)
      .input('status', sql.NVarChar, status)
      .query(`
        UPDATE reports
        SET status = @status, updated_at = SYSDATETIMEOFFSET()
        OUTPUT INSERTED.*
        WHERE id = @id
      `);

    if (reportResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    // 2. Update dispatches with unit assignment
    await pool.request()
      .input('reportId', sql.Int, reportId)
      .input('status', sql.NVarChar, status)
      .input('unitId', sql.NVarChar, unitId)
      .input('unitType', sql.NVarChar, unitType)
      .query(`
        UPDATE dispatches
        SET status = @status,
            assigned_unit_id = @unitId,
            assigned_unit_type = @unitType,
            assigned_at = SYSDATETIMEOFFSET(),
            en_route_at = SYSDATETIMEOFFSET()
        WHERE report_id = @reportId
      `);

    // 3. Load full details for Telegram notification
    let telegramResult = { sent: false, reason: 'fetch_skipped' };
    try {
      const detailResult = await pool.request()
        .input('reportId', sql.Int, reportId)
        .query(`
          SELECT
            r.id               AS reportId,
            r.description,
            r.severity,
            r.address          AS locationName,
            r.video_url        AS videoUrl,
            r.requester_snapshot AS requesterSnapshot,
            r.matched_driver_id AS matchedDriverId,
            r.driver_session_id AS driverSessionId,
            r.driver_match_confidence AS driverMatchConfidence,
            r.driver_identified_by AS driverIdentifiedBy,
            d.id               AS dispatchId,
            d.assigned_at      AS assignedAt,
            -- requester / driver (if linked to a user account)
            u.vehicle_plate    AS plateNumber,
            u.first_name       AS firstName,
            u.last_name        AS lastName,
            u.phone            AS driverPhone,
            u.blood_type       AS bloodType,
            u.chronic_disease  AS chronicDiseases,
            u.drug_allergies   AS drugAllergies,
            u.emergency_contact_name  AS emergencyContactName,
            u.emergency_contact_phone AS emergencyContactPhone
          FROM reports r
          LEFT JOIN dispatches d ON d.report_id = r.id
          LEFT JOIN users u ON CAST(u.id AS NVARCHAR) = r.user_id
             OR u.phone = JSON_VALUE(r.requester_snapshot, '$.phone')
          WHERE r.id = @reportId
        `);

      if (detailResult.recordset.length > 0) {
        const row = detailResult.recordset[0];

        // Parse requester_snapshot for fallback driver info
        let snapshot = {};
        try { snapshot = JSON.parse(row.requesterSnapshot || '{}'); } catch(e) {}

        const driverName = row.firstName
          ? `${row.firstName} ${row.lastName || ''}`.trim()
          : (snapshot.name || snapshot.fullName || null);

        const dispatchIdFormatted = `DSP-${String(row.dispatchId || reportId).padStart(4, '0')}`;

        telegramResult = await sendDispatchAssignmentNotification({
          dispatchId: dispatchIdFormatted,
          unitId,
          unitType,
          severity: row.severity,
          locationName: row.locationName || snapshot.address,
          description: row.description,
          videoUrl: row.videoUrl,
          plateNumber: row.plateNumber || snapshot.plateNumber || snapshot.vehicle_plate,
          driverName,
          driverPhone: row.driverPhone || snapshot.phone,
          bloodType: row.bloodType || snapshot.bloodType,
          chronicDiseases: row.chronicDiseases || snapshot.chronicDisease,
          drugAllergies: row.drugAllergies || snapshot.drugAllergies,
          emergencyContactName: row.emergencyContactName || snapshot.emergencyContactName,
          emergencyContactPhone: row.emergencyContactPhone || snapshot.emergencyContactPhone,
          assignedAt: row.assignedAt || new Date().toISOString(),
        });
      }
    } catch (telegramErr) {
      // Telegram failure must NOT block the dispatch response
      console.error('[Telegram] Notification error (non-fatal):', telegramErr.message);
      telegramResult = { sent: false, reason: 'telegram_api_error' };
    }

    // 4. Respond – dispatch always succeeds regardless of Telegram
    return res.json({
      success: true,
      message: 'Unit assigned successfully',
      data: {
        reportId,
        status,
        assignedUnitId: unitId,
        assignedUnitType: unitType,
      },
      telegram: telegramResult,
    });

  } catch (error) {
    console.error('Dispatch Assign Unit Error:', error);
    return res.status(500).json({ error: error.message });
  }
};
