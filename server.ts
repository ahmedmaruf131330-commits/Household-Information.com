import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const MAX_BASE64_LENGTH = 14 * 1024 * 1024; // ~10.5 MB binary

const OCR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    nameBn: { type: 'string' },
    nameEn: { type: 'string' },
    fatherNameBn: { type: 'string' },
    fatherNameEn: { type: 'string' },
    motherNameBn: { type: 'string' },
    motherNameEn: { type: 'string' },
    dateOfBirth: { type: 'string' },
    documentNumber: { type: 'string' },
    confidence: { type: 'number' },
    note: { type: 'string' },
  },
  required: [
    'nameBn',
    'nameEn',
    'fatherNameBn',
    'fatherNameEn',
    'motherNameBn',
    'motherNameEn',
    'dateOfBirth',
    'documentNumber',
    'confidence',
    'note',
  ],
} as const;

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function normalizeDigitsOnly(value: string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  let out = value;
  for (let i = 0; i < bn.length; i += 1) {
    out = out.replaceAll(bn[i], String(i));
  }
  return out.replace(/\D/g, '');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ocr', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'সার্ভার AI স্ক্যান সেবা এই মুহূর্তে কনফিগার করা নেই। অনুগ্রহ করে লোকাল OCR মোড ব্যবহার করুন।',
        });
        return;
      }

      const body = req.body as {
        documentType?: unknown;
        imageBase64?: unknown;
        mimeType?: unknown;
      };

      const documentType =
        body.documentType === 'birth' ? 'birth' : body.documentType === 'nid' ? 'nid' : null;
      if (!documentType) {
        res.status(400).json({ error: 'সঠিক ডকুমেন্টের ধরন নির্বাচন করুন।' });
        return;
      }

      const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

      if (!cleanBase64 || cleanBase64.length > MAX_BASE64_LENGTH) {
        res.status(400).json({ error: 'সঠিক আকারের ছবির ডেটা পাওয়া যায়নি।' });
        return;
      }

      const requestedMime =
        typeof body.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : 'image/jpeg';
      const normalizedMime = requestedMime === 'image/jpg' ? 'image/jpeg' : requestedMime;
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: 'অসমর্থিত ছবির ফরম্যাট। JPG, PNG অথবা WebP ব্যবহার করুন।' });
        return;
      }

      const docInstruction =
        documentType === 'nid'
          ? 'Bangladesh NID card (Smart or Old). Extract: nameBn (নাম), nameEn (Name), fatherNameBn (পিতা/স্বামী), fatherNameEn (transliterate if only Bengali), motherNameBn (মাতা), motherNameEn (transliterate if only Bengali), dateOfBirth (English digits, e.g. 15 Jan 1998), documentNumber (NID 10/13/17 ASCII digits only). Return "" if unreadable.'
          : 'Bangladesh Birth Registration Certificate (BDRIS bilingual or old Bangla/handwritten). Left column is often Bengali, right column English. Ignore registration/issue dates. Extract: nameBn, nameEn, fatherNameBn, fatherNameEn, motherNameBn, motherNameEn (transliterate missing script accurately), dateOfBirth (birth date only, English digits), documentNumber (17-digit BRN, ASCII digits only). Return "" if unreadable.';

      const startedAt = Date.now();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'Fast, accurate OCR extractor for Bangladesh NID cards and Birth Registration Certificates. Keep output strictly minimal JSON. Never invent ID digits. Leave note empty "" unless image is blurry, cropped, or not a valid document (write note in Bengali).',
        input: [
          {
            type: 'image',
            mime_type: normalizedMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: docInstruction,
          },
        ],
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: OCR_RESPONSE_SCHEMA,
        },
      });
      console.log(`OCR ${documentType} completed in ${Date.now() - startedAt}ms`);

      const rawOutput = interaction.output_text?.trim() ?? '';
      const rawJson = rawOutput
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      if (!rawJson) {
        res.status(502).json({
          error: 'ছবি থেকে লেখা শনাক্ত করা যায়নি। স্পষ্ট ও উজ্জ্বল ছবি দিয়ে আবার চেষ্টা করুন।',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'স্ক্যানের ফলাফল প্রক্রিয়া করা যায়নি। আবার চেষ্টা করুন।',
        });
        return;
      }

      const nameBn = sanitizeString(parsed.nameBn, 160);
      const nameEn = sanitizeString(parsed.nameEn, 160).toUpperCase();
      const fatherNameBn = sanitizeString(parsed.fatherNameBn, 160);
      const fatherNameEn = sanitizeString(parsed.fatherNameEn, 160).toUpperCase();
      const motherNameBn = sanitizeString(parsed.motherNameBn, 160);
      const motherNameEn = sanitizeString(parsed.motherNameEn, 160).toUpperCase();
      const dateOfBirth = sanitizeString(parsed.dateOfBirth, 60).toUpperCase();
      const documentNumber = normalizeDigitsOnly(sanitizeString(parsed.documentNumber, 40));

      const rawTextLines = [
        nameBn ? `নাম: ${nameBn}` : '',
        nameEn ? `Name: ${nameEn}` : '',
        fatherNameBn ? `পিতা: ${fatherNameBn}` : '',
        fatherNameEn ? `Father: ${fatherNameEn}` : '',
        motherNameBn ? `মাতা: ${motherNameBn}` : '',
        motherNameEn ? `Mother: ${motherNameEn}` : '',
        dateOfBirth ? `জন্ম তারিখ: ${dateOfBirth}` : '',
        documentNumber ? `নম্বর: ${documentNumber}` : '',
      ].filter(Boolean);

      const result = {
        nameBn,
        nameEn,
        fatherNameBn,
        fatherNameEn,
        motherNameBn,
        motherNameEn,
        dateOfBirth,
        documentNumber,
        rawText: rawTextLines.join('\n'),
        confidence:
          typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
            ? Math.max(0, Math.min(100, Math.round(parsed.confidence)))
            : 90,
        note: sanitizeString(parsed.note, 240),
      };

      res.json(result);
    } catch (error) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      console.error('OCR API error status:', status);

      if (status === 429) {
        res.status(429).json({
          error: 'বর্তমানে অতিরিক্ত অনুরোধের কারণে AI স্ক্যান ব্যস্ত রয়েছে। কিছুক্ষণ পর চেষ্টা করুন অথবা লোকাল OCR মোড ব্যবহার করুন।',
        });
        return;
      }

      if (status === 400 || status === 403) {
        res.status(502).json({
          error: 'AI স্ক্যান সেবায় সাময়িক সমস্যা হয়েছে। Settings > Secrets প্যানেল যাচাই করুন অথবা লোকাল OCR মোড ব্যবহার করুন।',
        });
        return;
      }

      res.status(500).json({
        error: 'ডকুমেন্ট স্ক্যান করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
