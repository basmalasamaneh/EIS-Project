const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { forgotPassword, resetPassword, changePassword } = require('../controllers/passwordController');

router.post('/forgot', forgotPassword);
router.post('/reset', resetPassword);
router.post('/change', authMiddleware, changePassword);

module.exports = router;
