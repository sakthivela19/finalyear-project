const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const CertificateRegistry = require('../models/CertificateRegistry');
const { hashData } = require('../config/blockchain');

/**
 * Official Certificate Authenticator & Aadhaar Cross-Verification Service
 * Prevents unauthenticated/fake certificate numbers or mismatched Aadhaar uploads.
 * Checks against:
 * 1. User's UIDAI OTP-verified Aadhaar (aadhaarReferenceHash + aadhaarMasked)
 * 2. Official certificate issuing number format rules
 * 3. Cross-citizen duplicate ownership protection in MongoDB
 * 4. Official Department Registries (MongoDB CertificateRegistry + simulated state JSON datasets)
 */

const CERT_PATTERNS = {
  INCOME_CERTIFICATE: /^(?:[A-Z]{2}-REV-INC-\d{4}-\d{3,6}|INC\/[A-Z]{2}\/\d{4}\/\d{3,6}|[A-Z]{2}-REV-\d{4}-[A-Z0-9]{3,8})$/i,
  LAND_PATTA: /^(?:[A-Z]{2}-REV-(?:PATTA|RTC|7-12|ROR)-\d{4}-\d{3,6}|[A-Z]{2}-PATTA-\d{4,6})$/i,
  COLLEGE_ID_CARD: /^CLG-[A-Z]{2}-\d{4}-\d{3,6}$/i,
  MARKSHEET_CERTIFICATE: /^MS-[A-Z]{2}-\d{4}-\d{3,6}$/i,
  DISABILITY_CERTIFICATE: /^(?:UDID-[A-Z]{2}-\d{4}-\d{3,8}|[A-Z]{2}-UDID-\d{4}-\d{3,8}|IN-UDID-\d{4,10})$/i,
};

const CERT_FORMAT_HINTS = {
  INCOME_CERTIFICATE: 'e.g. TN-REV-INC-2026-00001 or INC/TN/2026/0001',
  LAND_PATTA: 'e.g. TN-REV-PATTA-2026-00001 or TN-PATTA-849201',
  COLLEGE_ID_CARD: 'e.g. CLG-TA-2025-0179',
  MARKSHEET_CERTIFICATE: 'e.g. MS-TA-2026-0179',
  DISABILITY_CERTIFICATE: 'e.g. UDID-TN-2025-0001',
};

// Lazy in-memory cache of official dataset registries keyed by UPPERCASE certificate number
let datasetCache = null;

const loadDatasetRegistries = () => {
  if (datasetCache) return datasetCache;

  datasetCache = {
    INCOME_CERTIFICATE: new Map(),
    LAND_PATTA: new Map(),
    COLLEGE_ID_CARD: new Map(),
    MARKSHEET_CERTIFICATE: new Map(),
    DISABILITY_CERTIFICATE: new Map(),
    BY_AADHAAR: {
      INCOME_CERTIFICATE: new Map(),
      LAND_PATTA: new Map(),
      COLLEGE_ID_CARD: new Map(),
      MARKSHEET_CERTIFICATE: new Map(),
      DISABILITY_CERTIFICATE: new Map(),
    },
  };

  const baseDir = path.resolve(__dirname, '../../../ai/dataset');
  const loaders = [
    {
      type: 'INCOME_CERTIFICATE',
      file: 'income_certificates_dataset_1000.json',
      keyField: 'certificate_number',
      nameField: 'citizen_name',
    },
    {
      type: 'LAND_PATTA',
      file: 'agricultural_land_patta_dataset_1000.json',
      keyField: 'patta_number',
      nameField: 'owner_name',
    },
    {
      type: 'COLLEGE_ID_CARD',
      file: 'student_college_id_dataset_1000.json',
      keyField: 'college_id_card_number',
      nameField: 'student_name',
    },
    {
      type: 'MARKSHEET_CERTIFICATE',
      file: 'student_marksheet_dataset_1000.json',
      keyField: 'marksheet_number',
      nameField: 'student_name',
    },
  ];

  for (const cfg of loaders) {
    try {
      const fullPath = path.join(baseDir, cfg.file);
      if (fs.existsSync(fullPath)) {
        const records = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        for (const rec of records) {
          const certNo = String(rec[cfg.keyField] || '').trim().toUpperCase();
          if (!certNo) continue;
          const normalized = {
            certificateNumber: certNo,
            certType: cfg.type,
            aadhaarMasked: String(rec.aadhaar_masked || '').trim(),
            holderName: String(rec[cfg.nameField] || '').trim(),
            issuingAuthority: rec.issuing_authority || '',
            digitalSignatureHash: rec.digital_signature_hash || '',
            raw: rec,
          };
          datasetCache[cfg.type].set(certNo, normalized);

          if (normalized.aadhaarMasked) {
            if (!datasetCache.BY_AADHAAR[cfg.type].has(normalized.aadhaarMasked)) {
              datasetCache.BY_AADHAAR[cfg.type].set(normalized.aadhaarMasked, []);
            }
            datasetCache.BY_AADHAAR[cfg.type].get(normalized.aadhaarMasked).push(normalized);
          }
        }
      }
    } catch (err) {
      console.warn(`[CertificateAuthenticator] Failed loading ${cfg.file}:`, err.message);
    }
  }

  return datasetCache;
};

