'use strict';

const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dest = path.resolve(UPLOAD_DIR, 'driver-faces');
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '.jpg') || '.jpg';
    const cameraId = String(req.body.cameraId || 'camera').replace(/[^a-zA-Z0-9_-]/g, '_');
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
    cb(null, `driver_face_${cameraId}_${dateStr}_${Math.floor(Math.random() * 10000)}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP are allowed.'), false);
  }
};

module.exports = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter,
});
