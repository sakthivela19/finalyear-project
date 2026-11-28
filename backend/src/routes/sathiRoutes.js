const express = require('express');
const router = express.Router();
const { handleSathiChat } = require('../controllers/sathiController');

// POST /api/sathi/chat
// Accepts { message: string, language?: 'ta' | 'en', userProfile?: object }
router.post('/chat', handleSathiChat);

module.exports = router;
