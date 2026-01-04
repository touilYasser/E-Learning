const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimit.middleware');
const {
  validateRegister,
  validateLogin,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword
} = require('../middleware/validation.middleware');

// Routes publiques avec rate limiting
router.post('/register', authLimiter, validateRegister, authController.register);
router.post('/login', authLimiter, validateLogin, authController.login);
router.post('/forgot-password', authLimiter, validateForgotPassword, authController.forgotPassword);
router.post('/reset-password/:token', authLimiter, validateResetPassword, authController.resetPassword);

// Routes protégées
router.get('/me', protect, authController.getMe);
router.post('/logout', protect, authController.logout);
router.post('/refresh-token', protect, authController.refreshToken);
router.put('/change-password', protect, validateChangePassword, authController.changePassword);

module.exports = router;

