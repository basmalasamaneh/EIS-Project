const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { uploadMedia } = require('../controllers/storageController');

router.post('/', upload.single('file'), uploadMedia);

module.exports = router;
