const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { createReport, createAiReport, listReports } = require('../controllers/reportController');

router.post('/', createReport);
router.post('/ai', createAiReport);
router.get('/', authMiddleware, listReports);

module.exports = router;