const normalizeNameTokens = (name = '') => {
  return String(name)
    .replace(/\([^)]*\)/g, ' ') // strip parenthetical descriptors like (Farmer), (Student)
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
};

const namesMatch = (registryName, userName) => {
  const rTokens = normalizeNameTokens(registryName);
  const uTokens = normalizeNameTokens(userName);
  if (rTokens.length === 0 || uTokens.length === 0) return false;
  const exactNormR = rTokens.join(' ');
  const exactNormU = uTokens.join(' ');
  if (exactNormR === exactNormU) return true;
  // At least one primary token (>=3 chars) or all shorter tokens must overlap
  const matching = rTokens.filter((t) => uTokens.includes(t));
  return matching.length >= Math.min(2, rTokens.length) || matching.some((t) => t.length >= 4);
};

/**
 * Verify that user is UIDAI Aadhaar verified and that the submitted Aadhaar input matches their account
 */
const verifyUserAadhaarMatch = (user, aadhaarInput, aadhaarLast4Input) => {
  if (!user) {
    return {
      ok: false,
      statusCode: 401,
      errorType: 'USER_REQUIRED',
      message: 'Citizen context is required for Aadhaar verification.',
    };
  }
  if (!user.isAadhaarVerified) {
    return {
      ok: false,
      statusCode: 403,
      errorType: 'AADHAAR_VERIFICATION_REQUIRED',
      message:
        'UIDAI Aadhaar OTP Verification Required: You must verify your 12-digit Aadhaar identity before uploading or authenticating any certificate.',
    };
  }

  const userMasked = String(user.aadhaarMasked || '').trim();
  const userLast4 = userMasked.slice(-4);

  const cleanAadhaar = aadhaarInput ? String(aadhaarInput).replace(/[\s-]/g, '') : '';
  const cleanLast4 = aadhaarLast4Input ? String(aadhaarLast4Input).replace(/\D/g, '') : '';

  if (!cleanAadhaar && !cleanLast4) {
    // If no explicit Aadhaar input was provided but user is already UIDAI verified, inherit verified identity
    return { ok: true };
  }

  // Case 1: User submitted masked Aadhaar format (e.g. XXXX-XXXX-5913 or XXXXXXXX5913)
  if (cleanAadhaar && /X/i.test(cleanAadhaar)) {
    if (cleanAadhaar.slice(-4) !== userLast4) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'AADHAAR_MISMATCH',
        message: `Aadhaar Mismatch: Provided Aadhaar (${cleanAadhaar}) does not match your verified profile Aadhaar (${userMasked}).`,
      };
    }
    return { ok: true };
  }

  // Case 2: User submitted 4-digit last 4 (e.g. 5913)
  if (cleanAadhaar && /^\d{4}$/.test(cleanAadhaar)) {
    if (cleanAadhaar !== userLast4) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'AADHAAR_MISMATCH',
        message: `Aadhaar Mismatch: Provided last 4 digits (${cleanAadhaar}) do not match your verified Aadhaar (${userMasked}).`,
      };
    }
    return { ok: true };
  }

  // Case 3: User submitted 12-digit full Aadhaar
  if (cleanAadhaar) {
    if (!/^\d{12}$/.test(cleanAadhaar) || /^(\d)\1{11}$/.test(cleanAadhaar)) {
      return {
        ok: false,
        statusCode: 400,
        errorType: 'INVALID_AADHAAR_FORMAT',
        message: 'Invalid Aadhaar number. Please enter your 12-digit Aadhaar number or last 4 digits.',
      };
    }
    if (cleanAadhaar.slice(-4) !== userLast4) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'AADHAAR_MISMATCH',
        message: `Aadhaar Mismatch: Provided Aadhaar ending in ${cleanAadhaar.slice(-4)} does not match your verified profile Aadhaar (${userMasked}).`,
      };
    }
    if (user.aadhaarReferenceHash) {
      const providedRefHash = hashData(`AADHAAR_REF:${cleanAadhaar}`);
      if (providedRefHash !== user.aadhaarReferenceHash) {
        return {
          ok: false,
          statusCode: 403,
          errorType: 'AADHAAR_MISMATCH',
          message: `Aadhaar Cryptographic Mismatch: The 12-digit Aadhaar number entered does not match your UIDAI-verified identity (${userMasked}).`,
        };
      }
    }
    return { ok: true };
  }

  // Case 4: cleanLast4 only
  if (cleanLast4) {
    if (!/^\d{4}$/.test(cleanLast4) || cleanLast4 !== userLast4) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'AADHAAR_MISMATCH',
        message: `Aadhaar Mismatch: Provided last 4 digits (${cleanLast4}) do not match your verified Aadhaar (${userMasked}).`,
      };
    }
  }

  return { ok: true };
};

