const express = require('express');
const router = express.Router();
const {
  getVerificationStatus,
  sendProfileAadhaarOtp,
  confirmProfileAadhaarOtp,
  uploadAndVerifyIncomeCertificate,
  getIncomeCertificate,
  getSampleCertificates,
  uploadAndVerifyLandCertificate,
  getLandCertificate,
  getSampleLandCertificates,
  uploadAndVerifyCollegeId,
  getCollegeId,
  getSampleCollegeIds,
  uploadAndVerifyMarksheet,
  getMarksheet,
  getSampleMarksheets,
  uploadAndVerifyDisabilityCertificate,
  getDisabilityCertificate,
  getSampleDisabilityCertificates,
  verifyAllDepartments,
} = require('../controllers/verificationController');
const { protect } = require('../middleware/auth');

router.get('/status', protect, getVerificationStatus);
router.post('/verify-all', protect, verifyAllDepartments);
router.post('/send-aadhaar-otp', protect, sendProfileAadhaarOtp);
router.post('/confirm-aadhaar-otp', protect, confirmProfileAadhaarOtp);

// Income Certificate
router.post('/income-certificate', protect, uploadAndVerifyIncomeCertificate);
router.post('/verify-income-cert', protect, uploadAndVerifyIncomeCertificate);
router.get('/income-certificate', protect, getIncomeCertificate);
router.get('/sample-certificates', getSampleCertificates);

// Land Certificate
router.post('/land-certificate', protect, uploadAndVerifyLandCertificate);
router.post('/verify-land-cert', protect, uploadAndVerifyLandCertificate);
router.get('/land-certificate', protect, getLandCertificate);
router.get('/sample-land-certificates', getSampleLandCertificates);

// College ID Card
router.post('/college-id', protect, uploadAndVerifyCollegeId);
router.post('/verify-college-id', protect, uploadAndVerifyCollegeId);
router.get('/college-id', protect, getCollegeId);
router.get('/sample-college-ids', getSampleCollegeIds);

// Marksheet Certificate
router.post('/marksheet', protect, uploadAndVerifyMarksheet);
router.post('/verify-marksheet', protect, uploadAndVerifyMarksheet);
router.get('/marksheet', protect, getMarksheet);
router.get('/sample-marksheets', getSampleMarksheets);

// Disability UDID Certificate
router.post('/disability-certificate', protect, uploadAndVerifyDisabilityCertificate);
router.post('/verify-disability-cert', protect, uploadAndVerifyDisabilityCertificate);
router.get('/disability-certificate', protect, getDisabilityCertificate);
router.get('/sample-disability-certificates', getSampleDisabilityCertificates);

module.exports = router;
