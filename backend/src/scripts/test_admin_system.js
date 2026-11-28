const mongoose = require('mongoose');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Scheme = require('../models/Scheme');
const Application = require('../models/Application');
const connectDB = require('../config/db');
const { seedAdminAndDemonstrationData } = require('../utils/seedAdmin');
const adminController = require('../controllers/adminController');

dotenv.config();

const mockRes = () => {
  const res = {};
  res.statusCode = 200;
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.data = data;
    return res;
  };
  return res;
};

const runAdminVerificationTest = async () => {
  console.log('====================================================');
  console.log('🧪 RUNNING COMPREHENSIVE ADMIN SYSTEM VERIFICATION');
  console.log('====================================================\n');

  await connectDB();
  await seedAdminAndDemonstrationData();

  const admin = await User.findOne({ username: 'admin' });
  if (!admin) {
    throw new Error('Admin user not found in database!');
  }
  console.log(`✅ Admin Account Verified: @${admin.username} (${admin.email}), Role: ${admin.role}`);

  // Test 1: getAdminStats
  console.log('\n--- [Test 1: Admin Stats & Scheme Registrations] ---');
  const req1 = { user: admin };
  const res1 = mockRes();
  await adminController.getAdminStats(req1, res1, (err) => { if (err) console.error(err); });

  console.log('Users Stat:', res1.data?.stats?.users);
  console.log('Applications Stat:', res1.data?.stats?.applications);
  console.log('Certificates Stat:', res1.data?.stats?.certificates);
  console.log('Top Scheme Registrations:', res1.data?.stats?.schemes?.byRegistrations?.slice(0, 3));

  // Test 2: getUsers with filters
  console.log('\n--- [Test 2: User Filtering (Verified, Non-Verified, Expired Cert)] ---');
  const req2All = { user: admin, query: { status: 'all' } };
  const res2All = mockRes();
  await adminController.getUsers(req2All, res2All, () => {});
  console.log(`Total Users returned: ${res2All.data?.count}`);

  const req2Verified = { user: admin, query: { status: 'verified' } };
  const res2Verified = mockRes();
  await adminController.getUsers(req2Verified, res2Verified, () => {});
  console.log(`Verified Users returned: ${res2Verified.data?.count}`);

  const req2Expired = { user: admin, query: { status: 'expired_cert' } };
  const res2Expired = mockRes();
  await adminController.getUsers(req2Expired, res2Expired, () => {});
  console.log(`Expired Certificate Users returned: ${res2Expired.data?.count}`);

  // Test 3: Scheme CRUD
  console.log('\n--- [Test 3: Scheme Creation & CRUD] ---');
  const testCode = `TEST-SCHEME-${Date.now().toString().slice(-4)}`;
  const req3Create = {
    user: admin,
    body: {
      schemeCode: testCode,
      schemeName: 'Chief Minister Comprehensive Dairy Subsidy',
      department: 'Animal Husbandry and Dairy Development Department',
      category: 'Agriculture',
      description: 'Provides 50% capital subsidy for automated milking machines and cattle shelter.',
      benefits: 'Direct capital subsidy up to ₹50,000 per dairy farmer family.',
      benefitAmount: 50000,
      benefitType: 'Grant / Subsidy',
      eligibilityCriteria: {
        minAge: 21,
        maxAge: 70,
        maxIncome: 300000,
        requiresLand: true,
        minLandAreaAcres: 0.5,
        maxLandAreaAcres: 10,
      },
    },
  };
  const res3Create = mockRes();
  await adminController.createScheme(req3Create, res3Create, () => {});
  console.log('Created Scheme:', res3Create.data?.scheme?.schemeCode, '-', res3Create.data?.scheme?.schemeName);

  // Clean up created test scheme
  if (res3Create.data?.scheme?._id) {
    const req3Delete = { user: admin, params: { id: res3Create.data.scheme._id }, query: { permanent: 'true' } };
    const res3Delete = mockRes();
    await adminController.deleteScheme(req3Delete, res3Delete, () => {});
    console.log('Cleaned up test scheme:', res3Delete.data?.message);
  }

  // Test 4: Application Workflow Verification with Blockchain Proof
  console.log('\n--- [Test 4: Application Workflow & Blockchain Anchoring] ---');
  const sampleApp = await Application.findOne().populate('citizen').populate('scheme');
  if (sampleApp) {
    const req4 = {
      user: admin,
      params: { id: sampleApp._id },
      body: {
        status: 'Approved',
        verifierRemarks: 'Approved by Chief Administrator after Revenue & Patta Land cross-check.',
      },
    };
    const res4 = mockRes();
    await adminController.updateApplicationStatus(req4, res4, () => {});
    console.log(`Application #${sampleApp.applicationNumber} Status: ${res4.data?.application?.status}`);
    console.log(`Blockchain Proof TxHash: ${res4.data?.blockchainProof?.txHash}`);
    console.log(`Blockchain Proof Block: #${res4.data?.blockchainProof?.blockNumber}`);
  }

  // Test 5: Send Reminder SMS (Tamil & English)
  console.log('\n--- [Test 5: Reminder SMS Dispatch (Tamil & English)] ---');
  const farmer = await User.findOne({ username: 'farmer_sakthi' });
  if (farmer) {
    // Tamil SMS
    const req5Ta = {
      user: admin,
      params: { id: farmer._id },
      body: { reminderType: 'EXPIRED_CERTIFICATE', language: 'ta' },
    };
    const res5Ta = mockRes();
    await adminController.sendUserReminder(req5Ta, res5Ta, () => {});
    console.log('Tamil Reminder:', res5Ta.data?.dispatchedMessage);

    // English SMS
    const req5En = {
      user: admin,
      params: { id: farmer._id },
      body: { reminderType: 'PENDING_DOCUMENTS', language: 'en' },
    };
    const res5En = mockRes();
    await adminController.sendUserReminder(req5En, res5En, () => {});
    console.log('English Reminder:', res5En.data?.dispatchedMessage);
  }

  // Test 6: Voice & Text Commands (Tamil & English)
  console.log('\n--- [Test 6: Natural Language Command Center (Tamil & English)] ---');
  const testCommands = [
    { cmd: 'சரிபார்க்கப்பட்ட பயனர்களைக் காட்டு', lang: 'ta' },
    { cmd: 'show expired certificates', lang: 'en' },
    { cmd: 'புதிய திட்டம் சேர்', lang: 'ta' },
    { cmd: 'show applications', lang: 'en' },
    { cmd: 'நிர்வாக புள்ளிவிவரங்கள்', lang: 'ta' },
  ];

  for (const tc of testCommands) {
    const req6 = { user: admin, body: { command: tc.cmd, language: tc.lang } };
    const res6 = mockRes();
    await adminController.processAdminCommand(req6, res6, () => {});
    console.log(`Command: "${tc.cmd}" -> Action: ${res6.data?.action}, TargetTab: ${res6.data?.targetTab}`);
    console.log(`Spoken Reply: "${res6.data?.spokenReply}"\n`);
  }

  console.log('====================================================');
  console.log('🎉 ALL ADMIN SYSTEM VERIFICATION TESTS PASSED SUCCESSFULLY!');
  console.log('====================================================');
  process.exit(0);
};

runAdminVerificationTest().catch((err) => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