/**
 * Check if certificate number is already owned/claimed by another citizen in MongoDB
 */
const checkDuplicateCertificateOwnership = async (userId, certType, cleanCertNo) => {
  if (mongoose.connection.readyState !== 1) {
    return null; // DB not connected (offline / test mode)
  }

  const fieldMap = {
    INCOME_CERTIFICATE: 'incomeCertificate.certificateNumber',
    LAND_PATTA: 'landCertificate.pattaNumber',
    COLLEGE_ID_CARD: 'collegeIdCard.idCardNumber',
    MARKSHEET_CERTIFICATE: 'marksheetCertificate.marksheetNumber',
    DISABILITY_CERTIFICATE: 'disabilityCertificate.udidNumber',
  };

  const field = fieldMap[certType];
  if (!field) return null;

  const existingOwner = await User.findOne({
    _id: { $ne: userId },
    [field]: { $regex: new RegExp(`^${cleanCertNo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
  }).select('name username aadhaarMasked');

  return existingOwner;
};

/**
 * Look up a certificate number in MongoDB CertificateRegistry first, then in simulated JSON datasets
 */
const lookupCertificateInRegistry = async (certType, cleanCertNo) => {
  // 1. Check MongoDB CertificateRegistry if connected
  if (mongoose.connection.readyState === 1) {
    const dbRecord = await CertificateRegistry.findOne({
      certificateNumber: cleanCertNo.toUpperCase(),
      certType,
    }).lean();

    if (dbRecord) {
      return {
        source: 'MONGODB_REGISTRY',
        certificateNumber: dbRecord.certificateNumber,
        certType: dbRecord.certType,
        aadhaarMasked: dbRecord.aadhaarMasked,
        aadhaarReferenceHash: dbRecord.aadhaarReferenceHash || '',
        holderName: dbRecord.holderName,
        issuingAuthority: dbRecord.issuingAuthority,
        issueDate: dbRecord.issueDate,
        expiryDate: dbRecord.expiryDate,
        status: dbRecord.status,
        digitalSignatureHash: dbRecord.digitalSignatureHash,
        metadata: dbRecord.metadata || {},
      };
    }
  }

  // 2. Check Dataset JSON Registry
  const cache = loadDatasetRegistries();
  const dsMap = cache[certType];
  if (dsMap && dsMap.has(cleanCertNo.toUpperCase())) {
    const rec = dsMap.get(cleanCertNo.toUpperCase());
    return {
      source: 'DEPARTMENT_DATASET_REGISTRY',
      certificateNumber: rec.certificateNumber,
      certType: rec.certType,
      aadhaarMasked: rec.aadhaarMasked,
      aadhaarReferenceHash: '',
      holderName: rec.holderName,
      issuingAuthority: rec.issuingAuthority,
      digitalSignatureHash: rec.digitalSignatureHash,
      raw: rec.raw,
    };
  }

  return null;
};

/**
 * Main authentication entry point for certificate upload & verification
 */
const authenticateCertificateWithAadhaar = async ({
  user,
  certType,
  certificateNumber,
  aadhaarNumber,
  aadhaarLast4,
  documentUrl = '',
}) => {
  // 1. Verify Citizen Aadhaar Identity + Input Match
  const aadhaarCheck = verifyUserAadhaarMatch(user, aadhaarNumber, aadhaarLast4);
  if (!aadhaarCheck.ok) {
    return aadhaarCheck;
  }

  // 2. Require non-empty certificate number and validate official pattern
  const cleanCertNo = String(certificateNumber || '').trim().toUpperCase();
  if (!cleanCertNo) {
    return {
      ok: false,
      statusCode: 400,
      errorType: 'CERTIFICATE_NUMBER_REQUIRED',
      message: `Certificate Number is strictly required (${CERT_FORMAT_HINTS[certType] || 'Official format'}).`,
    };
  }

  const pattern = CERT_PATTERNS[certType];
  if (pattern && !pattern.test(cleanCertNo)) {
    return {
      ok: false,
      statusCode: 400,
      errorType: 'INVALID_CERTIFICATE_FORMAT',
      message: `Unrecognized / Invalid Certificate Number '${cleanCertNo}'. Official format required (${CERT_FORMAT_HINTS[certType]}).`,
    };
  }

  // 3. Anti-Spoofing: Ensure certificate is not already registered to a different citizen
  const existingOwner = await checkDuplicateCertificateOwnership(user._id, certType, cleanCertNo);
  if (existingOwner) {
    return {
      ok: false,
      statusCode: 403,
      errorType: 'CERTIFICATE_OWNED_BY_OTHER_AADHAAR',
      message: `Authentication Blocked: Certificate #${cleanCertNo} is already linked to another citizen's Aadhaar (${existingOwner.aadhaarMasked}). Duplicate or shared certificates are not permitted.`,
    };
  }

  // 4. Official Department Registry Authentication
  const registryRecord = await lookupCertificateInRegistry(certType, cleanCertNo);

  if (registryRecord) {
    if (registryRecord.status === 'REVOKED' || registryRecord.status === 'REJECTED') {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'CERTIFICATE_REVOKED',
        message: `Certificate #${cleanCertNo} has been REVOKED / REJECTED by the issuing authority and cannot be verified.`,
      };
    }

    // Strict Aadhaar Linkage Check against Registry Record
    if (registryRecord.aadhaarMasked && registryRecord.aadhaarMasked !== user.aadhaarMasked) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'REGISTRY_AADHAAR_MISMATCH',
        message: `Aadhaar Verification Failed: Official registry record for #${cleanCertNo} belongs to Aadhaar ${registryRecord.aadhaarMasked} (${registryRecord.holderName}), which does NOT match your verified Aadhaar ${user.aadhaarMasked}.`,
      };
    }

    if (
      registryRecord.aadhaarReferenceHash &&
      user.aadhaarReferenceHash &&
      registryRecord.aadhaarReferenceHash !== user.aadhaarReferenceHash
    ) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'REGISTRY_AADHAAR_MISMATCH',
        message: `Aadhaar Reference Mismatch: Certificate #${cleanCertNo} does not belong to your UIDAI Aadhaar identity.`,
      };
    }

    // Verify Holder Name Match
    if (registryRecord.holderName && !namesMatch(registryRecord.holderName, user.name)) {
      return {
        ok: false,
        statusCode: 403,
        errorType: 'HOLDER_NAME_MISMATCH',
        message: `Identity Verification Failed: Certificate #${cleanCertNo} is issued in the name of '${registryRecord.holderName}', which does not match your profile name '${user.name}'.`,
      };
    }

    return {
      ok: true,
      authenticated: true,
      pendingReview: false,
      authSource: 'REGISTRY_MATCH',
      cleanCertNo,
      registryRecord,
    };
  }

  // 5. Certificate NOT found in Official Registry:
  // If user attached an official document scan/proof, queue as PENDING Admin/Officer authentication (NOT verified!).
  // If NO document proof was attached, reject immediately so nobody can verify arbitrary numbers!
  const hasUploadedDocument = Boolean(documentUrl && String(documentUrl).trim().length > 0);
  if (hasUploadedDocument) {
    return {
      ok: true,
      authenticated: false,
      pendingReview: true,
      authSource: 'MANUAL_PENDING',
      cleanCertNo,
      registryRecord: null,
    };
  }

  return {
    ok: false,
    statusCode: 403,
    errorType: 'CERTIFICATE_NOT_AUTHENTICATED',
    message: `Certificate Not Authenticated: #${cleanCertNo} was not found in the Official Department Registry for your Aadhaar (${user.aadhaarMasked}). Please provide an authentic registry-issued certificate number or attach your official issued document PDF/image for Admin Officer Authentication.`,
  };
};

