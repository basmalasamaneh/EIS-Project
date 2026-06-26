'use strict';

const fs = require('fs');
const { FaceEmbeddingError, findBestDriverMatch, generateEmbedding, saveDriverSession, saveIdentificationEvent } = require('../services/faceMatchingService');

const AI_API_KEY = process.env.AI_INGEST_API_KEY || 'change-this-secret-key';
const PUBLIC_BACKEND_URL = process.env.PUBLIC_BACKEND_URL || 'http://localhost:4000';

exports.identifyDriver = async (req, res) => {
  const providedKey = req.headers['x-ai-api-key'];
  if (!providedKey || providedKey !== AI_API_KEY) {
    return res.status(401).json({ success: false, message: 'Unauthorized: Invalid or missing x-ai-api-key' });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'faceImage file is required' });
  }

  const {
    cameraId = null,
    vehiclePlate = null,
    capturedAt = null,
  } = req.body;

  const capturedFaceUrl = `${PUBLIC_BACKEND_URL}/uploads/driver-faces/${req.file.filename}`;

  try {
    const embeddingResult = await generateEmbedding(req.file.path);
    const match = await findBestDriverMatch(embeddingResult.embedding);

    if (match.matched) {
      await saveIdentificationEvent({
        userId: match.userId,
        vehiclePlate,
        cameraId,
        confidence: match.confidence,
        result: 'MATCHED',
        capturedFaceUrl,
      });

      const session = await saveDriverSession({
        userId: match.userId,
        vehiclePlate: vehiclePlate || match.driver.vehiclePlate,
        cameraId,
        confidence: match.confidence,
        capturedFaceUrl,
        capturedAt,
        status: 'ACTIVE',
      });

      return res.json({
        success: true,
        matched: true,
        confidence: roundConfidence(match.confidence),
        threshold: match.threshold,
        driver: match.driver,
        session: {
          id: session.id,
          status: session.status,
        },
      });
    }

    await saveIdentificationEvent({
      userId: null,
      vehiclePlate,
      cameraId,
      confidence: match.confidence,
      result: match.confidence == null ? 'NO_MATCH' : 'LOW_CONFIDENCE',
      capturedFaceUrl,
    });

    return res.json({
      success: true,
      matched: false,
      confidence: match.confidence == null ? null : roundConfidence(match.confidence),
      threshold: match.threshold,
      message: 'No registered driver matched',
    });
  } catch (error) {
    await saveIdentificationEvent({
      userId: null,
      vehiclePlate,
      cameraId,
      confidence: null,
      result: 'ERROR',
      capturedFaceUrl,
    }).catch(() => undefined);

    if (error instanceof FaceEmbeddingError) {
      if (error.code === 'NO_FACE_DETECTED') {
        cleanupUploadedFile(req.file.path);
        return res.status(400).json({ success: false, matched: false, message: 'No face detected', code: error.code });
      }

      if (error.code === 'MULTIPLE_FACES_DETECTED') {
        cleanupUploadedFile(req.file.path);
        return res.status(400).json({
          success: false,
          matched: false,
          message: 'Please provide one clear driver face only.',
          code: error.code,
        });
      }
    }

    console.error('Driver Identification Error:', error);
    return res.status(500).json({
      success: false,
      matched: false,
      message: 'Driver identification failed',
      error: error.message,
    });
  }
};

function roundConfidence(value) {
  return Math.round(Number(value) * 10000) / 10000;
}

function cleanupUploadedFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Non-fatal cleanup failure.
  }
}
