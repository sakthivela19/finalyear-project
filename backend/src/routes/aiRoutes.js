const express = require('express');
const router = express.Router();
const {
  getAiRecommendations,
  predictCustomProfile,
  getModelMetadata,
} = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.get('/recommend', protect, getAiRecommendations);
router.post('/predict', predictCustomProfile);
router.get('/metadata', getModelMetadata);

module.exports = router;
