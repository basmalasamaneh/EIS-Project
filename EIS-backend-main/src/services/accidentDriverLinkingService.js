'use strict';

const { getPool, sql } = require('../db');

async function findAccidentDriver({ plateNumber = null, vehiclePlate = null, cameraId = null }) {
  const plate = normalizePlate(vehiclePlate || plateNumber);

  if (plate) {
    const byPlate = await findUserByPlate(plate);
    if (byPlate) {
      return {
        user: byPlate,
        session: null,
        identifiedBy: 'PLATE_NUMBER',
        confidence: null,
      };
    }
  }

  if (cameraId) {
    const byCameraSession = await findLatestActiveSession({ cameraId });
    if (byCameraSession?.user) {
      return {
        user: byCameraSession.user,
        session: byCameraSession.session,
        identifiedBy: 'FACE_RECOGNITION',
        confidence: byCameraSession.session.confidence,
      };
    }
  }

  if (plate) {
    const byPlateSession = await findLatestActiveSession({ vehiclePlate: plate });
    if (byPlateSession?.user) {
      return {
        user: byPlateSession.user,
        session: byPlateSession.session,
        identifiedBy: 'FACE_RECOGNITION',
        confidence: byPlateSession.session.confidence,
      };
    }
  }

  return null;
}

async function findUserByPlate(plateNumber) {
  const pool = await getPool();
  const result = await pool.request()
    .input('plate', sql.NVarChar(100), plateNumber)
    .query(`
      SELECT TOP 1 *
      FROM users
      WHERE vehicle_plate = @plate OR vehicle_number = @plate
      ORDER BY updated_at DESC
    `);

  return result.recordset[0] || null;
}

async function findLatestActiveSession({ cameraId = null, vehiclePlate = null }) {
  const pool = await getPool();
  const request = pool.request()
    .input('cameraId', sql.NVarChar(100), cameraId)
    .input('vehiclePlate', sql.NVarChar(100), vehiclePlate);

  const result = await request.query(`
    SELECT TOP 1
      s.id AS sessionId,
      s.confidence,
      s.camera_id AS cameraId,
      s.vehicle_plate AS sessionVehiclePlate,
      s.captured_at AS capturedAt,
      u.*
    FROM driver_sessions s
    INNER JOIN users u ON u.id = s.user_id
    WHERE s.status = 'ACTIVE'
      AND (s.expires_at IS NULL OR s.expires_at >= SYSDATETIMEOFFSET())
      AND (
        (@cameraId IS NOT NULL AND s.camera_id = @cameraId)
        OR (@vehiclePlate IS NOT NULL AND s.vehicle_plate = @vehiclePlate)
      )
    ORDER BY s.captured_at DESC
  `);

  const row = result.recordset[0];
  if (!row) {
    return null;
  }

  return {
    session: {
      id: row.sessionId,
      confidence: row.confidence == null ? null : Number(row.confidence),
      cameraId: row.cameraId,
      vehiclePlate: row.sessionVehiclePlate,
      capturedAt: row.capturedAt,
    },
    user: row,
  };
}

function buildRequesterSnapshot(user, metadata = {}) {
  if (!user) {
    return null;
  }

  const consentAccepted = hasConsent(user);
  const snapshot = {
    fullName: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
    phone: user.phone,
    vehiclePlate: user.vehicle_plate || user.vehicle_number,
    vehicleType: user.vehicle_type,
    vehicleColor: user.vehicle_color,
    vehicleYear: user.vehicle_year,
    consentAccepted,
    identifiedBy: metadata.identifiedBy || null,
    matchConfidence: metadata.confidence ?? null,
    driverSessionId: metadata.driverSessionId || null,
  };

  if (!consentAccepted) {
    snapshot.consentNote = 'Privacy consent not accepted. Medical data is not included.';
    return snapshot;
  }

  return {
    ...snapshot,
    bloodType: user.blood_type,
    chronicDiseases: user.chronic_disease,
    drugAllergies: user.drug_allergies,
    currentMedications: user.current_medications,
    medicalNotes: user.medical_notes,
    emergencyContactName: user.emergency_contact_name,
    emergencyContactPhone: user.emergency_contact_phone || user.emergency_contact,
    emergencyContactRelationship: user.emergency_contact_relationship,
  };
}

function hasConsent(user) {
  if (user.account_activated || user.gps_enabled) {
    return true;
  }

  try {
    const steps = JSON.parse(user.completed_steps || '[]');
    return Array.isArray(steps) && steps.includes('step4');
  } catch {
    return false;
  }
}

function normalizePlate(value) {
  return value ? String(value).trim() : null;
}

module.exports = {
  buildRequesterSnapshot,
  findAccidentDriver,
  findLatestActiveSession,
  findUserByPlate,
};
