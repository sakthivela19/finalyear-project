const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const Scheme = require('../models/Scheme');
const Application = require('../models/Application');
const adminController = require('../controllers/adminController');

async function runTests() {
  console.log('====================================================');
  console.log('🧪 VERIFYING AUTOMATED DEPARTMENT VERIFICATION PIPELINE');
  console.log('====================================================\n');

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gov_scheme_db');
  console.log('Connected to MongoDB.\n');

  // Test Case 1: Citizen who qualifies completely -> should be Approved
  const farmer = await User.findOne({ username: 'farmer_sakthi' });
  const pmKisan = await Scheme.findOne({ schemeCode: 'PM-KISAN' });

  if (!farmer || !pmKisan) {
    console.error('Missing farmer or PM-KISAN scheme in DB');
    process.exit(1);
  }

  // Create a Submitted application
  const testAppValid = await Application.create({
    citizen: farmer._id,
    scheme: pmKisan._id,
    status: 'Submitted',
    submissionNotes: 'Automated test: Full criteria & active 1-year certificate.',
    uploadedDocuments: [
      { docType: 'INCOME_CERTIFICATE', documentName: 'TN-REV-INC-2026-89412.pdf', verified: true },
      { docType: 'LAND_PATTA', documentName: 'TN-PATTA-849201.pdf', verified: true }
    ]
  });

  console.log(`[Step 1] Created Application #${testAppValid.applicationNumber} with status: ${testAppValid.status}`);

  // 1. Inspect & Verify -> Move to Under_Review
  let req1 = {
    params: { id: testAppValid._id.toString() },
    body: { status: 'Under_Review', verifierRemarks: 'Application inspected and verified by Verifier.' },
    user: { username: 'admin' }
  };
  let res1Data = null;
  let res1 = {
    status: () => ({
      json: (data) => { res1Data = data; }
    })
  };

  await adminController.updateApplicationStatus(req1, res1, (err) => { if (err) console.error(err); });
  console.log(`[Step 2] Inspect & Verify -> New Status: ${res1Data.application.status}`);
  if (res1Data.application.status !== 'Under_Review') {
    throw new Error('Expected Under_Review status');
  }

  // 2. Process (Department Verification) -> Auto Evaluate -> Should be Approved
  let req2 = {
    params: { id: testAppValid._id.toString() },
    user: { username: 'admin' }
  };
  let res2Data = null;
  let res2 = {
    status: () => ({
      json: (data) => { res2Data = data; }
    })
  };

  await adminController.processDepartmentVerification(req2, res2, (err) => { if (err) console.error(err); });
  console.log(`[Step 3] Department Process Result: ${res2Data.decision}`);
  console.log('Criteria Checks:', res2Data.criteriaChecks.map(c => `${c.name}: ${c.passed ? 'PASS' : 'FAIL'}`).join(', '));
  console.log('Cert Checks:', res2Data.certChecks.map(c => `${c.name}: ${c.passed ? 'PASS' : 'FAIL'}`).join(', '));
  console.log(`Blockchain Tx Hash: ${res2Data.blockchainProof ? res2Data.blockchainProof.txHash : 'N/A'}`);

  if (res2Data.decision !== 'Approved') {
    throw new Error('Expected Approved decision for eligible citizen');
  }

  // Test Case 2: Citizen with expired certificate -> should be Rejected
  const expiredUser = await User.findOne({ username: 'kandasamy_elder' });
  if (expiredUser) {
    const testAppExpired = await Application.create({
      citizen: expiredUser._id,
      scheme: pmKisan._id,
      status: 'Submitted',
      submissionNotes: 'Automated test: Outdated certificate > 365 days.'
    });

    console.log(`\n[Step 4] Testing Expired Certificate Citizen: #${testAppExpired.applicationNumber}`);

    let req3 = {
      params: { id: testAppExpired._id.toString() },
      user: { username: 'admin' }
    };
    let res3Data = null;
    let res3 = {
      status: () => ({
        json: (data) => { res3Data = data; }
      })
    };

    await adminController.processDepartmentVerification(req3, res3, (err) => { if (err) console.error(err); });
    console.log(`[Step 5] Department Process Decision: ${res3Data.decision}`);
    console.log('Cert Checks:', res3Data.certChecks.map(c => `${c.name}: ${c.passed ? 'PASS' : 'FAIL'} (${c.detail})`).join(' | '));
    console.log('Verifier Remarks:', res3Data.application.verifierRemarks);

    if (res3Data.decision !== 'Rejected') {
      throw new Error('Expected Rejected decision for citizen with expired certificate');
    }

    // Clean up test app
    await Application.findByIdAndDelete(testAppExpired._id);
  }

  // Clean up test app 1
  await Application.findByIdAndDelete(testAppValid._id);

  console.log('\n====================================================');
  console.log('🎉 ALL AUTOMATED DEPARTMENT VERIFICATION TESTS PASSED!');
  console.log('====================================================');
  await mongoose.disconnect();
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
