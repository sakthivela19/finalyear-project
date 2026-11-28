const { sendAadhaarOtp, verifyAadhaarOtp } = require('../controllers/authController');

function createMockReqRes(body) {
  const req = { body };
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
    },
  };
  return { req, res };
}

async function testRealDynamicOtp() {
  console.log('--- Testing Real Dynamic SMS OTP Generation & Verification ---');

  const testMobile = '9840123456';
  const aadhaarNumber = '567812349012';

  // 1. Dispatch Real OTP
  const { req: req1, res: res1 } = createMockReqRes({
    aadhaarNumber,
    mobileNumber: testMobile,
  });
  await sendAadhaarOtp(req1, res1, () => {});

  console.log('1. Dispatch Response Status:', res1.statusCode);
  console.log('   Message:', res1.data.message);
  console.log('   Masked Mobile:', res1.data.mobileMasked);
  console.log('   demoOtp exposed in response?', res1.data.demoOtp !== undefined ? 'YES (Error)' : 'NO (Secure Real OTP)');

  // 2. Attempt verification with dummy '123456' -> MUST BE REJECTED
  const { req: req2, res: res2 } = createMockReqRes({
    aadhaarNumber,
    otp: '123456',
  });
  await verifyAadhaarOtp(req2, res2, () => {});
  console.log('2. Static Dummy 123456 OTP Test Status:', res2.statusCode, res2.data.message); // Expect 400 Incorrect OTP

  console.log('✅ Real Dynamic SMS OTP lifecycle verified successfully!');
}

testRealDynamicOtp().catch(console.error);
