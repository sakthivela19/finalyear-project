const Scheme = require('../models/Scheme');
const Application = require('../models/Application');
const User = require('../models/User');

/**
 * Notifications Controller
 * Aggregates real-time, individual-specific notifications for the authenticated citizen or admin.
 * Notifications are strictly personalized to the logged-in individual:
 * 1. Citizen's Application status updates (Approved, Rejected, Under Review, Disbursed)
 * 2. Citizen's Income certificate lifecycle alerts (Expiring soon, Expired, Active, Missing)
 * 3. Citizen's Landholding / Patta verification alerts (for agricultural landowners)
 * 4. Citizen's Aadhaar & Blockchain cryptographic identity commitment status
 * 5. Tailored scheme recommendations dynamically matched to the citizen's individual demographic profile
 * 6. Admin operational notifications (if user is an administrator)
 */

// @desc    Get aggregated notifications for the authenticated individual
// @route   GET /api/notifications
// @access  Private (Requires JWT token)
exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = [];
    const userId = req.user ? req.user._id : null;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Notifications are individualized for logged-in citizen accounts.',
        notifications: [],
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Citizen profile not found.',
        notifications: [],
      });
    }

    // =============================================================
    // A. CHIEF ADMINISTRATOR NOTIFICATIONS (If logged-in user is admin)
    // =============================================================
    if (user.role === 'admin') {
      const pendingCount = await Application.countDocuments({
        status: { $in: ['Under_Review', 'Department_Verified'] },
      });

      if (pendingCount > 0) {
        notifications.push({
          id: `admin_pending_${pendingCount}`,
          type: 'application',
          subType: 'ADMIN_PENDING_ACTION',
          title: `⚡ ${pendingCount} Applications Awaiting Review`,
          titleTa: `⚡ ${pendingCount} விண்ணப்பங்கள் ஆய்வுக்காக காத்திருக்கின்றன`,
          message: `There are ${pendingCount} citizen applications currently awaiting field review, departmental verification, or disbursement sanction.`,
          messageTa: `${pendingCount} குடிமக்கள் விண்ணப்பங்கள் ஆய்வு மற்றும் ஒப்புதலுக்காக காத்திருக்கின்றன.`,
          link: '/admin?tab=applications',
          timestamp: new Date(),
          badge: `${pendingCount} PENDING`,
          severity: 'warning',
          meta: { pendingCount },
        });
      }

      const pendingCerts = await User.countDocuments({
        role: { $ne: 'admin' },
        $or: [
          { 'incomeCertificate.verificationStatus': 'PENDING' },
          { 'landCertificate.verificationStatus': 'PENDING' },
          { 'collegeIdCard.verificationStatus': 'PENDING' },
          { 'marksheetCertificate.verificationStatus': 'PENDING' },
          { 'disabilityCertificate.verificationStatus': 'PENDING' },
        ],
      });

      if (pendingCerts > 0) {
        notifications.push({
          id: `admin_certs_${pendingCerts}`,
          type: 'certificate',
          subType: 'ADMIN_CERTS_PENDING',
          title: `📋 ${pendingCerts} Citizen Certificates Pending Authentication`,
          titleTa: `📋 ${pendingCerts} குடிமக்கள் சான்றிதழ்கள் அங்கீகாரத்திற்கு காத்திருக்கின்றன`,
          message: `${pendingCerts} citizens have certificates (Income, Land Patta, College ID, Marksheet, or UDID) awaiting Admin / Department Officer authentication against Aadhaar.`,
          messageTa: `${pendingCerts} குடிமக்கள் அதிகாரப்பூர்வ சான்றிதழ் சரிபார்ப்பிற்காக காத்திருக்கின்றனர்.`,
          link: '/admin?tab=certificates',
          timestamp: new Date(),
          badge: 'AUTHENTICATE',
          severity: 'warning',
          meta: { pendingCerts },
        });
      }

      notifications.push({
        id: `admin_system_status`,
        type: 'certificate',
        subType: 'SYSTEM_STATUS',
        title: `🛡️ Chief Administrator Session Active`,
        titleTa: `🛡️ தலைமை நிர்வாகி அமர்வு செயலில் உள்ளது`,
        message: `Authenticated as Chief Administrator (${user.email || user.username}). You have full access to scheme management, verification audits, and SMS broadcasts.`,
        messageTa: `தலைமை நிர்வாகியாக நுழைந்துள்ளீர்கள். திட்ட மேலாண்மை மற்றும் தணிக்கை அனுமதிகள் செயலில் உள்ளன.`,
        link: '/admin?tab=users',
        timestamp: user.lastLogin || new Date(),
        badge: 'ADMIN',
        severity: 'success',
      });
    }

    // =============================================================
    // B. CITIZEN INDIVIDUAL NOTIFICATIONS (If logged-in citizen)
    // =============================================================
    if (user.role !== 'admin') {
      // -----------------------------------------------------------
      // 1. Individual Citizen Applications (Live Status Updates)
      // -----------------------------------------------------------
      const userApplications = await Application.find({ citizen: user._id })
        .populate('scheme', 'schemeName schemeCode category department benefitAmount')
        .sort({ updatedAt: -1 })
        .limit(10);

      userApplications.forEach((app) => {
        const schemeTitle = app.scheme ? app.scheme.schemeName : 'Scheme Application';
        let severity = 'info';
        let title = `Application Update: ${app.applicationNumber}`;
        let titleTa = `விண்ணப்ப புதுப்பிப்பு: ${app.applicationNumber}`;
        let message = `Your application for ${schemeTitle} is currently ${app.status.replace('_', ' ')}.`;
        let messageTa = `${schemeTitle} க்கான உங்கள் விண்ணப்ப நிலை: ${app.status}.`;
        let subType = 'UNDER_REVIEW';

        if (app.status === 'Approved') {
          severity = 'success';
          subType = 'APPROVED';
          title = `🎉 Application Approved: ${app.applicationNumber}`;
          titleTa = `🎉 விண்ணப்பம் அங்கீகரிக்கப்பட்டது: ${app.applicationNumber}`;
          message = `Congratulations ${user.name.split(' ')[0]}! Your application for "${schemeTitle}" has been officially verified and approved.`;
          messageTa = `வாழ்த்துகள் ${user.name.split(' ')[0]}! "${schemeTitle}" க்கான உங்கள் விண்ணப்பம் சரிபார்க்கப்பட்டு அங்கீகரிக்கப்பட்டது.`;
        } else if (app.status === 'Rejected') {
          severity = 'danger';
          subType = 'REJECTED';
          title = `⚠️ Application Not Approved: ${app.applicationNumber}`;
          titleTa = `⚠️ விண்ணப்பம் நிராகரிக்கப்பட்டது: ${app.applicationNumber}`;
          message = `Your application for "${schemeTitle}" was not approved.${app.verifierRemarks ? ` Remarks: ${app.verifierRemarks}` : ' Check portal for remarks.'}`;
          messageTa = `"${schemeTitle}" க்கான உங்கள் விண்ணப்பம் நிராகரிக்கப்பட்டது.${app.verifierRemarks ? ` குறிப்பு: ${app.verifierRemarks}` : ''}`;
        } else if (app.status === 'Disbursed') {
          severity = 'success';
          subType = 'DISBURSED';
          title = `💰 Benefits Disbursed: ${app.applicationNumber}`;
          titleTa = `💰 பலன்கள் வழங்கப்பட்டது: ${app.applicationNumber}`;
          message = `Welfare funds for "${schemeTitle}" have been successfully disbursed to your bank account via DBT.`;
          messageTa = `"${schemeTitle}" க்கான நலத்திட்ட நிதி உங்கள் வங்கிக் கணக்கில் வரவு வைக்கப்பட்டுள்ளது.`;
        } else if (app.status === 'Department_Verified') {
          severity = 'info';
          subType = 'DEPARTMENT_VERIFIED';
          title = `✅ Department Verified: ${app.applicationNumber}`;
          titleTa = `✅ துறை சரிபார்ப்பு முடிந்தது: ${app.applicationNumber}`;
          message = `Field & document verification completed for "${schemeTitle}". Sent to nodal authority for final sanction.`;
          messageTa = `"${schemeTitle}" க்கான ஆவண சரிபார்ப்பு வெற்றிகரமாக நிறைவுற்றது.`;
        } else if (app.status === 'Under_Review') {
          severity = 'info';
          subType = 'UNDER_REVIEW';
          title = `📋 Application In Review: ${app.applicationNumber}`;
          titleTa = `📋 விண்ணப்பம் பரிசீலனையில் உள்ளது: ${app.applicationNumber}`;
          message = `Your application for "${schemeTitle}" is queued for revenue & department verification.`;
          messageTa = `"${schemeTitle}" க்கான உங்கள் விண்ணப்பம் சரிபார்ப்பு வரிசையில் உள்ளது.`;
        }

        notifications.push({
          id: `app_${app._id}_${app.status}`,
          type: 'application',
          subType,
          title,
          titleTa,
          message,
          messageTa,
          link: `/applications`,
          timestamp: app.updatedAt || app.createdAt,
          badge: app.status.replace('_', ' ').toUpperCase(),
          severity,
          meta: {
            applicationId: app._id,
            applicationNumber: app.applicationNumber,
            status: app.status,
            verifierRemarks: app.verifierRemarks,
          },
        });
      });

      // -----------------------------------------------------------
      // 2. Individual Income Certificate Lifecycle
      // -----------------------------------------------------------
      const cert = user.incomeCertificate || {};
      const hasValidCert = typeof user.hasValidIncomeCertificate === 'function' && user.hasValidIncomeCertificate();
      const remainingDays = typeof user.getIncomeCertificateRemainingDays === 'function' ? user.getIncomeCertificateRemainingDays() : 0;

      if (!cert.certificateNumber || cert.verificationStatus === 'NOT_UPLOADED') {
        notifications.push({
          id: `cert_missing_${user._id}`,
          type: 'certificate',
          subType: 'CERT_MISSING',
          title: `📄 Income Certificate Required (${user.name.split(' ')[0]})`,
          titleTa: `📄 வருமானச் சான்றிதழ் தேவை (${user.name.split(' ')[0]})`,
          message: `Upload & authenticate your Aadhaar-linked revenue income certificate to apply for income-capped schemes (annual income: ₹${Number(user.annualIncome || 0).toLocaleString('en-IN')}).`,
          messageTa: `வருமான வரம்புடைய நலத்திட்டங்களுக்கு விண்ணப்பிக்க ஆதார் இணைக்கப்பட்ட வருமானச் சான்றிதழை சரிபார்க்கவும்.`,
          link: '/profile?tab=income',
          timestamp: new Date(),
          badge: 'ACTION REQUIRED',
          severity: 'warning',
          meta: { status: 'NOT_UPLOADED' },
        });
      } else if (cert.verificationStatus === 'PENDING') {
        notifications.push({
          id: `cert_pending_${user._id}`,
          type: 'certificate',
          subType: 'CERT_PENDING',
          title: `⏳ Income Certificate #${cert.certificateNumber} Pending Officer Auth`,
          titleTa: `⏳ வருமானச் சான்றிதழ் #${cert.certificateNumber} அதிகாரப்பூர்வ அங்கீகாரத்தில் உள்ளது`,
          message: `Your uploaded Income Certificate #${cert.certificateNumber} is queued for Admin / Revenue Officer authentication.`,
          messageTa: `சான்றிதழ் #${cert.certificateNumber} நிர்வாக சரிபார்ப்பில் உள்ளது.`,
          link: '/profile?tab=income',
          timestamp: cert.verifiedAt || new Date(),
          badge: 'PENDING AUTH',
          severity: 'info',
          meta: { status: 'PENDING', certificateNumber: cert.certificateNumber },
        });
      } else if (cert.verificationStatus === 'REJECTED') {
        notifications.push({
          id: `cert_rejected_${user._id}`,
          type: 'certificate',
          subType: 'CERT_REJECTED',
          title: `❌ Income Certificate #${cert.certificateNumber} Rejected`,
          titleTa: `❌ வருமானச் சான்றிதழ் #${cert.certificateNumber} நிராகரிக்கப்பட்டது`,
          message: `Certificate #${cert.certificateNumber} failed authentication (${cert.remarks || 'Check Aadhaar match'}). Upload an authentic certificate.`,
          messageTa: `சான்றிதழ் #${cert.certificateNumber} அங்கீகரிக்கப்படவில்லை. சரியான சான்றிதழைப் பதிவேற்றவும்.`,
          link: '/profile?tab=income',
          timestamp: new Date(),
          badge: 'REJECTED',
          severity: 'danger',
          meta: { status: 'REJECTED', certificateNumber: cert.certificateNumber },
        });
      } else if (cert.verificationStatus === 'EXPIRED' || remainingDays <= 0) {
        notifications.push({
          id: `cert_expired_${user._id}`,
          type: 'certificate',
          subType: 'CERT_EXPIRED',
          title: `🚨 Income Certificate #${cert.certificateNumber} Expired`,
          titleTa: `🚨 வருமானச் சான்றிதழ் #${cert.certificateNumber} காலாவதியானது`,
          message: `Certificate #${cert.certificateNumber} has exceeded the 1-year statutory validity. Please renew via e-Sevai / Revenue portal to keep scheme eligibility active.`,
          messageTa: `சான்றிதழ் #${cert.certificateNumber} 1 வருட செல்லுபடியை கடந்துவிட்டது. திட்ட தகுதியைத் தக்கவைக்க உடனே புதுப்பிக்கவும்.`,
          link: '/profile?tab=income',
          timestamp: cert.expiryDate || new Date(),
          badge: 'EXPIRED',
          severity: 'danger',
          meta: { status: 'EXPIRED', certificateNumber: cert.certificateNumber },
        });
      } else if (remainingDays <= 30) {
        notifications.push({
          id: `cert_expiring_${user._id}_${remainingDays}`,
          type: 'certificate',
          subType: 'CERT_EXPIRING_SOON',
          title: `⏳ Income Certificate Expiring in ${remainingDays} Days`,
          titleTa: `⏳ வருமானச் சான்றிதழ் ${remainingDays} நாட்களில் காலாவதியாகிறது`,
          message: `Your income certificate #${cert.certificateNumber} will expire in ${remainingDays} days. Initiate renewal to avoid scheme disruption.`,
          messageTa: `உங்கள் வருமானச் சான்றிதழ் #${cert.certificateNumber} இன்னும் ${remainingDays} நாட்களில் காலாவதியாகிறது.`,
          link: '/profile?tab=income',
          timestamp: new Date(),
          badge: `${remainingDays}d LEFT`,
          severity: 'warning',
          meta: { remainingDays, certificateNumber: cert.certificateNumber },
        });
      } else {
        notifications.push({
          id: `cert_active_${user._id}`,
          type: 'certificate',
          subType: 'CERT_ACTIVE',
          title: `✅ Income Certificate Verified & Active`,
          titleTa: `✅ வருமானச் சான்றிதழ் சரிபார்க்கப்பட்டு செயலில் உள்ளது`,
          message: `Certified for ₹${Number(user.annualIncome || cert.certifiedAnnualIncome || 0).toLocaleString('en-IN')}/yr. Valid for ${remainingDays} more days.`,
          messageTa: `வருமானம் ₹${Number(user.annualIncome || cert.certifiedAnnualIncome || 0).toLocaleString('en-IN')}/ஆண்டு என சரிபார்க்கப்பட்டது. இன்னும் ${remainingDays} நாட்கள் செல்லுபடியாகும்.`,
          link: '/profile?tab=income',
          timestamp: cert.issueDate || new Date(),
          badge: 'VERIFIED',
          severity: 'success',
          meta: { remainingDays, certificateNumber: cert.certificateNumber },
        });
      }

      // -----------------------------------------------------------
      // 3. Conditional Category-Specific Alerts (Land / Student / Disability)
      // -----------------------------------------------------------
      if (user.landOwnership) {
        const landCert = user.landCertificate || {};
        const hasValidLand = typeof user.hasValidLandCertificate === 'function' && user.hasValidLandCertificate();

        if (hasValidLand) {
          notifications.push({
            id: `land_verified_${user._id}`,
            type: 'certificate',
            subType: 'LAND_VERIFIED',
            title: `🌾 Patta Land Record Authenticated`,
            titleTa: `🌾 பட்டா நில ஆவணம் சரிபார்க்கப்பட்டது`,
            message: `Patta #${landCert.pattaNumber} authenticated for ${user.landAreaAcres || 0} acres in ${user.district || 'district'}. Agricultural subsidies like PM-KISAN unlocked!`,
            messageTa: `பட்டா #${landCert.pattaNumber} (${user.landAreaAcres || 0} ஏக்கர்) வெற்றிகரமாக சரிபார்க்கப்பட்டது.`,
            link: '/profile?tab=land',
            timestamp: landCert.verifiedAt || new Date(),
            badge: 'PATTA VERIFIED',
            severity: 'success',
          });
        } else {
          notifications.push({
            id: `land_pending_${user._id}`,
            type: 'certificate',
            subType: 'LAND_PENDING',
            title: `🌾 Verify Land Patta for Farm Subsidies`,
            titleTa: `🌾 விவசாயத் திட்டங்களுக்கு பட்டா சரிபார்க்கவும்`,
            message: `Farmland of ${user.landAreaAcres || 0} acres declared. Submit your Aadhaar-linked Patta/Chitta to claim PM-KISAN, crop insurance, and farm subsidies.`,
            messageTa: `PM-கிசான் மற்றும் மானியங்களைப் பெற உங்கள் பட்டா/சிட்டா ஆவணத்தை சரிபார்க்கவும்.`,
            link: '/profile?tab=land',
            timestamp: new Date(),
            badge: landCert.verificationStatus === 'PENDING' ? 'PENDING AUTH' : 'ACTION NEEDED',
            severity: 'info',
          });
        }
      }

      if (user.occupation === 'Student') {
        const hasClg = typeof user.hasValidCollegeId === 'function' && user.hasValidCollegeId();
        const hasMs = typeof user.hasValidMarksheet === 'function' && user.hasValidMarksheet();
        if (!hasClg || !hasMs) {
          notifications.push({
            id: `student_certs_${user._id}`,
            type: 'certificate',
            subType: 'STUDENT_CERTS_PENDING',
            title: `🎓 Student Credentials Verification Needed`,
            titleTa: `🎓 மாணவர் அடையாள அட்டை / மதிப்பெண் சான்றிதழ் தேவை`,
            message: `Student category: Verify your Aadhaar-linked ${!hasClg ? 'Active College ID' : ''}${!hasClg && !hasMs ? ' & ' : ''}${!hasMs ? 'Academic Marksheet' : ''} to apply for scholarships.`,
            messageTa: `கல்வி உதவித்தொகைகளுக்கு விண்ணப்பிக்க கல்லூரி அடையாள அட்டை & மதிப்பெண் சான்றிதழை சரிபார்க்கவும்.`,
            link: '/profile?tab=education',
            timestamp: new Date(),
            badge: 'STUDENT KYC',
            severity: 'info',
          });
        }
      }

      if (user.disabilityStatus) {
        const hasDis = typeof user.hasValidDisabilityCertificate === 'function' && user.hasValidDisabilityCertificate();
        if (!hasDis) {
          notifications.push({
            id: `disability_cert_${user._id}`,
            type: 'certificate',
            subType: 'DISABILITY_CERT_PENDING',
            title: `♿ Verify Disability UDID Certificate`,
            titleTa: `♿ மாற்றுத்திறனாளி (UDID) சான்றிதழ் சரிபார்ப்பு தேவை`,
            message: `Verify your Aadhaar-linked Disability / UDID Certificate (≥ 40%) to apply for PwD welfare and assistive aid schemes.`,
            messageTa: `மாற்றுத்திறனாளி நலத்திட்டங்களுக்கு UDID சான்றிதழை சரிபார்க்கவும்.`,
            link: '/profile?tab=disability',
            timestamp: new Date(),
            badge: 'UDID NEEDED',
            severity: 'info',
          });
        }
      }

      // -----------------------------------------------------------
      // 4. Individual Identity & Blockchain Anchoring Alert
      // -----------------------------------------------------------
      if (user.isAadhaarVerified) {
        notifications.push({
          id: `aadhaar_anchored_${user._id}`,
          type: 'certificate',
          subType: 'IDENTITY_ANCHORED',
          title: `⛓️ Blockchain Identity Commitment Active`,
          titleTa: `⛓️ பிளாக்செயின் அடையாள பதிவு செயலில் உள்ளது`,
          message: `Citizen ID ${user.citizenId || 'CITIZEN'} is cryptographically anchored to the blockchain registry with zero PII exposure.`,
          messageTa: `குடிமக்கள் அடையாள எண் ${user.citizenId || 'CITIZEN'} பாதுகாப்பாக பிளாக்செயினில் பதியப்பட்டுள்ளது.`,
          link: '/blockchain',
          timestamp: user.aadhaarVerifiedAt || user.createdAt,
          badge: 'ON-CHAIN',
          severity: 'success',
        });
      } else {
        notifications.push({
          id: `aadhaar_pending_${user._id}`,
          type: 'certificate',
          subType: 'IDENTITY_PENDING',
          title: `🆔 Aadhaar Verification Pending`,
          titleTa: `🆔 ஆதார் சரிபார்ப்பு நிலுவையில் உள்ளது`,
          message: `Complete UIDAI sandbox OTP verification to establish a 100% Citizen Trust Score and unlock instant approvals.`,
          messageTa: `முழுமையான சரிபார்ப்பு நிலையைப் பெற OTP மூலம் ஆதாரை சரிபார்க்கவும்.`,
          link: '/profile?tab=verification',
          timestamp: user.createdAt,
          badge: 'PENDING KYC',
          severity: 'warning',
        });
      }

      // -----------------------------------------------------------
      // 5. Tailored Scheme Matches (Strictly Demographics-Matched)
      // -----------------------------------------------------------
      const allActiveSchemes = await Scheme.find({ isActive: true });
      const matchedSchemes = [];

      for (const scheme of allActiveSchemes) {
        // Skip schemes the citizen has already applied to
        const alreadyApplied = userApplications.some(
          (app) => app.scheme && app.scheme._id.toString() === scheme._id.toString()
        );
        if (alreadyApplied) continue;

        const evalResult = scheme.evaluateEligibility(user);
        if (evalResult.isEligible && evalResult.matchScore >= 70) {
          matchedSchemes.push({
            scheme,
            matchScore: evalResult.matchScore,
            reasons: evalResult.reasons,
          });
        }
      }

      // Sort by highest match score and select top 4 most tailored schemes for this individual
      matchedSchemes.sort((a, b) => b.matchScore - a.matchScore);
      const topMatches = matchedSchemes.slice(0, 4);

      topMatches.forEach(({ scheme, matchScore }) => {
        notifications.push({
          id: `matched_scheme_${user._id}_${scheme._id}`,
          type: 'scheme',
          subType: 'RECOMMENDED_FOR_YOU',
          category: scheme.category,
          title: `🎯 Tailored for You: ${scheme.schemeName}`,
          titleTa: `🎯 உங்களுக்கான பிரத்யேக திட்டம்: ${scheme.schemeName}`,
          message: `Matched to your profile as a ${user.occupation || 'citizen'} (Annual Income: ₹${Number(user.annualIncome || 0).toLocaleString('en-IN')}${user.landOwnership ? `, ${user.landAreaAcres || 0} acres land` : ''}). ${matchScore}% profile compatibility.`,
          messageTa: `உங்கள் தொழில் (${user.occupation || 'குடிமகன்'}) மற்றும் வருமானத்திற்கு (₹${Number(user.annualIncome || 0).toLocaleString('en-IN')}) ஏற்றது. ${matchScore}% தகுதி பொருத்தம்.`,
          link: `/schemes`,
          timestamp: scheme.updatedAt || scheme.createdAt,
          badge: `${matchScore}% MATCH`,
          severity: matchScore >= 90 ? 'success' : 'info',
          meta: {
            schemeId: scheme._id,
            schemeCode: scheme.schemeCode,
            matchScore,
            benefitAmount: scheme.benefitAmount,
          },
        });
      });
    }

    // Sort all notifications chronologically (newest first)
    notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('[Notification Controller Error]:', error);
    next(error);
  }
};
