const express = require('express');
const https = require('https');

const router = express.Router();

// Simple in-memory cache to store generated MP3 audio buffers for fast repeated playback
const audioCache = new Map();
const MAX_CACHE_ITEMS = 100;

/**
 * Split text into readable chunks under maxLen characters (preserving sentence boundaries)
 */
function splitTextIntoChunks(text, maxLen = 180) {
  if (!text) return [];
  // Split along sentence endings or punctuation
  const sentences = text.split(/([.!?।\n]+)/);
  const chunks = [];
  let current = '';

  for (const part of sentences) {
    if ((current + part).length <= maxLen) {
      current += part;
    } else {
      if (current.trim()) chunks.push(current.trim());
      if (part.length <= maxLen) {
        current = part;
      } else {
        // Fallback for long strings without punctuation
        for (let i = 0; i < part.length; i += maxLen) {
          chunks.push(part.slice(i, i + maxLen).trim());
        }
        current = '';
      }
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks.filter((c) => c.length > 0);
}

/**
 * Fetch a single audio chunk from Google Translate TTS
 */
function fetchTtsChunk(chunk, lang = 'ta') {
  return new Promise((resolve, reject) => {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
      chunk
    )}&tl=${lang}&client=tw-ob`;

    const req = https.get(
      url,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          return reject(new Error(`Google TTS request failed with status: ${res.statusCode}`));
        }

        const buffers = [];
        res.on('data', (d) => buffers.push(d));
        res.on('end', () => resolve(Buffer.concat(buffers)));
        res.on('error', reject);
      }
    );

    req.on('error', reject);
    req.setTimeout(8000, () => {
      req.destroy();
      reject(new Error('Google TTS request timed out'));
    });
  });
}

/**
 * GET /api/tts?text=...&lang=ta
 * Returns MP3 audio stream for the given text and language (ta or en)
 */
router.get('/', async (req, res) => {
  try {
    const text = (req.query.text || '').trim();
    const lang = (req.query.lang || 'ta').toLowerCase() === 'en' ? 'en' : 'ta';

    if (!text) {
      return res.status(400).json({ error: 'Text query parameter is required' });
    }

    const cacheKey = `${lang}:${text}`;
    if (audioCache.has(cacheKey)) {
      const cachedBuffer = audioCache.get(cacheKey);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', cachedBuffer.length);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(cachedBuffer);
    }

    const chunks = splitTextIntoChunks(text, 180);
    if (chunks.length === 0) {
      return res.status(400).json({ error: 'No valid text to speak' });
    }

    // Fetch audio chunks in sequence to maintain order
    const audioBuffers = [];
    for (const chunk of chunks) {
      const buffer = await fetchTtsChunk(chunk, lang);
      audioBuffers.push(buffer);
    }

    const completeAudio = Buffer.concat(audioBuffers);

    // Save in cache (manage cache size)
    if (audioCache.size >= MAX_CACHE_ITEMS) {
      const firstKey = audioCache.keys().next().value;
      audioCache.delete(firstKey);
    }
    audioCache.set(cacheKey, completeAudio);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', completeAudio.length);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(completeAudio);
  } catch (error) {
    console.error('[TTS Service Error]:', error.message);
    return res.status(502).json({
      error: 'Text-to-speech synthesis failed',
      details: error.message,
    });
  }
});

module.exports = router;
