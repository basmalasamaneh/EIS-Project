'use strict';
const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const { getPool, sql } = require('../db');
const { uploadFile }   = require('../services/storageService');

const JWT_SECRET = process.env.JWT_SECRET || 'dev';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Parse completed_steps from DB (stored as JSON string) → JS array */
function parseSteps(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Add a step to the steps array (no duplicates) and return JSON string */
function addStep(raw, step) {
  const steps = parseSteps(raw);
  if (!steps.includes(step)) steps.push(step);
  return JSON.stringify(steps);
}

/** Re-attach completed_steps as a real JS array on the returned user object */
function normalizeUser(user) {
  if (!user) return user;
  user.completed_steps = parseSteps(user.completed_steps);
  return user;
}

// ── Step 1: Basic registration ────────────────────────────────────────────────
exports.mobileRegisterStep1 = async (req, res) => {
  const { firstName, lastName, phone, password, passwordConfirm } = req.body;
  if (!firstName || !lastName || !phone || !password || !passwordConfirm) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (password !== passwordConfirm) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  try {
    const hashedPassword  = await bcrypt.hash(password, 10);
    const completedSteps  = JSON.stringify(['step1']);

    const pool    = await getPool();
    const request = pool.request();
    request.input('firstName',      sql.NVarChar(255),      firstName);
    request.input('lastName',       sql.NVarChar(255),      lastName);
    request.input('phone',          sql.NVarChar(50),       phone);
    request.input('passwordHash',   sql.NVarChar(sql.MAX),  hashedPassword);
    request.input('completedSteps', sql.NVarChar(sql.MAX),  completedSteps);

    const result = await request.query(`
      INSERT INTO users (first_name, last_name, phone, password_hash, completed_steps)
      OUTPUT INSERTED.id, INSERTED.first_name, INSERTED.last_name,
             INSERTED.phone, INSERTED.completed_steps
      VALUES (@firstName, @lastName, @phone, @passwordHash, @completedSteps)
    `);

    const user  = normalizeUser(result.recordset[0]);
    const token = jwt.sign({ userId: user.id, phone: user.phone }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ user, token, step: 'step1' });

  } catch (error) {
    if (error.number === 2627 || error.number === 2601) {
      return res.status(409).json({ error: 'Phone already registered' });
    }
    return res.status(500).json({ error: error.message });
  }
};

