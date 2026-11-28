const Scheme = require('../models/Scheme');
const User = require('../models/User');
const { schemes: defaultSchemes } = require('../utils/seedData');

// @desc    Get all active government schemes with filtering
// @route   GET /api/schemes
// @access  Public
exports.getAllSchemes = async (req, res, next) => {
  try {
    const { category, search, minAge, maxIncome, requiresLand, benefitType } = req.query;
    const query = { isActive: true };

    if (category && category !== 'All') {
      query.category = category;
    }

    if (benefitType && benefitType !== 'All') {
      query.benefitType = benefitType;
    }

    if (requiresLand !== undefined && requiresLand !== '') {
      query['eligibilityCriteria.requiresLand'] = requiresLand === 'true';
    }

    if (maxIncome) {
      query['eligibilityCriteria.maxIncome'] = { $gte: Number(maxIncome) };
    }

    if (search) {
      query.$or = [
        { schemeName: { $regex: search, $options: 'i' } },
        { schemeCode: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const schemes = await Scheme.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: schemes.length,
      schemes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single scheme by ID or code
// @route   GET /api/schemes/:id
// @access  Public
exports.getSchemeById = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const scheme = isObjectId
      ? await Scheme.findById(req.params.id)
      : await Scheme.findOne({ schemeCode: req.params.id.toUpperCase() });

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    res.status(200).json({
      success: true,
      scheme,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get eligible schemes for logged-in citizen (Rule-based + conditional certification engine)
// @route   GET /api/schemes/eligible/me
// @access  Private
exports.getMyEligibleSchemes = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const allSchemes = await Scheme.find({ isActive: true });

    const hasValidIncomeCert = user.hasValidIncomeCertificate();
    const remainingDays = user.getIncomeCertificateRemainingDays();

    // Run unified rule-based eligibility & conditional certificate evaluation on each scheme
    const evaluatedSchemes = allSchemes.map((scheme) => {
      const evaluation = scheme.evaluateEligibility(user);
      return {
        scheme,
        isEligible: evaluation.isEligible,
        canApply: evaluation.canApply,
        allCriteriaPassed: evaluation.allCriteriaPassed,
        allCertificatesValid: evaluation.allCertificatesValid,
        matchScore: evaluation.matchScore,
        hasValidIncomeCert: evaluation.hasValidIncomeCert,
        criteriaChecks: evaluation.criteriaChecks,
        certChecks: evaluation.certChecks,
        failedCriteria: evaluation.failedCriteria,
        missingOrInvalidCertificates: evaluation.missingOrInvalidCertificates,
        reasons: evaluation.reasons,
      };
    });

    // Sort by apply-readiness first, then eligible criteria match, then score descending
    evaluatedSchemes.sort((a, b) => {
      if (a.canApply !== b.canApply) return a.canApply ? -1 : 1;
      if (a.isEligible !== b.isEligible) return a.isEligible ? -1 : 1;
      return b.matchScore - a.matchScore;
    });

    const eligibleList = evaluatedSchemes.filter((item) => item.isEligible);
    const readyToApplyList = evaluatedSchemes.filter((item) => item.canApply);
    const potentialList = evaluatedSchemes.filter((item) => !item.isEligible && item.matchScore >= 40);

    res.status(200).json({
      success: true,
      totalEvaluated: evaluatedSchemes.length,
      eligibleCount: eligibleList.length,
      readyToApplyCount: readyToApplyList.length,
      hasValidIncomeCert,
      incomeCertificate: {
        ...user.incomeCertificate?.toObject?.() || user.incomeCertificate,
        isValid: hasValidIncomeCert,
        remainingDays,
      },
      schemes: evaluatedSchemes,
      topMatches: eligibleList.slice(0, 5),
      nearMatches: potentialList.slice(0, 3),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Evaluate single scheme criteria & conditional certificate readiness for logged-in citizen
// @route   GET /api/schemes/:id/eligibility
// @access  Private
exports.getSchemeEligibilityById = async (req, res, next) => {
  try {
    const scheme = await Scheme.findById(req.params.id);
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const evaluation = scheme.evaluateEligibility(user);

    res.status(200).json({
      success: true,
      schemeId: scheme._id,
      schemeCode: scheme.schemeCode,
      ...evaluation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger auto-seed if database is empty
// @route   POST /api/schemes/seed
// @access  Public
exports.seedDatabaseIfEmpty = async (req, res, next) => {
  try {
    const count = await Scheme.countDocuments();
    if (count === 0 || req.query.force === 'true') {
      await Scheme.deleteMany({});
      const inserted = await Scheme.insertMany(defaultSchemes);
      return res.status(201).json({
        success: true,
        message: `Successfully seeded ${inserted.length} government schemes`,
        count: inserted.length,
      });
    }

    res.status(200).json({
      success: true,
      message: `Database already contains ${count} schemes`,
      count,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle save/bookmark scheme for logged-in citizen
// @route   POST /api/schemes/:id/save
// @access  Private
exports.toggleSaveScheme = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const schemeId = req.params.id;
    const scheme = await Scheme.findById(schemeId);
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    if (!user.savedSchemes) {
      user.savedSchemes = [];
    }

    const index = user.savedSchemes.findIndex(
      (id) => id.toString() === schemeId.toString()
    );

    let isSaved = false;
    if (index > -1) {
      user.savedSchemes.splice(index, 1);
      isSaved = false;
    } else {
      user.savedSchemes.push(schemeId);
      isSaved = true;
    }

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      isSaved,
      savedSchemes: user.savedSchemes,
      message: isSaved ? 'Scheme saved to your collection' : 'Scheme removed from saved collection',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all saved schemes for logged-in citizen
// @route   GET /api/schemes/saved/me
// @access  Private
exports.getMySavedSchemes = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('savedSchemes');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Citizen profile not found' });
    }

    const savedSchemes = (user.savedSchemes || []).filter(Boolean);

    res.status(200).json({
      success: true,
      count: savedSchemes.length,
      savedSchemes,
    });
  } catch (error) {
    next(error);
  }
};
