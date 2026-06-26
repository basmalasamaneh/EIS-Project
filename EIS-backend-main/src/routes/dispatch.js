'use strict';
const express = require('express');
const router = express.Router();
const dispatchController = require('../controllers/dispatchController');

// GET /api/dispatch/pending
router.get('/pending', dispatchController.getPendingDispatch);

// PUT /api/dispatch/:reportId/status
router.put('/:reportId/status', dispatchController.updateStatus);

// POST /api/dispatch/reports/:reportId/assign-unit
router.post('/reports/:reportId/assign-unit', dispatchController.assignUnit);

module.exports = router;
