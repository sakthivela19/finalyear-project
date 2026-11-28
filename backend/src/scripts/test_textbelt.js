const https = require('https');

function sendTextBelt(phoneNumber, message) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      phone: phoneNumber,
      message: message,
      key: 'textbelt',
    });

    const options = {
      hostname: 'textbelt.com',
      port: 443,
      path: '/text',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// Test Textbelt
sendTextBelt('+919876543210', 'Test SevaSetu OTP: 123456')
  .then(res => console.log('TextBelt Response:', res))
  .catch(err => console.error('TextBelt Error:', err));
