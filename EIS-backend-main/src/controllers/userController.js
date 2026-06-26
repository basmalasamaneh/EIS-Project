'use strict';
const { getPool, sql } = require('../db');

/** Parse completed_steps JSON string → JS array */
function parseSteps(raw) {
  try {
    const p = JSON.parse(raw || '[]');
    return Array.isArray(p) ? p : [];
  } catch { return []; }
}

function normalizeUser(user) {
  if (!user) return user;
  user.completed_steps = parseSteps(user.completed_steps);
  return user;
}

// ── GET /users/me ─────────────────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('userId', sql.Int, req.user.userId);

    const result = await request.query(`
      SELECT id, first_name, last_name, phone, photo_path, photo_url, dob, date_of_birth, gender,
             emergency_contact, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
             medical_conditions, blood_type, chronic_disease, medical_notes, drug_allergies, current_medications,
             vehicle_number, vehicle_plate, vehicle_type, vehicle_color, vehicle_year, gps_enabled,
             completed_steps, account_activated, created_at, updated_at
      FROM users
      WHERE id = @userId
    `);

    const user = normalizeUser(result.recordset[0]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── PUT /users/me ─────────────────────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
  const {
    firstName, lastName, dob, dateOfBirth, gender,
    emergencyContact, emergencyContactName, emergencyContactPhone, emergencyContactRelationship,
    bloodType, chronicDisease, medicalConditions, medicalNotes, otherNotes,
    drugAllergies, currentMedications,
    vehicleNumber, vehiclePlate, vehicleType, vehicleColor, vehicleYear,
    gpsEnabled
  } = req.body;

  try {
    const medicalData = medicalConditions || {
      bloodType:          bloodType          || null,
      chronicDisease:     chronicDisease     || null,
      otherNotes:         medicalNotes || otherNotes || null,
      drugAllergies:      drugAllergies      || null,
      currentMedications: currentMedications || null,
    };

    const dateValue    = dob || dateOfBirth;
    const contactPhone = emergencyContactPhone || emergencyContact;
    const plate        = vehiclePlate || vehicleNumber;

    const hasMedical = (
      medicalConditions || bloodType || chronicDisease ||
      medicalNotes || otherNotes || drugAllergies || currentMedications
    );

    const pool    = await getPool();
    const request = pool.request();
    request.input('firstName',                    sql.NVarChar(255),     firstName          || null);
    request.input('lastName',                     sql.NVarChar(255),     lastName           || null);
    request.input('dateValue',                    sql.Date,              dateValue ? new Date(dateValue) : null);
    request.input('gender',                       sql.NVarChar(50),      gender             || null);
    request.input('contactPhone',                 sql.NVarChar(255),     contactPhone       || null);
    request.input('emergencyContactName',         sql.NVarChar(255),     emergencyContactName          || null);
    request.input('emergencyContactRelationship', sql.NVarChar(100),     emergencyContactRelationship  || null);
    request.input('medicalConditions',            sql.NVarChar(sql.MAX), hasMedical ? JSON.stringify(medicalData) : null);
    request.input('bloodType',                    sql.NVarChar(10),      bloodType          || null);
    request.input('chronicDisease',               sql.NVarChar(sql.MAX), chronicDisease     || null);
    request.input('medicalNotes',                 sql.NVarChar(sql.MAX), medicalNotes || otherNotes || null);
    request.input('drugAllergies',                sql.NVarChar(sql.MAX), drugAllergies      || null);
    request.input('currentMedications',           sql.NVarChar(sql.MAX), currentMedications || null);
    request.input('plate',                        sql.NVarChar(100),     plate              || null);
    request.input('vehicleType',                  sql.NVarChar(255),     vehicleType        || null);
    request.input('vehicleColor',                 sql.NVarChar(100),     vehicleColor       || null);
    request.input('vehicleYear',                  sql.NVarChar(20),      vehicleYear        || null);
    request.input('gpsEnabled',                   sql.Bit,               typeof gpsEnabled === 'boolean' ? (gpsEnabled ? 1 : 0) : null);
    request.input('userId',                       sql.Int,               req.user.userId);

    const result = await request.query(`
      UPDATE users
      SET first_name                     = COALESCE(@firstName,                    first_name),
          last_name                      = COALESCE(@lastName,                     last_name),
          dob                            = COALESCE(@dateValue,                    dob),
          date_of_birth                  = COALESCE(@dateValue,                    date_of_birth),
          gender                         = COALESCE(@gender,                       gender),
          emergency_contact              = COALESCE(@contactPhone,                 emergency_contact),
          emergency_contact_phone        = COALESCE(@contactPhone,                 emergency_contact_phone),
          emergency_contact_name         = COALESCE(@emergencyContactName,         emergency_contact_name),
          emergency_contact_relationship = COALESCE(@emergencyContactRelationship, emergency_contact_relationship),
          medical_conditions             = COALESCE(@medicalConditions,            medical_conditions),
          blood_type                     = COALESCE(@bloodType,                    blood_type),
          chronic_disease                = COALESCE(@chronicDisease,               chronic_disease),
          medical_notes                  = COALESCE(@medicalNotes,                 medical_notes),
          drug_allergies                 = COALESCE(@drugAllergies,                drug_allergies),
          current_medications            = COALESCE(@currentMedications,           current_medications),
          vehicle_number                 = COALESCE(@plate,                        vehicle_number),
          vehicle_plate                  = COALESCE(@plate,                        vehicle_plate),
          vehicle_type                   = COALESCE(@vehicleType,                  vehicle_type),
          vehicle_color                  = COALESCE(@vehicleColor,                 vehicle_color),
          vehicle_year                   = COALESCE(@vehicleYear,                  vehicle_year),
          gps_enabled                    = COALESCE(@gpsEnabled,                   gps_enabled),
          updated_at                     = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.id, INSERTED.first_name, INSERTED.last_name, INSERTED.phone,
             INSERTED.photo_path, INSERTED.photo_url, INSERTED.dob, INSERTED.date_of_birth, INSERTED.gender,
             INSERTED.emergency_contact, INSERTED.emergency_contact_name,
             INSERTED.emergency_contact_phone, INSERTED.emergency_contact_relationship,
             INSERTED.medical_conditions, INSERTED.blood_type, INSERTED.chronic_disease,
             INSERTED.medical_notes, INSERTED.drug_allergies, INSERTED.current_medications,
             INSERTED.vehicle_number, INSERTED.vehicle_plate, INSERTED.vehicle_type,
             INSERTED.vehicle_color, INSERTED.vehicle_year, INSERTED.gps_enabled,
             INSERTED.completed_steps, INSERTED.account_activated,
             INSERTED.created_at, INSERTED.updated_at
      WHERE id = @userId
    `);

    const user = normalizeUser(result.recordset[0]);
    return res.json({ user });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
