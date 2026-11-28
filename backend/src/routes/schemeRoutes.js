const express = require('express');
const router = express.Router();
const {
  getAllSchemes,
  getSchemeById,
  getSchemeEligibilityById,
  getMyEligibleSchemes,
  getMySavedSchemes,
  toggleSaveScheme,
  seedDatabaseIfEmpty,
} = require('../controllers/schemeController');
const { protect } = require('../middleware/auth');

router.get('/', getAllSchemes);
router.post('/seed', seedDatabaseIfEmpty);
router.get('/eligible/me', protect, getMyEligibleSchemes);
router.get('/saved/me', protect, getMySavedSchemes);
router.get('/:id/eligibility', protect, getSchemeEligibilityById);
router.post('/:id/save', protect, toggleSaveScheme);
router.get('/:id', protect, getSchemeById);

module.exports = router;
