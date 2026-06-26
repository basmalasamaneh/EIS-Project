'use strict';
const { getPool, sql } = require('../db');
const { uploadFile }   = require('../services/storageService');

// ── POST /reports (admin / AI reports) ────────────────────────────────────────
exports.createReport = async (req, res) => {
  const { location, media, mediaUrls, source, description, aiResults, severity, title } = req.body;
  const reportMedia = mediaUrls || media;
  if (!reportMedia || reportMedia.length === 0) {
    return res.status(400).json({ error: 'media required' });
  }
  if (!source) return res.status(400).json({ error: 'source is required' });
  if (!['mobile', 'ai', 'mobile_emergency'].includes(source)) {
    return res.status(400).json({ error: 'invalid source' });
  }

  try {
    const userId      = req.user ? req.user.userId : null;
    const mediaJson   = JSON.stringify(reportMedia);
    const videoUrl    = reportMedia.find(
      (item) => item.type === 'video' || item.mimetype?.startsWith?.('video/')
    )?.url || null;
    const locationJson = location ? JSON.stringify(location) : null;
    const aiJson       = aiResults ? JSON.stringify(aiResults) : null;
    const peopleJson   = JSON.stringify(aiResults?.detectedPeople || []);

    const pool    = await getPool();
    const request = pool.request();
    request.input('userId',             sql.Int,               userId);
    request.input('source',             sql.NVarChar(50),      source);
    request.input('title',              sql.NVarChar(255),     title || description || 'Emergency incident');
    request.input('description',        sql.NVarChar(sql.MAX), description || null);
    request.input('address',            sql.NVarChar(sql.MAX), location?.address || null);
    request.input('latitude',           sql.Float,             typeof location?.latitude  === 'number' ? location.latitude  : null);
    request.input('longitude',          sql.Float,             typeof location?.longitude === 'number' ? location.longitude : null);
    request.input('locationJson',       sql.NVarChar(sql.MAX), locationJson);
    request.input('mediaJson',          sql.NVarChar(sql.MAX), mediaJson);
    request.input('videoUrl',           sql.NVarChar(sql.MAX), videoUrl);
    request.input('aiJson',             sql.NVarChar(sql.MAX), aiJson);
    request.input('damageEstimate',     sql.NVarChar(sql.MAX), aiResults?.damageEstimate || null);
    request.input('confidence',         sql.Decimal(18, 4),    aiResults?.confidence     ?? null);
    request.input('detectedPeople',     sql.NVarChar(sql.MAX), peopleJson);
    request.input('severity',           sql.NVarChar(50),      severity || null);

    const result = await request.query(`
      INSERT INTO reports (
        user_id, source, title, description, address, latitude, longitude,
        location, media, media_urls, video_url,
        ai_results, damage_estimate, accident_confidence, detected_people, severity
      )
      OUTPUT INSERTED.*
      VALUES (
        @userId, @source, @title, @description, @address, @latitude, @longitude,
        @locationJson, @mediaJson, @mediaJson, @videoUrl,
        @aiJson, @damageEstimate, @confidence, @detectedPeople, @severity
      )
    `);

    return res.json({ report: result.recordset[0] });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── POST /reports/ai ───────────────────────────────────────────────────────────
exports.createAiReport = async (req, res) => {
  const { videoUrl, videoPath, location, damageEstimate, severity, confidence, detectedPeople, description } = req.body;
  if (!videoUrl && !videoPath) {
    return res.status(400).json({ error: 'videoUrl or videoPath is required' });
  }

  try {
    const media      = [{ type: 'video', url: videoUrl || null, path: videoPath || null }];
    const aiResults  = { damageEstimate: damageEstimate || null, confidence: confidence ?? null, detectedPeople: detectedPeople || [] };
    const mediaJson  = JSON.stringify(media);
    const aiJson     = JSON.stringify(aiResults);
    const peopleJson = JSON.stringify(detectedPeople || []);

    const pool    = await getPool();
    const request = pool.request();
    request.input('source',         sql.NVarChar(50),      'ai');
    request.input('title',          sql.NVarChar(255),     description || 'AI accident detection report');
    request.input('description',    sql.NVarChar(sql.MAX), description || 'AI accident detection report');
    request.input('address',        sql.NVarChar(sql.MAX), location?.address || null);
    request.input('latitude',       sql.Float,             typeof location?.latitude  === 'number' ? location.latitude  : null);
    request.input('longitude',      sql.Float,             typeof location?.longitude === 'number' ? location.longitude : null);
    request.input('locationJson',   sql.NVarChar(sql.MAX), location ? JSON.stringify(location) : null);
    request.input('mediaJson',      sql.NVarChar(sql.MAX), mediaJson);
    request.input('videoUrl',       sql.NVarChar(sql.MAX), videoUrl || null);
    request.input('aiJson',         sql.NVarChar(sql.MAX), aiJson);
    request.input('damageEstimate', sql.NVarChar(sql.MAX), damageEstimate || null);
    request.input('confidence',     sql.Decimal(18, 4),    confidence ?? null);
    request.input('peopleJson',     sql.NVarChar(sql.MAX), peopleJson);
    request.input('severity',       sql.NVarChar(50),      severity || null);

    const result = await request.query(`
      INSERT INTO reports (
        source, title, description, address, latitude, longitude,
        location, media, media_urls, video_url,
        ai_results, damage_estimate, accident_confidence, detected_people, severity
      )
      OUTPUT INSERTED.*
      VALUES (
        @source, @title, @description, @address, @latitude, @longitude,
        @locationJson, @mediaJson, @mediaJson, @videoUrl,
        @aiJson, @damageEstimate, @confidence, @peopleJson, @severity
      )
    `);

    return res.status(201).json({ report: result.recordset[0] });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── GET /reports ───────────────────────────────────────────────────────────────
exports.listReports = async (req, res) => {
  try {
    const pool   = await getPool();
    const result = await pool.request().query(
      'SELECT TOP 100 * FROM reports ORDER BY created_at DESC'
    );
    return res.json({ reports: result.recordset });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
