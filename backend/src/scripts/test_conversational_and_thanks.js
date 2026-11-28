require('dotenv').config();
const mongoose = require('mongoose');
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
    },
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
  console.log('================================================================');
  console.log('TESTING SATHI CONVERSATIONAL INTELLIGENCE, GREETINGS & THANKS');
  console.log('================================================================\n');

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
    // -----------------------------------------------------------------
    // Test 1: User says "thanks" (English) -> MUST NOT SHOW SCHEMES!
    // -----------------------------------------------------------------
    console.log('\n--- Test 1: User says "thanks" in English ---');
    {
      const data = await executeChat({ message: 'thanks', language: 'en' });
      assert(data && data.success === true, 'SATHI responded successfully');
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "thanks"');
      assert(data.reply.toLowerCase().includes('welcome'), 'Reply expresses gracious welcome');
      assert(data.audioReply.toLowerCase().includes('welcome'), 'Audio reply expresses gracious welcome');
    }

    // -----------------------------------------------------------------
    // Test 2: User says "thank you so much" (English) -> NO SCHEMES!
    // -----------------------------------------------------------------
    console.log('\n--- Test 2: User says "thank you so much" in English ---');
    {
      const data = await executeChat({ message: 'thank you so much', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "thank you so much"');
      assert(data.reply.toLowerCase().includes('welcome'), 'Reply expresses gracious welcome');
    }

    // -----------------------------------------------------------------
    // Test 3: User says "நன்றி" (Tamil) -> MUST NOT SHOW SCHEMES!
    // -----------------------------------------------------------------
    console.log('\n--- Test 3: User says "நன்றி" in Tamil ---');
    {
      const data = await executeChat({ message: 'நன்றி', language: 'ta' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "நன்றி"');
      assert(data.reply.includes('மகிழ்ச்சி') || data.reply.includes('நன்றி'), 'Tamil reply is warm and courteous');
      assert(data.audioReply.includes('மகிழ்ச்சி'), 'Tamil audio is courteous');
    }

    // -----------------------------------------------------------------
    // Test 4: User says "thx" (Typo/Abbreviation) -> NO SCHEMES!
    // -----------------------------------------------------------------
    console.log('\n--- Test 4: User says "thx" ---');
    {
      const data = await executeChat({ message: 'thx', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "thx"');
      assert(data.reply.toLowerCase().includes('welcome'), 'Reply expresses gracious welcome for thx');
    }

    // -----------------------------------------------------------------
    // Test 5: User says "how are you" -> EXACT WELL-BEING ANSWER
    // -----------------------------------------------------------------
    console.log('\n--- Test 5: User says "how are you" ---');
    {
      const data = await executeChat({ message: 'how are you', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "how are you"');
      assert(data.reply.toLowerCase().includes('doing great') || data.reply.toLowerCase().includes('fine'), 'Answers well-being question directly');
      assert(data.audioReply.toLowerCase().includes('doing great'), 'Audio answers well-being question');
    }

    // -----------------------------------------------------------------
    // Test 6: User says "எப்படி இருக்கிறீர்கள்" in Tamil
    // -----------------------------------------------------------------
    console.log('\n--- Test 6: User says "எப்படி இருக்கிறீர்கள்" in Tamil ---');
    {
      const data = await executeChat({ message: 'எப்படி இருக்கிறீர்கள்', language: 'ta' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "எப்படி இருக்கிறீர்கள்"');
      assert(data.reply.includes('நன்றாக உள்ளேன்'), 'Tamil replies "நான் நன்றாக உள்ளேன்"');
    }

    // -----------------------------------------------------------------
    // Test 7: User asks "who are you" / "what is your name"
    // -----------------------------------------------------------------
    console.log('\n--- Test 7: User asks "who are you" ---');
    {
      const data = await executeChat({ message: 'who are you', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "who are you"');
      assert(data.reply.includes('SATHI'), 'Introduces self as SATHI');
      assert(data.reply.includes('SevaSetu'), 'Identifies platform as SevaSetu');
    }

    // -----------------------------------------------------------------
    // Test 8: User asks "what can you do"
    // -----------------------------------------------------------------
    console.log('\n--- Test 8: User asks "what can you do" ---');
    {
      const data = await executeChat({ message: 'what can you do', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "what can you do"');
      assert(data.reply.includes('Eligibility') || data.reply.includes('Capabilities'), 'Lists capabilities');
      assert(data.reply.includes('Voice'), 'Mentions voice assistance');
    }

    // -----------------------------------------------------------------
    // Test 9: User says "bye" / "goodbye"
    // -----------------------------------------------------------------
    console.log('\n--- Test 9: User says "bye" ---');
    {
      const data = await executeChat({ message: 'bye', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "bye"');
      assert(data.reply.toLowerCase().includes('goodbye') || data.reply.toLowerCase().includes('take care'), 'Polite farewell');
    }

    // -----------------------------------------------------------------
    // Test 10: User says "ok" / "super"
    // -----------------------------------------------------------------
    console.log('\n--- Test 10: User says "ok" ---');
    {
      const data = await executeChat({ message: 'ok', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for "ok"');
      assert(data.reply.includes('Glad'), 'Polite acknowledgment');
    }

    // -----------------------------------------------------------------
    // Test 11: User asks "what is helpline number"
    // -----------------------------------------------------------------
    console.log('\n--- Test 11: User asks "what is helpline number" ---');
    {
      const data = await executeChat({ message: 'what is helpline number', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for helpline inquiry');
      assert(data.reply.includes('1800-11-0001') || data.reply.includes('1100'), 'Provides official helpline numbers');
    }

    // -----------------------------------------------------------------
    // Test 12: User asks "is this free"
    // -----------------------------------------------------------------
    console.log('\n--- Test 12: User asks "is this free" ---');
    {
      const data = await executeChat({ message: 'is this free', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT show any schemes for fee inquiry');
      assert(data.reply.includes('Free') || data.reply.includes('completely free'), 'Affirms 100% free public service');
    }

    // -----------------------------------------------------------------
    // Test 13: User asks open question "can you explain weather" (Intent 6 Fallback)
    // -----------------------------------------------------------------
    console.log('\n--- Test 13: User asks open question "can you explain weather" ---');
    {
      const data = await executeChat({ message: 'can you explain weather', language: 'en' });
      assert(!data.matchedSchemes || data.matchedSchemes.length === 0, 'Does NOT dump schemes for non-scheme general questions!');
      assert(data.reply.includes('Regarding your question'), 'Directly addresses what was asked');
    }

    // -----------------------------------------------------------------
    // Test 14: Scheme inquiries STILL properly display schemes!
    // -----------------------------------------------------------------
    console.log('\n--- Test 14: User asks "educational schemes" (Scheme query) ---');
    {
      const data = await executeChat({ message: 'educational schemes', language: 'en' });
      assert(data.matchedSchemes && data.matchedSchemes.length === 8, 'Still displays all 8 schemes when user asks for educational schemes');
      assert(data.reply.includes('1.') && data.reply.includes('8.'), 'Includes numbered list in reply');
    }

  } catch (err) {
    console.error('Fatal test error:', err);
    failed++;
  } finally {
    await mongoose.disconnect();
    console.log('\n================================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
