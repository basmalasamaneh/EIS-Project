'use strict';

const { execFile } = require('child_process');
const path = require('path');
const { getPool, sql } = require('../db');

const FACE_MATCH_THRESHOLD = Number(process.env.FACE_MATCH_THRESHOLD || 0.6);
const PYTHON_BIN = process.env.PYTHON_BIN || 'python';

async function generateEmbedding(imagePath) {
  const scriptPath = path.join(__dirname, '../../scripts/generate_face_embedding.py');

  return new Promise((resolve, reject) => {
    execFile(PYTHON_BIN, [scriptPath, imagePath], { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
      const output = String(stdout || '').trim();
      let payload = null;
      try {
        payload = parseEmbeddingOutput(output);
      } catch (parseError) {
        return reject(
          new FaceEmbeddingError('EMBEDDING_SCRIPT_INVALID_OUTPUT', 'Face embedding script returned invalid JSON.', {
            stdout,
            stderr,
            parseError: parseError.message,
          })
        );
      }

      if (error && !payload) {
        return reject(
          new FaceEmbeddingError('EMBEDDING_SCRIPT_FAILED', error.message, {
            stderr,
          })
        );
      }

      if (!payload.success) {
        return reject(
          new FaceEmbeddingError(payload.error || 'EMBEDDING_GENERATION_FAILED', payload.message || 'Could not generate face embedding.', payload)
        );
      }

      return resolve(payload);
    });
  });
}

function parseEmbeddingOutput(output) {
  if (!output) {
    throw new Error('Embedding script returned empty output.');
  }

  try {
    return JSON.parse(output);
  } catch {
    const jsonLine = output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .reverse()
      .find((line) => line.startsWith('{') && line.endsWith('}'));

    if (!jsonLine) {
      throw new Error('No JSON object found in embedding script output.');
    }

    return JSON.parse(jsonLine);
  }
}

function compareEmbeddings(a, b) {
  const first = Array.isArray(a) ? a : JSON.parse(a || '[]');
  const second = Array.isArray(b) ? b : JSON.parse(b || '[]');

  if (!first.length || first.length !== second.length) {
    throw new Error('Invalid embedding vectors.');
  }

  let dot = 0;
  let firstNorm = 0;
  let secondNorm = 0;

  for (let index = 0; index < first.length; index += 1) {
    const x = Number(first[index]);
    const y = Number(second[index]);
    dot += x * y;
    firstNorm += x * x;
    secondNorm += y * y;
  }

  if (!firstNorm || !secondNorm) {
    throw new Error('Embedding vector has zero length.');
  }

  return dot / (Math.sqrt(firstNorm) * Math.sqrt(secondNorm));
}

