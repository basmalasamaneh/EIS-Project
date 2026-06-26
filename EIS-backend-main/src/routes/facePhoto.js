'use strict';
const express = require('express');
const router = express.Router();
const uploadFacePhoto = require('../middleware/uploadFacePhoto');
const facePhotoController = require('../controllers/facePhotoController');

// POST /mobile/register/face-photo
router.post('/face-photo', uploadFacePhoto.single('photo'), facePhotoController.uploadFacePhoto);

module.exports = router;
