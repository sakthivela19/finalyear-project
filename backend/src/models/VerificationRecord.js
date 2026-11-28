const mongoose = require('mongoose');

const verificationRecordSchema = new mongoose.Schema(
  {
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    verificationType: {
      type: String,
      enum: [
        'AADHAAR_IDENTITY',
        'REVENUE_INCOME',
        'LAND_RECORDS',
        'RTO_VEHICLE',
        'OCCUPATION_LABOR',
        'EDUCATION_BOARD',
        'COLLEGE_ID_CARD',
        'MARKSHEET_CERTIFICATE',
        'DISABILITY_CERTIFICATE',
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ['VERIFIED', 'MISMATCH', 'PENDING', 'REJECTED', 'EXPIRED', 'NOT_APPLICABLE'],
      default: 'VERIFIED',
    },
    sourceDepartment: {
      type: String,
      required: true,
    },
    verifiedDataHash: {
      type: String,
      required: true,
    },
    blockchainTxHash: {
      type: String,
      default: '',
    },
    remarks: {
      type: String,
      default: 'Verified against simulated state central database records',
    },
  },
  {
    timestamps: true,
  }
);

verificationRecordSchema.index({ citizenId: 1, verificationType: 1 }, { unique: true });

module.exports = mongoose.model('VerificationRecord', verificationRecordSchema);
