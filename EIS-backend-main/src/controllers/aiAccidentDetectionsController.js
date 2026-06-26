'use strict';
const { getPool, sql } = require('../db');
const { buildRequesterSnapshot, findAccidentDriver } = require('../services/accidentDriverLinkingService');

const AI_API_KEY = process.env.AI_INGEST_API_KEY || 'change-this-secret-key';
const PUBLIC_BACKEND_URL = process.env.PUBLIC_BACKEND_URL || 'http://localhost:4000';

exports.ingestDetection = async (req, res) => {
  // 1. Validate API Key
  const providedKey = req.headers['x-ai-api-key'];
  if (!providedKey || providedKey !== AI_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or missing x-ai-api-key' });
  }

  // 2. Validate Video
  if (!req.file) {
    return res.status(400).json({ error: 'video file is required' });
  }

  const {
    cameraId,
    locationName,
    latitude,
    longitude,
    confidence,
    severity,
    detectedAt,
    plateNumber,
    vehiclePlate,
    description,
    aiResults,
    detectedPeople,
    damageEstimate,
    accidentConfidence
  } = req.body;

  try {
    const pool = await getPool();

    // 3. Match registered driver by plate or latest active driver session.
    const accidentDriver = await findAccidentDriver({
      plateNumber,
      vehiclePlate,
      cameraId,
    });

    let requesterSnapshot = null;
    if (accidentDriver?.user) {
      requesterSnapshot = buildRequesterSnapshot(accidentDriver.user, {
        identifiedBy: accidentDriver.identifiedBy,
        confidence: accidentDriver.confidence,
        driverSessionId: accidentDriver.session?.id,
      });
    }

    // 4. Construct Data for Reports Table
    const videoUrl = `${PUBLIC_BACKEND_URL}/uploads/accidents/${req.file.filename}`;
    const locationJson = JSON.stringify({
      cameraId,
      plateNumber: vehiclePlate || plateNumber || null,
      address: locationName,
      latitude: parseFloat(latitude) || null,
      longitude: parseFloat(longitude) || null
    });
    
    // Fallback parsing for JSON strings sent from AI script
    let aiResParsed = null;
    try { aiResParsed = JSON.parse(aiResults); } catch (e) {}
    let peopleParsed = null;
    try { peopleParsed = JSON.parse(detectedPeople); } catch (e) {}

    const mediaJson = JSON.stringify([{ type: 'video', url: videoUrl }]);
    const aiJson = JSON.stringify(aiResParsed || { cameraId });
    const peopleJson = JSON.stringify(peopleParsed || []);
    const reqSnapshotJson = requesterSnapshot ? JSON.stringify(requesterSnapshot) : null;

    const request = pool.request();
    request.input('source', sql.NVarChar, 'ai');
    request.input('title', sql.NVarChar, 'AI Detected Accident');
    request.input('description', sql.NVarChar, description || 'AI detected a vehicle collision.');
    request.input('address', sql.NVarChar, locationName || null);
    request.input('latitude', sql.Float, parseFloat(latitude) || null);
    request.input('longitude', sql.Float, parseFloat(longitude) || null);
    request.input('locationJson', sql.NVarChar, locationJson);
    request.input('mediaJson', sql.NVarChar, mediaJson);
    request.input('videoUrl', sql.NVarChar, videoUrl);
    request.input('aiJson', sql.NVarChar, aiJson);
    request.input('damageEstimate', sql.NVarChar, damageEstimate || null);
    request.input('confidence', sql.Decimal(18, 4), parseFloat(accidentConfidence) || parseFloat(confidence) || null);
    request.input('detectedPeople', sql.NVarChar, peopleJson);
    request.input('requesterSnapshot', sql.NVarChar, reqSnapshotJson);
    request.input('severity', sql.NVarChar, severity || 'MODERATE');
    request.input('status', sql.NVarChar, 'PENDING');
    request.input('matchedDriverId', sql.Int, accidentDriver?.user?.id || null);
    request.input('driverSessionId', sql.Int, accidentDriver?.session?.id || null);
    request.input('reportPlateNumber', sql.NVarChar(100), vehiclePlate || plateNumber || null);
    request.input('cameraId', sql.NVarChar(100), cameraId || null);
    request.input('driverMatchConfidence', sql.Decimal(18, 4), accidentDriver?.confidence == null ? null : Number(accidentDriver.confidence));
    request.input('driverIdentifiedBy', sql.NVarChar(50), accidentDriver?.identifiedBy || null);
    
    // 5. Insert Report
    const reportResult = await request.query(`
      INSERT INTO reports (
        source, title, description, address, latitude, longitude,
        location, media, media_urls, video_url,
        ai_results, damage_estimate, accident_confidence, detected_people,
        requester_snapshot, severity, status,
        matched_driver_id, driver_session_id, plate_number, camera_id,
        driver_match_confidence, driver_identified_by
      )
      OUTPUT INSERTED.id
      VALUES (
        @source, @title, @description, @address, @latitude, @longitude,
        @locationJson, @mediaJson, @mediaJson, @videoUrl,
        @aiJson, @damageEstimate, @confidence, @detectedPeople,
        @requesterSnapshot, @severity, @status,
        @matchedDriverId, @driverSessionId, @reportPlateNumber, @cameraId,
        @driverMatchConfidence, @driverIdentifiedBy
      )
    `);

    const reportId = reportResult.recordset[0].id;

    // 6. Insert Dispatch
    await pool.request()
      .input('reportId', sql.Int, reportId)
      .input('agency', sql.NVarChar, 'ambulance')
      .input('status', sql.NVarChar, 'PENDING')
      .query(`
        INSERT INTO dispatches (report_id, agency, status)
        VALUES (@reportId, @agency, @status)
      `);

    return res.status(201).json({
      success: true,
      message: 'Accident detection processed successfully',
      data: {
        reportId,
        videoUrl,
        driverMatched: !!requesterSnapshot,
        matchedDriverId: accidentDriver?.user?.id || null,
        driverSessionId: accidentDriver?.session?.id || null,
        driverIdentifiedBy: accidentDriver?.identifiedBy || null,
        matchConfidence: accidentDriver?.confidence || null,
      }
    });

  } catch (error) {
    console.error('AI Ingest Error:', error);
    return res.status(500).json({ error: error.message });
  }
};
