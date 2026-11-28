const express = require('express');
const router = express.Router();
const {
  getLedger,
  getIdentityAuditProof,
} = require('../controllers/blockchainController');

router.get('/ledger', getLedger);
router.get('/audit/:username', getIdentityAuditProof);

module.exports = router;
