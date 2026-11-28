require('dotenv').config();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Scheme = require('../models/Scheme');
const User = require('../models/User');
const Application = require('../models/Application');
const { handleArivuChat, handleSathiChat } = require('../controllers/arivuController');

function mockRes() {
  const res = {
    statusCode: 200,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.data = payload;
      return this;
    }
  };
  return res;
}

async function executeChat(body, headers = {}) {
  const req = { body, headers };
  const res = mockRes();
  await handleSathiChat(req, res);
  return res.data;
}

async function runTests() {
  console.log('====================================================');
  console.log('TESTING SATHI VOICE: EDUCATIONAL SCHEMES & APPLY 1');
  console.log('====================================================\n');

  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sevasetu');
  console.log(' Connected to MongoDB');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(` PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // Test 1: Voice command "educational schemes" (English)
    // -------------------------------------------------------------
    console.log('\n--- Test 1: Inquiring "educational schemes" in English ---');
    {
      const data = await executeChat({
        message: 'educational schemes',
        language: 'en',
      });

      assert(data && data.success === true, 'SATHI responded successfully');
      assert(data.matchedSchemes && data.matchedSchemes.length === 8, 'Matched all 8 educational schemes');
      assert(data.reply.includes('1. **Post-Matric Scholarship') || data.reply.includes('1.'), 'Reply contains numbered list item 1');
      assert(data.reply.includes('8. **Pradhan Mantri Uchchatar') || data.reply.includes('8.'), 'Reply contains numbered list item 8');
      assert(data.audioReply.includes('1. Post-Matric Scholarship'), 'Audio reply speaks out Scheme 1 with number');
      assert(data.audioReply.includes('2. Pradhan Mantri Kaushal Vikas Yojana'), 'Audio reply speaks out Scheme 2 with number');
      assert(data.audioReply.includes('8. PM-USHA') || data.audioReply.includes('8.'), 'Audio reply speaks out Scheme 8 with number');
      assert(data.audioReply.includes('Apply 1') || data.audioReply.includes('Scheme 1'), 'Audio reply instructs how to apply (Apply 1 / Scheme 1)');
      assert(data.suggestions.includes('Apply 1'), 'Includes "Apply 1" suggestion chip');
      assert(data.action && data.action.type === 'FILTER_SCHEMES', 'Dispatches FILTER_SCHEMES action');
    }

    // -------------------------------------------------------------
    // Test 2: Voice command "கல்வி திட்டங்கள்" (Tamil)
    // -------------------------------------------------------------
    console.log('\n--- Test 2: Inquiring "கல்வி திட்டங்கள்" in Tamil ---');
    {
      const data = await executeChat({
        message: 'கல்வி திட்டங்கள்',
        language: 'ta',
      });

      assert(data && data.success === true, 'SATHI responded successfully in Tamil');
      assert(data.matchedSchemes && data.matchedSchemes.length === 8, 'Matched all 8 educational schemes');
      assert(data.reply.includes('1. **உயர்கல்விக்கான போஸ்ட்-மெட்ரிக்') || data.reply.includes('1.'), 'Tamil reply contains numbered list item 1');
      assert(data.audioReply.includes('1. உயர்கல்விக்கான போஸ்ட்-மெட்ரிக்'), 'Tamil audio speaks out Scheme 1 with number');
      assert(data.audioReply.includes('2. பிரதான் மந்திரி கௌசல் விகாஸ் யோஜனா 4.0'), 'Tamil audio speaks out Scheme 2 with number');
      assert(data.audioReply.includes('அப்ளை 1') || data.audioReply.includes('திட்டம் 1'), 'Tamil audio instructs how to apply (அப்ளை 1 / திட்டம் 1)');
      assert(data.suggestions.includes('அப்ளை 1'), 'Includes "அப்ளை 1" suggestion chip');
    }

    // -------------------------------------------------------------
    // Test 3: Voice command "Apply 1" without authentication
    // -------------------------------------------------------------
    console.log('\n--- Test 3: Unauthenticated user says "Apply 1" ---');
    {
      const data = await executeChat({
        message: 'Apply 1',
        language: 'en',
      });

      assert(data && data.action && data.action.type === 'NAVIGATE' && data.action.payload.path === '/login', 'Navigates to /login');
      assert(data.reply.includes('Login Required'), 'Explains login is required');
      assert(data.reply.includes('Scheme 1'), 'Refers specifically to Scheme 1');
      assert(data.audioReply.includes('Scheme 1'), 'Audio refers to Scheme 1');
    }

    // -------------------------------------------------------------
    // Test 4: Citizen with OUTDATED income cert says "Scheme 1"
    // -------------------------------------------------------------
    console.log('\n--- Test 4: Citizen with expired income certificate says "Scheme 1" ---');
    const expiredCitizen = await User.create({
      name: 'Ravi Expired Cert',
      username: `ravi_exp_${Date.now()}`,
      email: `ravi_exp_${Date.now()}@sevasetu.gov.in`,
      password: 'Password123!',
      mobileNumber: '9840199999',
      phone: '9840199999',
      dob: '2000-01-01',
      age: 26,
      isPhoneVerified: true,
      aadhaarNumber: `9999${Math.floor(10000000 + Math.random() * 90000000)}`,
      isAadhaarVerified: true,
      incomeCertificate: {
        certificateNumber: 'TN-REV-EXP-2024-999',
        issueDate: new Date('2024-01-01'),
        expiryDate: new Date('2025-01-01'), // Expired > 1 year
        verificationStatus: 'EXPIRED',
        annualIncome: 95000,
      },
    });

    const expiredToken = jwt.sign({ id: expiredCitizen._id }, process.env.JWT_SECRET || 'sevasetu_jwt_dev_secret_key');

    {
      const data = await executeChat(
        { message: 'Scheme 1', language: 'en', userProfile: expiredCitizen },
        { authorization: `Bearer ${expiredToken}` }
      );

      assert(data && data.action && data.action.type === 'NAVIGATE' && data.action.payload.path === '/profile', 'Navigates to /profile due to expired cert');
      assert(data.reply.includes('Income Certificate') && data.reply.includes('expired'), 'Informs citizen certificate is expired');
      assert(data.reply.includes('Scheme 1'), 'Mentions Scheme 1 in certificate restriction reply');
      assert(data.audioReply.includes('income certificate is required'), 'Audio explains income certificate requirement');
    }

    // -------------------------------------------------------------
    // Test 5: Citizen with VALID income cert says "Apply 1" (MAKE IT HAPPEN!)
    // -------------------------------------------------------------
    console.log('\n--- Test 5: Citizen with valid income certificate says "Apply 1" ---');
    const validCitizen = await User.create({
      name: 'Kavitha Valid Student',
      username: `kavitha_valid_${Date.now()}`,
      email: `kavitha_valid_${Date.now()}@sevasetu.gov.in`,
      password: 'Password123!',
      mobileNumber: '9840188888',
      phone: '9840188888',
      dob: '2001-02-02',
      age: 25,
      isPhoneVerified: true,
      aadhaarNumber: `9999${Math.floor(10000000 + Math.random() * 90000000)}`,
      isAadhaarVerified: true,
      incomeCertificate: {
        certificateNumber: 'TN-REV-VALID-2026-111',
        issueDate: new Date(),
        expiryDate: new Date(Date.now() + 300 * 24 * 60 * 60 * 1000), // 300 days validity remaining
        verificationStatus: 'VERIFIED',
        annualIncome: 120000,
      },
    });

    const validToken = jwt.sign({ id: validCitizen._id }, process.env.JWT_SECRET || 'sevasetu_jwt_dev_secret_key');

    let createdAppNumber = null;
    {
      const data = await executeChat(
        { message: 'Apply 1', language: 'en', userProfile: validCitizen },
        { authorization: `Bearer ${validToken}` }
      );

      assert(data && data.action && data.action.type === 'NAVIGATE' && data.action.payload.path === '/applications', 'Navigates to /applications on successful submission');
      assert(data.reply.includes('Application Registered Successfully'), 'Confirmation header present');
      assert(data.reply.includes('APP-'), 'Application number generated and displayed in reply');
      assert(data.reply.includes('Scheme 1'), 'Identified as Scheme 1');
      assert(data.audioReply.includes('registered for Scheme 1'), 'Audio confirms Scheme 1 registration');
      assert(data.audioReply.includes('application number is APP-'), 'Audio speaks out the application number');

      // Verify in DB!
      const dbApp = await Application.findOne({ citizen: validCitizen._id }).populate('scheme');
      assert(dbApp !== null, 'Application record created in MongoDB');
      assert(dbApp && dbApp.status === 'Submitted', 'Application status is "Submitted"');
      assert(dbApp && dbApp.scheme && dbApp.scheme.schemeCode === 'POST-MATRIC-SCHOLARSHIP', 'Targeted Scheme 1: POST-MATRIC-SCHOLARSHIP');
      createdAppNumber = dbApp.applicationNumber;
    }

    // -------------------------------------------------------------
    // Test 6: Citizen says "apply 1" again (Already applied)
    // -------------------------------------------------------------
    console.log('\n--- Test 6: Citizen commands "Apply 1" again after already applied ---');
    {
      const data = await executeChat(
        { message: 'Apply 1', language: 'en', userProfile: validCitizen },
        { authorization: `Bearer ${validToken}` }
      );

      assert(data && data.reply.includes('Already Registered'), 'Notifies citizen they already registered');
      assert(data.reply.includes(createdAppNumber), 'Displays existing application number');
      assert(data.action && data.action.payload.path === '/applications', 'Navigates to /applications');
    }

    // -------------------------------------------------------------
    // Test 7: Citizen says "அப்ளை 2" in Tamil (Scheme 2 PMKVY-SKILL)
    // -------------------------------------------------------------
    console.log('\n--- Test 7: Citizen commands "அப்ளை 2" in Tamil (Scheme 2) ---');
    {
      const data = await executeChat(
        { message: 'அப்ளை 2', language: 'ta', userProfile: validCitizen },
        { authorization: `Bearer ${validToken}` }
      );

      assert(data && data.action && data.action.payload.path === '/applications', 'Navigates to /applications');
      assert(data.reply.includes('திட்டம் 2'), 'Identified as Scheme 2 in Tamil');
      assert(data.reply.includes('APP-'), 'Generated application number in Tamil reply');
      assert(data.audioReply.includes('திட்டம் 2'), 'Audio confirms Scheme 2 in Tamil');

      const dbApp2 = await Application.findOne({ citizen: validCitizen._id, applicationNumber: { $ne: createdAppNumber } }).populate('scheme');
      assert(dbApp2 !== null && dbApp2.scheme.schemeCode === 'PMKVY-SKILL', 'Targeted Scheme 2 (PMKVY-SKILL) in MongoDB');
    }

    // Cleanup created test records
    await Application.deleteMany({ citizen: { $in: [expiredCitizen._id, validCitizen._id] } });
    await User.deleteMany({ _id: { $in: [expiredCitizen._id, validCitizen._id] } });
    console.log('\n Cleaned up temporary test citizens and applications.');

  } catch (err) {
    console.error('Fatal test error:', err);
    failed++;
  } finally {
    await mongoose.disconnect();
    console.log('\n====================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================');
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
