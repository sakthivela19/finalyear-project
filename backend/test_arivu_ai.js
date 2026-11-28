const assert = require('assert');
const { handleArivuChat, handleSathiChat } = require('./src/controllers/arivuController');

function createMockRes() {
  return {
    statusCode: 200,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.data = payload;
      return this;
    },
  };
}

async function testArivuAI() {
  console.log('================================================================');
  console.log('ARIVU AI (அறிவு AI): ROLE-BASED INTELLIGENCE & REBRANDING TEST');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function runCheck(testName, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ [PASS] ${testName}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ [FAIL] ${testName}: ${err.message}`);
    }
  }

  // TEST 1: Rebranding & Backward-compatibility
  console.log('[SUITE 1] Arivu AI Identity & Backward Compatibility');
  {
    const req = {
      body: { message: 'who are you', language: 'en' },
      headers: {},
    };
    const res = createMockRes();
    await handleArivuChat(req, res);

    runCheck('Response sender is ARIVU', () => {
      assert.strictEqual(res.data.sender, 'ARIVU');
    });

    runCheck('Response identifies as ARIVU AI', () => {
      assert(res.data.reply.includes('ARIVU AI') || res.data.reply.includes('ARIVU'));
    });

    // Test handleSathiChat alias
    const sathiRes = createMockRes();
    await handleSathiChat(req, sathiRes);
    runCheck('handleSathiChat alias successfully routes to ARIVU handler', () => {
      assert.strictEqual(sathiRes.data.sender, 'ARIVU');
      assert(sathiRes.data.reply.includes('ARIVU'));
    });

    // Test Tamil identity
    const taReq = {
      body: { message: 'யார் நீ', language: 'ta' },
      headers: {},
    };
    const taRes = createMockRes();
    await handleArivuChat(taReq, taRes);
    runCheck('Tamil identity identifies as அறிவு AI (ARIVU AI)', () => {
      assert(taRes.data.reply.includes('அறிவு') && taRes.data.reply.includes('ARIVU'));
    });
  }

  // TEST 2: Admin Login Specialization
  console.log('\n[SUITE 2] Admin Login Intelligence & Safeguards');
  {
    // Admin Identity query
    const adminReq = {
      body: {
        message: 'who are you',
        language: 'en',
        userProfile: { role: 'admin', name: 'District Collector' },
      },
      headers: {},
    };
    const adminRes = createMockRes();
    await handleArivuChat(adminReq, adminRes);

    runCheck('Admin receives Executive Governance Copilot greeting', () => {
      assert(adminRes.data.reply.includes('Executive Governance Copilot') || adminRes.data.reply.includes('Chief Administrator'));
      assert(adminRes.data.suggestions.includes('Review Applications') || adminRes.data.suggestions.includes('Verify Certificates'));
    });

    // Admin asks for personal schemes (STRICT GUARD)
    const adminSchemeReq = {
      body: {
        message: 'suggest my eligible schemes for me',
        language: 'en',
        userProfile: { role: 'admin' },
      },
      headers: {},
    };
    const adminSchemeRes = createMockRes();
    await handleArivuChat(adminSchemeReq, adminSchemeRes);

    runCheck('Admin is NEVER given personal scheme cards (matchedSchemes is empty)', () => {
      assert.strictEqual(adminSchemeRes.data.matchedSchemes.length, 0);
    });

    runCheck('Admin is informed that personal scheme cards are for citizens only', () => {
      assert(adminSchemeRes.data.reply.includes('Chief Administrator Account Notice'));
      assert.strictEqual(adminSchemeRes.data.action.payload.path, '/admin?tab=overview&section=eligible-citizens');
    });

    // Admin asks to verify certificates
    const adminCertReq = {
      body: {
        message: 'how to verify and authenticate citizen certificates',
        language: 'en',
        userProfile: { role: 'admin' },
      },
      headers: {},
    };
    const adminCertRes = createMockRes();
    await handleArivuChat(adminCertReq, adminCertRes);

    runCheck('Admin certificate query directs to /admin?tab=certificates', () => {
      assert.strictEqual(adminCertRes.data.action.payload.path, '/admin?tab=certificates');
      assert(adminCertRes.data.reply.includes('Revenue Certificate') || adminCertRes.data.reply.includes('Verification Hub'));
    });

    // Admin asks for statistics / breakdown
    const adminStatsReq = {
      body: {
        message: 'system statistics and citizen breakdown overview',
        language: 'en',
        userProfile: { role: 'admin' },
      },
      headers: {},
    };
    const adminStatsRes = createMockRes();
    await handleArivuChat(adminStatsReq, adminStatsRes);

    runCheck('Admin statistics query returns category breakdown', () => {
      assert.strictEqual(adminStatsRes.data.action.payload.path, '/admin?tab=overview&section=eligible-citizens');
      assert(adminStatsRes.data.reply.includes('Farmers') || adminStatsRes.data.reply.includes('Students') || adminStatsRes.data.reply.includes('Registered Citizens'));
    });
  }

  // TEST 3: Citizen Category-Conditional Training
  console.log('\n[SUITE 3] Citizen Category-Conditional Certificate Advisory');
  {
    // Farmer asking about certificates
    const farmerReq = {
      body: {
        message: 'what certificates and documents do i need to upload',
        language: 'en',
        userProfile: { role: 'citizen', occupation: 'farmer', category: 'farmer', name: 'Murugan' },
      },
      headers: {},
    };
    const farmerRes = createMockRes();
    await handleArivuChat(farmerReq, farmerRes);

    runCheck('Farmer is advised on mandatory Land Patta / Chitta', () => {
      assert(farmerRes.data.reply.includes('Land Patta') || farmerRes.data.reply.includes('Patta'));
    });

    runCheck('Farmer is exempted from Student ID / Marksheet', () => {
      assert(farmerRes.data.reply.includes('NOT required') || farmerRes.data.reply.includes('Exempted'));
    });

    runCheck('Farmer certificate inquiry navigates to /verification', () => {
      assert.strictEqual(farmerRes.data.action.payload.path, '/verification');
    });

    // Student asking about certificates
    const studentReq = {
      body: {
        message: 'what certificates do i need to verify for scholarships',
        language: 'en',
        userProfile: { role: 'citizen', occupation: 'student', category: 'student', name: 'Ananya' },
      },
      headers: {},
    };
    const studentRes = createMockRes();
    await handleArivuChat(studentReq, studentRes);

    runCheck('Student is advised on College Student ID and Marksheet (60% / 70%)', () => {
      assert(studentRes.data.reply.includes('College Student ID') || studentRes.data.reply.includes('Marksheet'));
    });

    runCheck('Student is exempted from Land Patta', () => {
      assert(studentRes.data.reply.includes('NOT required') || farmerRes.data.reply.includes('Exempted'));
    });

    // Artisan / Weaver asking about certificates
    const weaverReq = {
      body: {
        message: 'what documents are required for my weaver business loan',
        language: 'en',
        userProfile: { role: 'citizen', occupation: 'weaver', category: 'artisan', name: 'Kavitha' },
      },
      headers: {},
    };
    const weaverRes = createMockRes();
    await handleArivuChat(weaverReq, weaverRes);

    runCheck('Weaver is advised that Land Patta and Student ID are NEVER demanded', () => {
      assert(weaverRes.data.reply.includes('NEVER demanded') || weaverRes.data.reply.includes('Exempted') || weaverRes.data.reply.includes('Artisan'));
    });

    // Anti-forgery Aadhaar notification
    runCheck('Aadhaar anti-forgery protection is clearly communicated to citizens', () => {
      assert(farmerRes.data.reply.includes('Aadhaar') && (farmerRes.data.reply.includes('Anti-Forgery') || farmerRes.data.reply.includes('mismatch')));
    });
  }

  console.log('\n================================================================');
  console.log(`SUMMARY: ${passed}/${total} ASSERTIONS PASSED (${((passed / total) * 100).toFixed(1)}%)`);
  console.log('================================================================');

  if (passed === total) {
    console.log('\n🎉 ALL ARIVU AI REBRANDING & ROLE TRAINING TESTS PASSED PERFECTLY!');
  } else {
    process.exit(1);
  }
}

testArivuAI().catch((e) => {
  console.error('Test execution error:', e);
  process.exit(1);
});
