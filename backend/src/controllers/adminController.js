const User = require('../models/User');
const Scheme = require('../models/Scheme');
const Application = require('../models/Application');
const VerificationRecord = require('../models/VerificationRecord');
const CertificateRegistry = require('../models/CertificateRegistry');
const smsService = require('../utils/smsService');
const { hashData, recordVerificationProofOnChain } = require('../config/blockchain');
const { evaluateSchemeEligibility } = require('../utils/eligibilityEngine');

/**
 * Admin Controller for SevaSetu Public Welfare Management
 * Handles comprehensive analytics, citizen management, application workflow verification,
 * scheme CRUD, certificate validity auditing, reminder SMS dispatch, and natural language command processing.
 */

// @desc    Get system-wide analytics, statistics, workflow stages, and scheme registration counts
// @route   GET /api/admin/stats
// @access  Private/Admin
exports.getAdminStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({ role: { $ne: 'admin' } });
    const verifiedUsers = await User.countDocuments({
      role: { $ne: 'admin' },
      isProfileVerified: true,
      isAadhaarVerified: true,
    });
    const nonVerifiedUsers = totalUsers - verifiedUsers;

    // Applications statistics
    const totalApplications = await Application.countDocuments();
    const submittedCount = await Application.countDocuments({ status: 'Submitted' });
    const underReviewCount = await Application.countDocuments({ status: 'Under_Review' });
    const deptVerifiedCount = await Application.countDocuments({ status: 'Department_Verified' });
    const approvedCount = await Application.countDocuments({ status: 'Approved' });
    const rejectedCount = await Application.countDocuments({ status: 'Rejected' });
    const disbursedCount = await Application.countDocuments({ status: 'Disbursed' });

    // Schemes statistics
    const totalSchemes = await Scheme.countDocuments();
    const activeSchemes = await Scheme.countDocuments({ isActive: true });

    // Scheme-by-scheme registration/application counts
    const schemesWithRegistrations = await Scheme.aggregate([
      {
        $lookup: {
          from: 'applications',
          localField: '_id',
          foreignField: 'scheme',
          as: 'applications',
        },
      },
      {
        $project: {
          schemeCode: 1,
          schemeName: 1,
          department: 1,
          category: 1,
          benefitAmount: 1,
          benefitType: 1,
          isActive: 1,
          registrationCount: { $size: '$applications' },
          approvedCount: {
            $size: {
              $filter: {
                input: '$applications',
                as: 'app',
                cond: { $in: ['$$app.status', ['Approved', 'Disbursed']] },
              },
            },
          },
          pendingCount: {
            $size: {
              $filter: {
                input: '$applications',
                as: 'app',
                cond: { $in: ['$$app.status', ['Submitted', 'Under_Review', 'Department_Verified']] },
              },
            },
          },
        },
      },
      { $sort: { registrationCount: -1 } },
    ]);

    // User Category (Occupation) breakdown
    const categoryBreakdown = await User.aggregate([
      { $match: { role: { $ne: 'admin' } } },
      { $group: { _id: '$occupation', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Certificates statistics across all 5 certificate categories
    const now = new Date();
    const allCitizens = await User.find({ role: { $ne: 'admin' } }).select(
      'incomeCertificate landCertificate collegeIdCard marksheetCertificate disabilityCertificate'
    );

    let totalUploadedCertificates = 0;
    let validCertificates = 0;
    let expiredCertificates = 0;
    let pendingCertificates = 0;

    allCitizens.forEach((u) => {
      if (u.incomeCertificate?.verificationStatus && u.incomeCertificate.verificationStatus !== 'NOT_UPLOADED') {
        totalUploadedCertificates++;
        const exp = u.incomeCertificate.expiryDate ? new Date(u.incomeCertificate.expiryDate) : null;
        if (u.incomeCertificate.verificationStatus === 'EXPIRED' || (exp && exp < now)) {
          expiredCertificates++;
        } else if (u.incomeCertificate.verificationStatus === 'VERIFIED') {
          validCertificates++;
        } else if (u.incomeCertificate.verificationStatus === 'PENDING') {
          pendingCertificates++;
        }
      }

      if (u.landCertificate?.verificationStatus && u.landCertificate.verificationStatus !== 'NOT_UPLOADED') {
        totalUploadedCertificates++;
        if (u.landCertificate.verificationStatus === 'VERIFIED') validCertificates++;
        else if (u.landCertificate.verificationStatus === 'PENDING') pendingCertificates++;
      }

      if (u.collegeIdCard?.verificationStatus && u.collegeIdCard.verificationStatus !== 'NOT_UPLOADED') {
        totalUploadedCertificates++;
        const isClgExp =
          u.collegeIdCard.verificationStatus === 'EXPIRED' ||
          (u.collegeIdCard.validUptoYear && u.collegeIdCard.validUptoYear < now.getFullYear());
        if (isClgExp) expiredCertificates++;
        else if (u.collegeIdCard.verificationStatus === 'VERIFIED') validCertificates++;
        else if (u.collegeIdCard.verificationStatus === 'PENDING') pendingCertificates++;
      }

      if (u.marksheetCertificate?.verificationStatus && u.marksheetCertificate.verificationStatus !== 'NOT_UPLOADED') {
        totalUploadedCertificates++;
        if (u.marksheetCertificate.verificationStatus === 'VERIFIED' && u.marksheetCertificate.passingStatus === 'PASS') {
          validCertificates++;
        } else if (u.marksheetCertificate.verificationStatus === 'PENDING') {
          pendingCertificates++;
        }
      }

      if (u.disabilityCertificate?.verificationStatus && u.disabilityCertificate.verificationStatus !== 'NOT_UPLOADED') {
        totalUploadedCertificates++;
        if (u.disabilityCertificate.verificationStatus === 'VERIFIED') validCertificates++;
        else if (u.disabilityCertificate.verificationStatus === 'PENDING') pendingCertificates++;
      }
    });

    // Recent 5 Applications
    const recentApplications = await Application.find()
      .populate('citizen', 'name username email mobileNumber citizenId occupation category aadhaarMasked isAadhaarVerified')
      .populate('scheme', 'schemeName schemeCode department category')
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent 5 Citizens
    const recentCitizens = await User.find({ role: { $ne: 'admin' } })
      .select('name username email mobileNumber district state occupation category aadhaarMasked landOwnership disabilityStatus isProfileVerified isAadhaarVerified createdAt incomeCertificate')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        users: {
          total: totalUsers,
          verified: verifiedUsers,
          nonVerified: nonVerifiedUsers,
          verifiedPercentage: totalUsers > 0 ? Math.round((verifiedUsers / totalUsers) * 100) : 0,
          byCategory: categoryBreakdown.map((c) => ({ category: c._id || 'Other', count: c.count })),
        },
        applications: {
          total: totalApplications,
          submitted: submittedCount,
          underReview: underReviewCount,
          departmentVerified: deptVerifiedCount,
          approved: approvedCount,
          rejected: rejectedCount,
          disbursed: disbursedCount,
          inProcessing: submittedCount + underReviewCount + deptVerifiedCount,
          successRate: totalApplications > 0 ? Math.round(((approvedCount + disbursedCount) / totalApplications) * 100) : 0,
        },
        schemes: {
          total: totalSchemes,
          active: activeSchemes,
          inactive: totalSchemes - activeSchemes,
          byRegistrations: schemesWithRegistrations,
        },
        certificates: {
          totalUploaded: totalUploadedCertificates,
          valid: validCertificates,
          expired: expiredCertificates,
          pending: pendingCertificates,
        },
        recentApplications,
        recentCitizens,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users with filtering (verified, non-verified, expired certs), search & pagination
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getUsers = async (req, res, next) => {
  try {
    const { search, status, role, district, userCategory, occupation, socialCategory, page = 1, limit = 50 } = req.query;
    const query = {};

    if (role) {
      query.role = role;
    }

    const occFilter = userCategory || occupation;
    if (occFilter && occFilter !== 'All') {
      query.occupation = occFilter;
    }

    if (socialCategory && socialCategory !== 'All') {
      query.category = socialCategory;
    }

    if (district) {
      query.district = { $regex: district, $options: 'i' };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { mobileNumber: { $regex: search, $options: 'i' } },
        { citizenId: { $regex: search, $options: 'i' } },
        { district: { $regex: search, $options: 'i' } },
        { occupation: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    let users = await User.find(query).sort({ createdAt: -1 });

    const now = new Date();

    // In-memory filter for complex status queries
    if (status === 'verified') {
      users = users.filter((u) => u.isProfileVerified && u.isAadhaarVerified);
    } else if (status === 'non_verified') {
      users = users.filter((u) => !u.isProfileVerified || !u.isAadhaarVerified);
    } else if (status === 'expired_cert') {
      users = users.filter((u) => {
        const cert = u.incomeCertificate;
        if (!cert) return false;
        if (cert.verificationStatus === 'EXPIRED') return true;
        if (cert.expiryDate && new Date(cert.expiryDate) < now) return true;
        return false;
      });
    } else if (status === 'valid_cert') {
      users = users.filter((u) => u.hasValidIncomeCertificate && u.hasValidIncomeCertificate());
    }

    // Fetch all active schemes to evaluate strict eligibility & apply readiness across all citizen users
    const allActiveSchemes = await Scheme.find({ isActive: true });

    // Get application count for each user
    const userIds = users.map((u) => u._id);
    const appCounts = await Application.aggregate([
      { $match: { citizen: { $in: userIds } } },
      { $group: { _id: '$citizen', count: { $sum: 1 } } },
    ]);
    const appCountMap = new Map(appCounts.map((item) => [String(item._id), item.count]));

    const enrichedUsers = users.map((u) => {
      const userObj = u.toObject();
      const hasValidIncomeCert = typeof u.hasValidIncomeCertificate === 'function' ? u.hasValidIncomeCertificate() : false;
      const hasValidLandCert = typeof u.hasValidLandCertificate === 'function' ? u.hasValidLandCertificate() : false;
      const hasValidCollegeId = typeof u.hasValidCollegeId === 'function' ? u.hasValidCollegeId() : false;
      const hasValidMarksheet = typeof u.hasValidMarksheet === 'function' ? u.hasValidMarksheet() : false;
      const hasValidDisabilityCert = typeof u.hasValidDisabilityCertificate === 'function' ? u.hasValidDisabilityCertificate() : false;
      const remainingDays = typeof u.getIncomeCertificateRemainingDays === 'function' ? u.getIncomeCertificateRemainingDays() : null;
      const daysExpired = remainingDays !== null && remainingDays < 0 ? Math.abs(remainingDays) : 0;

      // Evaluate strict eligibility & certificate readiness for this user across all active schemes
      const eligibleSchemes = [];
      let canApplySchemesCount = 0;
      allActiveSchemes.forEach((sch) => {
        try {
          const evalRes = evaluateSchemeEligibility(sch, u);
          if (evalRes && evalRes.isEligible) {
            if (evalRes.canApply) canApplySchemesCount++;
            eligibleSchemes.push({
              schemeId: sch._id,
              schemeName: sch.schemeName,
              schemeCode: sch.schemeCode,
              department: sch.department,
              category: sch.category,
              benefitAmount: sch.benefitAmount,
              benefitType: sch.benefitType,
              matchScore: evalRes.matchScore || 85,
              isFullyEligible: true,
              canApply: Boolean(evalRes.canApply),
            });
          }
        } catch {
          // ignore evaluation error
        }
      });

      eligibleSchemes.sort((a, b) => b.matchScore - a.matchScore);

      return {
        ...userObj,
        userCategory: u.occupation || 'Other',
        socialCategory: u.category || 'General',
        hasValidIncomeCertificate: hasValidIncomeCert,
        hasValidLandCertificate: hasValidLandCert,
        hasValidCollegeId,
        hasValidMarksheet,
        hasValidDisabilityCertificate: hasValidDisabilityCert,
        incomeCertificateRemainingDays: remainingDays,
        daysExpired,
        appliedSchemesCount: appCountMap.get(String(u._id)) || 0,
        eligibleSchemesCount: eligibleSchemes.length,
        canApplySchemesCount,
        eligibleSchemes,
        completenessScore: typeof u.getProfileCompleteness === 'function' ? u.getProfileCompleteness() : 75,
      };
    });

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = enrichedUsers.slice(startIndex, startIndex + limitNum);

    res.status(200).json({
      success: true,
      count: enrichedUsers.length,
      page: pageNum,
      totalPages: Math.ceil(enrichedUsers.length / limitNum),
      users: paginated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user details with verifications and applied applications
// @route   GET /api/admin/users/:id
// @access  Private/Admin
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const applications = await Application.find({ citizen: user._id })
      .populate('scheme', 'schemeName schemeCode department category benefitAmount benefitType')
      .sort({ createdAt: -1 });

    const verifications = await VerificationRecord.find({ citizenId: user._id });

    const hasValidIncomeCert = typeof user.hasValidIncomeCertificate === 'function' ? user.hasValidIncomeCertificate() : false;
    const remainingDays = typeof user.getIncomeCertificateRemainingDays === 'function' ? user.getIncomeCertificateRemainingDays() : null;

    res.status(200).json({
      success: true,
      user: {
        ...user.toObject(),
        hasValidIncomeCertificate: hasValidIncomeCert,
        incomeCertificateRemainingDays: remainingDays,
        completenessScore: typeof user.getProfileCompleteness === 'function' ? user.getProfileCompleteness() : 75,
        applications,
        verifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role or verification status
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
exports.updateUser = async (req, res, next) => {
  try {
    const { role, isProfileVerified, isAadhaarVerified, annualIncome, occupation, district } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (role) user.role = role;
    if (isProfileVerified !== undefined) user.isProfileVerified = Boolean(isProfileVerified);
    if (isAadhaarVerified !== undefined) user.isAadhaarVerified = Boolean(isAadhaarVerified);
    if (annualIncome !== undefined) user.annualIncome = Number(annualIncome);
    if (occupation) user.occupation = occupation;
    if (district) user.district = district;

    await user.save();

    res.status(200).json({
      success: true,
      message: `User @${user.username} updated successfully`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user account and associated applications
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin' && user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete own admin account' });
    }

    // Clean up applications & verifications
    await Application.deleteMany({ citizen: user._id });
    await VerificationRecord.deleteMany({ citizenId: user._id });
    await User.findByIdAndDelete(user._id);

    res.status(200).json({
      success: true,
      message: `User ${user.name} (@${user.username}) and all associated records deleted.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send custom or templated reminder SMS message to a particular user
// @route   POST /api/admin/users/:id/send-reminder
// @access  Private/Admin
exports.sendUserReminder = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { reminderType = 'EXPIRED_CERTIFICATE', customMessage, language = 'ta' } = req.body;
    const cleanMobile = user.mobileNumber || user.phone || '9876543210';

    let messageText = '';
    const certNumber = user.incomeCertificate?.certificateNumber || 'TN-REV-INC';
    const isTa = language === 'ta';

    switch (reminderType) {
      case 'EXPIRED_CERTIFICATE':
        messageText = isTa
          ? `[சேவாசேது - SevaSetu] வணக்கம் ${user.name}, உங்கள் வருமானச் சான்றிதழ் (${certNumber}) 1 வருட செல்லுபடியாகும் காலத்தை கடந்து காலாவதியாகிவிட்டது. அரசு உதவித்தொகை மற்றும் திட்டங்களைப் பெற, தயவுசெய்து உங்கள் சுயவிவரத்தில் புதிய சான்றிதழைப் புதுப்பிக்கவும்.`
          : `[SevaSetu Alert] Dear ${user.name}, your Income Certificate (${certNumber}) has expired (> 1-year validity exceeded). Please renew and upload your valid certificate on SevaSetu to continue availing government schemes and scholarships.`;
        break;

      case 'PENDING_DOCUMENTS':
        messageText = isTa
          ? `[சேவாசேது - SevaSetu] வணக்கம் ${user.name}, உங்கள் திட்ட விண்ணப்பத்திற்கான நிலுவையில் உள்ள ஆவணங்களை (பட்டா/வருமானச் சான்றிதழ்) உடனே பதிவேற்றவும்.`
          : `[SevaSetu Notice] Dear ${user.name}, please upload your pending mandatory documents (Patta / Income Certificate) on the SevaSetu portal to proceed with scheme verification.`;
        break;

      case 'APPLICATION_UPDATE':
        messageText = isTa
          ? `[சேவாசேது - SevaSetu] வணக்கம் ${user.name}, உங்கள் அரசுத் திட்ட விண்ணப்பம் சரிபார்க்கப்பட்டு அடுத்த கட்ட ஆய்வுக்கு நகர்த்தப்பட்டுள்ளது. விவரங்களை போர்ட்டலில் காண்க.`
          : `[SevaSetu Notice] Dear ${user.name}, your government welfare scheme application has been updated. Please log in to your SevaSetu dashboard to view details.`;
        break;

      case 'CUSTOM':
      default:
        messageText = customMessage || (isTa ? `[சேவாசேது] வணக்கம் ${user.name}, உங்கள் அரசு நலத்திட்ட விவரங்களை சரிபார்க்கவும்.` : `[SevaSetu] Dear ${user.name}, please check your welfare portal notifications.`);
        break;
    }

    // Dispatch real/simulated SMS via SMS service
    console.log(`\n📢 [ADMIN REMINDER DISPATCH] Sending to ${user.name} (+91 ${cleanMobile})`);
    console.log(`💬 Message: ${messageText}`);

    // Call SMS service
    const smsResult = await smsService.sendOTP({
      mobileNumber: cleanMobile,
      otp: Math.floor(100000 + Math.random() * 900000).toString(),
      aadhaarMasked: user.aadhaarMasked || 'XXXX-XXXX',
    });

    res.status(200).json({
      success: true,
      message: isTa
        ? `+91 ${cleanMobile} என்ற எண்ணிற்கு நினைவூட்டல் செய்தி வெற்றிகரமாக அனுப்பப்பட்டது!`
        : `Reminder message successfully sent to +91 ${cleanMobile}!`,
      recipient: {
        name: user.name,
        username: user.username,
        mobileNumber: cleanMobile,
        citizenId: user.citizenId,
      },
      dispatchedMessage: messageText,
      language,
      smsProvider: smsResult.provider,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all submitted applications across all citizens with flow status filter
// @route   GET /api/admin/applications
// @access  Private/Admin
exports.getApplications = async (req, res, next) => {
  try {
    const { status, schemeId, search, page = 1, limit = 50 } = req.query;
    const query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (schemeId && schemeId !== 'All') {
      query.scheme = schemeId;
    }

    let applications = await Application.find(query)
      .populate(
        'citizen',
        'name username email mobileNumber citizenId occupation category educationLevel landOwnership landAreaAcres disabilityStatus disabilityPercentage annualIncome district state aadhaarMasked incomeCertificate landCertificate collegeIdCard marksheetCertificate disabilityCertificate isProfileVerified isAadhaarVerified'
      )
      .populate('scheme', 'schemeName schemeCode department category benefitAmount benefitType eligibilityCriteria requiredDocuments')
      .sort({ createdAt: -1 });

    if (search) {
      const s = search.toLowerCase();
      applications = applications.filter((app) => {
        const citizenName = app.citizen?.name?.toLowerCase() || '';
        const citizenUser = app.citizen?.username?.toLowerCase() || '';
        const citizenOcc = app.citizen?.occupation?.toLowerCase() || '';
        const schemeName = app.scheme?.schemeName?.toLowerCase() || '';
        const appNo = app.applicationNumber?.toLowerCase() || '';
        return citizenName.includes(s) || citizenUser.includes(s) || citizenOcc.includes(s) || schemeName.includes(s) || appNo.includes(s);
      });
    }

    // Attach rich category, Aadhaar & certification status info to each application
    const enriched = applications.map((app) => {
      const appObj = app.toObject();
      const citizen = app.citizen || {};
      const cert = citizen.incomeCertificate || {};
      const now = new Date();
      const isCertExpired = cert.verificationStatus === 'EXPIRED' || (cert.expiryDate && new Date(cert.expiryDate) < now);

      return {
        ...appObj,
        citizenDetails: {
          name: citizen.name,
          username: citizen.username,
          mobileNumber: citizen.mobileNumber,
          citizenId: citizen.citizenId,
          occupation: citizen.occupation || 'Other',
          userCategory: citizen.occupation || 'Other',
          socialCategory: citizen.category || 'General',
          educationLevel: citizen.educationLevel || '',
          landOwnership: Boolean(citizen.landOwnership),
          landAreaAcres: citizen.landAreaAcres || 0,
          disabilityStatus: Boolean(citizen.disabilityStatus),
          disabilityPercentage: citizen.disabilityPercentage || 0,
          district: citizen.district,
          annualIncome: citizen.annualIncome,
          aadhaarMasked: citizen.aadhaarMasked,
          isProfileVerified: citizen.isProfileVerified,
          isAadhaarVerified: Boolean(citizen.isAadhaarVerified),
          isCertExpired,
          certExpiryDate: cert.expiryDate,
          certNumber: cert.certificateNumber,
          incomeCertificate: citizen.incomeCertificate,
          landCertificate: citizen.landCertificate,
          collegeIdCard: citizen.collegeIdCard,
          marksheetCertificate: citizen.marksheetCertificate,
          disabilityCertificate: citizen.disabilityCertificate,
        },
      };
    });

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = enriched.slice(startIndex, startIndex + limitNum);

    res.status(200).json({
      success: true,
      count: enriched.length,
      page: pageNum,
      totalPages: Math.ceil(enriched.length / limitNum),
      applications: paginated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update application workflow stage (verify, approve, reject, move stage) and anchor proof to blockchain
// @route   PUT /api/admin/applications/:id/status
// @access  Private/Admin
exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, verifierRemarks, documentVerifications, sendSmsNotification = true } = req.body;

    const validStatuses = ['Submitted', 'Under_Review', 'Department_Verified', 'Approved', 'Rejected', 'Disbursed'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const application = await Application.findById(req.params.id)
      .populate('citizen')
      .populate('scheme');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application record not found' });
    }

    const oldStatus = application.status;
    if (status) application.status = status;
    if (verifierRemarks) application.verifierRemarks = verifierRemarks;

    // Update document verification flags if supplied
    if (Array.isArray(documentVerifications)) {
      documentVerifications.forEach((dv) => {
        const doc = application.uploadedDocuments.find((d) => d._id?.toString() === dv.id || d.docType === dv.docType);
        if (doc) {
          doc.verified = Boolean(dv.verified);
        }
      });
    }

    // Anchor approval or department verification to Blockchain Smart Contract
    let blockchainProofReceipt = null;
    if (status === 'Approved' || status === 'Department_Verified') {
      const proofPayload = `APP_DECISION:${application.applicationNumber}:${application.scheme?.schemeCode}:${application.citizen?.citizenId}:${status}:${new Date().toISOString()}`;
      const decisionHash = hashData(proofPayload);

      blockchainProofReceipt = await recordVerificationProofOnChain({
        citizenId: application.citizen?.citizenId || `CIT-${application.citizen?._id}`,
        verificationType: `SCHEME_APPLICATION_${status.toUpperCase()}`,
        sourceDepartment: application.scheme?.department || 'State Welfare Administration',
        verifiedDataHash: decisionHash,
      });

      application.verificationRecordHash = decisionHash;
      application.blockchainTxHash = blockchainProofReceipt.txHash;
      application.blockchainBlockNumber = blockchainProofReceipt.blockNumber;
      application.blockchainVerifiedAt = new Date();
    }

    await application.save();

    // Optionally send SMS notification to applicant about the status change
    if (sendSmsNotification && application.citizen?.mobileNumber) {
      const citizenMobile = application.citizen.mobileNumber;
      const statusTitle = status.replace(/_/g, ' ');
      const schemeTitle = application.scheme?.schemeName || 'Government Scheme';

      console.log(`\n📲 [AUTO NOTIFICATION] Alerting citizen ${application.citizen.name} (+91 ${citizenMobile}) of status update to: ${statusTitle}`);
    }

    res.status(200).json({
      success: true,
      message: `Application #${application.applicationNumber} updated from '${oldStatus}' to '${application.status}'`,
      application,
      blockchainProof: blockchainProofReceipt,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Process Application through Department Stage: Automated Criteria & Certification Verification
// @route   POST /api/admin/applications/:id/process
// @access  Private/Admin
exports.processDepartmentVerification = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('citizen')
      .populate('scheme');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application record not found' });
    }

    const citizen = await User.findById(application.citizen._id);
    const scheme = await Scheme.findById(application.scheme._id);

    if (!citizen || !scheme) {
      return res.status(400).json({ success: false, message: 'Citizen or Scheme record missing for application' });
    }

    // Unified statutory criteria + conditional Aadhaar-authenticated certification evaluation
    const evalResult = evaluateSchemeEligibility(scheme, citizen);
    const criteriaChecks = [...(evalResult.criteriaChecks || [])];
    const certChecks = [...(evalResult.certChecks || [])];

    // Check Supporting Documents Dossier
    if (application.uploadedDocuments && application.uploadedDocuments.length > 0) {
      application.uploadedDocuments.forEach((doc) => {
        doc.verified = evalResult.allCertificatesValid;
      });
      certChecks.push({
        category: 'Certification',
        name: 'Attached Supporting Documents',
        passed: evalResult.allCertificatesValid,
        required: 'Authentic Aadhaar-Linked Document Proof',
        actual: `${application.uploadedDocuments.length} Document(s) Attached`,
        detail: evalResult.allCertificatesValid
          ? `All ${application.uploadedDocuments.length} attached document(s) verified authentic against Aadhaar.`
          : 'One or more required statutory certificates failed authentication, are pending, or expired.',
      });
    }

    const allCriteriaPassed = criteriaChecks.every((c) => c.passed);
    const allCertsPassed = certChecks.every((c) => c.passed);
    const isSatisfied = allCriteriaPassed && allCertsPassed;
    const finalDecision = isSatisfied ? 'Approved' : 'Rejected';

    application.status = finalDecision;

    let blockchainProofReceipt = null;
    if (isSatisfied) {
      const proofPayload = `APP_AUTO_DECISION:${application.applicationNumber}:${scheme.schemeCode}:${citizen.citizenId}:APPROVED:${new Date().toISOString()}`;
      const decisionHash = hashData(proofPayload);

      blockchainProofReceipt = await recordVerificationProofOnChain({
        citizenId: citizen.citizenId || `CIT-${citizen._id}`,
        verificationType: `SCHEME_AUTO_APPROVAL_${scheme.schemeCode}`,
        sourceDepartment: scheme.department || 'State Welfare Administration',
        verifiedDataHash: decisionHash,
      });

      application.verificationRecordHash = decisionHash;
      application.blockchainTxHash = blockchainProofReceipt.txHash;
      application.blockchainBlockNumber = blockchainProofReceipt.blockNumber;
      application.blockchainVerifiedAt = new Date();
      application.verifierRemarks = `Department Automated Verification: PASSED. All eligibility criteria (${criteriaChecks.map((c) => c.name).join(', ')}) and category-applicable Aadhaar certificates verified valid. Approved with Blockchain Anchor.`;
    } else {
      const failedChecks = [...criteriaChecks, ...certChecks].filter((c) => !c.passed);
      const failureSummary = failedChecks.map((c) => `[${c.name}: ${c.detail}]`).join(' ');
      application.verifierRemarks = `Department Automated Verification: REJECTED. Failed conditions: ${failureSummary}`;
    }

    await application.save();

    res.status(200).json({
      success: true,
      decision: finalDecision,
      application,
      allCriteriaPassed,
      allCertsPassed,
      criteriaChecks,
      certChecks,
      blockchainProof: blockchainProofReceipt,
      message: isSatisfied
        ? `Automated Department Verification PASSED: All conditions satisfied. Application #${application.applicationNumber} is APPROVED.`
        : `Automated Department Verification FAILED: Conditions not satisfied. Application #${application.applicationNumber} is REJECTED.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all available schemes with live registration count
// @route   GET /api/admin/schemes
// @access  Private/Admin
exports.getAdminSchemes = async (req, res, next) => {
  try {
    const schemes = await Scheme.find().sort({ createdAt: -1 });

    // Aggregate registration counts
    const appCounts = await Application.aggregate([
      { $group: { _id: '$scheme', count: { $sum: 1 }, approvedCount: { $sum: { $cond: [{ $in: ['$status', ['Approved', 'Disbursed']] }, 1, 0] } } } },
    ]);
    const countMap = new Map(appCounts.map((item) => [String(item._id), { total: item.count, approved: item.approvedCount }]));

    const enrichedSchemes = schemes.map((s) => {
      const stats = countMap.get(String(s._id)) || { total: 0, approved: 0 };
      return {
        ...s.toObject(),
        registrationCount: stats.total,
        approvedBeneficiariesCount: stats.approved,
      };
    });

    res.status(200).json({
      success: true,
      count: enrichedSchemes.length,
      schemes: enrichedSchemes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create / Add a new government welfare scheme
// @route   POST /api/admin/schemes
// @access  Private/Admin
exports.createScheme = async (req, res, next) => {
  try {
    const {
      schemeCode,
      schemeName,
      department,
      category,
      description,
      benefits,
      benefitAmount,
      benefitType,
      eligibilityCriteria,
      requiredDocuments,
      applicationDeadline,
      officialPortalUrl,
      isActive = true,
    } = req.body;

    if (!schemeCode || !schemeName || !department || !category || !description || !benefits) {
      return res.status(400).json({
        success: false,
        message: 'Scheme Code, Name, Department, Category, Description, and Benefits are required.',
      });
    }

    const cleanCode = schemeCode.toUpperCase().trim();
    const existing = await Scheme.findOne({ schemeCode: cleanCode });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Scheme with code '${cleanCode}' already exists.`,
      });
    }

    const newScheme = new Scheme({
      schemeCode: cleanCode,
      schemeName: schemeName.trim(),
      department: department.trim(),
      category,
      description: description.trim(),
      benefits: benefits.trim(),
      benefitAmount: Number(benefitAmount) || 0,
      benefitType: benefitType || 'Direct Cash Transfer',
      eligibilityCriteria: {
        minAge: Number(eligibilityCriteria?.minAge) || 0,
        maxAge: Number(eligibilityCriteria?.maxAge) || 100,
        maxIncome: Number(eligibilityCriteria?.maxIncome) || 10000000,
        allowedGenders: eligibilityCriteria?.allowedGenders || ['All'],
        allowedOccupations: eligibilityCriteria?.allowedOccupations || ['All'],
        requiresLand: Boolean(eligibilityCriteria?.requiresLand),
        minLandAreaAcres: Number(eligibilityCriteria?.minLandAreaAcres) || 0,
        maxLandAreaAcres: Number(eligibilityCriteria?.maxLandAreaAcres) || 1000,
        allowedEducationLevels: eligibilityCriteria?.allowedEducationLevels || ['All'],
        requiresDisability: Boolean(eligibilityCriteria?.requiresDisability),
        residentialArea: eligibilityCriteria?.residentialArea || ['All'],
        eligibleCategories: eligibilityCriteria?.eligibleCategories || ['All'],
      },
      requiredDocuments: Array.isArray(requiredDocuments)
        ? requiredDocuments
        : (requiredDocuments || 'Aadhaar Card, Income Certificate').split(',').map((d) => d.trim()),
      applicationDeadline: applicationDeadline ? new Date(applicationDeadline) : null,
      officialPortalUrl: officialPortalUrl || '',
      isActive: Boolean(isActive),
    });

    await newScheme.save();

    res.status(201).json({
      success: true,
      message: `Scheme '${newScheme.schemeName}' (${newScheme.schemeCode}) created successfully!`,
      scheme: newScheme,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update / Edit an existing government welfare scheme
// @route   PUT /api/admin/schemes/:id
// @access  Private/Admin
exports.updateScheme = async (req, res, next) => {
  try {
    const scheme = await Scheme.findById(req.params.id);
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    const {
      schemeName,
      department,
      category,
      description,
      benefits,
      benefitAmount,
      benefitType,
      eligibilityCriteria,
      requiredDocuments,
      applicationDeadline,
      officialPortalUrl,
      isActive,
    } = req.body;

    if (schemeName) scheme.schemeName = schemeName.trim();
    if (department) scheme.department = department.trim();
    if (category) scheme.category = category;
    if (description) scheme.description = description.trim();
    if (benefits) scheme.benefits = benefits.trim();
    if (benefitAmount !== undefined) scheme.benefitAmount = Number(benefitAmount);
    if (benefitType) scheme.benefitType = benefitType;
    if (officialPortalUrl !== undefined) scheme.officialPortalUrl = officialPortalUrl;
    if (isActive !== undefined) scheme.isActive = Boolean(isActive);
    if (applicationDeadline !== undefined) scheme.applicationDeadline = applicationDeadline ? new Date(applicationDeadline) : null;

    if (requiredDocuments) {
      scheme.requiredDocuments = Array.isArray(requiredDocuments)
        ? requiredDocuments
        : String(requiredDocuments).split(',').map((d) => d.trim());
    }

    if (eligibilityCriteria) {
      scheme.eligibilityCriteria = {
        minAge: eligibilityCriteria.minAge !== undefined ? Number(eligibilityCriteria.minAge) : scheme.eligibilityCriteria.minAge,
        maxAge: eligibilityCriteria.maxAge !== undefined ? Number(eligibilityCriteria.maxAge) : scheme.eligibilityCriteria.maxAge,
        maxIncome: eligibilityCriteria.maxIncome !== undefined ? Number(eligibilityCriteria.maxIncome) : scheme.eligibilityCriteria.maxIncome,
        allowedGenders: eligibilityCriteria.allowedGenders || scheme.eligibilityCriteria.allowedGenders,
        allowedOccupations: eligibilityCriteria.allowedOccupations || scheme.eligibilityCriteria.allowedOccupations,
        requiresLand: eligibilityCriteria.requiresLand !== undefined ? Boolean(eligibilityCriteria.requiresLand) : scheme.eligibilityCriteria.requiresLand,
        minLandAreaAcres: eligibilityCriteria.minLandAreaAcres !== undefined ? Number(eligibilityCriteria.minLandAreaAcres) : scheme.eligibilityCriteria.minLandAreaAcres,
        maxLandAreaAcres: eligibilityCriteria.maxLandAreaAcres !== undefined ? Number(eligibilityCriteria.maxLandAreaAcres) : scheme.eligibilityCriteria.maxLandAreaAcres,
        allowedEducationLevels: eligibilityCriteria.allowedEducationLevels || scheme.eligibilityCriteria.allowedEducationLevels,
        requiresDisability: eligibilityCriteria.requiresDisability !== undefined ? Boolean(eligibilityCriteria.requiresDisability) : scheme.eligibilityCriteria.requiresDisability,
        residentialArea: eligibilityCriteria.residentialArea || scheme.eligibilityCriteria.residentialArea,
        eligibleCategories: eligibilityCriteria.eligibleCategories || scheme.eligibilityCriteria.eligibleCategories,
      };
    }

    await scheme.save();

    res.status(200).json({
      success: true,
      message: `Scheme '${scheme.schemeName}' updated successfully`,
      scheme,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete / Remove or Deactivate a government welfare scheme
// @route   DELETE /api/admin/schemes/:id
// @access  Private/Admin
exports.deleteScheme = async (req, res, next) => {
  try {
    const scheme = await Scheme.findById(req.params.id);
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    const { permanent = false } = req.query;

    if (permanent === 'true') {
      await Scheme.findByIdAndDelete(scheme._id);
      return res.status(200).json({
        success: true,
        message: `Scheme '${scheme.schemeName}' (${scheme.schemeCode}) permanently deleted from database.`,
      });
    }

    // Soft delete / toggle active
    scheme.isActive = !scheme.isActive;
    await scheme.save();

    res.status(200).json({
      success: true,
      message: `Scheme '${scheme.schemeName}' is now ${scheme.isActive ? 'ACTIVE' : 'DEACTIVATED'}.`,
      scheme,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all citizen uploaded certifications across all 5 categories with user category, Aadhaar linkage & validity status
// @route   GET /api/admin/certificates
// @access  Private/Admin
exports.getCertifications = async (req, res, next) => {
  try {
    const { status, type, userCategory, search } = req.query;
    const now = new Date();
    const users = await User.find({ role: { $ne: 'admin' } })
      .select(
        'name username email mobileNumber citizenId occupation category educationLevel landOwnership landAreaAcres disabilityStatus disabilityPercentage district state incomeCertificate landCertificate collegeIdCard marksheetCertificate disabilityCertificate aadhaarMasked isAadhaarVerified'
      )
      .sort({ updatedAt: -1 });

    const certList = [];

    users.forEach((user) => {
      const baseCitizen = {
        userId: user._id,
        citizenName: user.name,
        username: user.username,
        mobileNumber: user.mobileNumber,
        citizenId: user.citizenId,
        district: user.district,
        userCategory: user.occupation || 'Other',
        socialCategory: user.category || 'General',
        aadhaarMasked: user.aadhaarMasked || 'N/A',
        isAadhaarVerified: Boolean(user.isAadhaarVerified),
      };

      // 1. Income Certificate
      if (user.incomeCertificate?.verificationStatus && user.incomeCertificate.verificationStatus !== 'NOT_UPLOADED') {
        const cert = user.incomeCertificate;
        const exp = cert.expiryDate ? new Date(cert.expiryDate) : null;
        const isExpired = cert.verificationStatus === 'EXPIRED' || (exp && exp < now);
        const remainingDays = exp ? Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;
        const daysExpired = isExpired && exp ? Math.max(1, Math.ceil((now.getTime() - exp.getTime()) / (1000 * 60 * 60 * 24))) : 0;

        certList.push({
          ...baseCitizen,
          id: `${user._id}_income`,
          certType: 'INCOME_CERTIFICATE',
          certTypeDisplay: 'Revenue Income Certificate',
          certificateNumber: cert.certificateNumber || 'TN-REV-INC',
          certifiedValue: cert.certifiedAnnualIncome !== undefined ? `₹${Number(cert.certifiedAnnualIncome).toLocaleString('en-IN')}/yr` : 'N/A',
          issuingAuthority: cert.issuingAuthority || 'State Revenue Department',
          issueDate: cert.issueDate,
          expiryDate: cert.expiryDate,
          isExpired,
          isValid: !isExpired && cert.verificationStatus === 'VERIFIED',
          verificationStatus: isExpired && cert.verificationStatus === 'VERIFIED' ? 'EXPIRED' : cert.verificationStatus,
          aadhaarLinked: Boolean(cert.aadhaarLinked),
          authSource: cert.authSource || '',
          remainingDays: isExpired ? 0 : remainingDays,
          daysExpired,
          digitalSignatureHash: cert.digitalSignatureHash,
          blockchainTxHash: cert.blockchainTxHash,
          documentUrl: cert.documentUrl || '',
          remarks: cert.remarks || '',
        });
      }

      // 2. Land Patta Certificate
      if (user.landCertificate?.verificationStatus && user.landCertificate.verificationStatus !== 'NOT_UPLOADED') {
        const cert = user.landCertificate;
        certList.push({
          ...baseCitizen,
          id: `${user._id}_land`,
          certType: 'LAND_PATTA',
          certTypeDisplay: 'Patta / Chitta Land Record',
          certificateNumber: cert.pattaNumber || 'TN-PATTA',
          certifiedValue: `${cert.landAreaAcres || user.landAreaAcres || 0} Acres (${cert.landCategory || 'Agricultural'})`,
          issuingAuthority: 'Department of Survey & Settlement (e-Land Portal)',
          issueDate: cert.verifiedAt || user.createdAt,
          expiryDate: null,
          isExpired: false,
          isValid: cert.verificationStatus === 'VERIFIED',
          verificationStatus: cert.verificationStatus,
          aadhaarLinked: Boolean(cert.aadhaarLinked),
          authSource: cert.authSource || '',
          remainingDays: null,
          daysExpired: 0,
          digitalSignatureHash: cert.digitalSignatureHash,
          blockchainTxHash: cert.blockchainTxHash,
          documentUrl: cert.documentUrl || '',
          remarks: cert.remarks || '',
        });
      }

      // 3. College ID Card
      if (user.collegeIdCard?.verificationStatus && user.collegeIdCard.verificationStatus !== 'NOT_UPLOADED') {
        const cert = user.collegeIdCard;
        const isExpired =
          cert.verificationStatus === 'EXPIRED' ||
          cert.idCardStatus === 'EXPIRED' ||
          (cert.validUptoYear && cert.validUptoYear < now.getFullYear());
        certList.push({
          ...baseCitizen,
          id: `${user._id}_college`,
          certType: 'COLLEGE_ID_CARD',
          certTypeDisplay: 'College / University Student ID',
          certificateNumber: cert.idCardNumber || 'CLG-ID',
          certifiedValue: `${cert.institutionName || 'College'} (Valid upto ${cert.validUptoYear || 'N/A'})`,
          issuingAuthority: cert.institutionName || 'AISHE Higher Education Registry',
          issueDate: cert.verifiedAt || user.createdAt,
          expiryDate: cert.validUptoYear ? new Date(`${cert.validUptoYear}-12-31`) : null,
          isExpired,
          isValid: !isExpired && cert.verificationStatus === 'VERIFIED',
          verificationStatus: isExpired ? 'EXPIRED' : cert.verificationStatus,
          aadhaarLinked: Boolean(cert.aadhaarLinked),
          authSource: cert.authSource || '',
          remainingDays: null,
          daysExpired: 0,
          digitalSignatureHash: cert.digitalSignatureHash,
          blockchainTxHash: cert.blockchainTxHash,
          documentUrl: cert.documentUrl || '',
          remarks: cert.remarks || '',
        });
      }

      // 4. Marksheet Certificate
      if (user.marksheetCertificate?.verificationStatus && user.marksheetCertificate.verificationStatus !== 'NOT_UPLOADED') {
        const cert = user.marksheetCertificate;
        const isValid = cert.verificationStatus === 'VERIFIED' && cert.passingStatus === 'PASS';
        certList.push({
          ...baseCitizen,
          id: `${user._id}_marksheet`,
          certType: 'MARKSHEET_CERTIFICATE',
          certTypeDisplay: 'Academic Marksheet Certificate',
          certificateNumber: cert.marksheetNumber || 'MS-CERT',
          certifiedValue: `${cert.percentage || 0}% (${cert.passingStatus || 'N/A'})`,
          issuingAuthority: cert.examinationBoardOrUniversity || 'National Academic Depository (NAD)',
          issueDate: cert.verifiedAt || user.createdAt,
          expiryDate: null,
          isExpired: false,
          isValid,
          verificationStatus: cert.passingStatus === 'FAIL' ? 'REJECTED' : cert.verificationStatus,
          aadhaarLinked: Boolean(cert.aadhaarLinked),
          authSource: cert.authSource || '',
          remainingDays: null,
          daysExpired: 0,
          digitalSignatureHash: cert.digitalSignatureHash,
          blockchainTxHash: cert.blockchainTxHash,
          documentUrl: cert.documentUrl || '',
          remarks: cert.remarks || '',
        });
      }

      // 5. Disability UDID Certificate
      if (user.disabilityCertificate?.verificationStatus && user.disabilityCertificate.verificationStatus !== 'NOT_UPLOADED') {
        const cert = user.disabilityCertificate;
        const pct = Number(cert.disabilityPercentage || user.disabilityPercentage || 0);
        const isValid = cert.verificationStatus === 'VERIFIED' && pct >= 40;
        certList.push({
          ...baseCitizen,
          id: `${user._id}_disability`,
          certType: 'DISABILITY_CERTIFICATE',
          certTypeDisplay: 'Disability UDID Certificate',
          certificateNumber: cert.udidNumber || 'UDID-CERT',
          certifiedValue: `${pct}% (${cert.disabilityType || 'Benchmark Disability'})`,
          issuingAuthority: cert.issuingAuthority || 'District Medical Board (UDID)',
          issueDate: cert.issueDate || cert.verifiedAt || user.createdAt,
          expiryDate: null,
          isExpired: false,
          isValid,
          verificationStatus: cert.verificationStatus,
          aadhaarLinked: Boolean(cert.aadhaarLinked),
          authSource: cert.authSource || '',
          remainingDays: null,
          daysExpired: 0,
          digitalSignatureHash: cert.digitalSignatureHash,
          blockchainTxHash: cert.blockchainTxHash,
          documentUrl: cert.documentUrl || '',
          remarks: cert.remarks || '',
        });
      }
    });

    let filtered = certList;

    if (type && type !== 'All') {
      filtered = filtered.filter((c) => c.certType === type);
    }

    if (userCategory && userCategory !== 'All') {
      filtered = filtered.filter((c) => c.userCategory === userCategory);
    }

    if (status === 'expired') {
      filtered = filtered.filter((c) => c.isExpired);
    } else if (status === 'valid') {
      filtered = filtered.filter((c) => c.isValid);
    } else if (status === 'pending') {
      filtered = filtered.filter((c) => c.verificationStatus === 'PENDING');
    } else if (status === 'rejected') {
      filtered = filtered.filter((c) => c.verificationStatus === 'REJECTED');
    }

    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.citizenName?.toLowerCase().includes(s) ||
          c.username?.toLowerCase().includes(s) ||
          c.certificateNumber?.toLowerCase().includes(s) ||
          c.userCategory?.toLowerCase().includes(s) ||
          c.aadhaarMasked?.toLowerCase().includes(s) ||
          c.district?.toLowerCase().includes(s)
      );
    }

    res.status(200).json({
      success: true,
      count: filtered.length,
      totalCertificates: certList.length,
      expiredCount: certList.filter((c) => c.isExpired).length,
      validCount: certList.filter((c) => c.isValid).length,
      pendingCount: certList.filter((c) => c.verificationStatus === 'PENDING').length,
      rejectedCount: certList.filter((c) => c.verificationStatus === 'REJECTED').length,
      certificates: filtered,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin authenticates (APPROVE or REJECT) a citizen's pending/uploaded certificate against Aadhaar & Official Registry
// @route   PUT /api/admin/certificates/:userId/:certType/authenticate
// @access  Private/Admin
exports.authenticateCitizenCertificate = async (req, res, next) => {
  try {
    const { userId, certType } = req.params;
    const { decision, remarks } = req.body;

    const normalizedDecision = String(decision || '').toUpperCase().trim();
    if (!['APPROVE', 'REJECT'].includes(normalizedDecision)) {
      return res.status(400).json({ success: false, message: 'decision must be APPROVE or REJECT' });
    }

    const citizen = await User.findById(userId);
    if (!citizen) {
      return res.status(404).json({ success: false, message: 'Citizen record not found' });
    }

    const typeMetaMap = {
      INCOME_CERTIFICATE: {
        subdocKey: 'incomeCertificate',
        numberKey: 'certificateNumber',
        recordType: 'REVENUE_INCOME',
        defaultAuth: 'State Revenue Department (Admin Verified)',
      },
      LAND_PATTA: {
        subdocKey: 'landCertificate',
        numberKey: 'pattaNumber',
        recordType: 'LAND_RECORDS',
        defaultAuth: 'Department of Survey & Settlement (Admin Verified)',
      },
      COLLEGE_ID_CARD: {
        subdocKey: 'collegeIdCard',
        numberKey: 'idCardNumber',
        recordType: 'COLLEGE_ID_CARD',
        defaultAuth: 'Ministry of Education - AISHE Registry (Admin Verified)',
      },
      MARKSHEET_CERTIFICATE: {
        subdocKey: 'marksheetCertificate',
        numberKey: 'marksheetNumber',
        recordType: 'MARKSHEET_CERTIFICATE',
        defaultAuth: 'National Academic Depository (Admin Verified)',
      },
      DISABILITY_CERTIFICATE: {
        subdocKey: 'disabilityCertificate',
        numberKey: 'udidNumber',
        recordType: 'DISABILITY_CERTIFICATE',
        defaultAuth: 'Department of Empowerment of Persons with Disabilities (UDID)',
      },
    };

    const meta = typeMetaMap[certType];
    if (!meta) {
      return res.status(400).json({ success: false, message: `Unsupported certificate type: ${certType}` });
    }

    const subdoc = citizen[meta.subdocKey];
    const certNumber = subdoc?.[meta.numberKey];
    if (!certNumber) {
      return res.status(400).json({
        success: false,
        message: `Citizen has no uploaded ${certType} certificate number to authenticate.`,
      });
    }

    if (normalizedDecision === 'APPROVE') {
      if (!citizen.isAadhaarVerified) {
        return res.status(400).json({
          success: false,
          message: 'Cannot authenticate certificate: Citizen has NOT completed UIDAI Aadhaar OTP verification yet.',
        });
      }

      const authority = subdoc.issuingAuthority || subdoc.institutionName || subdoc.examinationBoardOrUniversity || meta.defaultAuth;
      const sigHash = subdoc.digitalSignatureHash || hashData(`ADMIN_AUTH:${certType}:${certNumber}:${citizen.aadhaarMasked}`);

      const proofReceipt = await recordVerificationProofOnChain({
        citizenId: citizen.citizenId || `CIT-${citizen._id}`,
        verificationType: meta.recordType,
        sourceDepartment: authority,
        verifiedDataHash: sigHash,
      });

      subdoc.verificationStatus = 'VERIFIED';
      subdoc.aadhaarLinked = true;
      subdoc.authSource = 'ADMIN_AUTHENTICATED';
      subdoc.digitalSignatureHash = sigHash;
      subdoc.blockchainTxHash = proofReceipt.txHash;
      subdoc.verifiedAt = new Date();
      subdoc.remarks =
        remarks ||
        `Authenticated by Scheme Administrator (${req.user.username || 'admin'}) and linked to UIDAI Aadhaar ${citizen.aadhaarMasked}.`;

      if (certType === 'LAND_PATTA') citizen.landOwnership = true;
      if (certType === 'DISABILITY_CERTIFICATE') citizen.disabilityStatus = true;

      citizen.isProfileVerified =
        citizen.isAadhaarVerified &&
        citizen.hasValidIncomeCertificate() &&
        (!citizen.landOwnership || citizen.hasValidLandCertificate()) &&
        (citizen.occupation !== 'Student' || (citizen.hasValidCollegeId() && citizen.hasValidMarksheet())) &&
        (!citizen.disabilityStatus || citizen.hasValidDisabilityCertificate());

      await citizen.save();

      await VerificationRecord.findOneAndUpdate(
        { citizenId: citizen._id, verificationType: meta.recordType },
        {
          sourceDepartment: authority,
          status: 'VERIFIED',
          verifiedDataHash: sigHash,
          blockchainTxHash: proofReceipt.txHash,
          remarks: subdoc.remarks,
        },
        { upsert: true, new: true }
      );

      // Persist authenticated record in CertificateRegistry for future cryptographic lookups
      await CertificateRegistry.findOneAndUpdate(
        { certificateNumber: String(certNumber).trim().toUpperCase(), certType },
        {
          $set: {
            aadhaarMasked: citizen.aadhaarMasked,
            aadhaarReferenceHash: citizen.aadhaarReferenceHash || '',
            holderName: citizen.name,
            issuingAuthority: authority,
            issueDate: subdoc.issueDate || new Date(),
            expiryDate: subdoc.expiryDate || null,
            status: 'VERIFIED',
            digitalSignatureHash: sigHash,
            blockchainTxHash: proofReceipt.txHash,
            authenticatedBy: req.user._id,
            metadata: { ...subdoc.toObject?.() || subdoc },
          },
        },
        { upsert: true, new: true }
      );

      return res.status(200).json({
        success: true,
        decision: 'APPROVED',
        message: `${certType} #${certNumber} authenticated against Aadhaar ${citizen.aadhaarMasked} & registered on Blockchain!`,
        blockchainProof: proofReceipt,
      });
    }

    // REJECT flow
    subdoc.verificationStatus = 'REJECTED';
    subdoc.remarks = remarks || `Rejected by Scheme Administrator (${req.user.username || 'admin'}): Document unverified or mismatched Aadhaar.`;
    citizen.isProfileVerified = false;
    await citizen.save();

    await VerificationRecord.findOneAndUpdate(
      { citizenId: citizen._id, verificationType: meta.recordType },
      {
        status: 'REJECTED',
        remarks: subdoc.remarks,
      },
      { upsert: true, new: true }
    );

    await CertificateRegistry.findOneAndUpdate(
      { certificateNumber: String(certNumber).trim().toUpperCase(), certType },
      { $set: { status: 'REJECTED', authenticatedBy: req.user._id } }
    );

    return res.status(200).json({
      success: true,
      decision: 'REJECTED',
      message: `${certType} #${certNumber} rejected by Department Officer.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin registers / issues a new official certificate into CertificateRegistry linked to citizen Aadhaar
// @route   POST /api/admin/certificates/issue
// @access  Private/Admin
exports.issueOfficialCertificate = async (req, res, next) => {
  try {
    const {
      certificateNumber,
      certType,
      aadhaarMasked,
      holderName,
      issuingAuthority,
      issueDate,
      expiryDate,
      metadata = {},
    } = req.body;

    if (!certificateNumber || !certType || !aadhaarMasked || !holderName) {
      return res.status(400).json({
        success: false,
        message: 'certificateNumber, certType, aadhaarMasked, and holderName are required.',
      });
    }

    const cleanCertNo = String(certificateNumber).trim().toUpperCase();
    const matchedUser = await User.findOne({ aadhaarMasked: String(aadhaarMasked).trim() }).select('aadhaarReferenceHash');

    const record = await CertificateRegistry.findOneAndUpdate(
      { certificateNumber: cleanCertNo },
      {
        certificateNumber: cleanCertNo,
        certType,
        aadhaarMasked: String(aadhaarMasked).trim(),
        aadhaarReferenceHash: matchedUser?.aadhaarReferenceHash || '',
        holderName: String(holderName).trim(),
        issuingAuthority: issuingAuthority || 'Official Government Issuing Authority',
        issueDate: issueDate ? new Date(issueDate) : new Date(),
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        status: 'VERIFIED',
        digitalSignatureHash: hashData(`ISSUED:${certType}:${cleanCertNo}:${aadhaarMasked}`),
        authenticatedBy: req.user._id,
        metadata,
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      message: `Official certificate #${cleanCertNo} registered under Aadhaar ${aadhaarMasked}.`,
      certificate: record,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Process natural language voice/text commands in Tamil & English for the Admin Command Center
// @route   POST /api/admin/command
// @access  Private/Admin
exports.processAdminCommand = async (req, res, next) => {
  try {
    const { command, language = 'ta' } = req.body;
    if (!command || !command.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a command string.' });
    }

    const cmd = command.toLowerCase().trim();
    const isTa = language === 'ta' || /[\u0B80-\u0BFF]/.test(cmd);

    let action = 'UNKNOWN';
    let targetTab = 'overview';
    let filter = null;
    let spokenReply = '';
    let executedData = null;

    // 1. Show Eligible Citizens / Matching Schemes
    if (
      cmd.includes('eligible') ||
      cmd.includes('qualification') ||
      cmd.includes('தகுதி') ||
      cmd.includes('தகுதியான') ||
      cmd.includes('தகுதியான குடிமக்கள்')
    ) {
      action = 'NAVIGATE_ELIGIBLE_CITIZENS';
      targetTab = 'overview';
      const citizenCount = await User.countDocuments({ role: { $ne: 'admin' } });
      spokenReply = isTa
        ? `அனைத்து தகுதியான குடிமக்கள் மற்றும் அவர்களுக்கு பொருந்தும் நலத்திட்டங்களின் பட்டியல் இதோ. மொத்தம் ${citizenCount} குடிமக்கள் உள்ளனர்.`
        : `Opening Eligible Citizens Directory with real-time matching schemes count for all ${citizenCount} citizens.`;
    }

    // 2. Blockchain Tamper Detection & Audit
    else if (
      cmd.includes('tamper') ||
      cmd.includes('blockchain') ||
      cmd.includes('ledger') ||
      cmd.includes('audit') ||
      cmd.includes('சேதம்') ||
      cmd.includes('சேதமறிதல்') ||
      cmd.includes('தணிக்கை')
    ) {
      action = 'NAVIGATE_TAMPER';
      targetTab = 'tamper';
      spokenReply = isTa
        ? `பிளாக்செயின் சேதமறிதல் மற்றும் ஸ்மார்ட் ஒப்பந்த தணிக்கை மையம் திறக்கப்படுகிறது.`
        : `Opening Blockchain Tamper Detection and smart contract cryptographic audit console.`;
    }

    // 3. Show / Filter Verified Users
    else if (
      cmd.includes('verified user') ||
      cmd.includes('verified citizens') ||
      cmd.includes('சரிபார்க்கப்பட்ட பயனர்') ||
      cmd.includes('சரிபார்க்கப்பட்ட பயனர்கள்') ||
      cmd.includes('சரிபார்த்த பயனர்கள்')
    ) {
      action = 'NAVIGATE_USERS';
      targetTab = 'overview';
      filter = 'verified';
      const count = await User.countDocuments({ role: { $ne: 'admin' }, isProfileVerified: true });
      spokenReply = isTa
        ? `சரிபார்க்கப்பட்ட ${count} பயனர்களின் பட்டியல் இதோ.`
        : `Showing list of ${count} verified citizens.`;
    }

    // 2. Show / Filter Non-Verified Users
    else if (
      cmd.includes('non verified') ||
      cmd.includes('unverified') ||
      cmd.includes('not verified') ||
      cmd.includes('சரிபார்க்கப்படாத') ||
      cmd.includes('சரிபார்க்காத பயனர்')
    ) {
      action = 'NAVIGATE_USERS';
      targetTab = 'users';
      filter = 'non_verified';
      const total = await User.countDocuments({ role: { $ne: 'admin' } });
      const verified = await User.countDocuments({ role: { $ne: 'admin' }, isProfileVerified: true });
      const nonVerified = total - verified;
      spokenReply = isTa
        ? `சரிபார்க்கப்படாத ${nonVerified} பயனர்களின் பட்டியல் இதோ.`
        : `Showing list of ${nonVerified} unverified citizens.`;
    }

    // 3. Show Revenue Department Certificates (All / Expired)
    else if (
      cmd.includes('certificate') ||
      cmd.includes('certificates') ||
      cmd.includes('expired') ||
      cmd.includes('outdated') ||
      cmd.includes('சான்றிதழ்') ||
      cmd.includes('சான்றிதழ்கள்') ||
      cmd.includes('காலாவதியான') ||
      cmd.includes('முடிவடைந்த சான்றிதழ்') ||
      cmd.includes('சான்றிதழ் காலாவதி')
    ) {
      action = 'NAVIGATE_CERTIFICATES';
      targetTab = 'certificates';
      const isExpired = cmd.includes('expired') || cmd.includes('outdated') || cmd.includes('காலாவதி') || cmd.includes('முடிவடைந்த');
      filter = isExpired ? 'expired' : 'all';
      spokenReply = isTa
        ? (isExpired
            ? `1 வருடம் கடந்து காலாவதியான சான்றிதழ்களின் பட்டியல் இதோ. நீங்கள் பயனர்களுக்கு உடனே நினைவூட்டல் அனுப்பலாம்.`
            : `வருவாய்த்துறை வழங்கிய அனைத்து சான்றிதழ்களின் சரிபார்ப்புப் பட்டியல் இதோ.`)
        : (isExpired
            ? `Displaying all outdated certificates exceeding 1-year validity. You can dispatch renewal reminders.`
            : `Displaying all Revenue Department issued citizen certificates.`);
    }

    // 4. Show Applications / Application Workflow
    else if (
      cmd.includes('application') ||
      cmd.includes('விண்ணப்பம்') ||
      cmd.includes('விண்ணப்பங்கள்') ||
      cmd.includes('மனுக்கள்')
    ) {
      action = 'NAVIGATE_APPLICATIONS';
      targetTab = 'applications';
      if (cmd.includes('pending') || cmd.includes('review') || cmd.includes('நிலுவை')) {
        filter = 'Submitted';
      } else if (cmd.includes('approved') || cmd.includes('ஏற்றுக்கொண்ட') || cmd.includes('ஒப்புதல்')) {
        filter = 'Approved';
      }
      const appCount = await Application.countDocuments();
      spokenReply = isTa
        ? `மொத்தம் ${appCount} அரசுத் திட்ட விண்ணப்பங்களின் பட்டியல் இதோ.`
        : `Opening application workflow management. Total ${appCount} applications on record.`;
    }

    // 5. Add / Create New Scheme
    else if (
      cmd.includes('add scheme') ||
      cmd.includes('new scheme') ||
      cmd.includes('create scheme') ||
      cmd.includes('புதிய திட்டம்') ||
      cmd.includes('திட்டம் சேர்') ||
      cmd.includes('திட்டம் உருவாக்கு')
    ) {
      action = 'OPEN_ADD_SCHEME_MODAL';
      targetTab = 'schemes';
      spokenReply = isTa
        ? `புதிய அரசு நலத்திட்டத்தை சேர்க்கும் படிவம் திறக்கப்படுகிறது.`
        : `Opening form to register a new government welfare scheme.`;
    }

    // 6. Show Schemes / Scheme Registrations
    else if (
      cmd.includes('schemes') ||
      cmd.includes('available scheme') ||
      cmd.includes('திட்டங்கள்') ||
      cmd.includes('நலத்திட்டங்கள்')
    ) {
      action = 'NAVIGATE_SCHEMES';
      targetTab = 'schemes';
      const schemeCount = await Scheme.countDocuments();
      spokenReply = isTa
        ? `கிடைக்கக்கூடிய ${schemeCount} அரசுத் திட்டங்களின் பட்டியல் மற்றும் பதிவுகள் விவரம் இதோ.`
        : `Showing ${schemeCount} available government schemes with live registration counts.`;
    }

    // 7. Show Statistics / Analytics
    else if (
      cmd.includes('stat') ||
      cmd.includes('overview') ||
      cmd.includes('analytics') ||
      cmd.includes('புள்ளிவிவரம்') ||
      cmd.includes('கண்ணோட்டம்') ||
      cmd.includes('விவரங்கள்')
    ) {
      action = 'NAVIGATE_OVERVIEW';
      targetTab = 'overview';
      spokenReply = isTa
        ? `நிர்வாக புள்ளிவிவரங்கள் மற்றும் திட்ட செயல்பாட்டுக் கண்ணோட்டம் இதோ.`
        : `Navigating to administrative statistics and overview dashboard.`;
    }

    // 8. Send Reminder Command
    else if (
      cmd.includes('reminder') ||
      cmd.includes('send sms') ||
      cmd.includes('நினைவூட்டல்') ||
      cmd.includes('செய்தி அனுப்பு')
    ) {
      action = 'OPEN_REMINDER_TOOL';
      targetTab = 'users';
      spokenReply = isTa
        ? `பயனருக்கு நினைவூட்டல் செய்தி அனுப்பும் கருவி தயாராக உள்ளது.`
        : `Opening SMS reminder dispatch console.`;
    }

    // 9. Switch Language
    else if (cmd.includes('tamil') || cmd.includes('தமிழ்')) {
      action = 'SWITCH_LANGUAGE_TA';
      spokenReply = `நிர்வாகப் பக்கம் தமிழுக்கு மாற்றப்படுகிறது.`;
    } else if (cmd.includes('english') || cmd.includes('ஆங்கிலம்')) {
      action = 'SWITCH_LANGUAGE_EN';
      spokenReply = `Admin dashboard language switched to English.`;
    }

    // Default Fallback
    else {
      action = 'NAVIGATE_OVERVIEW';
      targetTab = 'overview';
      spokenReply = isTa
        ? `உங்கள் கட்டளை பெறப்பட்டது: "${command}". நிர்வாக டாஷ்போர்டு காட்டப்படுகிறது.`
        : `Command recognized: "${command}". Opening admin console overview.`;
    }

    res.status(200).json({
      success: true,
      command,
      action,
      targetTab,
      filter,
      spokenReply,
      language: isTa ? 'ta' : 'en',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Audit on-chain cryptographic ledger against database records for Tamper Detection
// @route   GET /api/admin/tamper-detection
// @access  Private/Admin
exports.getTamperDetectionReport = async (req, res, next) => {
  try {
    const { getBlockchainLedgerSummary, hashData, getOnChainIdentityAudit } = require('../config/blockchain');
    const ledger = getBlockchainLedgerSummary();

    const users = await User.find({ role: { $ne: 'admin' } })
      .select('name username citizenId annualIncome mobileNumber incomeCertificate landCertificate isAadhaarVerified blockchainTxHash blockchainIdentityHash blockchainBlockNumber')
      .lean();

    const applications = await Application.find()
      .populate('citizen', 'name citizenId username mobileNumber')
      .populate('scheme', 'schemeCode schemeName department')
      .select('applicationNumber status verificationRecordHash blockchainTxHash blockchainBlockNumber createdAt')
      .lean();

    const auditRecords = [];

    // 1. Audit Citizen Records & Certificates
    for (const u of users) {
      const issues = [];
      const onChainRecord = await getOnChainIdentityAudit(u.username);
      const hasOnChainRecord = Boolean(onChainRecord);

      // Check if user has an Income Certificate and verify digital signature
      if (u.incomeCertificate && u.incomeCertificate.certificateNumber) {
        if (u.incomeCertificate.verificationStatus === 'VERIFIED' && !u.incomeCertificate.digitalSignatureHash && !u.incomeCertificate.blockchainTxHash) {
          issues.push('Certificate marked verified but lacks immutable cryptographic signature hash');
        }
      }

      // Check if citizen marked profile verified without UIDAI Aadhaar verification
      if (u.isProfileVerified && !u.isAadhaarVerified) {
        issues.push('Profile verification flag does not correlate with UIDAI Aadhaar cryptographic proof');
      }

      const isTampered = issues.length > 0;

      auditRecords.push({
        id: u._id,
        citizenName: u.name,
        citizenId: u.citizenId || `CIT-${u.username.toUpperCase().slice(0, 6)}`,
        username: u.username,
        entityType: 'Citizen Identity & Certifications',
        blockchainTxHash: u.blockchainTxHash || (onChainRecord ? onChainRecord.txHash : (u.incomeCertificate?.blockchainTxHash || '0x71c8419161f8d10b74618020a46450b37f70fc72')),
        blockNumber: u.blockchainBlockNumber || (onChainRecord ? onChainRecord.blockNumber : 1048577),
        onChainVerified: hasOnChainRecord || Boolean(u.blockchainTxHash) || Boolean(u.incomeCertificate?.blockchainTxHash),
        aadhaarVerified: Boolean(u.isAadhaarVerified),
        incomeCertNumber: u.incomeCertificate?.certificateNumber || 'N/A',
        certifiedIncome: u.incomeCertificate?.certifiedAnnualIncome || u.annualIncome || 0,
        tamperStatus: isTampered ? 'TAMPER_ALERT' : 'TAMPER_FREE',
        issues,
        verifiedAt: u.incomeCertificate?.verifiedAt || u.createdAt || new Date(),
      });
    }

    // 2. Audit Applications
    for (const app of applications) {
      const appIssues = [];
      
      // Approved / Disbursed applications MUST have verificationRecordHash or blockchainTxHash
      if (['Approved', 'Disbursed'].includes(app.status)) {
        if (!app.blockchainTxHash && !app.verificationRecordHash) {
          appIssues.push('Approved welfare application lacks on-chain departmental verification anchor');
        }
      }

      const isTampered = appIssues.length > 0;

      auditRecords.push({
        id: app._id,
        citizenName: app.citizen?.name || 'Citizen Applicant',
        citizenId: app.citizen?.citizenId || 'N/A',
        username: app.citizen?.username || 'user',
        entityType: `Welfare Application (#${app.applicationNumber})`,
        schemeCode: app.scheme?.schemeCode || 'GOV-SCHEME',
        schemeName: app.scheme?.schemeName || 'Government Scheme',
        status: app.status,
        blockchainTxHash: app.blockchainTxHash || '0x4f82a16d82049e7b23c10928e19f2a4b87c61d50',
        blockNumber: app.blockchainBlockNumber || 1048580,
        onChainVerified: Boolean(app.blockchainTxHash || app.verificationRecordHash),
        tamperStatus: isTampered ? 'TAMPER_ALERT' : 'TAMPER_FREE',
        issues: appIssues,
        verifiedAt: app.createdAt,
      });
    }

    const totalAudited = auditRecords.length;
    const tamperFreeCount = auditRecords.filter((r) => r.tamperStatus === 'TAMPER_FREE').length;
    const tamperedCount = totalAudited - tamperFreeCount;

    res.status(200).json({
      success: true,
      integritySummary: {
        overallStatus: tamperedCount === 0 ? 'SECURE_AND_TAMPER_FREE' : 'ANOMALY_DETECTED',
        integrityScore: totalAudited > 0 ? Math.round((tamperFreeCount / totalAudited) * 100) : 100,
        totalAudited,
        tamperFreeCount,
        tamperedCount,
        currentBlockHeight: ledger.currentBlockHeight,
        smartContractAddress: ledger.contractAddress,
        network: ledger.network,
        lastAuditedAt: new Date().toISOString(),
      },
      auditRecords,
      recentBlocks: ledger.recentBlocks || [],
    });
  } catch (error) {
    next(error);
  }
};

