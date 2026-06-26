'use strict';
const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

// Use disk storage so files are persisted to local disk
const storage = multer.diskStorage({
  destination(req, file, cb) {
    // Default to 'uploads/temp' — controllers move or reference the file after upload
    const dest = path.resolve(UPLOAD_DIR, 'temp');
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename(req, file, cb) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

module.exports = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50 MB limit