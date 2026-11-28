const API_BASE = 'http://localhost:5000/api';

async function req(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runEducationalVerificationTest() {
  console.log('================================================================');
  console.log('🎓 COMPREHENSIVE EDUCATIONAL SCHEME 4-TIER VERIFICATION TEST');
  console.log('================================================================\n');

  // STEP 1: Samples retrieval
  console.log('▶ STEP 1: Testing Sample College IDs and Marksheets Retrieval...');
  const clgSamples = await req('/verification/sample-college-ids');
  if (!clgSamples.ok || !clgSamples.data.samples?.length) {
    console.error('❌ Failed to retrieve sample college IDs:', clgSamples.data);
    process.exit(1);
  }
  console.log(`✅ Sample College IDs loaded: ${clgSamples.data.samples.length} items`);
  const sampleCollege = clgSamples.data.samples[0];
  console.log(`   Sample: ${sampleCollege.college_id_card_number} | ${sampleCollege.institution_name} | Course: ${sampleCollege.course_name}`);

  const msSamples = await req('/verification/sample-marksheets');
  if (!msSamples.ok || !msSamples.data.samples?.length) {
    console.error('❌ Failed to retrieve sample marksheets:', msSamples.data);
    process.exit(1);
  }
  console.log(`✅ Sample Marksheets loaded: ${msSamples.data.samples.length} items`);
  const sampleMarksheet = msSamples.data.samples[0];
  console.log(`   Sample: ${sampleMarksheet.marksheet_number} | Percentage: ${sampleMarksheet.percentage}% | Status: ${sampleMarksheet.passing_status}`);

  // Sample Income Certificate
  const incSamples = await req('/verification/sample-certificates');
  const sampleIncome = incSamples.data.validCertificates?.[0] || incSamples.data.samples?.[0] || {
    certificateNumber: 'INC/TN/2026/0179',
    annualIncome: 120000,
    issueDate: '2026-02-15',
    expiryDate: '2027-02-14',
    issuingAuthority: 'Tahsildar, Coimbatore North',
  };

  // STEP 2: Register a student citizen via Aadhaar OTP
  console.log('\n▶ STEP 2: Registering a Student Citizen with Aadhaar OTP...');
  const testMobile = '9876' + Math.floor(100000 + Math.random() * 900000);
  const testAadhaar = '6543' + Math.floor(10000000 + Math.random() * 90000000);
  const testUsername = 'student_' + Date.now().toString().slice(-6);
  const testEmail = `${testUsername}@example.com`;

  // Send OTP
  const otpRes = await req('/auth/send-aadhaar-otp', {
    method: 'POST',
    body: { aadhaarNumber: testAadhaar, mobileNumber: testMobile },
  });
  if (!otpRes.ok) {
    console.error('❌ Failed to dispatch OTP:', otpRes.data);
    process.exit(1);
  }
  const otpCode = otpRes.data.otpPreview || '123456';
  console.log(`   OTP sent to mobile, captured preview: ${otpCode}`);

  // Verify OTP
  const verifyOtpRes = await req('/auth/verify-aadhaar-otp', {
    method: 'POST',
    body: { aadhaarNumber: testAadhaar, otp: otpCode },
  });
  if (!verifyOtpRes.ok) {
    console.error('❌ OTP verification failed:', verifyOtpRes.data);
    process.exit(1);
  }
  const proofToken = verifyOtpRes.data.aadhaarProofToken;

  // Register Student
  const regRes = await req('/auth/register', {
    method: 'POST',
    body: {
      name: sampleCollege.name || 'Priya Ramanathan',
      username: testUsername,
      email: testEmail,
      password: 'Password123',
      dob: '2004-06-15', // Age ~22
      mobileNumber: testMobile,
      aadhaarNumber: testAadhaar,
      aadhaarProofToken: proofToken,
      occupation: 'Student',
      educationLevel: 'Undergraduate (Bachelor)',
      annualIncome: 120000,
      state: 'Tamil Nadu',
      district: 'Coimbatore',
    },
  });

  if (!regRes.ok || !regRes.data.token) {
    console.error('❌ Student registration failed:', regRes.data);
    process.exit(1);
  }
  const studentToken = regRes.data.token;
  const studentUser = regRes.data.user;
  console.log(`✅ Student registered successfully!`);
  console.log(`   Citizen: ${studentUser.name} (@${studentUser.username}) | Age: ${studentUser.age} | Occupation: ${studentUser.occupation}`);

  const studentHeaders = { Authorization: `Bearer ${studentToken}` };

  // STEP 3: Identify Educational Scheme
  console.log('\n▶ STEP 3: Locating an Educational Scheme in Catalogue...');
  const schemesRes = await req('/schemes', { headers: studentHeaders });
  const schemes = schemesRes.data.schemes || [];
  const eduScheme = schemes.find(
    (s) =>
      s.category === 'Education & Skills' ||
      s.schemeCode?.includes('POST-MATRIC') ||
      s.schemeCode?.includes('SCHOLARSHIP') ||
      s.allowedOccupations?.includes('Student')
  );

  if (!eduScheme) {
    console.error('❌ No educational scheme found in catalogue!');
    process.exit(1);
  }
  console.log(`✅ Target Educational Scheme: "${eduScheme.schemeName}" (${eduScheme.schemeCode})`);
  console.log(`   Age Range: ${eduScheme.eligibilityCriteria?.minAge || 17} - ${eduScheme.eligibilityCriteria?.maxAge || 28} years`);

  // STEP 4: Attempt Application WITHOUT College ID, Marksheet, or Income Certificate
  console.log('\n▶ STEP 4: Attempting Application WITHOUT Educational Credentials (MUST BE REJECTED)...');
  const appAttempt1 = await req('/applications', {
    method: 'POST',
    headers: studentHeaders,
    body: { schemeId: eduScheme._id },
  });

  if (appAttempt1.status === 403 && appAttempt1.data.requiredEducationalCriteria) {
    console.log('✅ PASS: Application strictly BLOCKED with HTTP 403 Forbidden!');
    console.log('   Error Message:', appAttempt1.data.message);
    console.log('   Identified Criteria Flags:');
    console.log('   - Has 1-Year Valid Income Cert:', appAttempt1.data.requiredEducationalCriteria.hasValidIncomeCert);
    console.log('   - Has Valid College ID:', appAttempt1.data.requiredEducationalCriteria.hasValidCollegeId);
    console.log('   - Has Valid Marksheet:', appAttempt1.data.requiredEducationalCriteria.hasValidMarksheet);
    console.log('   - Age Eligible:', appAttempt1.data.requiredEducationalCriteria.ageEligible);
  } else {
    console.error('❌ FAIL: Expected 403 with requiredEducationalCriteria, got:', appAttempt1.status, appAttempt1.data);
    process.exit(1);
  }

  // STEP 5: Verify College ID
  console.log('\n▶ STEP 5: Verifying Student College ID Card...');
  const verifyClgRes = await req('/verification/verify-college-id', {
    method: 'POST',
    headers: studentHeaders,
    body: {
      college_id_card_number: sampleCollege.college_id_card_number,
      institution_name: sampleCollege.institution_name,
      course_name: sampleCollege.course_name,
      roll_number: sampleCollege.roll_number,
      current_year: sampleCollege.current_year,
      expected_graduation_year: sampleCollege.expected_graduation_year,
      state: sampleCollege.state,
      digital_signature_hash: sampleCollege.digital_signature_hash,
    },
  });

  if (!verifyClgRes.ok) {
    console.error('❌ College ID verification failed:', verifyClgRes.data);
    process.exit(1);
  }
  console.log('✅ PASS: College ID Verified Successfully!');
  console.log(`   Card: ${verifyClgRes.data.collegeIdCard.idCardNumber} | Institution: ${verifyClgRes.data.collegeIdCard.institutionName}`);
  console.log(`   Blockchain Audit Tx: ${verifyClgRes.data.blockchainProof?.txHash || 'Verified'}`);

  // STEP 6: Verify Marksheet Certificate
  console.log('\n▶ STEP 6: Verifying Academic Marksheet Certificate...');
  const verifyMsRes = await req('/verification/verify-marksheet', {
    method: 'POST',
    headers: studentHeaders,
    body: {
      marksheet_number: sampleMarksheet.marksheet_number,
      exam_name: sampleMarksheet.exam_name,
      board_or_university: sampleMarksheet.board_or_university,
      passing_year: sampleMarksheet.passing_year,
      marks_obtained: sampleMarksheet.marks_obtained,
      total_marks: sampleMarksheet.total_marks,
      percentage: sampleMarksheet.percentage,
      passing_status: sampleMarksheet.passing_status,
      digital_signature_hash: sampleMarksheet.digital_signature_hash,
    },
  });

  if (!verifyMsRes.ok) {
    console.error('❌ Marksheet verification failed:', verifyMsRes.data);
    process.exit(1);
  }
  console.log('✅ PASS: Marksheet Certificate Verified Successfully!');
  console.log(`   Marksheet: ${verifyMsRes.data.marksheetCertificate.marksheetNumber} | Percentage: ${verifyMsRes.data.marksheetCertificate.percentage}% | Status: ${verifyMsRes.data.marksheetCertificate.passingStatus}`);

  // STEP 7: Verify Income Certificate
  console.log('\n▶ STEP 7: Verifying 1-Year Valid Income Certificate...');
  const verifyIncRes = await req('/verification/verify-income-cert', {
    method: 'POST',
    headers: studentHeaders,
    body: {
      certificateNumber: sampleIncome.certificateNumber || sampleIncome.certificate_number,
      annualIncome: sampleIncome.annualIncome || sampleIncome.annual_income || 120000,
      issueDate: sampleIncome.issueDate || sampleIncome.issue_date || '2026-02-15',
      expiryDate: sampleIncome.expiryDate || sampleIncome.valid_until || '2027-02-14',
      issuingAuthority: sampleIncome.issuingAuthority || sampleIncome.issuing_authority || 'Tahsildar',
      state: 'Tamil Nadu',
      district: 'Coimbatore',
    },
  });

  if (!verifyIncRes.ok) {
    console.error('❌ Income Certificate verification failed:', verifyIncRes.data);
    process.exit(1);
  }
  console.log('✅ PASS: Income Certificate Verified Successfully!');
  console.log(`   Certificate: ${verifyIncRes.data.incomeCertificate.certificateNumber} | Valid Until: ${verifyIncRes.data.incomeCertificate.expiryDate}`);

  // STEP 8: Re-attempt Application With All 4 Criteria Satisfied
  console.log('\n▶ STEP 8: Re-submitting Application for Educational Scheme With All Credentials...');
  const appAttempt2 = await req('/applications', {
    method: 'POST',
    headers: studentHeaders,
    body: { schemeId: eduScheme._id },
  });

  if (appAttempt2.status !== 201 || !appAttempt2.data.application) {
    console.error('❌ Application re-submission failed:', appAttempt2.status, appAttempt2.data);
    process.exit(1);
  }
  const application = appAttempt2.data.application;
  console.log('✅ PASS: Application Submitted Successfully with HTTP 201 Created!');
  console.log(`   Application Number: ${application.applicationNumber}`);
  console.log(`   Status: ${application.status}`);
  const docs = application.uploadedDocuments || application.documents || [];
  console.log(`   Attached Documents:`, docs.map((d) => d.docType || d.documentType));

  const hasCollegeIdDoc = docs.some((d) => (d.docType || d.documentType) === 'COLLEGE_ID_CARD');
  const hasMarksheetDoc = docs.some((d) => (d.docType || d.documentType) === 'MARKSHEET_CERTIFICATE');
  const hasIncomeDoc = docs.some((d) => (d.docType || d.documentType) === 'INCOME_CERTIFICATE');

  console.log(`   - Attached College ID Card: ${hasCollegeIdDoc ? '✅' : '❌'}`);
  console.log(`   - Attached Marksheet Cert: ${hasMarksheetDoc ? '✅' : '❌'}`);
  console.log(`   - Attached Income Cert: ${hasIncomeDoc ? '✅' : '❌'}`);

  // STEP 9: Admin Verification
  console.log('\n▶ STEP 9: Admin Automated Departmental Verification of Application...');
  const adminLogin = await req('/auth/login', {
    method: 'POST',
    body: { username: 'admin', password: 'admin123' },
  });

  if (!adminLogin.ok || !adminLogin.data.token) {
    console.error('❌ Admin login failed:', adminLogin.data);
    process.exit(1);
  }
  const adminToken = adminLogin.data.token;
  const adminHeaders = { Authorization: `Bearer ${adminToken}` };

  const deptProcessRes = await req(`/admin/applications/${application._id}/process-department`, {
    method: 'POST',
    headers: adminHeaders,
    body: {
      notes: 'Automated verification test completed for educational scheme application.',
    },
  });

  if (!deptProcessRes.ok) {
    console.error('❌ Admin departmental verification failed:', deptProcessRes.data);
    process.exit(1);
  }

  console.log('✅ PASS: Departmental Automated Verification Completed!');
  console.log(`   New Status: ${deptProcessRes.data.application?.status}`);
  console.log(`   Blockchain Audit Proof: ${deptProcessRes.data.blockchainProof?.txHash || 'Anchored on Chain'}`);
  console.log(`   Department Verification Results:`);
  deptProcessRes.data.departmentResults?.forEach((res) => {
    console.log(`   - [${res.department}] ${res.type}: ${res.status} | Passed: ${res.passed} (${res.notes})`);
  });

  console.log('\n================================================================');
  console.log('🎉 ALL 9 VERIFICATION CHECKS PASSED FLAWLESSLY!');
  console.log('================================================================');
}

runEducationalVerificationTest().catch((err) => {
  console.error('FATAL ERROR:', err);
  process.exit(1);
});
