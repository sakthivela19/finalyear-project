const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your full name'],
      trim: true,
    },
    username: {
      type: String,
      required: [true, 'Please provide a unique username'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain alphanumeric characters and underscores'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['citizen', 'admin', 'verifier'],
      default: 'citizen',
    },
    mobileNumber: {
      type: String,
      required: [true, 'Please provide a 10-digit mobile number'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'],
    },
    phone: {
      type: String,
      default: '',
    },
    // Date of Birth & Dynamically Computed Age
    dob: {
      type: String, // format YYYY-MM-DD
      required: [true, 'Please provide your Date of Birth'],
    },
    age: {
      type: Number,
      min: 0,
      max: 120,
      required: true,
    },
    // Simulated Aadhaar Identity & UIDAI Sandbox Reference (Zero raw Aadhaar stored)
    aadhaarMasked: {
      type: String,
      default: 'XXXX-XXXX-1234',
    },
    aadhaarReferenceHash: {
      type: String,
      default: '',
    },
    isAadhaarVerified: {
      type: Boolean,
      default: false,
    },
    aadhaarVerifiedAt: {
      type: Date,
      default: null,
    },
    citizenId: {
      type: String,
      unique: true,
      sparse: true,
    },
    // Demographic details
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Transgender', 'Other', 'Prefer not to say'],
      default: 'Prefer not to say',
    },
    category: {
      type: String,
      enum: ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'Other'],
      default: 'General',
    },
    maritalStatus: {
      type: String,
      enum: ['Single', 'Married', 'Widowed', 'Divorced', 'Other'],
      default: 'Single',
    },
    // Socio-economic parameters
    annualIncome: {
      type: Number,
      min: 0,
      default: 0,
    },
    occupation: {
      type: String,
      enum: [
        'Farmer',
        'Student',
        'Daily Wage Worker',
        'Small Business / Entrepreneur',
        'Salaried Employee',
        'Self-Employed',
        'Artisan / Weaver',
        'Unemployed',
        'Homemaker',
        'Retired',
        'Other',
      ],
      default: 'Other',
    },
    employmentStatus: {
      type: String,
      enum: ['Employed', 'Self-Employed', 'Unemployed', 'Student', 'Retired'],
      default: 'Unemployed',
    },
    educationLevel: {
      type: String,
      enum: [
        'No Formal Education',
        'Primary School (1-5)',
        'Middle School (6-8)',
        'Secondary School (10th)',
        'Higher Secondary (12th)',
        'Diploma / ITI',
        'Undergraduate (Bachelor)',
        'Postgraduate (Master)',
        'Doctorate (PhD)',
      ],
      default: 'Secondary School (10th)',
    },
    // Land and Asset details
    landOwnership: {
      type: Boolean,
      default: false,
    },
    landAreaAcres: {
      type: Number,
      default: 0,
    },
    residentialArea: {
      type: String,
      enum: ['Rural', 'Urban', 'Semi-Urban'],
      default: 'Rural',
    },
    // Disability & Special Categories
    disabilityStatus: {
      type: Boolean,
      default: false,
    },
    disabilityPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    // RTO & Vehicle details
    vehicleOwnership: {
      type: String,
      enum: ['None', 'Two-Wheeler', 'Four-Wheeler', 'Commercial / Tractor'],
      default: 'None',
    },
    // Location parameters
    state: {
      type: String,
      default: 'Tamil Nadu',
    },
    district: {
      type: String,
      default: '',
    },
    pincode: {
      type: String,
      default: '',
    },
    // Mandatory Revenue Department Income Certificate (Valid for 1 Year)
    incomeCertificate: {
      certificateNumber: {
        type: String,
        default: '',
      },
      certifiedAnnualIncome: {
        type: Number,
        default: null,
      },
      issuingAuthority: {
        type: String,
        default: '',
      },
      district: {
        type: String,
        default: '',
      },
      taluk: {
        type: String,
        default: '',
      },
      issueDate: {
        type: Date,
        default: null,
      },
      expiryDate: {
        type: Date,
        default: null,
      },
      documentUrl: {
        type: String,
        default: '',
      },
      verificationStatus: {
        type: String,
        enum: ['NOT_UPLOADED', 'PENDING', 'VERIFIED', 'EXPIRED', 'REJECTED'],
        default: 'NOT_UPLOADED',
      },
      aadhaarLinked: {
        type: Boolean,
        default: false,
      },
      authSource: {
        type: String,
        default: '',
      },
      digitalSignatureHash: {
        type: String,
        default: '',
      },
      blockchainTxHash: {
        type: String,
        default: '',
      },
      verifiedAt: {
        type: Date,
        default: null,
      },
      remarks: {
        type: String,
        default: '',
      },
    },
    // Land Certificate / Patta Chitta Verification Record
    landCertificate: {
      pattaNumber: {
        type: String,
        default: '',
      },
      surveyNumber: {
        type: String,
        default: '',
      },
      district: {
        type: String,
        default: '',
      },
      taluk: {
        type: String,
        default: '',
      },
      village: {
        type: String,
        default: '',
      },
      landAreaAcres: {
        type: Number,
        default: 0,
      },
      landCategory: {
        type: String,
        enum: [
          'Wetland (Nanjai)',
          'Dryland (Punjai)',
          'Rainfed',
          'Residential / Commercial',
          'Marginal Farmer (< 2.5 Acres)',
          'Small Farmer (2.5 - 5.0 Acres)',
          'Semi-Medium / Medium Farmer (5.0 - 10.0 Acres)',
          'Large Landholder (> 10.0 Acres)',
          'None',
        ],
        default: 'None',
      },
      verificationStatus: {
        type: String,
        enum: ['NOT_UPLOADED', 'PENDING', 'VERIFIED', 'REJECTED'],
        default: 'NOT_UPLOADED',
      },
      aadhaarLinked: {
        type: Boolean,
        default: false,
      },
      authSource: {
        type: String,
        default: '',
      },
      documentUrl: {
        type: String,
        default: '',
      },
      digitalSignatureHash: {
        type: String,
        default: '',
      },
      blockchainTxHash: {
        type: String,
        default: '',
      },
      verifiedAt: {
        type: Date,
        default: null,
      },
      remarks: {
        type: String,
        default: '',
      },
    },
    // Student College / University Identity Card
    collegeIdCard: {
      idCardNumber: {
        type: String,
        default: '',
      },
      institutionName: {
        type: String,
        default: '',
      },
      institutionCode: {
        type: String,
        default: '',
      },
      rollNumber: {
        type: String,
        default: '',
      },
      registerNumber: {
        type: String,
        default: '',
      },
      course: {
        type: String,
        default: '',
      },
      degreeLevel: {
        type: String,
        default: 'Undergraduate (Bachelor)',
      },
      department: {
        type: String,
        default: '',
      },
      admissionYear: {
        type: Number,
        default: null,
      },
      validUptoYear: {
        type: Number,
        default: null,
      },
      academicYear: {
        type: String,
        default: '',
      },
      currentSemester: {
        type: String,
        default: '',
      },
      idCardStatus: {
        type: String,
        enum: ['ACTIVE', 'EXPIRED', 'SUSPENDED'],
        default: 'ACTIVE',
      },
      verificationStatus: {
        type: String,
        enum: ['NOT_UPLOADED', 'PENDING', 'VERIFIED', 'EXPIRED', 'REJECTED'],
        default: 'NOT_UPLOADED',
      },
      aadhaarLinked: {
        type: Boolean,
        default: false,
      },
      authSource: {
        type: String,
        default: '',
      },
      digitalSignatureHash: {
        type: String,
        default: '',
      },
      blockchainTxHash: {
        type: String,
        default: '',
      },
      verifiedAt: {
        type: Date,
        default: null,
      },
      documentUrl: {
        type: String,
        default: '',
      },
      remarks: {
        type: String,
        default: '',
      },
    },
    // Academic Marksheet Certificate
    marksheetCertificate: {
      marksheetNumber: {
        type: String,
        default: '',
      },
      registerNumber: {
        type: String,
        default: '',
      },
      examinationBoardOrUniversity: {
        type: String,
        default: '',
      },
      examinationName: {
        type: String,
        default: '',
      },
      courseOrStandard: {
        type: String,
        default: '',
      },
      passingYear: {
        type: Number,
        default: null,
      },
      totalMaximumMarks: {
        type: Number,
        default: 0,
      },
      marksObtained: {
        type: Number,
        default: 0,
      },
      percentage: {
        type: Number,
        default: 0,
      },
      cgpa: {
        type: Number,
        default: 0,
      },
      passingStatus: {
        type: String,
        enum: ['PASS', 'FAIL'],
        default: 'PASS',
      },
      resultGrade: {
        type: String,
        default: 'FIRST CLASS',
      },
      verificationStatus: {
        type: String,
        enum: ['NOT_UPLOADED', 'PENDING', 'VERIFIED', 'REJECTED'],
        default: 'NOT_UPLOADED',
      },
      aadhaarLinked: {
        type: Boolean,
        default: false,
      },
      authSource: {
        type: String,
        default: '',
      },
      digitalSignatureHash: {
        type: String,
        default: '',
      },
      blockchainTxHash: {
        type: String,
        default: '',
      },
      verifiedAt: {
        type: Date,
        default: null,
      },
      documentUrl: {
        type: String,
        default: '',
      },
      remarks: {
        type: String,
        default: '',
      },
    },
    // Disability UDID / Medical Board Certificate (Only when disabilityStatus is true)
    disabilityCertificate: {
      udidNumber: {
        type: String,
        default: '',
      },
      disabilityType: {
        type: String,
        default: '',
      },
      disabilityPercentage: {
        type: Number,
        default: 0,
      },
      issuingAuthority: {
        type: String,
        default: '',
      },
      issueDate: {
        type: Date,
        default: null,
      },
      verificationStatus: {
        type: String,
        enum: ['NOT_UPLOADED', 'PENDING', 'VERIFIED', 'REJECTED'],
        default: 'NOT_UPLOADED',
      },
      aadhaarLinked: {
        type: Boolean,
        default: false,
      },
      authSource: {
        type: String,
        default: '',
      },
      digitalSignatureHash: {
        type: String,
        default: '',
      },
      blockchainTxHash: {
        type: String,
        default: '',
      },
      verifiedAt: {
        type: Date,
        default: null,
      },
      documentUrl: {
        type: String,
        default: '',
      },
      remarks: {
        type: String,
        default: '',
      },
    },
    // Profile completeness and verification status
    isProfileComplete: {
      type: Boolean,
      default: false,
    },
    isProfileVerified: {
      type: Boolean,
      default: false,
    },
    // Blockchain Smart Contract Identity Commitment
    blockchainIdentityHash: {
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
    onChainRegisteredAt: {
      type: Number,
      default: null,
    },
    // Bookmarked / Saved Schemes Collection
    savedSchemes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Scheme',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  // saltRounds=13: 2^13=8,192 iterations — 2026-grade bcrypt strength
  // ~8x stronger than rounds=10, adds only ~150ms to registration (one-time cost)
  const salt = await bcrypt.genSalt(13);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password helper method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Check if citizen possesses a valid, non-expired income certificate (1-year validity rule)
userSchema.methods.hasValidIncomeCertificate = function () {
  if (!this.incomeCertificate) return false;
  const { verificationStatus, expiryDate, issueDate } = this.incomeCertificate;
  if (verificationStatus !== 'VERIFIED') return false;
  if (!expiryDate || !issueDate) return false;

  const now = new Date();
  const exp = new Date(expiryDate);
  const iss = new Date(issueDate);

  // 1-Year validity rule: certificate must not be expired and issueDate cannot exceed 366 days
  const oneYearInMs = 366 * 24 * 60 * 60 * 1000;
  if (now.getTime() - iss.getTime() > oneYearInMs) return false;
  if (exp.getTime() < now.getTime()) return false;

  return true;
};

// Calculate remaining days until 1-year expiration of income certificate
userSchema.methods.getIncomeCertificateRemainingDays = function () {
  if (!this.incomeCertificate || !this.incomeCertificate.expiryDate) return null;
  const now = new Date();
  const exp = new Date(this.incomeCertificate.expiryDate);
  const diffMs = exp.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

// Check if citizen has verified Land Record / Patta Chitta certificate
userSchema.methods.hasValidLandCertificate = function () {
  if (!this.landOwnership) return false;
  return Boolean(this.landCertificate && this.landCertificate.verificationStatus === 'VERIFIED');
};

// Check if citizen possesses a valid, active College / University ID Card
userSchema.methods.hasValidCollegeId = function () {
  if (!this.collegeIdCard) return false;
  const { verificationStatus, validUptoYear, idCardStatus } = this.collegeIdCard;
  if (verificationStatus !== 'VERIFIED') return false;
  if (idCardStatus && idCardStatus !== 'ACTIVE') return false;
  const currentYear = new Date().getFullYear();
  if (validUptoYear && validUptoYear < currentYear) return false;
  return true;
};

// Check if citizen possesses a verified Marksheet Certificate with passing result
userSchema.methods.hasValidMarksheet = function () {
  if (!this.marksheetCertificate) return false;
  const { verificationStatus, passingStatus } = this.marksheetCertificate;
  if (verificationStatus !== 'VERIFIED') return false;
  if (passingStatus && passingStatus !== 'PASS') return false;
  return true;
};

// Check if citizen possesses a verified Disability / UDID Certificate (>= 40%)
userSchema.methods.hasValidDisabilityCertificate = function () {
  if (!this.disabilityStatus) return false;
  if (!this.disabilityCertificate) return false;
  const { verificationStatus, disabilityPercentage } = this.disabilityCertificate;
  if (verificationStatus !== 'VERIFIED') return false;
  const pct = Number(disabilityPercentage || this.disabilityPercentage || 0);
  return pct >= 40;
};

// Calculate profile completion percentage (only checks category-applicable certificates)
userSchema.methods.getProfileCompleteness = function () {
  const fields = [
    this.name,
    this.username,
    this.email,
    this.dob,
    this.mobileNumber,
    this.age,
    this.gender,
    this.annualIncome,
    this.occupation,
    this.educationLevel,
    this.state,
    this.district,
    this.isAadhaarVerified ? 'Verified' : null,
  ];
  if (this.landOwnership) {
    fields.push(this.hasValidLandCertificate() ? 'Verified' : null);
  }
  if (this.occupation === 'Student') {
    fields.push(this.hasValidCollegeId() ? 'Verified' : null);
    fields.push(this.hasValidMarksheet() ? 'Verified' : null);
  }
  if (this.disabilityStatus) {
    fields.push(this.hasValidDisabilityCertificate() ? 'Verified' : null);
  }
  const filled = fields.filter((f) => f !== null && f !== undefined && f !== '').length;
  return Math.round((filled / fields.length) * 100);
};

module.exports = mongoose.model('User', userSchema);
