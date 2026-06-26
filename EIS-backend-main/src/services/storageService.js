'use strict';
/**
 * Local disk storage service — replaces Supabase Storage.
 *
 * Files are written to UPLOAD_DIR (default: uploads/) inside the project root.
 * They are served as static files via Express at /uploads/<filename>.
 *
 * Returns the same { path, url } shape as the old Supabase service so all
 * callers continue to work without changes.
 */

const fs   = require('fs');
const path = require('path');

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
const BASE_URL   = process.env.BASE_URL    || `http://localhost:${process.env.PORT || 4000}`;

/**
 * Save an uploaded file to disk.
 *
 * @param {Express.Multer.File} file   - Multer file object
 * @param {string}              folder - Sub-folder inside UPLOAD_DIR
 * @returns {{ path: string, url: string }}
 */
exports.uploadFile = async (file, folder = 'media') => {
  const uploadRoot = path.resolve(UPLOAD_DIR, folder);

  // Ensure the directory exists
  fs.mkdirSync(uploadRoot, { recursive: true });

  // If multer already saved the file to disk (diskStorage), just use that path
  if (file.path) {
    const relativePath = path.relative(path.resolve(UPLOAD_DIR), file.path).replace(/\\/g, '/');
    const url = `${BASE_URL}/uploads/${relativePath}`;
    return { path: file.path, url };
  }

  // Otherwise write the buffer to disk (memoryStorage fallback)
  const safeName  = (file.originalname || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName  = `${Date.now()}-${safeName}`;
  const filePath  = path.join(uploadRoot, fileName);

  fs.writeFileSync(filePath, file.buffer);

  const url = `${BASE_URL}/uploads/${folder}/${fileName}`;
  return { path: filePath, url };
};
