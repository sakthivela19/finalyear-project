require('dotenv').config();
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

async function testFast2SMS() {
  console.log('--- Testing Fast2SMS Live Carrier Dispatch with provided API Key ---');

  const testMobile = '9840123456';
  const aadhaarNumber = '567812349012';

  const { req, res } = createMockReqRes({
    aadhaarNumber,
    mobileNumber: testMobile,
  });

  await sendAadhaarOtp(req, res, () => {});

  console.log('Response Status:', res.statusCode);
  console.log('Message:', res.data.message);
  console.log('Provider:', res.data.smsProvider);
  console.log('Live Carrier Flag:', res.data.isLiveCarrier);
}

testFast2SMS().catch(console.error);
