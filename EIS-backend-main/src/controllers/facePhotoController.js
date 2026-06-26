const fs = require('fs');
const { getPool, sql } = require('../db');
const { FaceEmbeddingError, generateEmbedding, saveDriverFaceProfile } = require('../services/faceMatchingService');

exports.uploadFacePhoto = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No photo provided' });
  }

  const userId = req.body.userId;
  if (!userId) {
    return res.status(400).json({ success: false, message: 'userId is required' });
  }

  const imagePath = req.file.path;
  const photoUrl = `${process.env.PUBLIC_BACKEND_URL || 'http://localhost:4000'}/uploads/faces/${req.file.filename}`;

  try {
    const embeddingResult = await generateEmbedding(imagePath);
    const pool = await getPool();

    await pool.request()
      .input('userId', sql.Int, Number(userId))
      .input('photoUrl', sql.NVarChar(sql.MAX), photoUrl)
      .input('photoPath', sql.NVarChar(sql.MAX), imagePath)
      .query(`
        UPDATE users
        SET photo_url = @photoUrl,
            photo_path = @photoPath,
            face_verified = 1,
            face_verified_at = SYSDATETIMEOFFSET(),
            updated_at = SYSDATETIMEOFFSET()
        WHERE id = @userId
      `);

    await saveDriverFaceProfile({
      userId,
      photoUrl,
      photoPath: imagePath,
      embedding: embeddingResult.embedding,
      embeddingModel: embeddingResult.embeddingModel,
    });

    return res.json({
      success: true,
      message: 'Face profile saved successfully',
      photoUrl,
      faceDetected: true,
      faceVerified: true,
    });
  } catch (error) {
    cleanupUploadedFile(imagePath);

    if (error instanceof FaceEmbeddingError) {
      if (error.code === 'NO_FACE_DETECTED') {
        return res.status(400).json({
          success: false,
          message: 'No face detected',
          faceDetected: false,
          error: error.code,
        });
      }

      if (error.code === 'MULTIPLE_FACES_DETECTED') {
        return res.status(400).json({
          success: false,
          message: 'Please capture one clear face only.',
          faceDetected: true,
          error: error.code,
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Error generating face embedding',
        faceDetected: false,
        error: error.code,
      });
    }

    console.error('Face photo upload error:', error);
    return res.status(500).json({ success: false, message: 'Error validating face' });
  }
};

function cleanupUploadedFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Non-fatal cleanup failure.
  }
}
