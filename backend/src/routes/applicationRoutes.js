const express = require('express');
const router = express.Router();
const {
  applyForScheme,
  getMyApplications,
  getApplicationById,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');

router.use(protect); // All application routes require authentication
router.post('/', applyForScheme);
router.get('/my', getMyApplications);
router.get('/:id', getApplicationById);

module.exports = router;
