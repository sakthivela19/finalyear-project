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

async function runTests() {
  console.log('================================================================');
  console.log('🧪 VERIFICATION TEST: AADHAAR OTP MANDATE & INCOME CERT RESTRICTION');
  console.log('================================================================\n');

  const testMobile = '987654' + Math.floor(1000 + Math.random() * 9000);
  const testAadhaar = '5678' + Math.floor(10000000 + Math.random() * 90000000);
  const testUsername = 'citizen_' + Date.now().toString().slice(-6);
  const testEmail = `${testUsername}@example.com`;

  // -------------------------------------------------------------
  // TEST 1: REGISTRATION WITHOUT AADHAAR OTP VERIFICATION (MUST BE BLOCKED)
  // -------------------------------------------------------------
  console.log('▶ TEST 1: Attempting Citizen Registration WITHOUT Aadhaar OTP Verification...');
  const res1 = await req('/auth/register', {
    method: 'POST',
    body: {
      name: 'Unverified Citizen',
      username: testUsername,
      email: testEmail,
      password: 'Password123',
      dob: '1998-05-15',
      mobileNumber: testMobile,
      aadhaarNumber: testAadhaar,
      annualIncome: 150000,
    },
  });

  if (res1.status === 400 && res1.data.requiresAadhaarOtpVerification) {
    console.log('✅ PASS: Registration strictly BLOCKED with 400 Bad Request:');
    console.log('   Message:', res1.data.message);
  } else {
    console.error('❌ FAIL: Expected 400 with requiresAadhaarOtpVerification, got:', res1.status, res1.data);
    process.exit(1);
  }

  // -------------------------------------------------------------
  // TEST 2: SEND AADHAAR OTP
  // -------------------------------------------------------------
  console.log('\n▶ TEST 2: Dispatching real UIDAI SMS OTP to mobile ' + testMobile + '...');
  const res2 = await req('/auth/send-aadhaar-otp', {
    method: 'POST',
    body: {
      aadhaarNumber: testAadhaar,
      mobileNumber: testMobile,
    },
  });

  if (!res2.ok) {
    console.error('❌ OTP dispatch failed:', res2.data);
    process.exit(1);
  }
  console.log('✅ OTP dispatched successfully:', res2.data.message);
  const otp = res2.data.otpPreview;
  console.log('   Captured OTP Preview:', otp);

  // -------------------------------------------------------------
  // TEST 3: VERIFY AADHAAR OTP
  // -------------------------------------------------------------
  console.log('\n▶ TEST 3: Verifying OTP to obtain proof token...');
  const res3 = await req('/auth/verify-aadhaar-otp', {
    method: 'POST',
    body: {
      aadhaarNumber: testAadhaar,
      otp: otp,
    },
  });

  if (!res3.ok || !res3.data.aadhaarProofToken) {
    console.error('❌ OTP verification failed:', res3.data);
    process.exit(1);
  }
  const proofToken = res3.data.aadhaarProofToken;
  console.log('✅ OTP verified successfully:', res3.data.message);
  console.log('   Aadhaar Proof Token:', proofToken);

  // -------------------------------------------------------------
  // TEST 4: REGISTRATION WITH VERIFIED AADHAAR OTP (MUST SUCCEED)
  // -------------------------------------------------------------
  console.log('\n▶ TEST 4: Attempting Citizen Registration WITH Verified OTP Proof...');
  const res4 = await req('/auth/register', {
    method: 'POST',
    body: {
      name: 'Sakthivel Verified',
      username: testUsername,
      email: testEmail,
      password: 'Password123',
      dob: '1998-05-15',
      mobileNumber: testMobile,
      aadhaarNumber: testAadhaar,
      aadhaarProofToken: proofToken,
      annualIncome: 180000,
      state: 'Tamil Nadu',
      district: 'Coimbatore',
    },
  });

  if (!res4.ok || !res4.data.token) {
    console.error('❌ Registration failed:', res4.data);
    process.exit(1);
  }
  const citizenToken = res4.data.token;
  console.log('✅ PASS: Citizen registered and anchored to blockchain successfully!');
  console.log('   Citizen ID:', res4.data.user.citizenId);
  console.log('   Aadhaar Masked:', res4.data.user.aadhaarMasked);
  console.log('   On-chain Tx Hash:', res4.data.user.blockchainProof.txHash);

  // Fetch schemes
  const schemesRes = await req('/schemes');
  if (!schemesRes.data.schemes || schemesRes.data.schemes.length === 0) {
    console.error('❌ No schemes found.');
    process.exit(1);
  }
  const targetScheme = schemesRes.data.schemes[0];
  console.log('\n🎯 Selected Target Scheme for Testing:', targetScheme.schemeName);

  // -------------------------------------------------------------
  // TEST 5: APPLY FOR SCHEME WITH NO INCOME CERTIFICATE (MUST BE BLOCKED 403)
  // -------------------------------------------------------------
  console.log('\n▶ TEST 5: Applying for scheme with NO Income Certificate...');
  const res5 = await req('/applications', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: { schemeId: targetScheme._id, submissionNotes: 'Testing with no cert' },
  });

  if (res5.status === 403 && res5.data.restricted) {
    console.log('✅ PASS: Application restricted with 403 Forbidden:');
    console.log('   Error Type:', res5.data.errorType);
    console.log('   Message:', res5.data.message);
  } else {
    console.error('❌ FAIL: Expected 403 restricted, got:', res5.status, res5.data);
    process.exit(1);
  }

  // -------------------------------------------------------------
  // TEST 6: UPLOAD AN OUTDATED / EXPIRED INCOME CERTIFICATE (> 365 DAYS OLD)
  // -------------------------------------------------------------
  console.log('\n▶ TEST 6: Uploading OUTDATED Income Certificate (issued 400 days ago)...');
  const pastIssueDate = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const res6 = await req('/verification/income-certificate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: {
      certificateNumber: 'TN-REV-INC-2024-EXPIRED',
      certifiedAnnualIncome: 180000,
      issueDate: pastIssueDate,
      issuingAuthority: 'Tahsildar Office, Coimbatore North',
    },
  });

  if (!res6.ok) {
    console.error('❌ Failed to upload outdated cert:', res6.data);
    process.exit(1);
  }
  console.log('✅ Outdated certificate recorded. Status:', res6.data.incomeCertificate.verificationStatus);
  console.log('   Remarks:', res6.data.incomeCertificate.remarks);

  // -------------------------------------------------------------
  // TEST 7: APPLY FOR SCHEME WITH OUTDATED CERTIFICATE (MUST BE RESTRICTED 403)
  // -------------------------------------------------------------
  console.log('\n▶ TEST 7: Attempting Scheme Application with OUTDATED Income Certificate...');
  const res7 = await req('/applications', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: { schemeId: targetScheme._id, submissionNotes: 'Testing with expired cert' },
  });

  if (res7.status === 403 && res7.data.restricted && res7.data.errorType === 'INCOME_CERT_EXPIRED') {
    console.log('✅ PASS: Scheme Application STRICTLY RESTRICTED due to Outdated Certificate (403 Forbidden):');
    console.log('   Restricted:', res7.data.restricted);
    console.log('   Error Type:', res7.data.errorType);
    console.log('   Message:', res7.data.message);
  } else {
    console.error('❌ FAIL: Expected 403 INCOME_CERT_EXPIRED, got:', res7.status, res7.data);
    process.exit(1);
  }

  // -------------------------------------------------------------
  // TEST 8: RENEW INCOME CERTIFICATE (VALID FOR 365 DAYS)
  // -------------------------------------------------------------
  console.log('\n▶ TEST 8: Renewing Income Certificate (Issued Today, valid 365 days)...');
  const todayDate = new Date().toISOString().split('T')[0];
  const res8 = await req('/verification/income-certificate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: {
      certificateNumber: 'TN-REV-INC-2026-RENEWED',
      certifiedAnnualIncome: 180000,
      issueDate: todayDate,
      issuingAuthority: 'Tahsildar Office, Coimbatore North',
    },
  });

  if (!res8.ok) {
    console.error('❌ Failed to renew certificate:', res8.data);
    process.exit(1);
  }
  console.log('✅ Renewed certificate status:', res8.data.incomeCertificate.verificationStatus);
  console.log('   Remaining days:', res8.data.incomeCertificate.remainingDays);

  // -------------------------------------------------------------
  // TEST 9: SUBMIT SCHEME APPLICATION WITH RENEWED 1-YEAR CERTIFICATE
  // -------------------------------------------------------------
  console.log('\n▶ TEST 9: Submitting Scheme Application with RENEWED 1-Year Certificate...');
  const res9 = await req('/applications', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: { schemeId: targetScheme._id, submissionNotes: 'Applying with renewed cert' },
  });

  if (res9.ok && res9.data.application) {
    console.log('✅ PASS: Application submitted successfully to department!');
    console.log('   Application Number:', res9.data.application.applicationNumber);
    console.log('   Status:', res9.data.application.status);
    console.log('   Attached Document:', res9.data.application.uploadedDocuments[0].documentName);
  } else {
    console.error('❌ Application submission failed:', res9.status, res9.data);
    process.exit(1);
  }

  console.log('\n================================================================');
  console.log('🎉 ALL 9 VERIFICATION AND RESTRICTION TESTS PASSED PERFECTLY!');
  console.log('================================================================');
}

runTests().catch((e) => {
  console.error('Test execution fatal error:', e);
  process.exit(1);
});
