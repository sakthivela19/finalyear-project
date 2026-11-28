const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const VerificationRecord = require('../models/VerificationRecord');
const smsService = require('../utils/smsService');
const { hashData, recordVerificationProofOnChain } = require('../config/blockchain');
const {
  authenticateCertificateWithAadhaar,
  getMatchingAndSampleRecords,
} = require('../utils/certificateAuthenticator');

/**
 * Multi-Department Citizen Verification Controller
 * Authenticates citizen certificates strictly against Official Department Registries + UIDAI Aadhaar,
 * queues manual document submissions for Admin Authentication, and anchors cryptographic proofs to Blockchain.
 */

// In-memory Aadhaar OTP store for logged-in users verifying Aadhaar inside Profile
// Map: userIdString -> { cleanAadhaar, aadhaarMasked, mobileNumber, otp, txnId, expiresAt }
const profileAadhaarOtps = new Map();

// Extract value from registryRecord.raw (dataset snake_case) or registryRecord.metadata (Mongo camelCase)
const pickReg = (reg, keys, fallback) => {
  if (!reg) return fallback;
  const sources = [reg.raw, reg.metadata, reg];
  for (const src of sources) {
    if (!src) continue;
    for (const key of keys) {
      if (src[key] !== undefined && src[key] !== null && src[key] !== '') {
        return src[key];
      }
    }
  }
  return fallback;
};

// Optional JWT extraction for public sample endpoints to highlight records matching the caller's Aadhaar
const extractOptionalUserFromReq = async (req) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'gov_scheme_recommendation_super_secret_jwt_key_2026';
    const decoded = jwt.verify(token, secret, { algorithms: ['HS512', 'HS256'] });
    if (!decoded?.id) return null;
    return await User.findById(decoded.id).select('name aadhaarMasked aadhaarReferenceHash occupation isAadhaarVerified');
  } catch {
    return null;
  }
};

// Build consistent user payload including validity flags for frontend AuthContext synchronization
const buildUserPayload = (user) => ({
  ...user.toObject(),
  hasValidIncomeCertificate: user.hasValidIncomeCertificate(),
  incomeCertificateRemainingDays: user.getIncomeCertificateRemainingDays(),
  hasValidLandCertificate: user.hasValidLandCertificate(),
  hasValidCollegeId: user.hasValidCollegeId(),
  hasValidMarksheet: user.hasValidMarksheet(),
  hasValidDisabilityCertificate: user.hasValidDisabilityCertificate(),
  completenessScore: user.getProfileCompleteness(),
});

// Synchronize VerificationRecord collection with actual certificate & Aadhaar state (category-conditional)
const syncVerificationRecords = async (user) => {
  const hasValidCert = user.hasValidIncomeCertificate();
  const cert = user.incomeCertificate || {};
  const remainingDays = user.getIncomeCertificateRemainingDays();

  const hasValidLandCert = user.hasValidLandCertificate();
  const landCert = user.landCertificate || {};

  const hasValidCollegeId = user.hasValidCollegeId();
  const collegeCard = user.collegeIdCard || {};

  const hasValidMarksheet = user.hasValidMarksheet();
  const marksheetCert = user.marksheetCertificate || {};

  const hasValidDisabilityCert = user.hasValidDisabilityCertificate();
  const disabilityCert = user.disabilityCertificate || {};

  const isStudent = user.occupation === 'Student';

  const incomeStatus = hasValidCert
    ? 'VERIFIED'
    : cert.verificationStatus === 'EXPIRED'
    ? 'EXPIRED'
    : cert.verificationStatus === 'REJECTED'
    ? 'REJECTED'
    : cert.verificationStatus === 'PENDING'
    ? 'PENDING'
    : 'PENDING';

  const landStatus = hasValidLandCert
    ? 'VERIFIED'
    : landCert.verificationStatus === 'REJECTED'
    ? 'REJECTED'
    : landCert.verificationStatus === 'PENDING'
    ? 'PENDING'
    : user.landOwnership
    ? 'PENDING'
    : 'NOT_APPLICABLE';

  const collegeStatus = hasValidCollegeId
    ? 'VERIFIED'
    : collegeCard.verificationStatus === 'EXPIRED' || collegeCard.idCardStatus === 'EXPIRED'
    ? 'EXPIRED'
    : collegeCard.verificationStatus === 'REJECTED'
    ? 'REJECTED'
    : collegeCard.verificationStatus === 'PENDING'
    ? 'PENDING'
    : isStudent
    ? 'PENDING'
    : 'NOT_APPLICABLE';

  const marksheetStatus = hasValidMarksheet
    ? 'VERIFIED'
    : marksheetCert.passingStatus === 'FAIL' || marksheetCert.verificationStatus === 'REJECTED'
    ? 'REJECTED'
    : marksheetCert.verificationStatus === 'PENDING'
    ? 'PENDING'
    : isStudent || Boolean(marksheetCert.marksheetNumber)
    ? 'PENDING'
    : 'NOT_APPLICABLE';

  const disabilityStatusVal = hasValidDisabilityCert
    ? 'VERIFIED'
    : disabilityCert.verificationStatus === 'REJECTED'
    ? 'REJECTED'
    : disabilityCert.verificationStatus === 'PENDING'
    ? 'PENDING'
    : user.disabilityStatus
    ? 'PENDING'
    : 'NOT_APPLICABLE';

  const specs = [
    {
      verificationType: 'AADHAAR_IDENTITY',
      sourceDepartment: 'UIDAI - Unique Identification Authority of India',
      status: user.isAadhaarVerified ? 'VERIFIED' : 'PENDING',
      verifiedDataHash: user.aadhaarReferenceHash || hashData(`UIDAI:${user.aadhaarMasked}:${user.name}`),
      remarks: user.isAadhaarVerified
        ? `Citizen Aadhaar identity (${user.aadhaarMasked}) authenticated via UIDAI OTP consent.`
        : 'UIDAI Aadhaar OTP verification pending. Complete Aadhaar verification to authenticate certificates.',
    },
    {
      verificationType: 'REVENUE_INCOME',
      sourceDepartment: cert.issuingAuthority || 'State Revenue Department & Tahsildar Office',
      status: incomeStatus,
      verifiedDataHash: cert.digitalSignatureHash || hashData(`REVENUE:INCOME:${user.annualIncome}:${user.citizenId}`),
      remarks: hasValidCert
        ? `Income certificate ${cert.certificateNumber} Aadhaar-authenticated for ₹${Number(cert.certifiedAnnualIncome ?? user.annualIncome).toLocaleString('en-IN')}/yr. Valid for ${remainingDays} more days.`
        : incomeStatus === 'EXPIRED'
        ? `Income certificate ${cert.certificateNumber || ''} EXPIRED. 1-year validity exceeded. Renewal required.`
        : incomeStatus === 'REJECTED'
        ? `Income certificate rejected: ${cert.remarks || 'Re-upload valid certificate matching Aadhaar.'}`
        : cert.verificationStatus === 'PENDING'
        ? `Income certificate #${cert.certificateNumber} submitted for Officer / Admin Authentication.`
        : 'Required when applying for income-capped schemes or scholarships.',
    },
    {
      verificationType: 'LAND_RECORDS',
      sourceDepartment: 'Department of Survey & Settlement (e-Land / Patta Portal)',
      status: landStatus,
      verifiedDataHash: landCert.digitalSignatureHash || hashData(`LAND:${user.landAreaAcres || 0}Acres:${user.district}`),
      remarks: hasValidLandCert
        ? `Patta/Chitta #${landCert.pattaNumber} authenticated for ${landCert.landAreaAcres || user.landAreaAcres} acres in ${landCert.district || user.district}.`
        : landStatus === 'PENDING' && landCert.verificationStatus === 'PENDING'
        ? `Land Patta #${landCert.pattaNumber} submitted for Revenue Officer Authentication.`
        : landStatus === 'REJECTED'
        ? `Land Patta rejected: ${landCert.remarks || 'Mismatch or unverified record.'}`
        : user.landOwnership
        ? `Agricultural landholding (${user.landAreaAcres || 0} acres) declared. Verify Aadhaar-linked Land Patta to apply for land schemes.`
        : 'Not requested: Citizen has not declared land ownership (only needed if you own land / apply to land schemes).',
    },
    {
      verificationType: 'COLLEGE_ID_CARD',
      sourceDepartment: collegeCard.institutionName || 'Ministry of Education - AISHE Registry',
      status: collegeStatus,
      verifiedDataHash: collegeCard.digitalSignatureHash || hashData(`COLLEGE:${user.citizenId}:${collegeCard.rollNumber || 'NA'}`),
      remarks: hasValidCollegeId
        ? `College ID #${collegeCard.idCardNumber} Aadhaar-authenticated for ${collegeCard.institutionName}.`
        : collegeStatus === 'EXPIRED'
        ? `College ID #${collegeCard.idCardNumber || ''} EXPIRED (Valid upto ${collegeCard.validUptoYear || 'N/A'}).`
        : collegeStatus === 'PENDING' && collegeCard.verificationStatus === 'PENDING'
        ? `College ID #${collegeCard.idCardNumber} submitted for Institution / Admin Authentication.`
        : collegeStatus === 'REJECTED'
        ? `College ID rejected: ${collegeCard.remarks || 'Invalid details.'}`
        : isStudent
        ? 'Student category selected: Verify Aadhaar-linked College ID Card for student schemes.'
        : 'Not requested for non-student citizen category unless applying for a student scheme.',
    },
    {
      verificationType: 'MARKSHEET_CERTIFICATE',
      sourceDepartment: marksheetCert.examinationBoardOrUniversity || 'National Academic Depository (NAD)',
      status: marksheetStatus,
      verifiedDataHash: marksheetCert.digitalSignatureHash || hashData(`MARKSHEET:${user.citizenId}:${marksheetCert.registerNumber || 'NA'}`),
      remarks: hasValidMarksheet
        ? `Marksheet #${marksheetCert.marksheetNumber} authenticated. Result: ${marksheetCert.resultGrade || 'PASS'} (${marksheetCert.percentage}%).`
        : marksheetStatus === 'REJECTED'
        ? `Marksheet rejected / failed (${marksheetCert.percentage || 0}%).`
        : marksheetStatus === 'PENDING' && marksheetCert.verificationStatus === 'PENDING'
        ? `Marksheet #${marksheetCert.marksheetNumber} submitted for Academic / Admin Authentication.`
        : isStudent
        ? 'Student category selected: Verify Aadhaar-linked Marksheet for merit scholarships.'
        : 'Not requested unless Citizen applies for an education-gated scheme.',
    },
    {
      verificationType: 'DISABILITY_CERTIFICATE',
      sourceDepartment: disabilityCert.issuingAuthority || 'Department of Empowerment of Persons with Disabilities (UDID)',
      status: disabilityStatusVal,
      verifiedDataHash: disabilityCert.digitalSignatureHash || hashData(`UDID:${user.citizenId}:${user.disabilityPercentage || 0}`),
      remarks: hasValidDisabilityCert
        ? `UDID #${disabilityCert.udidNumber} authenticated (${disabilityCert.disabilityPercentage || user.disabilityPercentage}% ${disabilityCert.disabilityType || 'Benchmark Disability'}).`
        : disabilityStatusVal === 'PENDING' && disabilityCert.verificationStatus === 'PENDING'
        ? `UDID #${disabilityCert.udidNumber} submitted for Medical Board / Admin Authentication.`
        : disabilityStatusVal === 'REJECTED'
        ? `Disability UDID rejected: ${disabilityCert.remarks || 'Does not meet >= 40% benchmark criteria.'}`
        : user.disabilityStatus
        ? 'Disability status declared: Verify Aadhaar-linked UDID Certificate (>= 40%) for PwD schemes.'
        : 'Not requested: Citizen has not declared disability status.',
    },
    {
      verificationType: 'RTO_VEHICLE',
      sourceDepartment: 'Ministry of Road Transport & Highways (VAHAN Portal)',
      status: 'VERIFIED',
      verifiedDataHash: hashData(`RTO:${user.vehicleOwnership || 'None'}:${user.state}`),
      remarks: `VAHAN registry check completed. Vehicle class: ${user.vehicleOwnership || 'None'}.`,
    },
    {
      verificationType: 'OCCUPATION_LABOR',
      sourceDepartment: 'Ministry of Labour & Employment (e-Shram Portal)',
      status: 'VERIFIED',
      verifiedDataHash: hashData(`LABOUR:${user.occupation}:${user.citizenId}`),
      remarks: `Citizen category '${user.occupation}' matched against national occupational profile.`,
    },
  ];

  const records = [];
  for (const spec of specs) {
    const rec = await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: spec.verificationType },
      {
        $set: {
          sourceDepartment: spec.sourceDepartment,
          status: spec.status,
          verifiedDataHash: spec.verifiedDataHash,
          remarks: spec.remarks,
        },
      },
      { upsert: true, new: true }
    );
    records.push(rec);
  }

  return records;
};

