const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  sendUserReminder,
  getApplications,
  updateApplicationStatus,
  processDepartmentVerification,
  getAdminSchemes,
  createScheme,
  updateScheme,
  deleteScheme,
  getCertifications,
  authenticateCitizenCertificate,
  issueOfficialCertificate,
  processAdminCommand,
  getTamperDetectionReport,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// All admin routes require valid JWT auth + 'admin' role
router.use(protect);
router.use(authorize('admin'));

// Analytics & Statistics
router.get('/stats', getAdminStats);

// Blockchain Tamper Detection & Ledger Integrity Monitor
router.get('/tamper-detection', getTamperDetectionReport);

// User Management & Reminders
router.get('/users', getUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/send-reminder', sendUserReminder);

// Applications & Workflow
router.get('/applications', getApplications);
router.put('/applications/:id/status', updateApplicationStatus);
router.post('/applications/:id/process', processDepartmentVerification);
router.post('/applications/:id/process-department', processDepartmentVerification);

// Schemes CRUD
router.get('/schemes', getAdminSchemes);
router.post('/schemes', createScheme);
router.put('/schemes/:id', updateScheme);
router.delete('/schemes/:id', deleteScheme);

// Certifications & Outdated Documents
router.get('/certificates', getCertifications);
router.put('/certificates/:userId/:certType/authenticate', authenticateCitizenCertificate);
router.post('/certificates/issue', issueOfficialCertificate);

// Natural Language Voice & Text Command Center
router.post('/command', processAdminCommand);

module.exports = router;
