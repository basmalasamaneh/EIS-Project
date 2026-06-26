const express = require('express');
const router = express.Router();
const citizenAccidentReportsController = require('../controllers/citizenAccidentReportsController');
const uploadCitizenReportPhoto = require('../middleware/uploadCitizenReportPhoto');
const { uploadLimiter } = require('../middleware/rateLimiter');

// POST /api/mobile/citizen-accident-reports
router.post(
  '/',
  uploadLimiter,
  uploadCitizenReportPhoto.single('photo'),
  citizenAccidentReportsController.submitReport
);

module.exports = router;
