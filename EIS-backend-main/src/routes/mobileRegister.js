const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../validators/validate');
const { 
  mobileRegisterStep1, 
  mobileRegisterStep2, 
  mobileRegisterStep3, 
  mobileRegisterStep4,
  getMobileRegistrationStatus 
} = require('../controllers/mobileRegisterController');
const {
  mobileRegisterStep1Schema,
  mobileRegisterStep3Schema,
  mobileRegisterStep4Schema
} = require('../validators/schemas');

/**
 * @openapi
 * /mobile/register/step1:
 *   post:
 *     summary: Mobile step 1 - basic info (name, phone, password)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *               passwordConfirm:
 *                 type: string
 *     responses:
 *       200:
 *         description: Step 1 complete, token returned
 */
router.post('/register/step1', validate(mobileRegisterStep1Schema), mobileRegisterStep1);

/**
 * @openapi
 * /mobile/register/step2:
 *   post:
 *     summary: Mobile step 2 - upload selfie photo (required)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Photo uploaded
 */
router.post('/register/step2', authMiddleware, upload.single('file'), mobileRegisterStep2);

/**
 * @openapi
 * /mobile/register/step3:
 *   post:
 *     summary: Mobile step 3 - medical info (dob, gender, emergency contact, chronic disease, notes, vehicle)
 */
router.post('/register/step3', authMiddleware, validate(mobileRegisterStep3Schema), mobileRegisterStep3);

/**
 * @openapi
 * /mobile/register/step4:
 *   post:
 *     summary: Mobile step 4 - enable GPS sharing
 */
router.post('/register/step4', authMiddleware, validate(mobileRegisterStep4Schema), mobileRegisterStep4);

/**
 * @openapi
 * /mobile/register/status:
 *   get:
 *     summary: Get registration completion status
 */
router.get('/register/status', authMiddleware, getMobileRegistrationStatus);

module.exports = router;
