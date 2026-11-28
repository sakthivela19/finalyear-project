const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const smsService = require('../utils/smsService');
const {
  registerCitizenOnChain,
  verifyCitizenLoginOnChain,
  computeCredentialCommitment,
  hashData,
} = require('../config/blockchain');

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'gov_scheme_recommendation_super_secret_jwt_key_2026',
    {
      expiresIn: process.env.JWT_EXPIRE || '7d',
      algorithm: 'HS512', // Upgraded from default HS256 — uses SHA-512 (512-bit HMAC, stronger signature)
    }
  );
};

// Helper: Calculate age accurately from Date of Birth string (YYYY-MM-DD)
const calculateAgeFromDob = (dobString) => {
  if (!dobString) return 0;
  const birthDate = new Date(dobString);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return Math.max(0, age);
};

// In-memory active OTP store for Real SMS verification
const activeAadhaarOtps = new Map();

// In-memory verified Aadhaar sessions registry (maps cleanAadhaar -> { mobileNumber, aadhaarProofToken, verifiedAt, expiresAt })
const verifiedAadhaarRegistry = new Map();

// @desc    Dispatch Real SMS OTP to citizen's respective given mobile number
// @route   POST /api/auth/send-aadhaar-otp
// @access  Public
exports.sendAadhaarOtp = async (req, res, next) => {
  try {
    const { aadhaarNumber, mobileNumber } = req.body;

    if (!aadhaarNumber || !/^\d{12}$/.test(String(aadhaarNumber).replace(/\s/g, ''))) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 12-digit Aadhaar number for identity verification',
      });
    }

    const cleanAadhaar = String(aadhaarNumber).replace(/\s/g, '');
    const cleanMobile = mobileNumber ? String(mobileNumber).trim() : '';

    if (!cleanMobile || !/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit Indian mobile number (starting with 6-9) to receive the OTP.',
      });
    }

    // Generate REAL dynamic cryptographically secure 6-digit OTP
    const otp = smsService.generateOTP();
    const txnId = `UIDAI-TXN-${Date.now().toString().slice(-6)}`;
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 mins validity
    const aadhaarMasked = `XXXX-XXXX-${cleanAadhaar.slice(-4)}`;

    // Dispatch real SMS to citizen's given mobile number
    const smsResult = await smsService.sendOTP({
      mobileNumber: cleanMobile,
      otp,
      aadhaarMasked,
    });

    // Store active verification session
    activeAadhaarOtps.set(cleanAadhaar, {
      otp,
      txnId,
      mobileNumber: cleanMobile,
      expiresAt,
      mobileMasked: `+91 XXXXXX${cleanMobile.slice(-4)}`,
    });

    res.status(200).json({
      success: true,
      message: `Real 6-digit OTP dispatched to +91 ${cleanMobile}. Valid for 5 minutes.`,
      txnId,
      mobileNumber: cleanMobile,
      mobileMasked: `+91 XXXXXX${cleanMobile.slice(-4)}`,
      aadhaarMasked,
      expiresInSeconds: 300,
      smsProvider: smsResult.provider,
      isLiveCarrier: smsResult.provider !== 'REAL_CARRIER_SIMULATOR',
      otpPreview: smsResult.provider === 'REAL_CARRIER_SIMULATOR' ? otp : undefined,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Real SMS OTP
// @route   POST /api/auth/verify-aadhaar-otp
// @access  Public
exports.verifyAadhaarOtp = async (req, res, next) => {
  try {
    const { aadhaarNumber, otp, txnId } = req.body;

    if (!aadhaarNumber || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Aadhaar number and 6-digit OTP received on mobile are required',
      });
    }

    const cleanAadhaar = String(aadhaarNumber).replace(/\s/g, '');
    const cleanOtp = String(otp).trim();
    const record = activeAadhaarOtps.get(cleanAadhaar);

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP request found for this Aadhaar. Please request a new OTP.',
      });
    }

    if (Date.now() > record.expiresAt) {
      activeAadhaarOtps.delete(cleanAadhaar);
      return res.status(400).json({
        success: false,
        message: 'OTP has expired (validity is 5 minutes). Please request a new OTP.',
      });
    }

    // STRICT check: OTP must match the real dynamic 6-digit OTP generated for this mobile
    if (record.otp !== cleanOtp) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect OTP entered. Please enter the exact 6-digit OTP sent to your mobile number.',
      });
    }

    const aadhaarMasked = `XXXX-XXXX-${cleanAadhaar.slice(-4)}`;
    const aadhaarProofToken = hashData(`UIDAI_VERIFIED_${cleanAadhaar}_${record.mobileNumber}_${Date.now()}`);

    // Store in verified registry with 30-minute validity to complete registration form
    verifiedAadhaarRegistry.set(cleanAadhaar, {
      mobileNumber: record.mobileNumber,
      aadhaarProofToken,
      verifiedAt: Date.now(),
      expiresAt: Date.now() + 30 * 60 * 1000,
    });

    // Clean up OTP session upon successful verification
    activeAadhaarOtps.delete(cleanAadhaar);

    return res.status(200).json({
      success: true,
      message: `Identity verified successfully via OTP delivered to +91 ${record.mobileNumber}`,
      aadhaarMasked,
      aadhaarProofToken,
      verifiedMobile: record.mobileNumber,
      isVerified: true,
      authTimestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register a new citizen with Blockchain Identity Anchoring
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const {
      name,
      username,
      email,
      password,
      confirmPassword,
      dob,
      mobileNumber,
      aadhaarNumber,
      aadhaarProofToken,
      gender,
      category,
      annualIncome,
      occupation,
      state,
      district,
      pincode,
      landOwnership,
      landAreaAcres,
      residentialArea,
      educationLevel,
      vehicleOwnership,
      disabilityStatus,
      disabilityPercentage,
    } = req.body;

    // Validate required fields
    if (!name || !username || !email || !password || !dob || !mobileNumber) {
      return res.status(400).json({
        success: false,
        message: 'Name, Username, Email, Password, Date of Birth, and Mobile Number are required.',
      });
    }

    // Constraint 1: Full Name (3-60 characters, alphabetic and spaces only)
    const cleanName = name.trim();
    if (cleanName.length < 3 || cleanName.length > 60 || !/^[a-zA-Z\s.]{3,60}$/.test(cleanName)) {
      return res.status(400).json({
        success: false,
        message: 'Full Name must be between 3 and 60 characters and contain only letters, dots, and spaces.',
      });
    }

    // Constraint 2: Username (3-30 alphanumeric and underscore)
    const cleanUsername = username.toLowerCase().trim();
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username must be 3-30 characters long and contain only letters, numbers, and underscores.',
      });
    }

    // Constraint 3: Email Format
    const cleanEmail = email.toLowerCase().trim();
    if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address format (e.g. citizen@example.com).',
      });
    }

    // Constraint 4: Password Length & Confirmation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }
    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and Confirm Password do not match.',
      });
    }

    // Constraint 5: Mobile Number (10 digits starting with 6-9)
    const cleanMobile = String(mobileNumber).trim();
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      });
    }

    // Constraint 6: Date of Birth & Age (Must be >= 18 and <= 100 years)
    const calculatedAge = calculateAgeFromDob(dob);
    const birthDate = new Date(dob);
    const today = new Date();
    if (isNaN(birthDate.getTime()) || birthDate > today) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid past Date of Birth (YYYY-MM-DD).',
      });
    }
    if (calculatedAge < 18) {
      return res.status(400).json({
        success: false,
        message: `Citizen must be at least 18 years old to register (Current calculated age: ${calculatedAge} years).`,
      });
    }
    if (calculatedAge > 100) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Date of Birth (Age exceeds 100 years).',
      });
    }

    // Constraint 7: Mandatory Aadhaar Number Format (12 digits)
    const rawAadhaarClean = aadhaarNumber ? String(aadhaarNumber).replace(/\s/g, '') : '';
    if (!rawAadhaarClean || !/^\d{12}$/.test(rawAadhaarClean) || /^(\d)\1{11}$/.test(rawAadhaarClean)) {
      return res.status(400).json({
        success: false,
        message: 'A valid 12-digit Aadhaar number is mandatory for registration.',
      });
    }

    // Constraint 7B: STRICT ENFORCEMENT - Mandatory Aadhaar & Mobile OTP Verification
    const verifiedRecord = verifiedAadhaarRegistry.get(rawAadhaarClean);
    const isOtpVerified =
      verifiedRecord &&
      verifiedRecord.mobileNumber === cleanMobile &&
      Date.now() <= verifiedRecord.expiresAt &&
      (!req.body.aadhaarProofToken || req.body.aadhaarProofToken === verifiedRecord.aadhaarProofToken);

    if (!isOtpVerified) {
      return res.status(400).json({
        success: false,
        requiresAadhaarOtpVerification: true,
        message:
          'Mandatory Identity Verification Required: Citizens cannot register without verifying Aadhaar with the OTP sent to their mobile number. Please click "Verify with OTP" and enter the 6-digit code received on your mobile.',
      });
    }

    // Check unique Aadhaar in database
    const last4 = rawAadhaarClean.slice(-4);
    const aadhaarMasked = `XXXX-XXXX-${last4}`;
    const existingAadhaar = await User.findOne({ aadhaarMasked });
    if (existingAadhaar) {
      return res.status(400).json({
        success: false,
        message: `A citizen account is already registered with Aadhaar (${aadhaarMasked}). Please login instead.`,
      });
    }

    // Constraint 8: Annual Income (Non-negative number <= 10 Crore)
    const parsedIncome = annualIncome !== undefined && annualIncome !== '' ? Number(annualIncome) : 0;
    if (isNaN(parsedIncome) || parsedIncome < 0 || parsedIncome > 100000000) {
      return res.status(400).json({
        success: false,
        message: 'Annual Family Income must be a non-negative number up to ₹10,00,00,000.',
      });
    }

    // Constraint 9: Land Area constraint
    const hasLand = Boolean(landOwnership);
    const parsedLandArea = landAreaAcres !== undefined && landAreaAcres !== '' ? Number(landAreaAcres) : (hasLand ? 1.0 : 0);
    if (hasLand && (isNaN(parsedLandArea) || parsedLandArea <= 0 || parsedLandArea > 10000)) {
      return res.status(400).json({
        success: false,
        message: 'Land area must be greater than 0 acres if land ownership is declared.',
      });
    }

    // Constraint 10: Pincode (6 digits if provided)
    const cleanPincode = pincode ? String(pincode).trim() : '';
    if (cleanPincode && !/^\d{6}$/.test(cleanPincode)) {
      return res.status(400).json({
        success: false,
        message: 'Pincode must be a valid 6-digit Indian postal code.',
      });
    }

    // Check unique username
    const existingUsername = await User.findOne({ username: cleanUsername });
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: `Username '@${cleanUsername}' is already taken. Please choose another username.`,
      });
    }

    // Check unique email
    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const citizenId = `CIT-${Date.now().toString().slice(-4)}-${last4}`;

    // Create User record in MongoDB
    const user = new User({
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      password, // Mongoose pre-save hook will hash this
      phone: cleanMobile,
      mobileNumber: cleanMobile,
      dob: String(dob),
      age: calculatedAge,
      citizenId,
      aadhaarMasked,
      aadhaarReferenceHash: hashData(`AADHAAR_REF:${rawAadhaarClean}`),
      isAadhaarVerified: true,
      aadhaarVerifiedAt: new Date(),
      gender: gender || 'Male',
      category: category || 'General',
      annualIncome: parsedIncome,
      occupation: occupation || 'Farmer',
      state: (state || 'Tamil Nadu').trim(),
      district: (district || 'Coimbatore').trim(),
      pincode: cleanPincode || '641001',
      landOwnership: hasLand,
      landAreaAcres: hasLand ? parsedLandArea : 0,
      residentialArea: residentialArea || (hasLand ? 'Rural' : 'Urban'),
      educationLevel: educationLevel || 'Secondary School (10th)',
      vehicleOwnership: vehicleOwnership || 'None',
      disabilityStatus: Boolean(disabilityStatus),
      disabilityPercentage: disabilityStatus ? Number(disabilityPercentage || 40) : 0,
      isProfileComplete: true,
    });

    await user.save();

    // Anchor Identity Commitment with canonical password hash to Blockchain Smart Contract
    const blockchainReceipt = await registerCitizenOnChain({
      username: cleanUsername,
      passwordHash: user.password,
      aadhaarNumber: rawAadhaarClean || last4,
      citizenId,
      isAadhaarVerified: true,
    });

    user.blockchainIdentityHash = blockchainReceipt.credentialCommitment;
    user.blockchainTxHash = blockchainReceipt.txHash;
    user.blockchainBlockNumber = blockchainReceipt.blockNumber;
    user.onChainRegisteredAt = blockchainReceipt.registeredAt;
    await user.save();

    // Consume verified OTP session upon registration completion
    verifiedAadhaarRegistry.delete(rawAadhaarClean);

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Citizen identity registered and anchored to Blockchain Smart Contract',
      token,
      user: {
        id: user._id,
        citizenId: user.citizenId,
        name: user.name,
        username: user.username,
        email: user.email,
        mobileNumber: user.mobileNumber,
        dob: user.dob,
        age: user.age,
        role: user.role,
        aadhaarMasked: user.aadhaarMasked,
        isAadhaarVerified: user.isAadhaarVerified,
        gender: user.gender,
        category: user.category,
        occupation: user.occupation,
        annualIncome: user.annualIncome,
        educationLevel: user.educationLevel,
        landOwnership: user.landOwnership,
        landAreaAcres: user.landAreaAcres,
        residentialArea: user.residentialArea,
        disabilityStatus: user.disabilityStatus,
        disabilityPercentage: user.disabilityPercentage,
        state: user.state,
        district: user.district,
        incomeCertificate: user.incomeCertificate,
        landCertificate: user.landCertificate,
        collegeIdCard: user.collegeIdCard,
        marksheetCertificate: user.marksheetCertificate,
        disabilityCertificate: user.disabilityCertificate,
        hasValidIncomeCertificate: user.hasValidIncomeCertificate(),
        incomeCertificateRemainingDays: user.getIncomeCertificateRemainingDays(),
        hasValidLandCertificate: user.hasValidLandCertificate(),
        hasValidCollegeId: user.hasValidCollegeId(),
        hasValidMarksheet: user.hasValidMarksheet(),
        hasValidDisabilityCertificate: user.hasValidDisabilityCertificate(),
        completenessScore: user.getProfileCompleteness(),
        blockchainProof: {
          txHash: blockchainReceipt.txHash,
          blockNumber: blockchainReceipt.blockNumber,
          contractAddress: blockchainReceipt.contractAddress,
          registeredAt: blockchainReceipt.registeredAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};


// @desc    Login citizen using Username & Password verified via Blockchain
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { username, email, password, portal } = req.body;
    const loginIdentifier = (username || email || '').toLowerCase().trim();

    if (!loginIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both username/email and password',
      });
    }

    // Find citizen by username OR email
    const user = await User.findOne({
      $or: [{ username: loginIdentifier }, { email: loginIdentifier }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    // 1. Password verification
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    // Enforce strict portal isolation: non-admin accounts MUST NOT sign in via Admin Portal
    const normalizedPortal = typeof portal === 'string' ? portal.toLowerCase().trim() : '';
    if (normalizedPortal === 'admin' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        errorType: 'UNAUTHORIZED_PORTAL_ACCESS',
        message: 'Access Denied: Citizen or non-administrator accounts cannot sign in via the Admin Portal.',
      });
    }
    if (normalizedPortal === 'citizen' && user.role === 'admin') {
      return res.status(403).json({
        success: false,
        errorType: 'ADMIN_USE_ADMIN_PORTAL',
        message: 'Administrator account detected. Please switch to the Admin Portal tab to sign in.',
      });
    }

    // 2. Blockchain Smart Contract Cryptographic Verification
    const blockchainVerifyResult = await verifyCitizenLoginOnChain(user.username, user.password);

    if (!blockchainVerifyResult.isValid) {
      return res.status(401).json({
        success: false,
        message: 'Blockchain verification failed: Identity commitment mismatch on smart contract.',
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful (Identity cryptographically validated on Blockchain)',
      token,
      user: {
        id: user._id,
        citizenId: user.citizenId,
        name: user.name,
        username: user.username,
        email: user.email,
        mobileNumber: user.mobileNumber,
        dob: user.dob,
        age: user.age,
        role: user.role,
        aadhaarMasked: user.aadhaarMasked,
        isAadhaarVerified: user.isAadhaarVerified,
        gender: user.gender,
        category: user.category,
        occupation: user.occupation,
        annualIncome: user.annualIncome,
        educationLevel: user.educationLevel,
        landOwnership: user.landOwnership,
        landAreaAcres: user.landAreaAcres,
        residentialArea: user.residentialArea,
        disabilityStatus: user.disabilityStatus,
        disabilityPercentage: user.disabilityPercentage,
        state: user.state,
        district: user.district,
        incomeCertificate: user.incomeCertificate,
        landCertificate: user.landCertificate,
        collegeIdCard: user.collegeIdCard,
        marksheetCertificate: user.marksheetCertificate,
        disabilityCertificate: user.disabilityCertificate,
        hasValidIncomeCertificate: user.hasValidIncomeCertificate(),
        incomeCertificateRemainingDays: user.getIncomeCertificateRemainingDays(),
        hasValidLandCertificate: user.hasValidLandCertificate(),
        hasValidCollegeId: user.hasValidCollegeId(),
        hasValidMarksheet: user.hasValidMarksheet(),
        hasValidDisabilityCertificate: user.hasValidDisabilityCertificate(),
        completenessScore: user.getProfileCompleteness(),
        blockchainAuditProof: {
          txHash: blockchainVerifyResult.txHash || user.blockchainTxHash,
          blockNumber: blockchainVerifyResult.blockNumber || user.blockchainBlockNumber,
          verificationTx: blockchainVerifyResult.verificationTx,
          verifiedAt: blockchainVerifyResult.verifiedAt || new Date().toISOString(),
          status: 'ON_CHAIN_VALIDATED',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in citizen
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const hasValidIncomeCert = user.hasValidIncomeCertificate();
    const remainingDays = user.getIncomeCertificateRemainingDays();

    res.status(200).json({
      success: true,
      user: {
        ...user.toObject(),
        hasValidIncomeCertificate: hasValidIncomeCert,
        incomeCertificateRemainingDays: remainingDays,
        hasValidLandCertificate: user.hasValidLandCertificate(),
        hasValidCollegeId: user.hasValidCollegeId(),
        hasValidMarksheet: user.hasValidMarksheet(),
        hasValidDisabilityCertificate: user.hasValidDisabilityCertificate(),
        completenessScore: user.getProfileCompleteness(),
      },
    });
  } catch (error) {
    next(error);
  }
};
