const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getNotifications } = require('../controllers/notificationController');

// GET /api/notifications - strictly individual and protected for authenticated citizen/admin
router.get('/', protect, getNotifications);

module.exports = router;
