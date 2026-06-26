'use strict';
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../db');

const JWT_SECRET       = process.env.JWT_SECRET || 'dev';
const ALLOWED_STATUSES = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'];

// ─── Auth helper ──────────────────────────────────────────────────────────────
function getAuthenticatedDriverId(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token   = authHeader.replace('Bearer ', '');
    const payload = jwt.verify(token, JWT_SECRET);
    return payload.userId || null;
  } catch { return null; }
}

// ─── Medical helpers ──────────────────────────────────────────────────────────
function splitChronicDiseases(user) {
  // Try medical_conditions JSON first
  try {
    const mc = typeof user.medical_conditions === 'string'
      ? JSON.parse(user.medical_conditions)
      : user.medical_conditions;
    if (Array.isArray(mc?.chronicDiseases)) return mc.chronicDiseases;
    if (mc?.chronicDisease) {
      return String(mc.chronicDisease).split(',').map((s) => s.trim()).filter(Boolean);
    }
  } catch { /* fall through */ }

  const raw = user.chronic_disease || '';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

function getMedicalConditions(user) {
  try {
    const mc = typeof user.medical_conditions === 'string'
      ? JSON.parse(user.medical_conditions)
      : (user.medical_conditions || {});
    return mc;
  } catch { return {}; }
}

function hasEmergencyProfile(user) {
  const mc = getMedicalConditions(user);
  return Boolean(
    (user.blood_type || mc.bloodType) &&
    (user.emergency_contact_phone || user.emergency_contact) &&
    (user.emergency_contact_name  || user.emergency_contact_relationship)
  );
}

function hasAcceptedConsent(user) {
  let steps = [];
  try { steps = JSON.parse(user.completed_steps || '[]'); } catch { /* ignore */ }
  return Boolean(user.account_activated || steps.includes('step4'));
}

// ─── Response mapper ──────────────────────────────────────────────────────────
function toAlertResponse(alert, user) {
  const mc        = getMedicalConditions(user);
  const latitude  = alert.latitude  == null ? null : Number(alert.latitude);
  const longitude = alert.longitude == null ? null : Number(alert.longitude);

  return {
    id:          alert.id,
    driverId:    alert.driver_id,
    vehicleId:   alert.vehicle_id,
    requestType: alert.request_type,
    alertType:   alert.alert_type,
    source:      alert.source,
    status:      alert.status,
    createdAt:   alert.created_at,
    resolvedAt:  alert.resolved_at,
    notes:       alert.notes,
    description: alert.description,
    photoUrl:    alert.photo_url,
    reporterName: alert.reporter_name,
    reporterPhone: alert.reporter_phone,
    driver: {
      fullName:    `${user.first_name || ''} ${user.last_name || ''}`.trim(),
      phoneNumber: user.phone,
    },
    vehicle: {
      plateNumber:       alert.plate_number || user.vehicle_plate || user.vehicle_number,
      vehicleType:       user.vehicle_type,
      vehicleColor:      user.vehicle_color,
      manufacturingYear: user.vehicle_year,
    },
    medical: {
      bloodType:          user.blood_type         || mc.bloodType          || null,
      chronicDiseases:    splitChronicDiseases(user),
      drugAllergies:      user.drug_allergies      || mc.drugAllergies      || null,
      currentMedications: user.current_medications || mc.currentMedications || null,
      medicalNotes:       user.medical_notes        || mc.otherNotes         || null,
    },
    emergencyContact: {
      contactName:  user.emergency_contact_name,
      contactPhone: user.emergency_contact_phone || user.emergency_contact,
      relationship: user.emergency_contact_relationship,
    },
    location: { latitude, longitude },
  };
}

// ─── DB helpers ───────────────────────────────────────────────────────────────
const DRIVER_SELECT = `
  SELECT id, first_name, last_name, phone,
         emergency_contact, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
         medical_conditions, blood_type, chronic_disease, medical_notes, drug_allergies, current_medications,
         vehicle_number, vehicle_plate, vehicle_type, vehicle_color, vehicle_year,
         gps_enabled, completed_steps, account_activated
  FROM users
`;

async function findDriver(driverId) {
  const pool    = await getPool();
  const request = pool.request();
  request.input('driverId', sql.Int, driverId);
  const result = await request.query(DRIVER_SELECT + 'WHERE id = @driverId');
  return result.recordset[0] || null;
}

async function findDriverByPhone(phoneNumber) {
  const pool    = await getPool();
  const request = pool.request();
  request.input('phone', sql.NVarChar(50), phoneNumber);
  const result = await request.query(DRIVER_SELECT + 'WHERE phone = @phone');
  return result.recordset[0] || null;
}

// ── POST /api/emergency-alerts ────────────────────────────────────────────────
exports.createEmergencyAlert = async (req, res) => {
  const authDriverId = getAuthenticatedDriverId(req);
  const driverId     = authDriverId || req.body.driverId;
  const phoneNumber  = req.body.phoneNumber;
  const plateNumber  = String(req.body.plateNumber || '').trim();
  const latitude     = req.body.latitude  ?? null;
  const longitude    = req.body.longitude ?? null;

  if (!driverId && !phoneNumber) {
    return res.status(400).json({
      success: false,
      message: 'driverId or phoneNumber is required when no valid Authorization token is provided',
      error:   { code: 'DRIVER_ID_REQUIRED' },
    });
  }
  if (!plateNumber) {
    return res.status(400).json({
      success: false,
      message: 'plateNumber is required',
      error:   { code: 'PLATE_NUMBER_REQUIRED' },
    });
  }

  const user = driverId ? await findDriver(driverId) : await findDriverByPhone(phoneNumber);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Driver not found',
      error:   { code: 'DRIVER_NOT_FOUND' },
    });
  }

  const registeredPlate = user.vehicle_plate || user.vehicle_number;
  if (!registeredPlate || registeredPlate.trim().toLowerCase() !== plateNumber.toLowerCase()) {
    return res.status(404).json({
      success: false,
      message: 'Vehicle not registered for this driver',
      error:   { code: 'VEHICLE_NOT_REGISTERED' },
    });
  }

  if (!hasEmergencyProfile(user)) {
    return res.status(400).json({
      success: false,
      message: 'Emergency profile incomplete',
      error:   { code: 'EMERGENCY_PROFILE_INCOMPLETE' },
    });
  }

  if (!hasAcceptedConsent(user)) {
    return res.status(403).json({
      success: false,
      message: 'Privacy consent has not been accepted',
      error:   { code: 'CONSENT_NOT_ACCEPTED' },
    });
  }

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('driverId',    sql.Int,   user.id);
    request.input('plateNumber', sql.NVarChar(100), registeredPlate);
    request.input('latitude',    sql.Float, latitude);
    request.input('longitude',   sql.Float, longitude);

    const insertResult = await request.query(`
      INSERT INTO emergency_alerts (driver_id, plate_number, request_type, source, status, latitude, longitude)
      OUTPUT INSERTED.*
      VALUES (@driverId, @plateNumber, 'INSTANT_EMERGENCY_ALERT', 'EIS_DRIVER_APP', 'PENDING', @latitude, @longitude)
    `);

    return res.status(201).json({
      success: true,
      message: 'Emergency alert created successfully',
      alert:   toAlertResponse(insertResult.recordset[0], user),
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ── GET /api/emergency-alerts ─────────────────────────────────────────────────
exports.getEmergencyAlerts = async (req, res) => {
  const status = req.query.status ? String(req.query.status).toUpperCase() : null;

  if (status && !ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid status filter',
      error:   { code: 'INVALID_STATUS' },
    });
  }

  try {
    const pool    = await getPool();
    const request = pool.request();

    let whereClause = '';
    if (status) {
      request.input('status', sql.NVarChar(50), status);
      whereClause = 'WHERE ea.status = @status';
    }

    const result = await request.query(`
      SELECT TOP 100
        ea.*,
        u.first_name, u.last_name, u.phone,
        u.emergency_contact, u.emergency_contact_name,
        u.emergency_contact_phone, u.emergency_contact_relationship,
        u.medical_conditions, u.blood_type, u.chronic_disease,
        u.medical_notes, u.drug_allergies, u.current_medications,
        u.vehicle_number, u.vehicle_plate, u.vehicle_type, u.vehicle_color, u.vehicle_year,
        u.gps_enabled, u.completed_steps, u.account_activated
      FROM emergency_alerts ea
      LEFT JOIN users u ON u.id = ea.driver_id
      ${whereClause}
      ORDER BY ea.created_at DESC
    `);

    const alerts = result.recordset.map((row) => toAlertResponse(row, row));
    return res.json({
      success: true,
      message: 'Emergency alerts loaded successfully',
      alerts,
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ── PUT /api/emergency-alerts/:id/status ──────────────────────────────────────
exports.updateEmergencyAlertStatus = async (req, res) => {
  const id     = Number(req.params.id);
  const status = String(req.body.status || '').toUpperCase();

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid alert id is required',
      error:   { code: 'INVALID_ALERT_ID' },
    });
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid status',
      error:   { code: 'INVALID_STATUS' },
    });
  }

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('status',      sql.NVarChar(50), status);
    request.input('alertId',     sql.Int,          id);
    // resolvedAt: set when RESOLVED or CANCELLED, clear otherwise
    const isResolved = status === 'RESOLVED' || status === 'CANCELLED';
    request.input('isResolved',  sql.Bit, isResolved ? 1 : 0);

    const result = await request.query(`
      UPDATE emergency_alerts
      SET status      = @status,
          resolved_at = CASE WHEN @isResolved = 1 THEN COALESCE(resolved_at, SYSDATETIMEOFFSET()) ELSE NULL END,
          updated_at  = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.*
      WHERE id = @alertId
    `);

    const alert = result.recordset[0];
    if (!alert) {
      return res.status(404).json({
        success: false,
        message: 'Emergency alert not found',
        error:   { code: 'ALERT_NOT_FOUND' },
      });
    }

    const user = await findDriver(alert.driver_id);
    return res.json({
      success: true,
      message: 'Emergency alert status updated successfully',
      alert:   toAlertResponse(alert, user),
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
