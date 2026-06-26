const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { 
  listPendingReports, 
  getReportDetail,
  dispatchReport, 
  approveReport,
  rejectReport
} = require('../controllers/adminController');

/**
 * @openapi
 * /admin/reports:
 *   get:
 *     summary: List all pending reports (admin only)
 *     responses:
 *       200:
 *         description: List of reports
 */
router.use(authMiddleware);
router.get('/reports', listPendingReports);

/**
 * @openapi
 * /admin/reports/{reportId}:
 *   get:
 *     summary: Get report details with user info (admin only)
 */
router.get('/reports/:reportId', getReportDetail);

/**
 * @openapi
 * /admin/dispatch:
 *   post:
 *     summary: Dispatch report to agencies (ambulance, fire, police, insurance, civil defense)
 */
router.post('/dispatch', dispatchReport);

/**
 * @openapi
 * /admin/reports/approve:
 *   post:
 *     summary: Approve a report (admin only)
 */
router.post('/reports/approve', approveReport);

/**
 * @openapi
 * /admin/reports/reject:
 *   post:
 *     summary: Reject a report (admin only)
 */
router.post('/reports/reject', rejectReport);

module.exports = router;
