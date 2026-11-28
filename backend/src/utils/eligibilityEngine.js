/**
 * Unified Statutory Scheme Eligibility & Category-Specific Certificate Evaluation Engine
 * Single source of truth used by:
 * - Scheme.evaluateEligibility()
 * - schemeController (eligible schemes & single scheme check)
 * - applicationController (strict apply gate)
 * - adminController (department verification & citizen directory)
 * - sathiController (voice application gate)
 * - notificationController (tailored scheme alerts)
 */

const isUserEducated = (user) => {
  if (!user || !user.educationLevel) return false;
  return user.educationLevel !== 'No Formal Education';
};

const schemeRequiresIncomeCertificate = (scheme) => {
  const crit = scheme?.eligibilityCriteria || {};
  const docs = scheme?.requiredDocuments || [];
  if (crit.maxIncome !== undefined && crit.maxIncome < 10000000) return true;
  if (scheme?.benefitType === 'Scholarship') return true;
  return docs.some((d) => /income/i.test(String(d)));
};

const schemeRequiresLandCertificate = (scheme) => {
  const crit = scheme?.eligibilityCriteria || {};
  return Boolean(crit.requiresLand);
};

const schemeRequiresCollegeId = (scheme) => {
  const crit = scheme?.eligibilityCriteria || {};
  const docs = scheme?.requiredDocuments || [];
  const allowedOcc = crit.allowedOccupations || ['All'];
  const allowedEdu = crit.allowedEducationLevels || ['All'];
  const code = String(scheme?.schemeCode || '').toUpperCase();

  if (scheme?.benefitType === 'Scholarship') return true;
  if (docs.some((d) => /college|bonafide|student\s*id/i.test(String(d)))) return true;
  if (/POST-MATRIC|PRAGATI|SAKSHAM|CENTRAL-SECTOR|PUDHUMAI|USHA|BEGUM-HAZRAT|OVERSEAS/.test(code)) return true;
  if (
    allowedOcc.includes('Student') &&
    !allowedOcc.includes('All') &&
    !allowedOcc.includes('Unemployed') &&
    !allowedOcc.includes('Small Business / Entrepreneur') &&
    !allowedEdu.includes('No Formal Education')
  ) {
    return true;
  }
  return false;
};

const schemeRequiresEducation = (scheme) => {
  const crit = scheme?.eligibilityCriteria || {};
  const docs = scheme?.requiredDocuments || [];
  const allowedEdu = crit.allowedEducationLevels || ['All'];
  if (schemeRequiresCollegeId(scheme)) return true;
  if (!allowedEdu.includes('All') && !allowedEdu.includes('No Formal Education')) return true;
  return docs.some((d) => /marksheet|educational\s*(qualification|certificate)|qualification\s*certificate|degree\s*certificate|transcript/i.test(String(d)));
};

const schemeRequiresDisabilityCertificate = (scheme) => {
  const crit = scheme?.eligibilityCriteria || {};
  return Boolean(crit.requiresDisability);
};

const hasValidIncomeCertSafe = (user) => {
  if (typeof user.hasValidIncomeCertificate === 'function') {
    return user.hasValidIncomeCertificate();
  }
  const cert = user.incomeCertificate;
  if (!cert || cert.verificationStatus !== 'VERIFIED' || !cert.expiryDate || !cert.issueDate) return false;
  const now = Date.now();
  const exp = new Date(cert.expiryDate).getTime();
  const iss = new Date(cert.issueDate).getTime();
  return exp >= now && now - iss <= 366 * 24 * 60 * 60 * 1000;
};

const hasValidLandCertSafe = (user) => {
  if (typeof user.hasValidLandCertificate === 'function') {
    return user.hasValidLandCertificate();
  }
  return Boolean(user.landOwnership && user.landCertificate?.verificationStatus === 'VERIFIED');
};

const hasValidCollegeIdSafe = (user) => {
  if (typeof user.hasValidCollegeId === 'function') {
    return user.hasValidCollegeId();
  }
  const card = user.collegeIdCard;
  if (!card || card.verificationStatus !== 'VERIFIED') return false;
  if (card.idCardStatus && card.idCardStatus !== 'ACTIVE') return false;
  if (card.validUptoYear && card.validUptoYear < new Date().getFullYear()) return false;
  return true;
};

