'use strict';

const express = require('express');
const router = express.Router();
const uploadDriverFace = require('../middleware/uploadDriverFace');
const driverIdentificationController = require('../controllers/driverIdentificationController');

// POST /api/simulation/driver-identification
// Proxy endpoint for the dashboard to simulate AI face identification
// without exposing the AI_INGEST_API_KEY to the frontend.
router.post(
  '/driver-identification',
  uploadDriverFace.single('faceImage'),
  (req, res, next) => {
    // Inject the internal API key so the controller allows it
    req.headers['x-ai-api-key'] = process.env.AI_INGEST_API_KEY || 'change-this-secret-key';
    next();
  },
  driverIdentificationController.identifyDriver
);

module.exports = router;