/**
 * Automatically ensure a complete suite of test registry records for any citizen:
 * 1. Fits Requirement (Valid issue date, unexpired, fits scheme eligibility)
 * 2. Expired Date (> 1 year old or expired status)
 * 3. Does Not Fit Criteria (Sub-minimum area, high income, fail marksheet, or sub-benchmark disability)
 */
const ensureUserRegistryRecords = async (certType, user) => {
  if (!user || !user.aadhaarMasked) return [];

  const rawLast4 = String(user.aadhaarMasked || '').replace(/\D/g, '').slice(-4);
  const last4 = rawLast4 && rawLast4.length === 4 ? rawLast4 : '5913';
  const userName = user.name || 'Citizen User';
  const userDistrict = user.district || 'Coimbatore';
  const aadhaarRefHash = user.aadhaarReferenceHash || hashData(`AADHAAR_REF:${last4}`);

  const recordsToUpsert = [];

  switch (certType) {
    case 'INCOME_CERTIFICATE': {
      // 1. Fits Requirement: Valid unexpired within 1-year, ₹1.2L low income
      recordsToUpsert.push({
        certificateNumber: `TN-REV-INC-2026-${last4}`,
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Tahsildar & Executive Magistrate, Revenue Taluk Office',
        issueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          certified_annual_income: 120000,
          district: userDistrict,
          taluk: `${userDistrict} North Taluk`,
          is_valid_currently: 1,
          testScenario: 'FITS_REQUIREMENT',
          testScenarioLabel: '🟢 Fits Criteria: Valid 1-Yr Income (₹1.2L • Fits All Schemes)',
        },
      });

      // 2. Expired Date: Issued 420 days ago (> 1 year limit)
      recordsToUpsert.push({
        certificateNumber: `TN-REV-INC-2024-${last4}`,
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Tahsildar & Executive Magistrate, Revenue Taluk Office',
        issueDate: new Date(Date.now() - 420 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000),
        status: 'EXPIRED',
        metadata: {
          certified_annual_income: 140000,
          district: userDistrict,
          taluk: `${userDistrict} North Taluk`,
          is_valid_currently: 0,
          testScenario: 'EXPIRED_DATE',
          testScenarioLabel: '🔴 Expired Date: 420 Days Old (> 1-Yr Validity Block)',
        },
      });

      // 3. Exceeds Ceiling: High income ₹6.5L (fails BPL/welfare scheme ceiling)
      recordsToUpsert.push({
        certificateNumber: `TN-REV-2026-HI${last4}`,
        certType: 'INCOME_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Tahsildar & Executive Magistrate, Revenue Taluk Office',
        issueDate: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() + 340 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          certified_annual_income: 650000,
          district: userDistrict,
          taluk: `${userDistrict} South Taluk`,
          is_valid_currently: 1,
          testScenario: 'CRITERIA_MISMATCH',
          testScenarioLabel: '⚠️ Fails Criteria: High Income (₹6.5L • Exceeds Scheme Cap)',
        },
      });
      break;
    }

    case 'LAND_PATTA': {
      // 1. Fits Requirement: Small farmer 2.5 acres, fits 1-5 acre schemes
      recordsToUpsert.push({
        certificateNumber: `TN-REV-PATTA-2026-${last4}`,
        certType: 'LAND_PATTA',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Tahsildar & Sub-Registrar of Land Records, Survey Department',
        issueDate: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          certified_land_area_acres: 2.5,
          land_area_acres: 2.5,
          farmer_category: 'Small Farmer (2.5 - 5.0 Acres)',
          district: userDistrict,
          taluk: `${userDistrict} North Taluk`,
          revenue_village: 'Perur',
          survey_number: '142/3A',
          sub_division_number: '1',
          land_category: 'Wetland (Nanjai)',
          testScenario: 'FITS_REQUIREMENT',
          testScenarioLabel: '🟢 Fits Criteria: Patta 2.5 Acres (Small/Marginal Farmer)',
        },
      });

      // 2. Sub-Minimum Area: 0.25 acres (below 1.0 acre scheme minimum)
      recordsToUpsert.push({
        certificateNumber: `TN-PATTA-9${last4.slice(0, 3)}`,
        certType: 'LAND_PATTA',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Tahsildar & Sub-Registrar of Land Records',
        issueDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          certified_land_area_acres: 0.25,
          land_area_acres: 0.25,
          farmer_category: 'Marginal Farmer (< 1.0 Acre)',
          district: userDistrict,
          taluk: `${userDistrict} North Taluk`,
          revenue_village: 'Perur',
          survey_number: '189/2B',
          sub_division_number: '2',
          land_category: 'Dryland (Punjai)',
          testScenario: 'CRITERIA_MISMATCH',
          testScenarioLabel: '⚠️ Fails Criteria: 0.25 Acres (Below Scheme Minimum 1.0 Ac)',
        },
      });

      // 3. Exceeds Ceiling: 18.5 acres (large landholder exceeding 10 acre limit)
      recordsToUpsert.push({
        certificateNumber: `TN-PATTA-8${last4.slice(0, 3)}`,
        certType: 'LAND_PATTA',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Tahsildar & Sub-Registrar of Land Records',
        issueDate: new Date(Date.now() - 75 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          certified_land_area_acres: 18.5,
          land_area_acres: 18.5,
          farmer_category: 'Large Landholder (> 10.0 Acres)',
          district: userDistrict,
          taluk: `${userDistrict} Central`,
          revenue_village: 'Vadavalli',
          survey_number: '204/1',
          sub_division_number: '4',
          land_category: 'Wetland (Nanjai)',
          testScenario: 'CRITERIA_MISMATCH',
          testScenarioLabel: '⚠️ Exceeds Limit: 18.5 Acres (Large Landholder)',
        },
      });
      break;
    }

    case 'COLLEGE_ID_CARD': {
      // 1. Fits Requirement: Active student valid to 2028
      recordsToUpsert.push({
        certificateNumber: `CLG-TN-2026-${last4}`,
        certType: 'COLLEGE_ID_CARD',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Coimbatore Institute of Technology (Autonomous)',
        issueDate: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          institution_name: 'Coimbatore Institute of Technology',
          institution_code: 'CIT-01',
          roll_number: `24BCS${last4.slice(-2)}`,
          course_degree: 'B.Tech Computer Science & Engineering',
          degree_level: 'Undergraduate',
          department: 'Computer Science',
          admission_year: 2024,
          valid_upto_year: 2028,
          id_card_status: 'ACTIVE',
          testScenario: 'FITS_REQUIREMENT',
          testScenarioLabel: '🟢 Fits Criteria: Active B.Tech Student (Valid Upto 2028)',
        },
      });

      // 2. Expired Date: ID card expired in 2022
      recordsToUpsert.push({
        certificateNumber: `CLG-TN-2021-${last4}`,
        certType: 'COLLEGE_ID_CARD',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Government Arts & Science College',
        issueDate: new Date(Date.now() - 1500 * 24 * 60 * 60 * 1000),
        status: 'EXPIRED',
        metadata: {
          institution_name: 'Government Arts & Science College',
          institution_code: 'GAC-04',
          roll_number: `19BAE${last4.slice(-2)}`,
          course_degree: 'B.A. Economics',
          degree_level: 'Undergraduate',
          department: 'Economics',
          admission_year: 2019,
          valid_upto_year: 2022,
          id_card_status: 'EXPIRED',
          testScenario: 'EXPIRED_DATE',
          testScenarioLabel: '🔴 Expired Date: Student ID Card Expired in 2022',
        },
      });
      break;
    }

    case 'MARKSHEET_CERTIFICATE': {
      // 1. Fits Requirement: Pass with 90% distinction
      recordsToUpsert.push({
        certificateNumber: `MS-TN-2026-${last4}`,
        certType: 'MARKSHEET_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'Anna University / State Higher Secondary Examination Board',
        issueDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          register_number: `REG-2026-${last4}`,
          examination_board_or_university: 'Anna University',
          course_or_standard: 'B.Tech / 12th Standard Higher Secondary',
          passing_year: 2025,
          total_maximum_marks: 500,
          marks_obtained: 450,
          percentage: 90.0,
          passing_status: 'PASS',
          testScenario: 'FITS_REQUIREMENT',
          testScenarioLabel: '🟢 Fits Criteria: Pass (90.0% First Class Distinction)',
        },
      });

      // 2. Fails Criteria: Failed status with 35%
      recordsToUpsert.push({
        certificateNumber: `MS-TN-2025-${last4}`,
        certType: 'MARKSHEET_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'State Higher Secondary Examination Board',
        issueDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        status: 'REJECTED',
        metadata: {
          register_number: `REG-2025-${last4}`,
          examination_board_or_university: 'State Higher Secondary Examination Board',
          course_or_standard: '12th Standard Higher Secondary',
          passing_year: 2025,
          total_maximum_marks: 500,
          marks_obtained: 175,
          percentage: 35.0,
          passing_status: 'FAIL',
          testScenario: 'CRITERIA_MISMATCH',
          testScenarioLabel: '🔴 Fails Criteria: Failed Status (35.0% • Fails Cut-Off)',
        },
      });
      break;
    }

    case 'DISABILITY_CERTIFICATE': {
      // 1. Fits Requirement: 55% benchmark disability (>= 40%)
      recordsToUpsert.push({
        certificateNumber: `UDID-TN-2026-${last4}`,
        certType: 'DISABILITY_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'District Medical Board, Government General Hospital',
        issueDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          udid_certificate_number: `UDID-TN-2026-${last4}`,
          disability_type: 'Locomotor Disability',
          disability_percentage: 55,
          hospitalOrAuthority: 'District Medical Board, Government General Hospital',
          issuing_hospital: 'District Medical Board, Government General Hospital',
          issue_date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          testScenario: 'FITS_REQUIREMENT',
          testScenarioLabel: '🟢 Fits Criteria: Benchmark UDID (55% • Eligible for PwD)',
        },
      });

      // 2. Sub-Benchmark: 25% disability (< 40%)
      recordsToUpsert.push({
        certificateNumber: `UDID-TN-2025-${last4}`,
        certType: 'DISABILITY_CERTIFICATE',
        aadhaarMasked: user.aadhaarMasked,
        aadhaarReferenceHash: aadhaarRefHash,
        holderName: userName,
        issuingAuthority: 'District Medical Board',
        issueDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
        status: 'VERIFIED',
        metadata: {
          udid_certificate_number: `UDID-TN-2025-${last4}`,
          disability_type: 'Mild Hearing Impairment',
          disability_percentage: 25,
          hospitalOrAuthority: 'District Medical Board',
          issuing_hospital: 'District Medical Board',
          issue_date: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          testScenario: 'CRITERIA_MISMATCH',
          testScenarioLabel: '⚠️ Fails Criteria: 25% Disability (Below 40% Benchmark)',
        },
      });
      break;
    }
  }

  const cache = loadDatasetRegistries();
  for (const item of recordsToUpsert) {
    if (cache && cache[certType]) {
      cache[certType].set(item.certificateNumber.toUpperCase(), {
        certificateNumber: item.certificateNumber.toUpperCase(),
        certType: item.certType,
        aadhaarMasked: item.aadhaarMasked,
        aadhaarReferenceHash: item.aadhaarReferenceHash,
        holderName: item.holderName,
        issuingAuthority: item.issuingAuthority,
        digitalSignatureHash: hashData(`SIG:${item.certificateNumber}:${item.holderName}`),
        status: item.status,
        raw: {
          ...item.metadata,
          certificate_number: item.certificateNumber,
          patta_number: item.certificateNumber,
          college_id_card_number: item.certificateNumber,
          marksheet_number: item.certificateNumber,
          udid_number: item.certificateNumber,
          udid_certificate_number: item.certificateNumber,
          owner_name: item.holderName,
          citizen_name: item.holderName,
          student_name: item.holderName,
          aadhaar_masked: item.aadhaarMasked,
          issuing_authority: item.issuingAuthority,
        },
      });
    }

    if (mongoose.connection.readyState === 1) {
      await CertificateRegistry.findOneAndUpdate(
        { certificateNumber: item.certificateNumber },
        { $set: item },
        { upsert: true, new: true }
      );
    }
  }

  return recordsToUpsert;
};

