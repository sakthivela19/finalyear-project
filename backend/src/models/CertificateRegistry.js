const mongoose = require('mongoose');

const certificateRegistrySchema = new mongoose.Schema(
  {
    certificateNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    certType: {
      type: String,
      enum: [
        'INCOME_CERTIFICATE',
        'LAND_PATTA',
        'COLLEGE_ID_CARD',
        'MARKSHEET_CERTIFICATE',
        'DISABILITY_CERTIFICATE',
      ],
      required: true,
    },
    aadhaarMasked: {
      type: String,
      required: true,
      trim: true,
    },
    aadhaarReferenceHash: {
      type: String,
      default: '',
    },
    holderName: {
      type: String,
      required: true,
      trim: true,
    },
    issuingAuthority: {
      type: String,
      default: '',
    },
    issueDate: {
      type: Date,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['VERIFIED', 'EXPIRED', 'REJECTED', 'REVOKED'],
      default: 'VERIFIED',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    digitalSignatureHash: {
      type: String,
      default: '',
    },
    blockchainTxHash: {
      type: String,
      default: '',
    },
    authenticatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

certificateRegistrySchema.index({ certType: 1, aadhaarMasked: 1 });

module.exports = mongoose.model('CertificateRegistry', certificateRegistrySchema);
