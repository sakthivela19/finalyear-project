const Application = require('../models/Application');
const Scheme = require('../models/Scheme');
const User = require('../models/User');
const { evaluateSchemeEligibility } = require('../utils/eligibilityEngine');

const deriveApplicationBlockError = (evalResult) => {
  const firstCriterion = evalResult.failedCriteria[0];
  const firstCert = evalResult.missingOrInvalidCertificates[0];

  if (!evalResult.allCriteriaPassed && firstCriterion) {
    let errorType = 'ELIGIBILITY_CRITERIA_UNMET';
    const cName = firstCriterion.name.toLowerCase();
    if (cName.includes('age')) errorType = 'AGE_CRITERIA_MISMATCH';
    else if (cName.includes('income')) errorType = 'INCOME_CRITERIA_EXCEEDED';
    else if (cName.includes('gender')) errorType = 'GENDER_CRITERIA_MISMATCH';
    else if (cName.includes('occupation')) errorType = 'OCCUPATION_CRITERIA_MISMATCH';
    else if (cName.includes('social category')) errorType = 'CATEGORY_CRITERIA_MISMATCH';
    else if (cName.includes('education')) errorType = 'EDUCATION_CRITERIA_UNMET';
    else if (cName.includes('land')) errorType = 'LAND_CRITERIA_UNMET';
    else if (cName.includes('disability')) errorType = 'DISABILITY_CRITERIA_UNMET';
    else if (cName.includes('residential')) errorType = 'RESIDENTIAL_AREA_MISMATCH';

    return {
      errorType,
      suggestedProfileTab: firstCert?.profileTab || 'profile',
      requiresCertificateUpload: evalResult.missingOrInvalidCertificates.length > 0,
      message: `Application Restricted: ${firstCriterion.detail}`,
    };
  }

  if (firstCert) {
    let errorType = `${firstCert.certType}_${firstCert.status}`;
    if (firstCert.certType === 'INCOME_CERTIFICATE') {
      errorType = firstCert.status === 'EXPIRED' ? 'INCOME_CERT_EXPIRED' : firstCert.status === 'MISSING' ? 'INCOME_CERT_MISSING' : 'INCOME_CERT_UNVERIFIED';
    } else if (firstCert.certType === 'LAND_PATTA') {
      errorType = firstCert.status === 'PENDING' ? 'LAND_PATTA_PENDING' : 'LAND_PATTA_MISSING';
    } else if (firstCert.certType === 'COLLEGE_ID_CARD') {
      errorType = firstCert.status === 'EXPIRED' ? 'COLLEGE_ID_EXPIRED' : 'COLLEGE_ID_MISSING';
    } else if (firstCert.certType === 'MARKSHEET_CERTIFICATE') {
      errorType = firstCert.status === 'REJECTED' ? 'MARKSHEET_FAILED' : 'MARKSHEET_MISSING';
    } else if (firstCert.certType === 'DISABILITY_CERTIFICATE') {
      errorType = 'DISABILITY_CERT_MISSING';
    } else if (firstCert.certType === 'AADHAAR_IDENTITY') {
      errorType = 'AADHAAR_UNVERIFIED';
    }

    return {
      errorType,
      suggestedProfileTab: firstCert.profileTab || 'profile',
      requiresCertificateUpload: true,
      message: `Application Restricted: ${firstCert.detail} Please upload / authenticate your certificate with Aadhaar before applying.`,
    };
  }

  return {
    errorType: 'APPLICATION_NOT_ELIGIBLE',
    suggestedProfileTab: 'profile',
    requiresCertificateUpload: false,
    message: 'Application Restricted: Eligibility conditions are not satisfied.',
  };
};

