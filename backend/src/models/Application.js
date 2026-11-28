const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    applicationNumber: {
      type: String,
      unique: true,
      required: true,
      default: function () {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(1000 + Math.random() * 9000);
        return `APP-${timestamp}-${random}`;
      },
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    scheme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scheme',
      required: true,
    },
    status: {
      type: String,
      enum: ['Submitted', 'Under_Review', 'Department_Verified', 'Approved', 'Rejected', 'Disbursed'],
      default: 'Submitted',
    },
    submissionNotes: {
      type: String,
      default: '',
    },
    uploadedDocuments: [
      {
        docType: String,
        documentName: String,
        documentUrl: String,
        verified: {
          type: Boolean,
          default: false,
        },
      },
    ],
    // AI match score snapshot at time of application
    aiMatchScore: {
      type: Number,
      default: 0,
    },
    // Blockchain Verification Audit trail
    verificationRecordHash: {
      type: String,
      default: '',
    },
    blockchainTxHash: {
      type: String,
      default: '',
    },
    blockchainBlockNumber: {
      type: Number,
      default: null,
    },
    blockchainVerifiedAt: {
      type: Date,
      default: null,
    },
    verifierRemarks: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Application', applicationSchema);