const hasValidMarksheetSafe = (user) => {
  if (typeof user.hasValidMarksheet === 'function') {
    return user.hasValidMarksheet();
  }
  const ms = user.marksheetCertificate;
  if (!ms || ms.verificationStatus !== 'VERIFIED') return false;
  if (ms.passingStatus && ms.passingStatus !== 'PASS') return false;
  return true;
};

const hasValidDisabilityCertSafe = (user) => {
  if (typeof user.hasValidDisabilityCertificate === 'function') {
    return user.hasValidDisabilityCertificate();
  }
  if (!user.disabilityStatus) return false;
  const dc = user.disabilityCertificate;
  if (!dc || dc.verificationStatus !== 'VERIFIED') return false;
  const pct = Number(dc.disabilityPercentage || user.disabilityPercentage || 0);
  return pct >= 40;
};

const evaluateSchemeEligibility = (scheme, user) => {
  if (!user) {
    return {
      isEligible: false,
      canApply: false,
      allCriteriaPassed: false,
      allCertificatesValid: false,
      matchScore: 0,
      hasValidIncomeCert: false,
      criteriaChecks: [],
      certChecks: [],
      failedCriteria: [{ name: 'Profile', detail: 'User profile not found' }],
      missingOrInvalidCertificates: [],
      reasons: ['User profile not found'],
    };
  }

  const crit = scheme?.eligibilityCriteria || {};
  const criteriaChecks = [];
  const certChecks = [];
  const reasons = [];
  let score = 100;

  // 1. Age Criteria
  const minAge = crit.minAge !== undefined ? crit.minAge : 0;
  const maxAge = crit.maxAge !== undefined ? crit.maxAge : 120;
  const citizenAge = user.age !== undefined && user.age !== null ? Number(user.age) : null;
  const agePassed = citizenAge === null ? false : citizenAge >= minAge && citizenAge <= maxAge;
  if (!agePassed) {
    score -= 30;
    const msg =
      citizenAge === null
        ? 'Date of Birth / Age is missing in your profile.'
        : `Age ${citizenAge} is outside the eligible range (${minAge} - ${maxAge} years)`;
    reasons.push(msg);
  }
  criteriaChecks.push({
    category: 'Criteria',
    name: 'Age Criteria',
    passed: agePassed,
    required: `${minAge} - ${maxAge} years`,
    actual: citizenAge !== null ? `${citizenAge} years` : 'Not provided',
    detail: agePassed
      ? `Age ${citizenAge} satisfies scheme requirement (${minAge} - ${maxAge} yrs).`
      : citizenAge === null
      ? 'Age is missing from citizen profile.'
      : `Age ${citizenAge} is outside permitted range (${minAge} - ${maxAge} yrs).`,
  });

  // 2. Annual Income Limit
  const maxIncome = crit.maxIncome !== undefined ? Number(crit.maxIncome) : 10000000;
  const declaredIncome = Number(user.annualIncome || 0);
  const certifiedIncome = user.incomeCertificate?.certifiedAnnualIncome;
  const effectiveIncome =
    certifiedIncome !== null &&
    certifiedIncome !== undefined &&
    user.incomeCertificate?.verificationStatus === 'VERIFIED'
      ? Number(certifiedIncome)
      : declaredIncome;

  const incomePassed = effectiveIncome <= maxIncome;
  if (!incomePassed) {
    score -= 35;
    reasons.push(
      `Income ₹${effectiveIncome.toLocaleString('en-IN')} exceeds maximum limit of ₹${maxIncome.toLocaleString('en-IN')}`
    );
  }
  criteriaChecks.push({
    category: 'Criteria',
    name: 'Annual Income Limit',
    passed: incomePassed,
    required: maxIncome >= 10000000 ? 'No upper limit' : `≤ ₹${maxIncome.toLocaleString('en-IN')}/yr`,
    actual: `₹${effectiveIncome.toLocaleString('en-IN')}/yr`,
    detail: incomePassed
      ? `Annual income ₹${effectiveIncome.toLocaleString('en-IN')} satisfies scheme ceiling.`
      : `Annual income ₹${effectiveIncome.toLocaleString('en-IN')} exceeds scheme ceiling of ₹${maxIncome.toLocaleString('en-IN')}.`,
  });

  // 3. Gender Eligibility
  const allowedGenders = crit.allowedGenders && crit.allowedGenders.length ? crit.allowedGenders : ['All'];
  const genderPassed = allowedGenders.includes('All') || (Boolean(user.gender) && allowedGenders.includes(user.gender));
  if (!genderPassed) {
    score -= 40;
    reasons.push(`Scheme is designated for ${allowedGenders.join(', ')} applicants`);
  }
  if (!allowedGenders.includes('All')) {
    criteriaChecks.push({
      category: 'Criteria',
      name: 'Gender Eligibility',
      passed: genderPassed,
      required: allowedGenders.join(', '),
      actual: user.gender || 'Not specified',
      detail: genderPassed
        ? `Gender (${user.gender}) matches scheme criteria.`
        : `Gender (${user.gender || 'Not specified'}) is not eligible; designated for ${allowedGenders.join(', ')}.`,
    });
  }

  // 4. Occupation / User Category Eligibility
  const allowedOccupations = crit.allowedOccupations && crit.allowedOccupations.length ? crit.allowedOccupations : ['All'];
  const occPassed = allowedOccupations.includes('All') || (Boolean(user.occupation) && allowedOccupations.includes(user.occupation));
  if (!occPassed) {
    score -= 25;
    reasons.push(`Eligible user categories: ${allowedOccupations.join(', ')} (Your category: ${user.occupation || 'Other'})`);
  }
  if (!allowedOccupations.includes('All')) {
    criteriaChecks.push({
      category: 'Criteria',
      name: 'User Category / Occupation',
      passed: occPassed,
      required: allowedOccupations.join(', '),
      actual: user.occupation || 'Other',
      detail: occPassed
        ? `User category (${user.occupation}) is eligible.`
        : `User category (${user.occupation || 'Other'}) does not match eligible categories (${allowedOccupations.join(', ')}).`,
    });
  }

  // 5. Social Category
  const eligibleCategories = crit.eligibleCategories && crit.eligibleCategories.length ? crit.eligibleCategories : ['All'];
  const catPassed = eligibleCategories.includes('All') || (Boolean(user.category) && eligibleCategories.includes(user.category));
  if (!catPassed) {
    score -= 20;
    reasons.push(`Eligible social categories: ${eligibleCategories.join(', ')} (Your social category: ${user.category || 'General'})`);
  }
  if (!eligibleCategories.includes('All')) {
    criteriaChecks.push({
      category: 'Criteria',
      name: 'Social Category',
      passed: catPassed,
      required: eligibleCategories.join(', '),
      actual: user.category || 'General',
      detail: catPassed
        ? `Social category (${user.category}) is eligible.`
        : `Social category (${user.category || 'General'}) is not in eligible categories (${eligibleCategories.join(', ')}).`,
    });
  }

  // 6. Residential Area
  const allowedAreas = crit.residentialArea && crit.residentialArea.length ? crit.residentialArea : ['All'];
  const areaPassed = allowedAreas.includes('All') || (Boolean(user.residentialArea) && allowedAreas.includes(user.residentialArea));
  if (!areaPassed) {
    score -= 20;
    reasons.push(`Eligible residential area: ${allowedAreas.join(', ')} (Your area: ${user.residentialArea || 'Not specified'})`);
  }
  if (!allowedAreas.includes('All')) {
    criteriaChecks.push({
      category: 'Criteria',
      name: 'Residential Area',
      passed: areaPassed,
      required: allowedAreas.join(', '),
      actual: user.residentialArea || 'Not specified',
      detail: areaPassed
        ? `Residential area (${user.residentialArea}) matches requirement.`
        : `Scheme is restricted to ${allowedAreas.join(', ')} residents.`,
    });
  }

  // 7. Education Level
  const allowedEdu = crit.allowedEducationLevels && crit.allowedEducationLevels.length ? crit.allowedEducationLevels : ['All'];
  const eduPassed = allowedEdu.includes('All') || (Boolean(user.educationLevel) && allowedEdu.includes(user.educationLevel));
  if (!eduPassed) {
    score -= 25;
    reasons.push(`Required education level: ${allowedEdu.join(', ')} (Your level: ${user.educationLevel || 'Not specified'})`);
  }
  if (!allowedEdu.includes('All')) {
    criteriaChecks.push({
      category: 'Criteria',
      name: 'Education Qualification',
      passed: eduPassed,
      required: allowedEdu.join(', '),
      actual: user.educationLevel || 'Not specified',
      detail: eduPassed
        ? `Education qualification (${user.educationLevel}) satisfies requirement.`
        : `Your education (${user.educationLevel || 'None'}) does not meet required levels (${allowedEdu.join(', ')}).`,
    });
  }

  // 8. Land Requirement (ONLY checked if scheme requires land)
  const requiresLand = schemeRequiresLandCertificate(scheme);
  const minLand = Number(crit.minLandAreaAcres || 0);
  const maxLand = Number(crit.maxLandAreaAcres || 1000);
  const userAcres = Number(
    user.landCertificate?.verificationStatus === 'VERIFIED' && user.landCertificate?.landAreaAcres
      ? user.landCertificate.landAreaAcres
      : user.landAreaAcres || 0
  );
  let landCriteriaPassed = true;
  if (requiresLand) {
    if (!user.landOwnership || userAcres <= 0) {
      landCriteriaPassed = false;
      score -= 35;
      reasons.push(`Agricultural/patta landholding required (${minLand} - ${maxLand} acres)`);
    } else if (userAcres < minLand || userAcres > maxLand) {
      landCriteriaPassed = false;
      score -= 25;
      reasons.push(
        userAcres < minLand
          ? `Landholding ${userAcres} acres is below scheme minimum requirement (${minLand} acres)`
          : `Landholding ${userAcres} acres exceeds maximum limit of ${maxLand} acres`
      );
    }
    criteriaChecks.push({
      category: 'Criteria',
      name: 'Landholding Area',
      passed: landCriteriaPassed,
      required: `${minLand} - ${maxLand} Acres`,
      actual: user.landOwnership ? `${userAcres} Acres` : 'No Land Declared',
      detail: landCriteriaPassed
        ? `Landholding ${userAcres} acres satisfies requirement (${minLand} - ${maxLand} acres).`
        : !user.landOwnership
        ? 'Scheme requires declared land ownership in your profile.'
        : `Landholding ${userAcres} acres is outside allowed bracket (${minLand} - ${maxLand} acres).`,
    });
  }

  // 9. Disability Requirement (ONLY checked if scheme requires disability)
  const requiresDisability = schemeRequiresDisabilityCertificate(scheme);
  let disabilityCriteriaPassed = true;
  if (requiresDisability) {
    const disPct = Number(user.disabilityPercentage || 0);
    disabilityCriteriaPassed = Boolean(user.disabilityStatus) && disPct >= 40;
    if (!disabilityCriteriaPassed) {
      score -= 40;
      reasons.push('Scheme requires benchmark disability status (≥ 40%)');
    }
    criteriaChecks.push({
      category: 'Criteria',
      name: 'Disability Status (≥ 40%)',
      passed: disabilityCriteriaPassed,
      required: 'Certified Disability (≥ 40%)',
      actual: user.disabilityStatus ? `Yes (${disPct}%)` : 'No',
      detail: disabilityCriteriaPassed
        ? `Disability criterion satisfied (${disPct}%).`
        : 'Scheme requires benchmark disability status (≥ 40%) in profile.',
    });
  }

  // =========================================================================
  // CERTIFICATE CHECKS (CONDITIONAL — ONLY WHEN SCHEME CONDITION REQUIRES!)
  // =========================================================================

  // A. Aadhaar Identity Verification (always mandatory to apply)
  const aadhaarPassed = Boolean(user.isAadhaarVerified);
  certChecks.push({
    certType: 'AADHAAR_IDENTITY',
    category: 'Certification',
    name: 'UIDAI Aadhaar Identity Verification',
    passed: aadhaarPassed,
    status: aadhaarPassed ? 'VERIFIED' : 'NOT_VERIFIED',
    required: 'OTP-Verified 12-Digit Aadhaar',
    actual: aadhaarPassed ? `Verified (${user.aadhaarMasked || 'XXXX-XXXX'})` : 'Unverified',
    profileTab: 'verification',
    detail: aadhaarPassed
      ? `Aadhaar ${user.aadhaarMasked || ''} verified via UIDAI OTP.`
      : 'Your Aadhaar identity must be verified via OTP before verifying certificates or applying.',
  });
  if (!aadhaarPassed) {
    reasons.push('UIDAI Aadhaar OTP verification is required before applying.');
  }

  // B. Income Certificate (ONLY when scheme requires income threshold / certificate)
  const needsIncomeCert = schemeRequiresIncomeCertificate(scheme);
  const hasValidIncomeCert = hasValidIncomeCertSafe(user);
  if (needsIncomeCert) {
    const incCert = user.incomeCertificate || {};
    const isExpired =
      incCert.verificationStatus === 'EXPIRED' ||
      (incCert.expiryDate && new Date(incCert.expiryDate) < new Date()) ||
      (incCert.issueDate && Date.now() - new Date(incCert.issueDate).getTime() > 366 * 24 * 60 * 60 * 1000);
    const isPending = incCert.verificationStatus === 'PENDING';
    const isRejected = incCert.verificationStatus === 'REJECTED';
    const incomeCertPassed = hasValidIncomeCert && aadhaarPassed && incCert.aadhaarLinked !== false;

    let statusCode = 'MISSING';
    let actualStr = 'Not Uploaded';
    let detailStr = 'Valid State Revenue Income Certificate (within 1 year) linked to your Aadhaar is required.';

    if (incomeCertPassed) {
      statusCode = 'VERIFIED';
      actualStr = `Verified (#${incCert.certificateNumber})`;
      detailStr = `Income certificate #${incCert.certificateNumber} verified with Aadhaar & valid within 1 year.`;
    } else if (isExpired) {
      statusCode = 'EXPIRED';
      actualStr = `EXPIRED (#${incCert.certificateNumber || 'N/A'})`;
      detailStr = 'Income Certificate is EXPIRED (> 1 year old). Upload a renewed certificate verified with Aadhaar.';
    } else if (isPending) {
      statusCode = 'PENDING';
      actualStr = `Pending Admin Authentication (#${incCert.certificateNumber || 'N/A'})`;
      detailStr = 'Income Certificate is awaiting Admin/Officer authentication against Aadhaar registry.';
    } else if (isRejected) {
      statusCode = 'REJECTED';
      actualStr = 'Rejected / Unauthentic';
      detailStr = 'Income Certificate was rejected. Upload an authentic Revenue Department certificate.';
    } else if (hasValidIncomeCert && !aadhaarPassed) {
      statusCode = 'AADHAAR_UNVERIFIED';
      actualStr = 'Aadhaar Unverified';
      detailStr = 'Verify your Aadhaar via OTP to validate certificate linkage.';
    }

    certChecks.push({
      certType: 'INCOME_CERTIFICATE',
      category: 'Certification',
      name: 'Revenue Income Certificate (1-Year Validity)',
      passed: incomeCertPassed,
      status: statusCode,
      required: 'Authentic 1-Year Income Cert verified with Aadhaar',
      actual: actualStr,
      profileTab: 'certificate',
      detail: detailStr,
    });

    if (!incomeCertPassed) {
      reasons.push(detailStr);
    }
  }

  // C. Land Patta Certificate (ONLY if scheme requires land!)
  if (requiresLand) {
    const landCert = user.landCertificate || {};
    const hasValidLand = hasValidLandCertSafe(user);
    const landCertPassed = hasValidLand && aadhaarPassed && landCert.aadhaarLinked !== false;
    let statusCode = 'MISSING';
    let actualStr = 'Not Uploaded';
    let detailStr = 'Verified Patta / Chitta e-Land Record linked to your Aadhaar is required for this land scheme.';

    if (landCertPassed) {
      statusCode = 'VERIFIED';
      actualStr = `Verified Patta #${landCert.pattaNumber} (${landCert.landAreaAcres || user.landAreaAcres} Ac)`;
      detailStr = `Patta #${landCert.pattaNumber} authenticated with Aadhaar for ${landCert.landAreaAcres || user.landAreaAcres} acres.`;
    } else if (landCert.verificationStatus === 'PENDING') {
      statusCode = 'PENDING';
      actualStr = `Pending Auth (#${landCert.pattaNumber || 'N/A'})`;
      detailStr = 'Land Patta certificate is pending Admin/e-Land authentication.';
    } else if (landCert.verificationStatus === 'REJECTED') {
      statusCode = 'REJECTED';
      actualStr = 'Rejected';
      detailStr = 'Land Patta record was rejected. Please upload an authentic Patta matching your Aadhaar.';
    }

    certChecks.push({
      certType: 'LAND_PATTA',
      category: 'Certification',
      name: 'e-Land Patta / Chitta Certificate',
      passed: landCertPassed,
      status: statusCode,
      required: 'Authentic Land Patta verified with Aadhaar',
      actual: actualStr,
      profileTab: 'land',
      detail: detailStr,
    });

    if (!landCertPassed) {
      reasons.push(detailStr);
    }
  }

  // D. College ID Card (ONLY if scheme requires student enrollment / scholarship!)
  const needsCollegeId = schemeRequiresCollegeId(scheme);
  if (needsCollegeId) {
    const card = user.collegeIdCard || {};
    const hasValidCollege = hasValidCollegeIdSafe(user);
    const isIdExpired =
      card.verificationStatus === 'EXPIRED' ||
      card.idCardStatus === 'EXPIRED' ||
      (card.validUptoYear && card.validUptoYear < new Date().getFullYear());
    const collegePassed = hasValidCollege && aadhaarPassed && card.aadhaarLinked !== false;

    let statusCode = 'MISSING';
    let actualStr = 'Not Uploaded';
    let detailStr = 'Active & verified College / University Student ID Card linked to your Aadhaar is required.';

    if (collegePassed) {
      statusCode = 'VERIFIED';
      actualStr = `Active #${card.idCardNumber} (${card.institutionName})`;
      detailStr = `College ID #${card.idCardNumber} verified & active until ${card.validUptoYear}.`;
    } else if (isIdExpired) {
      statusCode = 'EXPIRED';
      actualStr = `EXPIRED (${card.validUptoYear || 'N/A'})`;
      detailStr = `College ID #${card.idCardNumber || ''} has expired. Active enrollment is required.`;
    } else if (card.verificationStatus === 'PENDING') {
      statusCode = 'PENDING';
      actualStr = `Pending Auth (#${card.idCardNumber || 'N/A'})`;
      detailStr = 'College ID is awaiting Admin/Institution authentication.';
    } else if (card.verificationStatus === 'REJECTED') {
      statusCode = 'REJECTED';
      actualStr = 'Rejected';
      detailStr = 'College ID verification failed. Upload an authentic active Student ID.';
    }

    certChecks.push({
      certType: 'COLLEGE_ID_CARD',
      category: 'Certification',
      name: 'College / University Student ID',
      passed: collegePassed,
      status: statusCode,
      required: 'Active Student ID verified with Aadhaar',
      actual: actualStr,
      profileTab: 'education',
      detail: detailStr,
    });

    if (!collegePassed) {
      reasons.push(detailStr);
    }
  }

  // E. Marksheet Certificate (ONLY if scheme requires education qualification / scholarship!)
  const needsEducation = schemeRequiresEducation(scheme);
  if (needsEducation) {
    const ms = user.marksheetCertificate || {};
    const hasValidMs = hasValidMarksheetSafe(user);
    const isFailed = ms.passingStatus === 'FAIL' || (ms.marksheetNumber && ms.percentage > 0 && ms.percentage < 35);
    const marksheetPassed = hasValidMs && aadhaarPassed && ms.aadhaarLinked !== false;

    let statusCode = 'MISSING';
    let actualStr = 'Not Uploaded';
    let detailStr = 'Verified passing Academic Marksheet Certificate linked to your Aadhaar is required.';

    if (marksheetPassed) {
      statusCode = 'VERIFIED';
      actualStr = `Passed (${ms.percentage}% - ${ms.resultGrade || 'PASS'})`;
      detailStr = `Marksheet #${ms.marksheetNumber} authenticated (${ms.percentage}%).`;
    } else if (isFailed) {
      statusCode = 'FAILED';
      actualStr = `FAILED (${ms.percentage || 0}%)`;
      detailStr = `Marksheet indicates FAILED status (${ms.percentage || 0}%). Passing marksheet required.`;
    } else if (ms.verificationStatus === 'PENDING') {
      statusCode = 'PENDING';
      actualStr = `Pending Auth (#${ms.marksheetNumber || 'N/A'})`;
      detailStr = 'Academic Marksheet is awaiting Admin/NAD authentication.';
    } else if (ms.verificationStatus === 'REJECTED') {
      statusCode = 'REJECTED';
      actualStr = 'Rejected';
      detailStr = 'Academic Marksheet was rejected. Upload an authentic passing marksheet.';
    }

    certChecks.push({
      certType: 'MARKSHEET_CERTIFICATE',
      category: 'Certification',
      name: 'Academic Marksheet Certificate',
      passed: marksheetPassed,
      status: statusCode,
      required: 'Authentic Passing Marksheet verified with Aadhaar',
      actual: actualStr,
      profileTab: 'education',
      detail: detailStr,
    });

    if (!marksheetPassed) {
      reasons.push(detailStr);
    }
  }

  // F. Disability Certificate (ONLY if scheme requires disability!)
  if (requiresDisability) {
    const dc = user.disabilityCertificate || {};
    const hasValidDis = hasValidDisabilityCertSafe(user);
    const disPassed = hasValidDis && aadhaarPassed && dc.aadhaarLinked !== false;

    let statusCode = 'MISSING';
    let actualStr = 'Not Uploaded';
    let detailStr = 'Verified UDID / Medical Board Disability Certificate (≥ 40%) linked to Aadhaar is required.';

    if (disPassed) {
      statusCode = 'VERIFIED';
      actualStr = `Verified UDID #${dc.udidNumber} (${dc.disabilityPercentage || user.disabilityPercentage}%)`;
      detailStr = `UDID #${dc.udidNumber} authenticated with Aadhaar (${dc.disabilityPercentage || user.disabilityPercentage}%).`;
    } else if (dc.verificationStatus === 'PENDING') {
      statusCode = 'PENDING';
      actualStr = `Pending Auth (#${dc.udidNumber || 'N/A'})`;
      detailStr = 'Disability Certificate (UDID) is pending Admin/Medical Board authentication.';
    } else if (dc.verificationStatus === 'REJECTED') {
      statusCode = 'REJECTED';
      actualStr = 'Rejected';
      detailStr = 'Disability Certificate was rejected. Upload a valid ≥40% UDID certificate.';
    }

    certChecks.push({
      certType: 'DISABILITY_CERTIFICATE',
      category: 'Certification',
      name: 'Disability UDID Certificate (≥ 40%)',
      passed: disPassed,
      status: statusCode,
      required: 'Authentic UDID Certificate verified with Aadhaar',
      actual: actualStr,
      profileTab: 'disability',
      detail: detailStr,
    });

    if (!disPassed) {
      reasons.push(detailStr);
    }
  }

  const allCriteriaPassed = criteriaChecks.every((c) => c.passed);
  const allCertificatesValid = certChecks.every((c) => c.passed);
  const canApply = allCriteriaPassed && allCertificatesValid;
  const finalScore = Math.max(0, Math.min(100, score));

  return {
    isEligible: allCriteriaPassed,
    canApply,
    allCriteriaPassed,
    allCertificatesValid,
    matchScore: finalScore,
    hasValidIncomeCert,
    needsIncomeCert,
    needsLandCert: requiresLand,
    needsCollegeId,
    needsEducation,
    needsDisabilityCert: requiresDisability,
    criteriaChecks,
    certChecks,
    failedCriteria: criteriaChecks.filter((c) => !c.passed),
    missingOrInvalidCertificates: certChecks.filter((c) => !c.passed),
    reasons: reasons.length > 0 ? reasons : ['Meets all baseline eligibility criteria and required certifications'],
  };
};

module.exports = {
  isUserEducated,
  schemeRequiresIncomeCertificate,
  schemeRequiresLandCertificate,
  schemeRequiresCollegeId,
  schemeRequiresEducation,
  schemeRequiresDisabilityCertificate,
  evaluateSchemeEligibility,
};
