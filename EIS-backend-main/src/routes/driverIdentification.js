'use strict';

const express = require('express');
const router = express.Router();
const uploadDriverFace = require('../middleware/uploadDriverFace');
const driverIdentificationController = require('../controllers/driverIdentificationController');

// POST /api/ai/driver-identification
router.post(
  '/',
  uploadDriverFace.single('faceImage'),
  driverIdentificationController.identifyDriver
);

module.exports = router;