// ── Step 2: Photo upload ───────────────────────────────────────────────────────
exports.mobileRegisterStep2 = async (req, res) => {
  if (!req.file)  return res.status(400).json({ error: 'Photo is required' });
  if (!req.user)  return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { url } = await uploadFile(req.file, 'profile-photos');

    // Fetch current completed_steps then add step2
    const pool    = await getPool();
    const fetchReq = pool.request();
    fetchReq.input('userId', sql.Int, req.user.userId);
    const fetchResult = await fetchReq.query(
      'SELECT completed_steps FROM users WHERE id = @userId'
    );
    const currentSteps  = fetchResult.recordset[0]?.completed_steps || '[]';
    const updatedSteps  = addStep(currentSteps, 'step2');

    const updateReq = pool.request();
    updateReq.input('photoPath',       sql.NVarChar(sql.MAX), url);
    updateReq.input('completedSteps',  sql.NVarChar(sql.MAX), updatedSteps);
    updateReq.input('userId',          sql.Int,               req.user.userId);

    const result = await updateReq.query(`
      UPDATE users
      SET photo_path      = @photoPath,
          photo_url       = @photoPath,
          completed_steps = @completedSteps,
          updated_at      = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.id, INSERTED.first_name, INSERTED.last_name,
             INSERTED.phone, INSERTED.photo_path, INSERTED.photo_url,
             INSERTED.completed_steps
      WHERE id = @userId
    `);

    const user = normalizeUser(result.recordset[0]);
    return res.json({ user, step: 'step2', photoUrl: url });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── Step 3: Medical & personal info ──────────────────────────────────────────
exports.mobileRegisterStep3 = async (req, res) => {
  const {
    dob, dateOfBirth, gender,
    emergencyContact, emergencyContactName, emergencyContactPhone, emergencyContactRelationship,
    bloodType, chronicDisease, medicalNotes, otherNotes, drugAllergies, currentMedications,
    vehicleNumber, vehiclePlate, vehicleType, vehicleColor, vehicleYear
  } = req.body;

  const dateValue   = dob || dateOfBirth;
  const contactPhone = emergencyContactPhone || emergencyContact;
  const plate        = vehiclePlate || vehicleNumber;

  if (!dateValue || !gender || !contactPhone) {
    return res.status(400).json({ error: 'dateOfBirth, gender, and emergencyContactPhone are required' });
  }
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const medicalData = {
      bloodType:          bloodType         || null,
      chronicDisease:     chronicDisease    || null,
      otherNotes:         medicalNotes || otherNotes || null,
      drugAllergies:      drugAllergies     || null,
      currentMedications: currentMedications || null,
    };

    // Fetch current steps then add step3
    const pool     = await getPool();
    const fetchReq = pool.request();
    fetchReq.input('userId', sql.Int, req.user.userId);
    const fetchResult = await fetchReq.query(
      'SELECT completed_steps FROM users WHERE id = @userId'
    );
    const currentSteps = fetchResult.recordset[0]?.completed_steps || '[]';
    const updatedSteps = addStep(currentSteps, 'step3');

    const updateReq = pool.request();
    updateReq.input('dob',                          sql.DateTime2,        dateValue ? new Date(dateValue) : null);
    updateReq.input('dateOfBirth',                  sql.Date,             dateValue ? new Date(dateValue) : null);
    updateReq.input('gender',                       sql.NVarChar(50),     gender);
    updateReq.input('emergencyContact',             sql.NVarChar(255),    contactPhone);
    updateReq.input('emergencyContactName',         sql.NVarChar(255),    emergencyContactName || null);
    updateReq.input('emergencyContactPhone',        sql.NVarChar(50),     contactPhone);
    updateReq.input('emergencyContactRelationship', sql.NVarChar(100),    emergencyContactRelationship || null);
    updateReq.input('medicalConditions',            sql.NVarChar(sql.MAX), JSON.stringify(medicalData));
    updateReq.input('bloodType',                    sql.NVarChar(10),     bloodType || null);
    updateReq.input('chronicDisease',               sql.NVarChar(sql.MAX), chronicDisease || null);
    updateReq.input('medicalNotes',                 sql.NVarChar(sql.MAX), medicalNotes || otherNotes || null);
    updateReq.input('drugAllergies',                sql.NVarChar(sql.MAX), drugAllergies || null);
    updateReq.input('currentMedications',           sql.NVarChar(sql.MAX), currentMedications || null);
    updateReq.input('vehiclePlate',                 sql.NVarChar(100),    plate || null);
    updateReq.input('vehicleType',                  sql.NVarChar(255),    vehicleType || null);
    updateReq.input('vehicleColor',                 sql.NVarChar(100),    vehicleColor || null);
    updateReq.input('vehicleYear',                  sql.NVarChar(20),     vehicleYear || null);
    updateReq.input('completedSteps',               sql.NVarChar(sql.MAX), updatedSteps);
    updateReq.input('userId',                       sql.Int,              req.user.userId);

    const result = await updateReq.query(`
      UPDATE users
      SET dob                            = @dob,
          date_of_birth                  = @dateOfBirth,
          gender                         = @gender,
          emergency_contact              = @emergencyContact,
          emergency_contact_name         = @emergencyContactName,
          emergency_contact_phone        = @emergencyContactPhone,
          emergency_contact_relationship = @emergencyContactRelationship,
          medical_conditions             = @medicalConditions,
          blood_type                     = @bloodType,
          chronic_disease                = @chronicDisease,
          medical_notes                  = @medicalNotes,
          drug_allergies                 = @drugAllergies,
          current_medications            = @currentMedications,
          vehicle_number                 = @vehiclePlate,
          vehicle_plate                  = @vehiclePlate,
          vehicle_type                   = @vehicleType,
          vehicle_color                  = @vehicleColor,
          vehicle_year                   = @vehicleYear,
          completed_steps                = @completedSteps,
          updated_at                     = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.id, INSERTED.first_name, INSERTED.last_name, INSERTED.phone,
             INSERTED.photo_path, INSERTED.photo_url, INSERTED.dob, INSERTED.date_of_birth, INSERTED.gender,
             INSERTED.emergency_contact, INSERTED.emergency_contact_name,
             INSERTED.emergency_contact_phone, INSERTED.emergency_contact_relationship,
             INSERTED.medical_conditions, INSERTED.blood_type, INSERTED.chronic_disease,
             INSERTED.medical_notes, INSERTED.drug_allergies, INSERTED.current_medications,
             INSERTED.vehicle_number, INSERTED.vehicle_plate, INSERTED.vehicle_type,
             INSERTED.vehicle_color, INSERTED.vehicle_year, INSERTED.gps_enabled,
             INSERTED.completed_steps, INSERTED.account_activated
      WHERE id = @userId
    `);

    const user = normalizeUser(result.recordset[0]);
    return res.json({ user, step: 'step3' });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── Step 4: GPS enablement ────────────────────────────────────────────────────
exports.mobileRegisterStep4 = async (req, res) => {
  const { gpsEnabled } = req.body;
  if (gpsEnabled === undefined) {
    return res.status(400).json({ error: 'gpsEnabled is required' });
  }
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pool     = await getPool();
    const fetchReq = pool.request();
    fetchReq.input('userId', sql.Int, req.user.userId);
    const fetchResult = await fetchReq.query(
      'SELECT completed_steps FROM users WHERE id = @userId'
    );
    const currentSteps  = fetchResult.recordset[0]?.completed_steps || '[]';
    const updatedSteps  = addStep(currentSteps, 'step4');

    // Determine if account is now fully activated
    const stepsArray    = JSON.parse(updatedSteps);
    const requiredSteps = ['step1', 'step2', 'step3', 'step4'];
    const isComplete    = requiredSteps.every((s) => stepsArray.includes(s));

    const updateReq = pool.request();
    updateReq.input('gpsEnabled',      sql.Bit,               gpsEnabled ? 1 : 0);
    updateReq.input('accountActivated', sql.Bit,              isComplete ? 1 : 0);
    updateReq.input('completedSteps',  sql.NVarChar(sql.MAX), updatedSteps);
    updateReq.input('userId',          sql.Int,               req.user.userId);

    const result = await updateReq.query(`
      UPDATE users
      SET gps_enabled       = @gpsEnabled,
          account_activated = @accountActivated,
          completed_steps   = @completedSteps,
          updated_at        = SYSDATETIMEOFFSET()
      OUTPUT INSERTED.id, INSERTED.first_name, INSERTED.last_name, INSERTED.phone,
             INSERTED.photo_path, INSERTED.photo_url, INSERTED.dob, INSERTED.date_of_birth, INSERTED.gender,
             INSERTED.emergency_contact, INSERTED.emergency_contact_name,
             INSERTED.emergency_contact_phone, INSERTED.emergency_contact_relationship,
             INSERTED.medical_conditions, INSERTED.blood_type, INSERTED.chronic_disease,
             INSERTED.medical_notes, INSERTED.drug_allergies, INSERTED.current_medications,
             INSERTED.vehicle_number, INSERTED.vehicle_plate, INSERTED.vehicle_type,
             INSERTED.vehicle_color, INSERTED.vehicle_year, INSERTED.gps_enabled,
             INSERTED.completed_steps, INSERTED.account_activated
      WHERE id = @userId
    `);

    const user = normalizeUser(result.recordset[0]);
    if (!user) {
      return res.status(400).json({ error: 'Step already completed or user not found' });
    }
    return res.json({ user, step: 'step4', accountActivated: user.account_activated || isComplete });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ── Get registration status ────────────────────────────────────────────────────
exports.getMobileRegistrationStatus = async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pool    = await getPool();
    const request = pool.request();
    request.input('userId', sql.Int, req.user.userId);

    const result = await request.query(`
      SELECT id, first_name, last_name, phone, photo_path, photo_url, dob, date_of_birth, gender,
             emergency_contact, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
             medical_conditions, blood_type, chronic_disease, medical_notes, drug_allergies, current_medications,
             vehicle_number, vehicle_plate, vehicle_type, vehicle_color, vehicle_year,
             gps_enabled, completed_steps, account_activated
      FROM users
      WHERE id = @userId
    `);

    const user = normalizeUser(result.recordset[0]);
    return res.json({ user, completed_steps: user?.completed_steps || [] });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};