async function findBestDriverMatch(embedding, threshold = FACE_MATCH_THRESHOLD) {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      p.user_id AS userId,
      p.face_embedding AS faceEmbedding,
      u.first_name AS firstName,
      u.last_name AS lastName,
      u.phone,
      u.vehicle_plate AS vehiclePlate,
      u.vehicle_number AS vehicleNumber,
      u.vehicle_type AS vehicleType
    FROM driver_face_profiles p
    INNER JOIN users u ON u.id = p.user_id
    WHERE p.face_verified = 1
      AND p.face_embedding IS NOT NULL
  `);

  let best = null;

  for (const profile of result.recordset) {
    try {
      const confidence = compareEmbeddings(embedding, profile.faceEmbedding);
      if (!best || confidence > best.confidence) {
        best = {
          userId: profile.userId,
          confidence,
          threshold,
          driver: {
            id: profile.userId,
            fullName: `${profile.firstName || ''} ${profile.lastName || ''}`.trim(),
            phone: profile.phone,
            vehiclePlate: profile.vehiclePlate || profile.vehicleNumber,
            vehicleType: profile.vehicleType,
          },
        };
      }
    } catch (error) {
      // Skip malformed legacy embeddings rather than failing the whole match.
      console.warn(`[FaceMatch] Skipping malformed embedding for user ${profile.userId}: ${error.message}`);
    }
  }

  if (best && best.confidence >= threshold) {
    return {
      matched: true,
      ...best,
    };
  }

  return {
    matched: false,
    confidence: best?.confidence ?? null,
    threshold,
  };
}

async function saveDriverFaceProfile({ userId, photoUrl, photoPath, embedding, embeddingModel = 'insightface-arcface' }) {
  const pool = await getPool();
  await pool.request()
    .input('userId', sql.Int, Number(userId))
    .input('photoUrl', sql.NVarChar(sql.MAX), photoUrl)
    .input('photoPath', sql.NVarChar(sql.MAX), photoPath)
    .input('embedding', sql.NVarChar(sql.MAX), JSON.stringify(embedding))
    .input('embeddingModel', sql.NVarChar(100), embeddingModel)
    .query(`
      IF EXISTS (SELECT 1 FROM driver_face_profiles WHERE user_id = @userId)
      BEGIN
        UPDATE driver_face_profiles
        SET face_photo_url = @photoUrl,
            face_photo_path = @photoPath,
            face_embedding = @embedding,
            embedding_model = @embeddingModel,
            face_verified = 1,
            face_verified_at = SYSDATETIMEOFFSET(),
            updated_at = SYSDATETIMEOFFSET()
        WHERE user_id = @userId;
      END
      ELSE
      BEGIN
        INSERT INTO driver_face_profiles (
          user_id, face_photo_url, face_photo_path, face_embedding,
          embedding_model, face_verified, face_verified_at
        )
        VALUES (
          @userId, @photoUrl, @photoPath, @embedding,
          @embeddingModel, 1, SYSDATETIMEOFFSET()
        );
      END
    `);
}

async function saveIdentificationEvent({ userId = null, vehiclePlate = null, cameraId = null, confidence = null, result, capturedFaceUrl = null }) {
  const pool = await getPool();
  await pool.request()
    .input('userId', sql.Int, userId)
    .input('vehiclePlate', sql.NVarChar(100), vehiclePlate)
    .input('cameraId', sql.NVarChar(100), cameraId)
    .input('confidence', sql.Decimal(18, 4), confidence == null ? null : Number(confidence))
    .input('result', sql.NVarChar(50), result)
    .input('capturedFaceUrl', sql.NVarChar(sql.MAX), capturedFaceUrl)
    .query(`
      INSERT INTO driver_identification_events (
        user_id, vehicle_plate, camera_id, confidence, result, captured_face_url
      )
      VALUES (
        @userId, @vehiclePlate, @cameraId, @confidence, @result, @capturedFaceUrl
      )
    `);
}

async function saveDriverSession({ userId = null, vehiclePlate = null, cameraId = null, confidence = null, capturedFaceUrl = null, capturedAt = null, status = 'ACTIVE' }) {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .input('vehiclePlate', sql.NVarChar(100), vehiclePlate)
    .input('cameraId', sql.NVarChar(100), cameraId)
    .input('confidence', sql.Decimal(18, 4), confidence == null ? null : Number(confidence))
    .input('capturedFaceUrl', sql.NVarChar(sql.MAX), capturedFaceUrl)
    .input('capturedAt', sql.DateTimeOffset, capturedAt ? new Date(capturedAt) : new Date())
    .input('status', sql.NVarChar(50), status)
    .query(`
      INSERT INTO driver_sessions (
        user_id, vehicle_plate, camera_id, confidence,
        captured_face_url, captured_at, expires_at, status
      )
      OUTPUT INSERTED.id, INSERTED.status
      VALUES (
        @userId, @vehiclePlate, @cameraId, @confidence,
        @capturedFaceUrl, @capturedAt, DATEADD(hour, 6, @capturedAt), @status
      )
    `);

  return result.recordset[0];
}

class FaceEmbeddingError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = 'FaceEmbeddingError';
    this.code = code;
    this.details = details;
  }
}

module.exports = {
  FACE_MATCH_THRESHOLD,
  FaceEmbeddingError,
  compareEmbeddings,
  findBestDriverMatch,
  generateEmbedding,
  saveDriverFaceProfile,
  saveDriverSession,
  saveIdentificationEvent,
};
