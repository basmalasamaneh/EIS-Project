const express = require('express');
const router = express.Router();
const validate = require('../validators/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const {
  createEmergencyAlertSchema,
  updateEmergencyAlertStatusSchema
} = require('../validators/schemas');
const {
  createEmergencyAlert,
  getEmergencyAlerts,
  updateEmergencyAlertStatus
} = require('../controllers/emergencyAlertsController');

router.post('/', validate(createEmergencyAlertSchema), asyncHandler(createEmergencyAlert));
router.get('/', asyncHandler(getEmergencyAlerts));
router.put('/:id/status', validate(updateEmergencyAlertStatusSchema), asyncHandler(updateEmergencyAlertStatus));

module.exports = router;
