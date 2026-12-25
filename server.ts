import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const TTS_VOICE = 'Charon';
const TTS_LANGUAGE = 'ar-EG';
const TTS_STYLE =
  'Warm, calm, dignified authentic Egyptian Arabic speaker (صوت مصري عربي أصيل دافئ ووقور وواضح). Read like a gentle Egyptian scholar explaining a daily Quranic reflection aloud to a listener—natural human intonation, serene pace, warm clarity, gentle pauses between sections, never robotic or rushed.';

const MAX_CACHE_ENTRIES = 64;
const MAX_TEXT_LENGTH = 2000;
const CARD_ID_REGEX = /^[a-z0-9-]{1,64}$/i;

// In-memory LRU audio cache so repeated playback of any card is instantaneous.
const audioCache = new Map<string, Buffer>();
const inFlightRequests = new Map<string, Promise<Buffer>>();

// Simple per-IP rate limiter for uncached TTS generations (30 req / minute).
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function sanitizeNarrationText(raw: string): string {
  // Remove control characters and normalize excessive whitespace while preserving Arabic text & diacritics.
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[﴿﴾]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getCacheKey(cardId: string, text: string): string {
  return crypto
    .createHash('sha256')
    .update(`${TTS_MODEL}|${TTS_LANGUAGE}|${TTS_VOICE}|${cardId}|${text}`)
    .digest('hex');
}

function setCache(key: string, buffer: Buffer): void {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, buffer);
}

async function generateEgyptianNarration(text: string): Promise<Buffer> {
  const interaction = await audioAi.interactions.create({
    model: TTS_MODEL,
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style: TTS_STYLE,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: TTS_LANGUAGE,
          voice: TTS_VOICE,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('لم يصل صوت من خدمة القراءة الصوتية.');
  }

  // Unary default for Gemini 3.8 TTS is a complete WAV file (audio/wav, 24kHz, mono, 16-bit).
  return Buffer.from(audio.data, 'base64');
}

function mapUpstreamError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 502,
      message: 'مفتاح الخدمة الصوتية غير صالح أو غير مفعّل. يرجى مراجعة الإعدادات في لوحة الأسرار.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'تم بلوغ الحد المؤقت لتوليد الصوت حالياً. يرجى المحاولة بعد قليل.',
    };
  }
  return {
    status: 502,
    message: 'تعذر توليد القراءة الصوتية للشرح حالياً. يرجى المحاولة مرة أخرى.',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'خدمة القراءة الصوتية للشرح غير مهيأة حالياً. يرجى التأكد من تفعيل مفتاح الخدمة في الإعدادات.',
        });
        return;
      }

      const body = req.body as { cardId?: unknown; text?: unknown } | undefined;
      const rawCardId = typeof body?.cardId === 'string' ? body.cardId.trim() : '';
      const rawText = typeof body?.text === 'string' ? body.text : '';

      if (!CARD_ID_REGEX.test(rawCardId)) {
        res.status(400).json({ error: 'معرّف البطاقة غير صالح.' });
        return;
      }

      const narrationText = sanitizeNarrationText(rawText);
      if (!narrationText || narrationText.length > MAX_TEXT_LENGTH) {
        res.status(400).json({ error: 'نص الشرح فارغ أو أطول من الحد المسموح به.' });
        return;
      }

      const cacheKey = getCacheKey(rawCardId, narrationText);
      const cached = audioCache.get(cacheKey);
      if (cached) {
        // Refresh LRU order
        setCache(cacheKey, cached);
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'private, max-age=86400');
        res.setHeader('X-Audio-Cache', 'HIT');
        res.send(cached);
        return;
      }

      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(clientIp)) {
        res.status(429).json({
          error: 'عدد طلبات القراءة الصوتية مرتفع خلال دقيقة واحدة. يرجى الانتظار قليلاً ثم المحاولة.',
        });
        return;
      }

      let pending = inFlightRequests.get(cacheKey);
      if (!pending) {
        pending = generateEgyptianNarration(narrationText);
        inFlightRequests.set(cacheKey, pending);
      }

      let wavBuffer: Buffer;
      try {
        wavBuffer = await pending;
      } finally {
        inFlightRequests.delete(cacheKey);
      }

      setCache(cacheKey, wavBuffer);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.setHeader('X-Audio-Cache', 'MISS');
      res.send(wavBuffer);
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8 injects a default HMR WebSocket target (port 24678) in middlewareMode even when ws/hmr are false.
    // Skip only the socket connect call so all Vite client helpers (CSS/React Refresh) stay intact without console errors.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const patched = transformed.code.replace(
          'await wsTransport.connect(handlers);',
          'return;'
        );
        res.setHeader('Cache-Control', 'no-store');
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Khawater server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
