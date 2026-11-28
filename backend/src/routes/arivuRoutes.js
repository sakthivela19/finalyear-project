const express = require('express');
const router = express.Router();
const arivuController = require('../controllers/arivuController');

const handler = arivuController.handleArivuChat || arivuController.handleSathiChat;

// POST /api/arivu/chat
// Accepts { message: string, language?: 'ta' | 'en', userProfile?: object }
router.post('/chat', handler);

// POST /api/arivu/message (alias)
router.post('/message', handler);

module.exports = router;
