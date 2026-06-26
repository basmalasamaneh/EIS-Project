const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const validate = require('../validators/validate');
const { registerSchema, loginSchema } = require('../validators/schemas');

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a new web user (admin/dispatcher role)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "Ahmed"
 *               lastName:
 *                 type: string
 *                 example: "Ali"
 *               phone:
 *                 type: string
 *                 example: "0791234567"
 *               password:
 *                 type: string
 *                 example: "securePass123"
 *               role:
 *                 type: string
 *                 enum: [admin, dispatcher]
 *     responses:
 *       200:
 *         description: User created, token returned
 */
router.post('/register', validate(registerSchema), register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Login with phone and password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "0791234567"
 *               password:
 *                 type: string
 *                 example: "securePass123"
 *     responses:
 *       200:
 *         description: Login successful, token returned
 */
router.post('/login', validate(loginSchema), login);

module.exports = router;