/**
 * Retrieve sample certificates from registry/dataset, prioritizing records matching the user's Aadhaar
 */
const getMatchingAndSampleRecords = async (certType, user) => {
  const results = [];

  if (user && user.aadhaarMasked) {
    // 1. Ensure user has a full set of test records (Fits, Expired, Mismatch)
    const seeded = await ensureUserRegistryRecords(certType, user);

    if (mongoose.connection.readyState === 1) {
      const dbMatches = await CertificateRegistry.find({
        certType,
        aadhaarMasked: user.aadhaarMasked,
      }).lean();

      for (const r of dbMatches) {
        results.push({
          ...(r.metadata || {}),
          certificate_number: r.certificateNumber,
          patta_number: r.certificateNumber,
          college_id_card_number: r.certificateNumber,
          marksheet_number: r.certificateNumber,
          udid_number: r.certificateNumber,
          udid_certificate_number: r.certificateNumber,
          citizen_name: r.holderName,
          owner_name: r.holderName,
          student_name: r.holderName,
          aadhaar_masked: r.aadhaarMasked,
          issuing_authority: r.issuingAuthority,
          issue_date: r.issueDate ? new Date(r.issueDate).toISOString().split('T')[0] : undefined,
          expiry_date: r.expiryDate ? new Date(r.expiryDate).toISOString().split('T')[0] : undefined,
          is_valid_currently: r.status === 'VERIFIED' ? 1 : 0,
          verification_status: r.status,
          matchesUserAadhaar: true,
          testScenario: r.metadata?.testScenario || 'FITS_REQUIREMENT',
          testScenarioLabel: r.metadata?.testScenarioLabel || `🟢 Linked to Your Aadhaar (#${r.certificateNumber})`,
        });
      }
    } else {
      // In offline / unit-test mode, return memory seeded records
      for (const r of seeded) {
        results.push({
          ...(r.metadata || {}),
          certificate_number: r.certificateNumber,
          patta_number: r.certificateNumber,
          college_id_card_number: r.certificateNumber,
          marksheet_number: r.certificateNumber,
          udid_number: r.certificateNumber,
          udid_certificate_number: r.certificateNumber,
          citizen_name: r.holderName,
          owner_name: r.holderName,
          student_name: r.holderName,
          aadhaar_masked: r.aadhaarMasked,
          issuing_authority: r.issuingAuthority,
          issue_date: r.issueDate ? new Date(r.issueDate).toISOString().split('T')[0] : undefined,
          expiry_date: r.expiryDate ? new Date(r.expiryDate).toISOString().split('T')[0] : undefined,
          is_valid_currently: r.status === 'VERIFIED' ? 1 : 0,
          verification_status: r.status,
          matchesUserAadhaar: true,
          testScenario: r.metadata?.testScenario || 'FITS_REQUIREMENT',
          testScenarioLabel: r.metadata?.testScenarioLabel || `🟢 Linked to Your Aadhaar (#${r.certificateNumber})`,
        });
      }
    }
  }

  return results;
};

module.exports = {
  CERT_PATTERNS,
  CERT_FORMAT_HINTS,
  loadDatasetRegistries,
  verifyUserAadhaarMatch,
  authenticateCertificateWithAadhaar,
  lookupCertificateInRegistry,
  getMatchingAndSampleRecords,
  ensureUserRegistryRecords,
  namesMatch,
};