// @desc    Apply for a government scheme (Strictly gated by eligibility criteria + Aadhaar-authenticated certificates)
// @route   POST /api/applications
// @access  Private
exports.applyForScheme = async (req, res, next) => {
  try {
    const { schemeId, submissionNotes, aiMatchScore } = req.body;

    if (!schemeId) {
      return res.status(400).json({ success: false, message: 'Scheme ID is required' });
    }

    const scheme = await Scheme.findById(schemeId);
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Selected scheme does not exist' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    // Unified statutory eligibility & conditional certificate gate
    const evalResult = evaluateSchemeEligibility(scheme, user);

    if (!evalResult.canApply) {
      const blockInfo = deriveApplicationBlockError(evalResult);
      return res.status(403).json({
        success: false,
        restricted: true,
        isEligible: evalResult.isEligible,
        canApply: false,
        allCriteriaPassed: evalResult.allCriteriaPassed,
        allCertificatesValid: evalResult.allCertificatesValid,
        errorType: blockInfo.errorType,
        message: blockInfo.message,
        suggestedProfileTab: blockInfo.suggestedProfileTab,
        requiresCertificateUpload: blockInfo.requiresCertificateUpload,
        requiresIncomeCertificate: evalResult.needsIncomeCert,
        isIncomeCertOutdated: evalResult.missingOrInvalidCertificates.some(
          (c) => c.certType === 'INCOME_CERTIFICATE' && c.status === 'EXPIRED'
        ),
        failedCriteria: evalResult.failedCriteria,
        missingOrInvalidCertificates: evalResult.missingOrInvalidCertificates,
        criteriaChecks: evalResult.criteriaChecks,
        certChecks: evalResult.certChecks,
      });
    }

    // Check if citizen has already applied for this scheme
    const existingApplication = await Application.findOne({
      citizen: req.user._id,
      scheme: schemeId,
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted an application for this scheme.',
        applicationNumber: existingApplication.applicationNumber,
        status: existingApplication.status,
      });
    }

    // Attach verified & Aadhaar-linked certificates conditionally
    const uploadedDocs = [];
    if (user.isAadhaarVerified) {
      uploadedDocs.push({
        docType: 'AADHAAR_IDENTITY',
        documentName: `UIDAI Aadhaar (${user.aadhaarMasked})`,
        verified: true,
      });
    }
    if ((evalResult.needsIncomeCert || user.hasValidIncomeCertificate()) && user.incomeCertificate?.certificateNumber) {
      uploadedDocs.push({
        docType: 'INCOME_CERTIFICATE',
        documentName: user.incomeCertificate.certificateNumber,
        documentUrl: user.incomeCertificate.documentUrl || '',
        verified: user.hasValidIncomeCertificate(),
      });
    }
    if ((evalResult.needsLandCert || user.hasValidLandCertificate()) && user.landCertificate?.pattaNumber) {
      uploadedDocs.push({
        docType: 'LAND_PATTA',
        documentName: `${user.landCertificate.pattaNumber} (${user.landCertificate.landAreaAcres || user.landAreaAcres} Acres)`,
        documentUrl: user.landCertificate.documentUrl || '',
        verified: user.hasValidLandCertificate(),
      });
    }
    if ((evalResult.needsCollegeId || user.hasValidCollegeId()) && user.collegeIdCard?.idCardNumber) {
      uploadedDocs.push({
        docType: 'COLLEGE_ID_CARD',
        documentName: `${user.collegeIdCard.idCardNumber} - ${user.collegeIdCard.institutionName}`,
        documentUrl: user.collegeIdCard.documentUrl || '',
        verified: user.hasValidCollegeId(),
      });
    }
    if ((evalResult.needsEducation || user.hasValidMarksheet()) && user.marksheetCertificate?.marksheetNumber) {
      uploadedDocs.push({
        docType: 'MARKSHEET_CERTIFICATE',
        documentName: `${user.marksheetCertificate.marksheetNumber} - ${user.marksheetCertificate.examinationBoardOrUniversity} (${user.marksheetCertificate.percentage}%)`,
        documentUrl: user.marksheetCertificate.documentUrl || '',
        verified: user.hasValidMarksheet(),
      });
    }
    if ((evalResult.needsDisabilityCert || user.hasValidDisabilityCertificate()) && user.disabilityCertificate?.udidNumber) {
      uploadedDocs.push({
        docType: 'DISABILITY_CERTIFICATE',
        documentName: `${user.disabilityCertificate.udidNumber} (${user.disabilityCertificate.disabilityPercentage || user.disabilityPercentage}%)`,
        documentUrl: user.disabilityCertificate.documentUrl || '',
        verified: user.hasValidDisabilityCertificate(),
      });
    }

    const application = await Application.create({
      citizen: req.user._id,
      scheme: schemeId,
      status: 'Submitted',
      submissionNotes: submissionNotes || '',
      aiMatchScore: aiMatchScore || evalResult.matchScore,
      uploadedDocuments: uploadedDocs,
    });

    const populatedApp = await Application.findById(application._id)
      .populate('scheme', 'schemeName schemeCode department category benefitAmount benefitType')
      .populate('citizen', 'name email aadhaarMasked citizenId occupation category');

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully with verified eligibility & Aadhaar-authenticated certificates!',
      application: populatedApp,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all applications submitted by logged-in citizen
// @route   GET /api/applications/my
// @access  Private
exports.getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ citizen: req.user._id })
      .populate('scheme', 'schemeName schemeCode department category benefitAmount benefitType')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get application by ID
// @route   GET /api/applications/:id
// @access  Private
exports.getApplicationById = async (req, res, next) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      citizen: req.user._id,
    }).populate('scheme');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application record not found' });
    }

    res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
};
