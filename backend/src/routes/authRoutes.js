const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  sendAadhaarOtp,
  verifyAadhaarOtp,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Public Authentication & UIDAI Sandbox Verification Routes
router.post('/send-aadhaar-otp', sendAadhaarOtp);
router.post('/verify-aadhaar-otp', verifyAadhaarOtp);
router.post('/register', register);
router.post('/login', login);

// Protected Routes
router.get('/me', protect, getMe);

module.exports = router;
