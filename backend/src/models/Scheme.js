const mongoose = require('mongoose');
const { evaluateSchemeEligibility } = require('../utils/eligibilityEngine');

const schemeSchema = new mongoose.Schema(
  {
    schemeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    schemeName: {
      type: String,
      required: [true, 'Please provide the scheme name'],
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Agriculture',
        'Education & Skills',
        'Women & Child Development',
        'Healthcare & Wellness',
        'Business & Entrepreneurship',
        'Social Welfare & Housing',
        'Employment & Labor',
      ],
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    benefits: {
      type: String,
      required: true,
    },
    benefitAmount: {
      type: Number,
      default: 0, // e.g. Direct cash benefit, loan ceiling, or scholarship per year
    },
    benefitType: {
      type: String,
      enum: ['Direct Cash Transfer', 'Subsidized Loan', 'Scholarship', 'Insurance Cover', 'Grant / Subsidy', 'Free Service'],
      default: 'Direct Cash Transfer',
    },
    // Granular eligibility criteria for rules engine & AI feature vector
    eligibilityCriteria: {
      minAge: {
        type: Number,
        default: 0,
      },
      maxAge: {
        type: Number,
        default: 100,
      },
      maxIncome: {
        type: Number,
        default: 10000000, // 1 crore upper cap default
      },
      allowedGenders: {
        type: [String],
        default: ['Male', 'Female', 'Transgender', 'Other', 'All'],
      },
      allowedOccupations: {
        type: [String],
        default: ['All'],
      },
      requiresLand: {
        type: Boolean,
        default: false,
      },
      minLandAreaAcres: {
        type: Number,
        default: 0,
      },
      maxLandAreaAcres: {
        type: Number,
        default: 1000,
      },
      allowedEducationLevels: {
        type: [String],
        default: ['All'],
      },
      requiresDisability: {
        type: Boolean,
        default: false,
      },
      residentialArea: {
        type: [String],
        default: ['Rural', 'Urban', 'Semi-Urban', 'All'],
      },
      eligibleCategories: {
        type: [String],
        default: ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'All'],
      },
    },
    requiredDocuments: [
      {
        type: String,
      },
    ],
    applicationDeadline: {
      type: Date,
      default: null,
    },
    officialPortalUrl: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Method to evaluate eligibility score and category-specific certificate requirements against a citizen profile
schemeSchema.methods.evaluateEligibility = function (user) {
  return evaluateSchemeEligibility(this, user);
};

module.exports = mongoose.model('Scheme', schemeSchema);
