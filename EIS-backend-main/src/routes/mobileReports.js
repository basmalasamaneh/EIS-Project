const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const { 
  mobileReportIncident, 
  mobileRequestHelp, 
  getMobileReports 
} = require('../controllers/mobileReportController');

/**
 * @openapi
 * /mobile/report/incident:
 *   post:
 *     summary: Report an incident (requires at least one media file)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Image or video of incident (at least one required)
 *               description:
 *                 type: string
 *                 description: Optional description of incident
 *               location:
 *                 type: object
 *                 description: Optional location object
 *     responses:
 *       200:
 *         description: Report created successfully
 */
router.post('/incident', authMiddleware, upload.array('file'), mobileReportIncident);

/**
 * @openapi
 * /mobile/report/help:
 *   post:
 *     summary: Request emergency help (sends location and medical info)
 *     responses:
 *       200:
 *         description: Help request sent
 */
router.post('/help', authMiddleware, mobileRequestHelp);

/**
 * @openapi
 * /mobile/report/my-reports:
 *   get:
 *     summary: Get user's own reports
 *     responses:
 *       200:
 *         description: List of user's reports
 */
router.get('/my-reports', authMiddleware, getMobileReports);

module.exports = router;