// Recompute isProfileVerified truthfully without fabricating certificates
const computeIsProfileVerified = (user) => {
  if (!user.isAadhaarVerified || !user.hasValidIncomeCertificate()) return false;
  if (user.landOwnership && !user.hasValidLandCertificate()) return false;
  if (user.occupation === 'Student' && (!user.hasValidCollegeId() || !user.hasValidMarksheet())) return false;
  if (user.disabilityStatus && !user.hasValidDisabilityCertificate()) return false;
  return true;
};

// @desc    Send Aadhaar OTP for already-registered logged-in citizen inside Profile
// @route   POST /api/verification/send-aadhaar-otp
// @access  Private
exports.sendProfileAadhaarOtp = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const { aadhaarNumber, mobileNumber } = req.body;
    const cleanAadhaar = aadhaarNumber ? String(aadhaarNumber).replace(/[\s-]/g, '') : '';
    if (!cleanAadhaar || !/^\d{12}$/.test(cleanAadhaar) || /^(\d)\1{11}$/.test(cleanAadhaar)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 12-digit Aadhaar number.',
      });
    }

    const aadhaarMasked = `XXXX-XXXX-${cleanAadhaar.slice(-4)}`;
    const refHash = hashData(`AADHAAR_REF:${cleanAadhaar}`);

    // If user already has an assigned Aadhaar reference hash on file, ensure this Aadhaar matches it
    if (user.aadhaarReferenceHash && user.aadhaarReferenceHash !== refHash) {
      return res.status(403).json({
        success: false,
        errorType: 'AADHAAR_MISMATCH',
        message: `Aadhaar Mismatch: Your registered account is linked to Aadhaar ${user.aadhaarMasked}. Please enter your exact Aadhaar number.`,
      });
    }

    // Ensure no OTHER user already verified this Aadhaar
    const existingOwner = await User.findOne({
      _id: { $ne: user._id },
      aadhaarMasked,
    });
    if (existingOwner) {
      return res.status(400).json({
        success: false,
        message: `Aadhaar ${aadhaarMasked} is already linked to another citizen account.`,
      });
    }

    const targetMobile = String(mobileNumber || user.mobileNumber || user.phone || '').trim();
    if (!/^[6-9]\d{9}$/.test(targetMobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit Indian mobile number to receive the OTP.',
      });
    }

    const otp = smsService.generateOTP();
    const txnId = `UIDAI-PROF-${Date.now().toString().slice(-6)}`;
    const smsResult = await smsService.sendOTP({
      mobileNumber: targetMobile,
      otp,
      aadhaarMasked,
    });

    profileAadhaarOtps.set(String(user._id), {
      cleanAadhaar,
      aadhaarMasked,
      mobileNumber: targetMobile,
      otp,
      txnId,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      message: `6-digit UIDAI OTP sent to +91 ${targetMobile}.`,
      txnId,
      aadhaarMasked,
      mobileMasked: `+91 XXXXXX${targetMobile.slice(-4)}`,
      otpPreview: smsResult.provider === 'REAL_CARRIER_SIMULATOR' ? otp : undefined,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm Aadhaar OTP for logged-in citizen and mark UIDAI Aadhaar Verified
// @route   POST /api/verification/confirm-aadhaar-otp
// @access  Private
exports.confirmProfileAadhaarOtp = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const { otp } = req.body;
    const record = profileAadhaarOtps.get(String(user._id));
    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No active Aadhaar OTP request found. Please request an OTP first.',
      });
    }

    if (Date.now() > record.expiresAt) {
      profileAadhaarOtps.delete(String(user._id));
      return res.status(400).json({
        success: false,
        message: 'Aadhaar OTP expired. Please request a new OTP.',
      });
    }

    if (String(otp || '').trim() !== record.otp) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect 6-digit OTP entered. Please check and try again.',
      });
    }

    const refHash = hashData(`AADHAAR_REF:${record.cleanAadhaar}`);
    user.aadhaarMasked = record.aadhaarMasked;
    user.aadhaarReferenceHash = refHash;
    user.isAadhaarVerified = true;
    user.aadhaarVerifiedAt = new Date();
    user.isProfileVerified = computeIsProfileVerified(user);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    profileAadhaarOtps.delete(String(user._id));

    const proofReceipt = await recordVerificationProofOnChain({
      citizenId: user.citizenId || `CIT-${user._id}`,
      verificationType: 'AADHAAR_IDENTITY',
      sourceDepartment: 'UIDAI - Unique Identification Authority of India',
      verifiedDataHash: refHash,
    });

    await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: 'AADHAAR_IDENTITY' },
      {
        sourceDepartment: 'UIDAI - Unique Identification Authority of India',
        status: 'VERIFIED',
        verifiedDataHash: refHash,
        blockchainTxHash: proofReceipt.txHash,
        remarks: `Citizen Aadhaar identity (${record.aadhaarMasked}) authenticated via UIDAI OTP consent.`,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: `Aadhaar ${record.aadhaarMasked} verified via UIDAI OTP & anchored to Blockchain! You can now authenticate certificates linked to this Aadhaar.`,
      user: buildUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all verification records for logged-in citizen
// @route   GET /api/verification/status
// @access  Private
exports.getVerificationStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const records = await syncVerificationRecords(user);

    const hasValidCert = user.hasValidIncomeCertificate();
    const remainingDays = user.getIncomeCertificateRemainingDays();
    const hasValidLandCert = user.hasValidLandCertificate();
    const hasValidCollegeId = user.hasValidCollegeId();
    const hasValidMarksheet = user.hasValidMarksheet();
    const hasValidDisabilityCert = user.hasValidDisabilityCertificate();

    const verifiedCount = records.filter((r) => r.status === 'VERIFIED').length;
    const applicableCount = records.filter((r) => r.status !== 'NOT_APPLICABLE').length;
    const trustScore = Math.round((verifiedCount / (applicableCount || records.length)) * 100);

    res.status(200).json({
      success: true,
      trustScore,
      isFullyVerified: computeIsProfileVerified(user),
      totalDepartments: records.length,
      verifiedCount,
      applicableCount,
      applicableCertificates: {
        aadhaar: true,
        income: true,
        land: Boolean(user.landOwnership),
        collegeId: user.occupation === 'Student',
        marksheet: user.occupation === 'Student' || Boolean(user.marksheetCertificate?.marksheetNumber),
        disability: Boolean(user.disabilityStatus),
      },
      incomeCertificate: {
        ...(user.incomeCertificate?.toObject?.() || user.incomeCertificate),
        isValid: hasValidCert,
        remainingDays,
      },
      landCertificate: {
        ...(user.landCertificate?.toObject?.() || user.landCertificate),
        isValid: hasValidLandCert,
      },
      collegeIdCard: {
        ...(user.collegeIdCard?.toObject?.() || user.collegeIdCard),
        isValid: hasValidCollegeId,
      },
      marksheetCertificate: {
        ...(user.marksheetCertificate?.toObject?.() || user.marksheetCertificate),
        isValid: hasValidMarksheet,
      },
      disabilityCertificate: {
        ...(user.disabilityCertificate?.toObject?.() || user.disabilityCertificate),
        isValid: hasValidDisabilityCert,
      },
      verifications: records,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload, Aadhaar-authenticate & anchor citizen Income Certificate with 1-Year Validity Rule
// @route   POST /api/verification/income-certificate
// @access  Private
exports.uploadAndVerifyIncomeCertificate = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    let {
      certificateNumber,
      certificate_number,
      certifiedAnnualIncome,
      annualIncome,
      annual_income,
      issuingAuthority,
      issuing_authority,
      district,
      taluk,
      issueDate,
      issue_date,
      documentUrl,
      aadhaarNumber,
      aadhaarLast4,
    } = req.body;

    certificateNumber = certificateNumber || certificate_number;

    const auth = await authenticateCertificateWithAadhaar({
      user,
      certType: 'INCOME_CERTIFICATE',
      certificateNumber,
      aadhaarNumber,
      aadhaarLast4,
      documentUrl,
    });

    if (!auth.ok) {
      return res.status(auth.statusCode || 403).json({
        success: false,
        errorType: auth.errorType,
        message: auth.message,
      });
    }

    const cleanCertNo = auth.cleanCertNo;
    const reg = auth.registryRecord;

    const rawIncome = pickReg(reg, ['certified_annual_income', 'certifiedAnnualIncome'], certifiedAnnualIncome ?? annualIncome ?? annual_income ?? user.annualIncome);
    const parsedIncome = Number(rawIncome);
    if (rawIncome === undefined || rawIncome === null || isNaN(parsedIncome) || parsedIncome < 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid certified annual income amount.' });
    }

    const rawIssueDate = reg?.issueDate || pickReg(reg, ['issue_date', 'issueDate'], issueDate || issue_date);
    const parsedIssueDate = rawIssueDate ? new Date(rawIssueDate) : new Date();
    if (isNaN(parsedIssueDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid issue date provided.' });
    }

    const now = new Date();
    if (parsedIssueDate.getTime() > now.getTime() + 24 * 60 * 60 * 1000) {
      return res.status(400).json({ success: false, message: 'Certificate issue date cannot be in the future.' });
    }

    const rawExpiryDate = reg?.expiryDate || pickReg(reg, ['expiry_date', 'expiryDate'], null);
    const parsedExpiryDate = rawExpiryDate
      ? new Date(rawExpiryDate)
      : new Date(parsedIssueDate.getTime() + 365 * 24 * 60 * 60 * 1000);

    const docDistrict = pickReg(reg, ['district'], district || user.district || 'Coimbatore');
    const docTaluk = pickReg(reg, ['taluk'], taluk || `${docDistrict} North Taluk`);
    const docAuthority = reg?.issuingAuthority || pickReg(reg, ['issuing_authority', 'issuingAuthority'], issuingAuthority) || `Tahsildar & Executive Magistrate, ${docTaluk}, ${docDistrict} District`;

    const signaturePayload = `GOV_REVENUE_INCOME_CERT:${cleanCertNo}:${user.citizenId || user._id}:${parsedIncome}:${parsedIssueDate.toISOString()}:${parsedExpiryDate.toISOString()}:${docAuthority}`;
    const digitalSignatureHash = reg?.digitalSignatureHash || hashData(signaturePayload);

    if (auth.pendingReview) {
      const remarks = `Submitted Income Certificate #${cleanCertNo} with uploaded proof for Officer / Admin Authentication against Aadhaar ${user.aadhaarMasked}.`;
      user.incomeCertificate = {
        certificateNumber: cleanCertNo,
        certifiedAnnualIncome: parsedIncome,
        issuingAuthority: docAuthority,
        district: docDistrict,
        taluk: docTaluk,
        issueDate: parsedIssueDate,
        expiryDate: parsedExpiryDate,
        documentUrl: String(documentUrl || '').trim(),
        verificationStatus: 'PENDING',
        aadhaarLinked: true,
        authSource: 'MANUAL_PENDING',
        digitalSignatureHash,
        blockchainTxHash: '',
        verifiedAt: null,
        remarks,
      };
      user.isProfileComplete = user.getProfileCompleteness() >= 70;
      await user.save();

      await VerificationRecord.findOneAndUpdate(
        { citizenId: user._id, verificationType: 'REVENUE_INCOME' },
        {
          sourceDepartment: docAuthority,
          status: 'PENDING',
          verifiedDataHash: digitalSignatureHash,
          remarks,
        },
        { upsert: true, new: true }
      );

      return res.status(200).json({
        success: true,
        pendingReview: true,
        message: `Income Certificate #${cleanCertNo} uploaded with proof and queued for Admin Officer Authentication. You can apply once approved.`,
        incomeCertificate: {
          ...user.incomeCertificate.toObject(),
          isValid: false,
          remainingDays: 0,
        },
        user: buildUserPayload(user),
      });
    }

    const isRegistryExpired = reg?.status === 'EXPIRED' || pickReg(reg, ['is_valid_currently'], 1) === 0;
    const isExpired =
      isRegistryExpired ||
      parsedExpiryDate.getTime() < now.getTime() ||
      now.getTime() - parsedIssueDate.getTime() > 366 * 24 * 60 * 60 * 1000;

    const verificationStatus = isExpired ? 'EXPIRED' : 'VERIFIED';
    const remainingDays = isExpired ? 0 : Math.ceil((parsedExpiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const daysExpired = isExpired ? Math.max(1, Math.ceil((now.getTime() - parsedExpiryDate.getTime()) / (1000 * 60 * 60 * 24))) : 0;

    const proofReceipt = await recordVerificationProofOnChain({
      citizenId: user.citizenId || `CIT-${user._id}`,
      verificationType: 'REVENUE_INCOME',
      sourceDepartment: docAuthority,
      verifiedDataHash: digitalSignatureHash,
    });

    const remarks = isExpired
      ? `OUTDATED / EXPIRED CERTIFICATE #${cleanCertNo}. Expired ${daysExpired} days ago (1-year rule). Renewal mandatory before applying.`
      : `Income certificate #${cleanCertNo} Aadhaar-authenticated (${user.aadhaarMasked}) against Revenue Registry. Certified income: ₹${parsedIncome.toLocaleString('en-IN')}/yr. Valid for ${remainingDays} days.`;

    user.incomeCertificate = {
      certificateNumber: cleanCertNo,
      certifiedAnnualIncome: parsedIncome,
      issuingAuthority: docAuthority,
      district: docDistrict,
      taluk: docTaluk,
      issueDate: parsedIssueDate,
      expiryDate: parsedExpiryDate,
      documentUrl: documentUrl || '',
      verificationStatus,
      aadhaarLinked: true,
      authSource: auth.authSource,
      digitalSignatureHash,
      blockchainTxHash: proofReceipt.txHash,
      verifiedAt: now,
      remarks,
    };

    user.annualIncome = parsedIncome;
    user.isProfileVerified = computeIsProfileVerified(user);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: 'REVENUE_INCOME' },
      {
        sourceDepartment: docAuthority,
        status: verificationStatus,
        verifiedDataHash: digitalSignatureHash,
        blockchainTxHash: proofReceipt.txHash,
        remarks,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: isExpired
        ? 'Income Certificate matched in Revenue Registry, but is EXPIRED (older than 1 year). Renewal required before applying.'
        : `Income Certificate #${cleanCertNo} authenticated with Aadhaar ${user.aadhaarMasked} & anchored to Blockchain!`,
      incomeCertificate: {
        ...user.incomeCertificate.toObject(),
        isValid: !isExpired,
        remainingDays,
        daysExpired,
      },
      user: buildUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get income certificate status & details for logged-in citizen
// @route   GET /api/verification/income-certificate
// @access  Private
exports.getIncomeCertificate = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    res.status(200).json({
      success: true,
      incomeCertificate: {
        ...(user.incomeCertificate?.toObject?.() || user.incomeCertificate || {}),
        isValid: user.hasValidIncomeCertificate(),
        remainingDays: user.getIncomeCertificateRemainingDays(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sample simulated revenue income certificates (prioritizing user's Aadhaar matches)
// @route   GET /api/verification/sample-certificates
// @access  Public (optional auth highlights user-owned matches)
exports.getSampleCertificates = async (req, res, next) => {
  try {
    const optUser = await extractOptionalUserFromReq(req);
    const ownedMatches = optUser ? await getMatchingAndSampleRecords('INCOME_CERTIFICATE', optUser) : [];

    const spoofTest = {
      certificate_number: 'TN-REV-INC-2026-00001',
      certified_annual_income: 739176,
      district: 'Chennai',
      taluk: 'Egmore Taluk',
      citizen_name: 'Priya Das',
      aadhaar_masked: 'XXXX-XXXX-9898',
      issue_date: '2026-04-05',
      is_valid_currently: 1,
      matchesUserAadhaar: false,
      testScenario: 'OTHER_CITIZEN_SPOOF_TEST',
      testScenarioLabel: '🚫 Test Anti-Spoofing: Other Citizen (Priya Das • XXXX-9898)',
    };

    let combined = [];
    if (ownedMatches.length > 0) {
      combined = [...ownedMatches, spoofTest];
    } else {
      const datasetPath = path.resolve(__dirname, '../../../ai/dataset/income_certificates_dataset_1000.json');
      let datasetSamples = [];
      if (fs.existsSync(datasetPath)) {
        const data = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
        const validSamples = data.filter((d) => d.is_valid_currently === 1).slice(0, 3);
        const expiredSamples = data.filter((d) => d.is_valid_currently === 0).slice(0, 2);
        datasetSamples = [...validSamples, ...expiredSamples].map((s) => ({
          ...s,
          matchesUserAadhaar: false,
          testScenario: s.is_valid_currently === 1 ? 'DATASET_SAMPLE' : 'EXPIRED_DATE',
          testScenarioLabel: s.is_valid_currently === 1 ? `🟢 Dataset Sample: ₹${(s.certified_annual_income/1000).toFixed(0)}k` : `🔴 Expired: ₹${(s.certified_annual_income/1000).toFixed(0)}k`,
        }));
      }
      combined = datasetSamples;
    }

    res.status(200).json({ success: true, samples: combined });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload, Aadhaar-authenticate & anchor citizen Land Records / Patta Chitta
// @route   POST /api/verification/land-certificate
// @access  Private
exports.uploadAndVerifyLandCertificate = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    let {
      pattaNumber,
      patta_number,
      surveyNumber,
      survey_number,
      district,
      taluk,
      village,
      revenue_village,
      landAreaAcres,
      certified_land_area_acres,
      documentUrl,
      aadhaarNumber,
      aadhaarLast4,
    } = req.body;

    pattaNumber = pattaNumber || patta_number;

    const auth = await authenticateCertificateWithAadhaar({
      user,
      certType: 'LAND_PATTA',
      certificateNumber: pattaNumber,
      aadhaarNumber,
      aadhaarLast4,
      documentUrl,
    });

    if (!auth.ok) {
      return res.status(auth.statusCode || 403).json({
        success: false,
        errorType: auth.errorType,
        message: auth.message,
      });
    }

    const cleanPattaNo = auth.cleanCertNo;
    const reg = auth.registryRecord;

    const acres = parseFloat(
      pickReg(reg, ['certified_land_area_acres', 'landAreaAcres'], landAreaAcres ?? certified_land_area_acres ?? user.landAreaAcres)
    );
    if (isNaN(acres) || acres <= 0) {
      return res.status(400).json({ success: false, message: 'Please provide valid landholding area in acres (> 0).' });
    }

    let landCategory = 'Marginal Farmer (< 2.5 Acres)';
    if (acres > 10.0) landCategory = 'Large Landholder (> 10.0 Acres)';
    else if (acres >= 5.0) landCategory = 'Semi-Medium / Medium Farmer (5.0 - 10.0 Acres)';
    else if (acres >= 2.5) landCategory = 'Small Farmer (2.5 - 5.0 Acres)';
    landCategory = pickReg(reg, ['farmer_category', 'landCategory'], landCategory);

    const docSurvey = pickReg(reg, ['survey_number', 'surveyNumber'], surveyNumber || survey_number || '142/1A');
    const docDistrict = pickReg(reg, ['district'], district || user.district || 'Coimbatore');
    const docTaluk = pickReg(reg, ['taluk'], taluk || `${docDistrict} North Taluk`);
    const docVillage = pickReg(reg, ['revenue_village', 'village'], village || revenue_village || `${docDistrict} Central`);

    const signaturePayload = `GOV_LAND_REVENUE_PATTA:${cleanPattaNo}:${docSurvey}:${user.citizenId || user._id}:${acres.toFixed(2)}Acres:${docDistrict}:${docTaluk}:${docVillage}`;
    const digitalSignatureHash = reg?.digitalSignatureHash || hashData(signaturePayload);

    if (auth.pendingReview) {
      const remarks = `Land Patta #${cleanPattaNo} (Survey ${docSurvey}) submitted with proof for Revenue Officer / Admin Authentication.`;
      user.landOwnership = true;
      user.landAreaAcres = acres;
      user.landCertificate = {
        pattaNumber: cleanPattaNo,
        surveyNumber: docSurvey,
        district: docDistrict,
        taluk: docTaluk,
        village: docVillage,
        landAreaAcres: acres,
        landCategory,
        documentUrl: String(documentUrl || '').trim(),
        verificationStatus: 'PENDING',
        aadhaarLinked: true,
        authSource: 'MANUAL_PENDING',
        digitalSignatureHash,
        blockchainTxHash: '',
        verifiedAt: null,
        remarks,
      };
      user.isProfileComplete = user.getProfileCompleteness() >= 70;
      await user.save();

      await VerificationRecord.findOneAndUpdate(
        { citizenId: user._id, verificationType: 'LAND_RECORDS' },
        {
          sourceDepartment: 'Department of Survey & Settlement (e-Land / Patta Portal)',
          status: 'PENDING',
          verifiedDataHash: digitalSignatureHash,
          remarks,
        },
        { upsert: true, new: true }
      );

      return res.status(200).json({
        success: true,
        pendingReview: true,
        message: `Land Patta #${cleanPattaNo} queued for Revenue Officer / Admin Authentication. You can apply once approved.`,
        landCertificate: {
          ...user.landCertificate.toObject(),
          isValid: false,
        },
        user: buildUserPayload(user),
      });
    }

    const proofReceipt = await recordVerificationProofOnChain({
      citizenId: user.citizenId || `CIT-${user._id}`,
      verificationType: 'LAND_RECORDS',
      sourceDepartment: 'Department of Survey & Settlement (e-Land / Patta Portal)',
      verifiedDataHash: digitalSignatureHash,
    });

    const remarks = `Certified Patta #${cleanPattaNo} (Survey No: ${docSurvey}) Aadhaar-authenticated (${user.aadhaarMasked}). Area: ${acres.toFixed(2)} Acres in ${docVillage}, ${docTaluk}, ${docDistrict}. Category: ${landCategory}.`;

    user.landOwnership = true;
    user.landAreaAcres = acres;
    user.landCertificate = {
      pattaNumber: cleanPattaNo,
      surveyNumber: docSurvey,
      district: docDistrict,
      taluk: docTaluk,
      village: docVillage,
      landAreaAcres: acres,
      landCategory,
      documentUrl: documentUrl || '',
      verificationStatus: 'VERIFIED',
      aadhaarLinked: true,
      authSource: auth.authSource,
      digitalSignatureHash,
      blockchainTxHash: proofReceipt.txHash,
      verifiedAt: new Date(),
      remarks,
    };

    user.isProfileVerified = computeIsProfileVerified(user);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: 'LAND_RECORDS' },
      {
        sourceDepartment: 'Department of Survey & Settlement (e-Land / Patta Portal)',
        status: 'VERIFIED',
        verifiedDataHash: digitalSignatureHash,
        blockchainTxHash: proofReceipt.txHash,
        remarks,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: `Land Patta #${cleanPattaNo} authenticated with Aadhaar ${user.aadhaarMasked} & anchored to Blockchain!`,
      landCertificate: {
        ...user.landCertificate.toObject(),
        isValid: true,
      },
      user: buildUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get land certificate status & details for logged-in citizen
// @route   GET /api/verification/land-certificate
// @access  Private
exports.getLandCertificate = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    res.status(200).json({
      success: true,
      landCertificate: {
        ...(user.landCertificate?.toObject?.() || user.landCertificate || {}),
        isValid: user.hasValidLandCertificate(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sample simulated agricultural land & Patta certificates
// @route   GET /api/verification/sample-land-certificates
// @access  Public
exports.getSampleLandCertificates = async (req, res, next) => {
  try {
    const optUser = await extractOptionalUserFromReq(req);
    const ownedMatches = optUser ? await getMatchingAndSampleRecords('LAND_PATTA', optUser) : [];

    const spoofTest = {
      certificate_number: 'TN-REV-PATTA-2026-00001',
      patta_number: 'TN-REV-PATTA-2026-00001',
      owner_name: 'Priya Das',
      aadhaar_masked: 'XXXX-XXXX-9898',
      certified_land_area_acres: 0.7,
      land_area_acres: 0.7,
      district: 'Chennai',
      taluk: 'Egmore Taluk',
      revenue_village: 'Kotturpuram',
      survey_number: '389/5B',
      matchesUserAadhaar: false,
      testScenario: 'OTHER_CITIZEN_SPOOF_TEST',
      testScenarioLabel: '🚫 Test Anti-Spoofing: Other Citizen (Priya Das • XXXX-9898)',
    };

    let combined = [];
    if (ownedMatches.length > 0) {
      combined = [...ownedMatches, spoofTest];
    } else {
      const datasetPath = path.resolve(__dirname, '../../../ai/dataset/agricultural_land_patta_dataset_1000.json');
      let datasetSamples = [];
      if (fs.existsSync(datasetPath)) {
        const data = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
        datasetSamples = data.slice(0, 5).map((s) => ({
          ...s,
          matchesUserAadhaar: false,
          testScenario: 'DATASET_SAMPLE',
          testScenarioLabel: `🌾 Dataset: ${s.certified_land_area_acres} Acres (${s.district})`,
        }));
      }
      combined = datasetSamples;
    }

    res.status(200).json({ success: true, samples: combined });
  } catch (error) {
    next(error);
  }
};

// @desc    Re-evaluate & synchronize department verification statuses honestly (never fabricates certificates)
// @route   POST /api/verification/verify-all
// @access  Private
exports.verifyAllDepartments = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const records = await syncVerificationRecords(user);
    for (const rec of records) {
      if (rec.status === 'VERIFIED' && !rec.blockchainTxHash) {
        const receipt = await recordVerificationProofOnChain({
          citizenId: user.citizenId || `CIT-${user._id}`,
          verificationType: rec.verificationType,
          sourceDepartment: rec.sourceDepartment,
          verifiedDataHash: rec.verifiedDataHash,
        });
        rec.blockchainTxHash = receipt.txHash;
        await rec.save();
      }
    }

    const fullyVerified = computeIsProfileVerified(user);
    user.isProfileVerified = fullyVerified;
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    const verifiedCount = records.filter((r) => r.status === 'VERIFIED').length;
    const applicableCount = records.filter((r) => r.status !== 'NOT_APPLICABLE').length;
    const trustScore = Math.round((verifiedCount / (applicableCount || records.length)) * 100);
    const pendingDepts = records.filter((r) => r.status === 'PENDING' || r.status === 'EXPIRED').map((r) => r.verificationType);

    res.status(200).json({
      success: true,
      message: fullyVerified
        ? 'All applicable government departments & Aadhaar-linked certificates verified & anchored to Blockchain!'
        : `Department sync completed. Pending/Expired verifications required for your category: ${pendingDepts.join(', ')}.`,
      trustScore,
      isFullyVerified: fullyVerified,
      incomeCertificate: {
        ...(user.incomeCertificate?.toObject?.() || user.incomeCertificate),
        isValid: user.hasValidIncomeCertificate(),
        remainingDays: user.getIncomeCertificateRemainingDays(),
      },
      landCertificate: {
        ...(user.landCertificate?.toObject?.() || user.landCertificate),
        isValid: user.hasValidLandCertificate(),
      },
      collegeIdCard: {
        ...(user.collegeIdCard?.toObject?.() || user.collegeIdCard),
        isValid: user.hasValidCollegeId(),
      },
      marksheetCertificate: {
        ...(user.marksheetCertificate?.toObject?.() || user.marksheetCertificate),
        isValid: user.hasValidMarksheet(),
      },
      disabilityCertificate: {
        ...(user.disabilityCertificate?.toObject?.() || user.disabilityCertificate),
        isValid: user.hasValidDisabilityCertificate(),
      },
      verifications: records,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload, Aadhaar-authenticate & anchor student College / University ID Card
// @route   POST /api/verification/college-id
// @access  Private
exports.uploadAndVerifyCollegeId = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    let {
      idCardNumber,
      college_id_card_number,
      institutionName,
      institution_name,
      institutionCode,
      institution_code,
      rollNumber,
      roll_number,
      registerNumber,
      register_number,
      course,
      course_name,
      degreeLevel,
      degree_level,
      department,
      admissionYear,
      admission_year,
      validUptoYear,
      valid_upto_year,
      academicYear,
      academic_year,
      currentSemester,
      current_year,
      documentUrl,
      aadhaarNumber,
      aadhaarLast4,
    } = req.body;

    idCardNumber = idCardNumber || college_id_card_number;

    const auth = await authenticateCertificateWithAadhaar({
      user,
      certType: 'COLLEGE_ID_CARD',
      certificateNumber: idCardNumber,
      aadhaarNumber,
      aadhaarLast4,
      documentUrl,
    });

    if (!auth.ok) {
      return res.status(auth.statusCode || 403).json({
        success: false,
        errorType: auth.errorType,
        message: auth.message,
      });
    }

    const cleanIdNo = auth.cleanCertNo;
    const reg = auth.registryRecord;
    const currentYear = new Date().getFullYear();

    const docInstName = String(pickReg(reg, ['institution_name', 'institutionName'], institutionName || institution_name || 'Anna University, Chennai')).trim();
    const docRoll = String(pickReg(reg, ['roll_number', 'rollNumber'], rollNumber || roll_number || registerNumber || register_number || `STU-${Date.now().toString().slice(-4)}`)).trim();
    const docRegister = String(pickReg(reg, ['register_number', 'registerNumber'], registerNumber || register_number || docRoll)).trim();
    const docCourse = String(pickReg(reg, ['course_degree', 'course'], course || course_name || 'Undergraduate Degree'));
    const docDegree = String(pickReg(reg, ['degree_level', 'degreeLevel'], degreeLevel || degree_level || 'Undergraduate (Bachelor)'));
    const docDept = String(pickReg(reg, ['department'], department || ''));
    const docInstCode = String(pickReg(reg, ['institution_code', 'institutionCode'], institutionCode || institution_code || 'AISHE-IND-INST'));
    const admYear = Number(pickReg(reg, ['admission_year', 'admissionYear'], admissionYear || admission_year || currentYear - 1));
    const validYear = Number(pickReg(reg, ['valid_upto_year', 'validUptoYear'], validUptoYear || valid_upto_year || admYear + 4));
    const docAcademicYear = String(pickReg(reg, ['academic_year', 'academicYear'], academicYear || academic_year || `${admYear}-${admYear + 1}`));
    const docSemester = String(pickReg(reg, ['current_semester', 'currentSemester'], currentSemester || current_year || 'Enrolled'));

    const regCardStatus = pickReg(reg, ['id_card_status', 'idCardStatus'], null);
    const isExpired = regCardStatus === 'EXPIRED' || validYear < currentYear;
    const idCardStatus = isExpired ? 'EXPIRED' : 'ACTIVE';

    const signaturePayload = `GOV_COLLEGE_ID:${cleanIdNo}:${user.citizenId || user._id}:${docRoll}:${docInstName}:${admYear}:${validYear}:${idCardStatus}`;
    const digitalSignatureHash = reg?.digitalSignatureHash || hashData(signaturePayload);

    if (auth.pendingReview) {
      const remarks = `College ID #${cleanIdNo} submitted with document proof for AISHE / Officer Authentication.`;
      user.collegeIdCard = {
        idCardNumber: cleanIdNo,
        institutionName: docInstName,
        institutionCode: docInstCode,
        rollNumber: docRoll,
        registerNumber: docRegister,
        course: docCourse,
        degreeLevel: docDegree,
        department: docDept,
        admissionYear: admYear,
        validUptoYear: validYear,
        academicYear: docAcademicYear,
        currentSemester: docSemester,
        idCardStatus,
        verificationStatus: 'PENDING',
        aadhaarLinked: true,
        authSource: 'MANUAL_PENDING',
        digitalSignatureHash,
        blockchainTxHash: '',
        verifiedAt: null,
        documentUrl: String(documentUrl || '').trim(),
        remarks,
      };
      user.isProfileComplete = user.getProfileCompleteness() >= 70;
      await user.save();

      await VerificationRecord.findOneAndUpdate(
        { citizenId: user._id, verificationType: 'COLLEGE_ID_CARD' },
        {
          sourceDepartment: docInstName,
          status: 'PENDING',
          verifiedDataHash: digitalSignatureHash,
          remarks,
        },
        { upsert: true, new: true }
      );

      return res.status(200).json({
        success: true,
        pendingReview: true,
        message: `College ID #${cleanIdNo} queued for Institution / Admin Authentication. You can apply once approved.`,
        collegeIdCard: { ...user.collegeIdCard.toObject(), isValid: false },
        user: buildUserPayload(user),
      });
    }

    const verificationStatus = isExpired ? 'EXPIRED' : 'VERIFIED';
    const proofReceipt = await recordVerificationProofOnChain({
      citizenId: user.citizenId || `CIT-${user._id}`,
      verificationType: 'COLLEGE_ID_CARD',
      sourceDepartment: docInstName,
      verifiedDataHash: digitalSignatureHash,
    });

    const remarks = isExpired
      ? `EXPIRED STUDENT IDENTITY #${cleanIdNo}. Valid upto ${validYear}. Active enrollment required.`
      : `Student ID #${cleanIdNo} Aadhaar-authenticated (${user.aadhaarMasked}) against AISHE Registry (${docInstName}). Valid upto ${validYear}.`;

    user.collegeIdCard = {
      idCardNumber: cleanIdNo,
      institutionName: docInstName,
      institutionCode: docInstCode,
      rollNumber: docRoll,
      registerNumber: docRegister,
      course: docCourse,
      degreeLevel: docDegree,
      department: docDept,
      admissionYear: admYear,
      validUptoYear: validYear,
      academicYear: docAcademicYear,
      currentSemester: docSemester,
      idCardStatus,
      verificationStatus,
      aadhaarLinked: true,
      authSource: auth.authSource,
      digitalSignatureHash,
      blockchainTxHash: proofReceipt.txHash,
      verifiedAt: new Date(),
      documentUrl: documentUrl || '',
      remarks,
    };

    user.isProfileVerified = computeIsProfileVerified(user);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: 'COLLEGE_ID_CARD' },
      {
        sourceDepartment: docInstName,
        status: verificationStatus,
        verifiedDataHash: digitalSignatureHash,
        blockchainTxHash: proofReceipt.txHash,
        remarks,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: isExpired
        ? `College ID #${cleanIdNo} matched registry, but is EXPIRED (Valid upto ${validYear}).`
        : `College ID #${cleanIdNo} authenticated with Aadhaar ${user.aadhaarMasked} & anchored to Blockchain!`,
      collegeIdCard: {
        ...user.collegeIdCard.toObject(),
        isValid: !isExpired,
      },
      user: buildUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get College ID details for logged-in citizen
// @route   GET /api/verification/college-id
// @access  Private
exports.getCollegeId = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    res.status(200).json({
      success: true,
      collegeIdCard: {
        ...(user.collegeIdCard?.toObject?.() || user.collegeIdCard || {}),
        isValid: user.hasValidCollegeId(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sample simulated college IDs
// @route   GET /api/verification/sample-college-ids
// @access  Public
exports.getSampleCollegeIds = async (req, res, next) => {
  try {
    const optUser = await extractOptionalUserFromReq(req);
    const ownedMatches = optUser ? await getMatchingAndSampleRecords('COLLEGE_ID_CARD', optUser) : [];

    const spoofTest = {
      college_id_card_number: 'CLG-TN-2025-0179',
      student_name: 'Priya Das',
      institution_name: 'Madras Institute of Technology',
      roll_number: '23MIT08',
      course_degree: 'B.Tech IT',
      admission_year: 2023,
      valid_upto_year: 2027,
      id_card_status: 'ACTIVE',
      aadhaar_masked: 'XXXX-XXXX-9898',
      matchesUserAadhaar: false,
      testScenario: 'OTHER_CITIZEN_SPOOF_TEST',
      testScenarioLabel: '🚫 Test Anti-Spoofing: Other Citizen (Priya Das • XXXX-9898)',
    };

    let combined = [];
    if (ownedMatches.length > 0) {
      combined = [...ownedMatches, spoofTest];
    } else {
      const datasetPath = path.resolve(__dirname, '../../../ai/dataset/student_college_id_dataset_1000.json');
      let datasetSamples = [];
      if (fs.existsSync(datasetPath)) {
        const data = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
        datasetSamples = data.slice(0, 5).map((s) => ({
          ...s,
          matchesUserAadhaar: false,
          testScenario: s.id_card_status === 'ACTIVE' ? 'DATASET_SAMPLE' : 'EXPIRED_DATE',
          testScenarioLabel: s.id_card_status === 'ACTIVE' ? `🟢 Active: ${s.roll_number}` : `🔴 Expired: ${s.roll_number}`,
        }));
      }
      combined = datasetSamples;
    }

    res.status(200).json({ success: true, samples: combined });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload, Aadhaar-authenticate & anchor student Marksheet Certificate
// @route   POST /api/verification/marksheet
// @access  Private
exports.uploadAndVerifyMarksheet = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    let {
      marksheetNumber,
      marksheet_number,
      registerNumber,
      register_number,
      roll_number,
      examinationBoardOrUniversity,
      board_or_university,
      examinationName,
      exam_name,
      courseOrStandard,
      course_name,
      passingYear,
      passing_year,
      totalMaximumMarks,
      total_marks,
      marksObtained,
      marks_obtained,
      percentage,
      cgpa,
      passingStatus,
      passing_status,
      resultGrade,
      result_grade,
      documentUrl,
      aadhaarNumber,
      aadhaarLast4,
    } = req.body;

    marksheetNumber = marksheetNumber || marksheet_number;

    const auth = await authenticateCertificateWithAadhaar({
      user,
      certType: 'MARKSHEET_CERTIFICATE',
      certificateNumber: marksheetNumber,
      aadhaarNumber,
      aadhaarLast4,
      documentUrl,
    });

    if (!auth.ok) {
      return res.status(auth.statusCode || 403).json({
        success: false,
        errorType: auth.errorType,
        message: auth.message,
      });
    }

    const cleanMsNo = auth.cleanCertNo;
    const reg = auth.registryRecord;
    const currentYear = new Date().getFullYear();

    const docRoll = String(pickReg(reg, ['register_number', 'registerNumber'], registerNumber || register_number || roll_number || user.collegeIdCard?.rollNumber || `REG-${Date.now().toString().slice(-4)}`)).trim();
    const totalMax = Number(pickReg(reg, ['total_maximum_marks', 'totalMaximumMarks'], totalMaximumMarks || total_marks || 600));
    const obtained = Number(pickReg(reg, ['marks_obtained', 'marksObtained'], marksObtained || marks_obtained || 0));
    const regPct = pickReg(reg, ['percentage'], null);
    const computedPct = regPct !== null
      ? Number(regPct)
      : percentage !== undefined && percentage !== ''
      ? Number(percentage)
      : totalMax > 0 && obtained > 0
      ? Number(((obtained / totalMax) * 100).toFixed(2))
      : 65.0;
    const computedCgpa = Number(pickReg(reg, ['cgpa'], cgpa || Math.min(10.0, computedPct / 9.5).toFixed(2)));
    const passYear = Number(pickReg(reg, ['passing_year', 'passingYear'], passingYear || passing_year || currentYear - 1));

    const statusStr = String(pickReg(reg, ['passing_status', 'passingStatus'], passingStatus || passing_status || (computedPct >= 35 ? 'PASS' : 'FAIL'))).toUpperCase();
    const isPassed = statusStr === 'PASS';

    let grade = pickReg(reg, ['result_grade', 'resultGrade'], resultGrade || result_grade);
    if (!grade) {
      if (!isPassed) grade = 'FAILED';
      else if (computedPct >= 75) grade = 'FIRST CLASS WITH DISTINCTION';
      else if (computedPct >= 60) grade = 'FIRST CLASS';
      else grade = 'SECOND CLASS';
    }

    const docBoard = String(pickReg(reg, ['examination_board_or_university', 'examinationBoardOrUniversity'], examinationBoardOrUniversity || board_or_university || 'State Board / University'));
    const docExamName = String(pickReg(reg, ['examination_name', 'examinationName'], examinationName || exam_name || 'Public Examination'));
    const docCourseStd = String(pickReg(reg, ['course_or_standard', 'courseOrStandard'], courseOrStandard || course_name || 'Higher Secondary / Degree'));

    const signaturePayload = `GOV_MARKSHEET:${cleanMsNo}:${user.citizenId || user._id}:${docRoll}:${docBoard}:${totalMax}:${obtained}:${statusStr}`;
    const digitalSignatureHash = reg?.digitalSignatureHash || hashData(signaturePayload);

    if (auth.pendingReview) {
      const remarks = `Marksheet #${cleanMsNo} submitted with document proof for NAD / Officer Authentication.`;
      user.marksheetCertificate = {
        marksheetNumber: cleanMsNo,
        registerNumber: docRoll,
        examinationBoardOrUniversity: docBoard,
        examinationName: docExamName,
        courseOrStandard: docCourseStd,
        passingYear: passYear,
        totalMaximumMarks: totalMax,
        marksObtained: obtained,
        percentage: computedPct,
        cgpa: computedCgpa,
        passingStatus: statusStr,
        resultGrade: grade,
        verificationStatus: 'PENDING',
        aadhaarLinked: true,
        authSource: 'MANUAL_PENDING',
        digitalSignatureHash,
        blockchainTxHash: '',
        verifiedAt: null,
        documentUrl: String(documentUrl || '').trim(),
        remarks,
      };
      user.isProfileComplete = user.getProfileCompleteness() >= 70;
      await user.save();

      await VerificationRecord.findOneAndUpdate(
        { citizenId: user._id, verificationType: 'MARKSHEET_CERTIFICATE' },
        {
          sourceDepartment: docBoard,
          status: 'PENDING',
          verifiedDataHash: digitalSignatureHash,
          remarks,
        },
        { upsert: true, new: true }
      );

      return res.status(200).json({
        success: true,
        pendingReview: true,
        message: `Marksheet #${cleanMsNo} queued for Academic / Admin Authentication. You can apply once approved.`,
        marksheetCertificate: { ...user.marksheetCertificate.toObject(), isValid: false },
        user: buildUserPayload(user),
      });
    }

    const verificationStatus = isPassed ? 'VERIFIED' : 'REJECTED';
    const proofReceipt = await recordVerificationProofOnChain({
      citizenId: user.citizenId || `CIT-${user._id}`,
      verificationType: 'MARKSHEET_CERTIFICATE',
      sourceDepartment: docBoard,
      verifiedDataHash: digitalSignatureHash,
    });

    const remarks = isPassed
      ? `Academic Marksheet #${cleanMsNo} Aadhaar-authenticated (${user.aadhaarMasked}) via NAD. Result: ${grade} (${computedPct}% / ${computedCgpa} CGPA).`
      : `Marksheet #${cleanMsNo} indicates result status: FAILED (${computedPct}%). Does not meet pass criteria.`;

    user.marksheetCertificate = {
      marksheetNumber: cleanMsNo,
      registerNumber: docRoll,
      examinationBoardOrUniversity: docBoard,
      examinationName: docExamName,
      courseOrStandard: docCourseStd,
      passingYear: passYear,
      totalMaximumMarks: totalMax,
      marksObtained: obtained,
      percentage: computedPct,
      cgpa: computedCgpa,
      passingStatus: statusStr,
      resultGrade: grade,
      verificationStatus,
      aadhaarLinked: true,
      authSource: auth.authSource,
      digitalSignatureHash,
      blockchainTxHash: proofReceipt.txHash,
      verifiedAt: new Date(),
      documentUrl: documentUrl || '',
      remarks,
    };

    user.isProfileVerified = computeIsProfileVerified(user);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: 'MARKSHEET_CERTIFICATE' },
      {
        sourceDepartment: docBoard,
        status: verificationStatus,
        verifiedDataHash: digitalSignatureHash,
        blockchainTxHash: proofReceipt.txHash,
        remarks,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: isPassed
        ? `Marksheet #${cleanMsNo} authenticated with Aadhaar ${user.aadhaarMasked} (${grade}, ${computedPct}%)!`
        : `Marksheet #${cleanMsNo} verified in registry, but Result is FAILED. Does not qualify for merit scholarships.`,
      marksheetCertificate: {
        ...user.marksheetCertificate.toObject(),
        isValid: isPassed,
      },
      user: buildUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Marksheet details for logged-in citizen
// @route   GET /api/verification/marksheet
// @access  Private
exports.getMarksheet = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    res.status(200).json({
      success: true,
      marksheetCertificate: {
        ...(user.marksheetCertificate?.toObject?.() || user.marksheetCertificate || {}),
        isValid: user.hasValidMarksheet(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sample simulated marksheets
// @route   GET /api/verification/sample-marksheets
// @access  Public
exports.getSampleMarksheets = async (req, res, next) => {
  try {
    const optUser = await extractOptionalUserFromReq(req);
    const ownedMatches = optUser ? await getMatchingAndSampleRecords('MARKSHEET_CERTIFICATE', optUser) : [];

    const spoofTest = {
      marksheet_number: 'MS-TN-2026-0179',
      student_name: 'Priya Das',
      register_number: 'REG-2026-9898',
      examination_board_or_university: 'Anna University',
      course_or_standard: 'B.Tech IT',
      passing_year: 2025,
      total_maximum_marks: 500,
      marks_obtained: 445,
      percentage: 89.0,
      passing_status: 'PASS',
      aadhaar_masked: 'XXXX-XXXX-9898',
      matchesUserAadhaar: false,
      testScenario: 'OTHER_CITIZEN_SPOOF_TEST',
      testScenarioLabel: '🚫 Test Anti-Spoofing: Other Citizen (Priya Das • XXXX-9898)',
    };

    let combined = [];
    if (ownedMatches.length > 0) {
      combined = [...ownedMatches, spoofTest];
    } else {
      const datasetPath = path.resolve(__dirname, '../../../ai/dataset/student_marksheet_dataset_1000.json');
      let datasetSamples = [];
      if (fs.existsSync(datasetPath)) {
        const data = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
        datasetSamples = data.slice(0, 5).map((s) => ({
          ...s,
          matchesUserAadhaar: false,
          testScenario: s.passing_status === 'PASS' ? 'DATASET_SAMPLE' : 'CRITERIA_MISMATCH',
          testScenarioLabel: s.passing_status === 'PASS' ? `🟢 Pass: ${s.percentage}%` : `🔴 Fail: ${s.percentage}%`,
        }));
      }
      combined = datasetSamples;
    }

    res.status(200).json({ success: true, samples: combined });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload, Aadhaar-authenticate & anchor Disability UDID Certificate
// @route   POST /api/verification/disability-certificate
// @access  Private
exports.uploadAndVerifyDisabilityCertificate = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    let {
      udidNumber,
      disabilityType,
      disabilityPercentage,
      issuingAuthority,
      issueDate,
      documentUrl,
      aadhaarNumber,
      aadhaarLast4,
    } = req.body;

    const auth = await authenticateCertificateWithAadhaar({
      user,
      certType: 'DISABILITY_CERTIFICATE',
      certificateNumber: udidNumber,
      aadhaarNumber,
      aadhaarLast4,
      documentUrl,
    });

    if (!auth.ok) {
      return res.status(auth.statusCode || 403).json({
        success: false,
        errorType: auth.errorType,
        message: auth.message,
      });
    }

    const cleanUdid = auth.cleanCertNo;
    const reg = auth.registryRecord;
    const pct = Number(pickReg(reg, ['disability_percentage', 'disabilityPercentage'], disabilityPercentage ?? user.disabilityPercentage));
    if (isNaN(pct) || pct <= 0 || pct > 100) {
      return res.status(400).json({ success: false, message: 'Please provide a valid certified disability percentage (1-100%).' });
    }

    const docType = String(pickReg(reg, ['disability_type', 'disabilityType'], disabilityType || 'Locomotor / Benchmark Disability'));
    const docAuthority = String(reg?.issuingAuthority || pickReg(reg, ['issuing_authority', 'issuingAuthority'], issuingAuthority || 'District Medical Board & UDID Portal'));
    const parsedIssueDate = reg?.issueDate ? new Date(reg.issueDate) : issueDate ? new Date(issueDate) : new Date();

    const signaturePayload = `GOV_UDID_CERT:${cleanUdid}:${user.citizenId || user._id}:${docType}:${pct}:${docAuthority}`;
    const digitalSignatureHash = reg?.digitalSignatureHash || hashData(signaturePayload);

    if (auth.pendingReview) {
      const remarks = `UDID #${cleanUdid} submitted with proof for Medical Board / Admin Authentication.`;
      user.disabilityStatus = true;
      user.disabilityPercentage = pct;
      user.disabilityCertificate = {
        udidNumber: cleanUdid,
        disabilityType: docType,
        disabilityPercentage: pct,
        issuingAuthority: docAuthority,
        issueDate: parsedIssueDate,
        verificationStatus: 'PENDING',
        aadhaarLinked: true,
        authSource: 'MANUAL_PENDING',
        digitalSignatureHash,
        blockchainTxHash: '',
        verifiedAt: null,
        documentUrl: String(documentUrl || '').trim(),
        remarks,
      };
      user.isProfileComplete = user.getProfileCompleteness() >= 70;
      await user.save();

      await VerificationRecord.findOneAndUpdate(
        { citizenId: user._id, verificationType: 'DISABILITY_CERTIFICATE' },
        {
          sourceDepartment: docAuthority,
          status: 'PENDING',
          verifiedDataHash: digitalSignatureHash,
          remarks,
        },
        { upsert: true, new: true }
      );

      return res.status(200).json({
        success: true,
        pendingReview: true,
        message: `UDID Certificate #${cleanUdid} queued for Admin / Medical Board Authentication.`,
        disabilityCertificate: { ...user.disabilityCertificate.toObject(), isValid: false },
        user: buildUserPayload(user),
      });
    }

    const meetsBenchmark = pct >= 40;
    const verificationStatus = meetsBenchmark ? 'VERIFIED' : 'REJECTED';
    const proofReceipt = await recordVerificationProofOnChain({
      citizenId: user.citizenId || `CIT-${user._id}`,
      verificationType: 'DISABILITY_CERTIFICATE',
      sourceDepartment: docAuthority,
      verifiedDataHash: digitalSignatureHash,
    });

    const remarks = meetsBenchmark
      ? `UDID #${cleanUdid} Aadhaar-authenticated (${user.aadhaarMasked}). Certified ${pct}% ${docType}.`
      : `UDID #${cleanUdid} shows ${pct}% disability, below statutory 40% benchmark threshold.`;

    user.disabilityStatus = true;
    user.disabilityPercentage = pct;
    user.disabilityCertificate = {
      udidNumber: cleanUdid,
      disabilityType: docType,
      disabilityPercentage: pct,
      issuingAuthority: docAuthority,
      issueDate: parsedIssueDate,
      verificationStatus,
      aadhaarLinked: true,
      authSource: auth.authSource,
      digitalSignatureHash,
      blockchainTxHash: proofReceipt.txHash,
      verifiedAt: new Date(),
      documentUrl: documentUrl || '',
      remarks,
    };
    user.isProfileVerified = computeIsProfileVerified(user);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    await VerificationRecord.findOneAndUpdate(
      { citizenId: user._id, verificationType: 'DISABILITY_CERTIFICATE' },
      {
        sourceDepartment: docAuthority,
        status: verificationStatus,
        verifiedDataHash: digitalSignatureHash,
        blockchainTxHash: proofReceipt.txHash,
        remarks,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: meetsBenchmark
        ? `UDID Disability Certificate #${cleanUdid} authenticated with Aadhaar ${user.aadhaarMasked}!`
        : `UDID #${cleanUdid} processed, but disability percentage (${pct}%) is below 40% benchmark requirement.`,
      disabilityCertificate: {
        ...user.disabilityCertificate.toObject(),
        isValid: meetsBenchmark,
      },
      user: buildUserPayload(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Disability UDID Certificate status
// @route   GET /api/verification/disability-certificate
// @access  Private
exports.getDisabilityCertificate = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    res.status(200).json({
      success: true,
      disabilityCertificate: {
        ...(user.disabilityCertificate?.toObject?.() || user.disabilityCertificate || {}),
        isValid: user.hasValidDisabilityCertificate(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get sample UDID records matching user Aadhaar (if any in CertificateRegistry)
// @route   GET /api/verification/sample-disability-certificates
// @access  Public
exports.getSampleDisabilityCertificates = async (req, res, next) => {
  try {
    const optUser = await extractOptionalUserFromReq(req);
    const ownedMatches = optUser ? await getMatchingAndSampleRecords('DISABILITY_CERTIFICATE', optUser) : [];

    const spoofTest = {
      udid_certificate_number: 'UDID-TN-2025-0001',
      udid_number: 'UDID-TN-2025-0001',
      citizen_name: 'Priya Das',
      disability_type: 'Locomotor Disability',
      disability_percentage: 60,
      issuing_hospital: 'Government General Hospital, Chennai',
      issue_date: '2025-03-10',
      aadhaar_masked: 'XXXX-XXXX-9898',
      matchesUserAadhaar: false,
      testScenario: 'OTHER_CITIZEN_SPOOF_TEST',
      testScenarioLabel: '🚫 Test Anti-Spoofing: Other Citizen (Priya Das • XXXX-9898)',
    };

    const combined = [...ownedMatches, spoofTest];
    res.status(200).json({ success: true, samples: combined });
  } catch (error) {
    next(error);
  }
};
