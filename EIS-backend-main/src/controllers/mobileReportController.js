'use strict';
const { getPool, sql } = require('../db');
const { uploadFile }   = require('../services/storageService');

// ── POST /mobile/report ────────────────────────────────────────────────────────
exports.mobileReportIncident = async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'At least one media file is required' });
  }

  const { description } = req.body;
  const location = typeof req.body.location === 'string'
    ? JSON.parse(req.body.location)
    : req.body.location;

  try {
    const mediaUrls = [];
    for (const file of req.files) {
      const { path: filePath, url } = await uploadFile(file, 'incident-reports');
      mediaUrls.push({ path: filePath, url, filename: file.originalname, mimetype: file.mimetype });
    }

    const mediaJson = JSON.stringify(mediaUrls);
    const videoUrl  = mediaUrls.find((item) => item.mimetype?.startsWith('video/'))?.url || null;

    const pool    = await getPool();
    const request = pool.request();
    request.input('userId',      sql.Int,               req.user.userId);
    request.input('source',      sql.NVarChar(50),      'mobile');
    request.input('title',       sql.NVarChar(255),     description || 'Citizen incident report');
    request.input('description', sql.NVarChar(sql.MAX), description || null);
    request.input('address',     sql.NVarChar(sql.MAX), location?.address || null);
    request.input('latitude',    sql.Float,             typeof location?.latitude  === 'number' ? location.latitude  : null);
    request.input('longitude',   sql.Float,             typeof location?.longitude === 'number' ? location.longitude : null);
    request.input('locationJson',sql.NVarChar(sql.MAX), location ? JSON.stringify(location) : null);
    request.input('mediaJson',   sql.NVarChar(sql.MAX), mediaJson);
    request.input('videoUrl',    sql.NVarChar(sql.MAX), videoUrl);
    request.input('severity',    sql.NVarChar(50),      null);

    const result = await request.query(`
      INSERT INTO reports (
        user_id, source, title, description, address, latitude, longitude,
        location, media, media_urls, video_url, severity
      )
      OUTPUT INSERTED.*
      VALUES (
        @userId, @source, @title, @description, @address, @latitude, @longitude,
        @locationJson, @mediaJson, @mediaJson, @videoUrl, @severity
      )
    `);

    return res.json({ report: result.recordset[0], message: 'Incident report created' });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── POST /mobile/help ──────────────────────────────────────────────────────────
exports.mobileRequestHelp = async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { location } = req.body;

    const pool    = await getPool();
    const userReq = pool.request();
    userReq.input('userId', sql.Int, req.user.userId);

    const userResult = await userReq.query(`
      SELECT id, first_name, last_name, phone, photo_url, date_of_birth, gender,
             emergency_contact, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
             medical_conditions, blood_type, chronic_disease, medical_notes, drug_allergies, current_medications,
             vehicle_number, vehicle_plate, vehicle_type, vehicle_color, vehicle_year, gps_enabled
      FROM users WHERE id = @userId
    `);

    const user = userResult.recordset[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!location || typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
      return res.status(400).json({ error: 'location with latitude and longitude is required' });
    }

    const request = pool.request();
    request.input('userId',             sql.Int,               req.user.userId);
    request.input('source',             sql.NVarChar(50),      'mobile_emergency');
    request.input('title',              sql.NVarChar(255),     'Emergency help request');
    request.input('description',        sql.NVarChar(sql.MAX), 'User requested emergency help');
    request.input('address',            sql.NVarChar(sql.MAX), location.address || null);
    request.input('latitude',           sql.Float,             location.latitude);
    request.input('longitude',          sql.Float,             location.longitude);
    request.input('locationJson',       sql.NVarChar(sql.MAX), JSON.stringify(location));
    request.input('requesterSnapshot',  sql.NVarChar(sql.MAX), JSON.stringify({ requester: user }));
    request.input('severity',           sql.NVarChar(50),      'critical');

    const result = await request.query(`
      INSERT INTO reports (
        user_id, source, title, description, address, latitude, longitude,
        location, ai_results, requester_snapshot, severity
      )
      OUTPUT INSERTED.*
      VALUES (
        @userId, @source, @title, @description, @address, @latitude, @longitude,
        @locationJson, NULL, @requesterSnapshot, @severity
      )
    `);

    return res.json({
      message: 'Help request sent',
      report:  result.recordset[0],
      userInfo: {
        firstName:      user.first_name,
        lastName:       user.last_name,
        phone:          user.phone,
        emergencyContact: user.emergency_contact_phone || user.emergency_contact,
      },
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── GET /mobile/reports ────────────────────────────────────────────────────────
exports.getMobileReports = async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('userId', sql.Int, req.user.userId);

    const result = await request.query(`
      SELECT id, source, title, description, address, latitude, longitude,
             location, media, media_urls, video_url, severity, status, created_at
      FROM reports
      WHERE user_id = @userId
      ORDER BY created_at DESC
    `);

    return res.json({ reports: result.recordset });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
