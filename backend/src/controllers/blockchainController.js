const User = require('../models/User');
const {
  getBlockchainLedgerSummary,
  getOnChainIdentityAudit,
  registerCitizenOnChain,
} = require('../config/blockchain');

/**
 * Blockchain Ledger Explorer & Audit Controller
 */

// @desc    Get Blockchain network summary, current block height, and recent blocks
// @route   GET /api/blockchain/ledger
// @access  Public
exports.getLedger = async (req, res, next) => {
  try {
    const summary = getBlockchainLedgerSummary();
    res.status(200).json({
      success: true,
      ledger: summary,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get on-chain identity cryptographic proof for a specific username
// @route   GET /api/blockchain/audit/:username
// @access  Public
exports.getIdentityAuditProof = async (req, res, next) => {
  try {
    const { username } = req.params;
    const cleanUsername = (username || '').toLowerCase().trim();
    let proof = await getOnChainIdentityAudit(cleanUsername);

    if (!proof) {
      // Rehydrate from MongoDB if user exists
      const user = await User.findOne({ username: cleanUsername });
      if (user) {
        const blockchainReceipt = await registerCitizenOnChain({
          username: user.username,
          passwordHash: user.password || 'SALTED_PASS_COMMITMENT',
          aadhaarNumber: user.aadhaarMasked ? user.aadhaarMasked.replace(/\D/g, '') : '1234',
          citizenId: user.citizenId || `CIT-${Date.now().toString().slice(-6)}`,
          isAadhaarVerified: user.isAadhaarVerified ?? true,
        });

        user.blockchainIdentityHash = blockchainReceipt.credentialCommitment;
        user.blockchainTxHash = blockchainReceipt.txHash;
        user.blockchainBlockNumber = blockchainReceipt.blockNumber;
        user.onChainRegisteredAt = blockchainReceipt.registeredAt;
        await user.save({ validateBeforeSave: false });

        proof = await getOnChainIdentityAudit(cleanUsername);
      }
    }

    if (!proof) {
      return res.status(404).json({
        success: false,
        message: `No active on-chain identity commitment found for citizen @${username}`,
      });
    }

    res.status(200).json({
      success: true,
      audit: proof,
    });
  } catch (error) {
    next(error);
  }
};
