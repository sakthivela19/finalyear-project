const User = require('../models/User');

// @desc    Get logged in user profile
// @route   GET /api/profile
// @access  Private
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const hasValidIncomeCert = user.hasValidIncomeCertificate();
    const remainingDays = user.getIncomeCertificateRemainingDays();

    res.status(200).json({
      success: true,
      profile: {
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

// @desc    Update logged in user profile
// @route   PUT /api/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'phone',
      'age',
      'gender',
      'category',
      'maritalStatus',
      'annualIncome',
      'occupation',
      'employmentStatus',
      'educationLevel',
      'landOwnership',
      'landAreaAcres',
      'residentialArea',
      'disabilityStatus',
      'disabilityPercentage',
      'vehicleOwnership',
      'state',
      'district',
      'pincode',
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    Object.assign(user, updates);
    user.isProfileComplete = user.getProfileCompleteness() >= 70;
    await user.save();

    const hasValidIncomeCert = user.hasValidIncomeCertificate();
    const remainingDays = user.getIncomeCertificateRemainingDays();

    res.status(200).json({
      success: true,
      message: 'Citizen profile updated successfully',
      profile: {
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
