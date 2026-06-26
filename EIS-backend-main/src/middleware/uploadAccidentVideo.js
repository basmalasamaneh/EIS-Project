'use strict';
const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dest = path.resolve(UPLOAD_DIR, 'accidents');
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename(req, file, cb) {
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `accident_${dateStr}_${Math.floor(Math.random()*10000)}_${safeName}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only mp4, mov, avi, webm are allowed.'), false);
  }
};

module.exports = multer({ 
  storage, 
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
  fileFilter
});
