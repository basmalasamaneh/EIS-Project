'use strict';
const express = require('express');
const router = express.Router();
const aiAccidentDetectionsController = require('../controllers/aiAccidentDetectionsController');
const uploadAccidentVideo = require('../middleware/uploadAccidentVideo');

// POST /api/ai/accident-detections
router.post(
  '/', 
  uploadAccidentVideo.single('video'), 
  aiAccidentDetectionsController.ingestDetection
);

module.exports = router;
