import msedgePkg from 'msedge-tts';

const { MsEdgeTTS, OUTPUT_FORMAT } = msedgePkg;

const VOICE_MAP = {
  male: 'ar-EG-ShakirNeural',
  female: 'ar-EG-SalmaNeural',
};

const MAX_CHUNK_LENGTH = 1400;
const MAX_TOTAL_LENGTH = 12000;
const MAX_CHUNKS = 10;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_SYNTHESIS_ATTEMPTS = 3;

// msedge-tts 2.1.1 manages Sec-MS-GEC v2 internally and does not expose a Chromium version override option.
// Read and validate EDGE_CHROMIUM_VERSION from env when configured for Vercel diagnostic visibility.
function getConfiguredEdgeVersion() {
  const raw = typeof process.env.EDGE_CHROMIUM_VERSION === 'string'
    ? process.env.EDGE_CHROMIUM_VERSION.trim()
    : '';
  return /^\d+\.\d+\.\d+\.\d+$/.test(raw) ? raw : '';
}

// Simple in-memory per-IP rate limiter (best-effort on serverless warm instances)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    if (rateBuckets.size > 500) {
      for (const [key, entry] of rateBuckets.entries()) {
        if (now > entry.resetAt) rateBuckets.delete(key);
      }
    }
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function sanitizeText(raw) {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[﴿﴾]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function splitTextIntoChunks(text, maxLength = MAX_CHUNK_LENGTH) {
  if (text.length <= maxLength) {
    return [text];
  }

  const sentences = text.split(/(?<=[.!؟?،؛:\n])\s+/);
  const chunks = [];
  let current = '';

  const pushOversized = (segment) => {
    const words = segment.split(/\s+/);
    let part = '';
    for (const word of words) {
      if (!word) continue;
      if (word.length > maxLength) {
        if (part) {
          chunks.push(part);
          part = '';
        }
        for (let i = 0; i < word.length; i += maxLength) {
          chunks.push(word.slice(i, i + maxLength));
        }
        continue;
      }
      const candidate = part ? `${part} ${word}` : word;
      if (candidate.length <= maxLength) {
        part = candidate;
      } else {
        if (part) chunks.push(part);
        part = word;
      }
    }
    if (part) chunks.push(part);
  };

  for (const sentence of sentences) {
    const piece = sentence.trim();
    if (!piece) continue;
    const candidate = current ? `${current} ${piece}` : piece;
    if (candidate.length <= maxLength) {
      current = candidate;
    } else {
      if (current) {
        chunks.push(current);
        current = '';
      }
      if (piece.length <= maxLength) {
        current = piece;
      } else {
        pushOversized(piece);
      }
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.reject(new Error('INVALID_JSON'));
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return Promise.resolve(JSON.parse(req.body.toString('utf8')));
    } catch {
      return Promise.reject(new Error('INVALID_JSON'));
    }
  }

  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const parts = [];

    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      parts.push(buf);
    });

    req.on('end', () => {
      if (parts.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(parts).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', () => reject(new Error('BODY_READ_ERROR')));
  });
}

function synthesizeChunk(tts, chunk) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const audioParts = [];

    const finishError = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(audioParts));
    };

    const { audioStream } = tts.toStream(escapeXml(chunk));
    audioStream.on('data', (data) => {
      if (Buffer.isBuffer(data)) {
        audioParts.push(data);
      } else if (data instanceof Uint8Array) {
        audioParts.push(Buffer.from(data));
      }
    });
    audioStream.on('error', finishError);
    audioStream.on('end', finishSuccess);
    audioStream.on('close', finishSuccess);
  });
}

async function runSynthesisAttempt(voiceName, chunks) {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 10000,
    synthesisTimeoutMs: 20000,
  });

  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
      voiceLocale: 'ar-EG',
    });

    const buffers = [];
    for (const chunk of chunks) {
      const part = await synthesizeChunk(tts, chunk);
      if (part.length > 0) {
        buffers.push(part);
      }
    }

    const combined = Buffer.concat(buffers);
    if (combined.length === 0) {
      throw new Error('EMPTY_AUDIO');
    }
    return combined;
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore socket close errors during cleanup
    }
  }
}

export async function synthesizeEgyptianSpeech(text, gender) {
  const voiceName = VOICE_MAP[gender];
  const chunks = splitTextIntoChunks(text, MAX_CHUNK_LENGTH);

  if (chunks.length === 0 || chunks.length > MAX_CHUNKS) {
    const err = new Error('TEXT_TOO_LONG');
    err.statusCode = 400;
    throw err;
  }

  let lastError;
  for (let attempt = 1; attempt <= MAX_SYNTHESIS_ATTEMPTS; attempt += 1) {
    try {
      return await runSynthesisAttempt(voiceName, chunks);
    } catch (err) {
      lastError = err;
      if (attempt < MAX_SYNTHESIS_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
  }

  throw lastError;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: 'عدد طلبات القراءة الصوتية مرتفع حالياً. يرجى المحاولة بعد قليل.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err?.message === 'PAYLOAD_TOO_LARGE') {
      return res.status(413).json({ error: 'حجم الطلب أكبر من الحد المسموح به.' });
    }
    return res.status(400).json({ error: 'صيغة الطلب غير صالحة.' });
  }

  const rawText = typeof body?.text === 'string' ? body.text : '';
  const text = sanitizeText(rawText);

  if (!text) {
    return res.status(400).json({ error: 'نص التفسير مطلوب.' });
  }

  if (text.length > MAX_TOTAL_LENGTH) {
    return res.status(400).json({ error: 'نص التفسير أطول من الحد المسموح به.' });
  }

  let gender = 'male';
  if (body?.gender !== undefined && body?.gender !== null && body?.gender !== '') {
    if (body.gender !== 'male' && body.gender !== 'female') {
      return res.status(400).json({ error: 'قيمة الصوت غير صالحة.' });
    }
    gender = body.gender;
  }

  try {
    const audioBuffer = await synthesizeEgyptianSpeech(text, gender);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', String(audioBuffer.length));
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.status(200).send(audioBuffer);
  } catch (err) {
    if (err?.statusCode === 400) {
      return res.status(400).json({ error: 'نص التفسير أطول من الحد المسموح به.' });
    }
    const detail = err instanceof Error ? err.message : 'Unknown TTS synthesis error';
    const edgeChromiumVersion = getConfiguredEdgeVersion() || undefined;
    console.error('[api/tts] synthesis failed:', {
      voice: VOICE_MAP[gender],
      textLength: text.length,
      edgeChromiumVersion,
      error: detail,
    });
    return res.status(500).json({
      error: 'تعذر توليد الصوت المصري حالياً.',
      code: 'TTS_SYNTHESIS_FAILED',
    });
  }
}
