import { createWorker, type Worker } from 'tesseract.js';
import type { DocumentType, ExtractedDocData, OcrProgressState } from '../types.ts';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toEnglishDigits(input: string): string {
  let out = input;
  for (let i = 0; i < BENGALI_DIGITS.length; i += 1) {
    out = out.replaceAll(BENGALI_DIGITS[i], String(i));
  }
  return out;
}

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

function containsBengali(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

/**
 * Prepare a crisp upright color JPEG for server-side Vision AI OCR.
 * Preserves color and fine Bengali glyph strokes so watermarks don't confuse recognition.
 */
async function prepareImageForVisionAi(
  imageDataUrl: string,
  rotationDeg: number
): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const radians = ((rotationDeg % 360) * Math.PI) / 180;
        const swapAxes = Math.abs(rotationDeg % 180) === 90;
        const baseW = swapAxes ? img.height : img.width;
        const baseH = swapAxes ? img.width : img.height;

        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(baseW, baseH, 1));
        const targetW = Math.round(baseW * scale);
        const targetH = Math.round(baseH * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const fallback = imageDataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
          resolve({ base64: fallback, mimeType: 'image/jpeg' });
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.save();
        ctx.translate(targetW / 2, targetH / 2);
        ctx.rotate(radians);
        ctx.drawImage(
          img,
          -Math.round(img.width * scale) / 2,
          -Math.round(img.height * scale) / 2,
          Math.round(img.width * scale),
          Math.round(img.height * scale)
        );
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
        resolve({ base64, mimeType: 'image/jpeg' });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('ছবিটি প্রস্তুত করা যায়নি।'));
    img.src = imageDataUrl;
  });
}

/**
 * Gentle canvas preprocessing for offline Tesseract.js OCR.
 * Avoids harsh binarization that turns NID guilloche watermarks into dark noise.
 */
export async function preprocessImageForOcr(
  imageDataUrl: string,
  rotationDeg: number,
  enhanceContrast: boolean
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const radians = ((rotationDeg % 360) * Math.PI) / 180;
        const swapAxes = Math.abs(rotationDeg % 180) === 90;
        const baseW = swapAxes ? img.height : img.width;
        const baseH = swapAxes ? img.width : img.height;

        let scale = 1;
        if (baseW < 1400) scale = Math.min(2.2, 1600 / Math.max(baseW, 1));
        if (baseW * scale > 2400) scale = 2400 / Math.max(baseW, 1);

        const targetW = Math.round(baseW * scale);
        const targetH = Math.round(baseH * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);

        ctx.save();
        ctx.translate(targetW / 2, targetH / 2);
        ctx.rotate(radians);
        ctx.drawImage(
          img,
          -Math.round(img.width * scale) / 2,
          -Math.round(img.height * scale) / 2,
          Math.round(img.width * scale),
          Math.round(img.height * scale)
        );
        ctx.restore();

        if (enhanceContrast) {
          const imageData = ctx.getImageData(0, 0, targetW, targetH);
          const pixels = imageData.data;

          // Gentle grayscale + mild linear stretch (preserves thin Bengali vowel signs)
          let minLum = 255;
          let maxLum = 0;
          for (let i = 0; i < pixels.length; i += 16) {
            const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
            if (lum < minLum) minLum = lum;
            if (lum > maxLum) maxLum = lum;
          }
          const span = Math.max(maxLum - minLum, 60);
          for (let i = 0; i < pixels.length; i += 4) {
            const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
            const val = Math.max(0, Math.min(255, ((lum - minLum) / span) * 255));
            pixels[i] = val;
            pixels[i + 1] = val;
            pixels[i + 2] = val;
          }
          ctx.putImageData(imageData, 0, 0);
        }

        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('ছবিটি প্রসেস করা যায়নি।'));
    img.src = imageDataUrl;
  });
}

function cleanValue(raw: string): string {
  return raw
    .replace(/^[\s:：;|•·.,\-_=]+/, '')
    .replace(/[\s:：;|•·_=]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isLikelyLabelLine(line: string): boolean {
  const lower = line.toLowerCase();
  return (
    /(^|\s)(নাম|পিতা|পিতার|মাতা|মাতার|স্বামী|স্বামীর|জন্ম|এনআইডি|আইডি|ঠিকানা|রক্তের|লিঙ্গ)/.test(line) ||
    /(^|\s)(name|father|mother|spouse|husband|date of birth|dob|nid|id no|birth reg|registration|sex|gender|address|nationality|government|bangladesh)/.test(
      lower
    )
  );
}

function findLabeledValue(lines: string[], labelPatterns: RegExp[]): string {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const pattern of labelPatterns) {
      const match = line.match(pattern);
      if (match) {
        const inlineCandidate = cleanValue(match[1] ?? '');
        if (inlineCandidate.length >= 2 && !/^(name|নাম)$/i.test(inlineCandidate)) {
          return inlineCandidate;
        }
        const nextLine = lines[i + 1];
        if (nextLine && !isLikelyLabelLine(nextLine)) {
          const cleanedNext = cleanValue(nextLine);
          if (cleanedNext.length >= 2) {
            return cleanedNext;
          }
        }
      }
    }
  }
  return '';
}

function extractDateOfBirth(text: string, lines: string[]): string {
  const normalized = toEnglishDigits(text);
  const dobLine = lines.find((l) =>
    /(date of birth|dob|birth\s*date|জন্ম\s*তারিখ|জন্মতারিখ)/i.test(l)
  );
  const searchTargets = dobLine ? [toEnglishDigits(dobLine), normalized] : [normalized];

  const datePatterns = [
    /\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{4})\b/i,
    /\b(\d{1,2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*((?:19|20)\d{2})\b/,
    /\b((?:19|20)\d{2})\s*[/\-.]\s*(\d{1,2})\s*[/\-.]\s*(\d{1,2})\b/,
  ];

  for (const target of searchTargets) {
    for (const pattern of datePatterns) {
      const m = target.match(pattern);
      if (m) {
        return cleanValue(m[0]);
      }
    }
  }
  return '';
}

function extractDocumentNumber(text: string, docType: DocumentType): string {
  const normalized = toEnglishDigits(text);

  if (docType === 'birth') {
    const labelMatch = normalized.match(
      /(?:birth\s*registration\s*(?:no|number)?|reg(?:istration)?\s*(?:no|number)?|brn|জন্ম\s*নিবন্ধন\s*(?:নম্বর|নং)?)\s*[:：.\-]?\s*((?:\d[\s\-]*){15,19})/i
    );
    if (labelMatch?.[1]) {
      const digitsOnly = labelMatch[1].replace(/\D/g, '');
      if (digitsOnly.length >= 17) return digitsOnly.slice(0, 17);
    }

    const groupedMatches = normalized.match(/(?:\d[\s\-]*){17}/g) ?? [];
    for (const cand of groupedMatches) {
      const digits = cand.replace(/\D/g, '');
      if (digits.length === 17 && (digits.startsWith('19') || digits.startsWith('20'))) {
        return digits;
      }
    }
    const firstMatch = groupedMatches[0];
    if (firstMatch) {
      const digits = firstMatch.replace(/\D/g, '');
      if (digits.length === 17) return digits;
    }
    return '';
  }

  const nidLabelMatch = normalized.match(
    /(?:nid\s*(?:no|number)?|id\s*(?:no|number)?|জাতীয়\s*পরিচয়\s*পত্র\s*(?:নম্বর|নং)?|জাতীয়\s*পরিচয়\s*পত্র\s*(?:নম্বর|নং)?|এনআইডি\s*(?:নম্বর|নং)?)\s*[:：.\-]?\s*((?:\d[\s\-]*){10,17})/i
  );
  if (nidLabelMatch?.[1]) {
    const digitsOnly = nidLabelMatch[1].replace(/\D/g, '');
    if (digitsOnly.length === 17 || digitsOnly.length === 13 || digitsOnly.length === 10) {
      return digitsOnly;
    }
    if (digitsOnly.length > 10) {
      return digitsOnly.slice(0, digitsOnly.length >= 17 ? 17 : digitsOnly.length >= 13 ? 13 : 10);
    }
  }

  const allRuns = normalized
    .replace(/(\d)[\s\-]+(?=\d)/g, '$1')
    .match(/\b\d{10,17}\b/g);

  if (allRuns && allRuns.length > 0) {
    return (
      allRuns.find((n) => n.length === 17) ??
      allRuns.find((n) => n.length === 13) ??
      allRuns.find((n) => n.length === 10) ??
      allRuns[0]
    );
  }
  return '';
}

export function parseDocumentText(rawText: string, docType: DocumentType): ExtractedDocData {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => cleanValue(line))
    .filter((line) => line.length >= 2);

  const nameBn = findLabeledValue(lines, [
    /^(?:পূর্ণ\s*নাম|নাম|নিবন্ধিত\s*ব্যক্তির\s*নাম)\s*[:：.\-]?\s*(.+)$/,
  ]);
  const nameEn = findLabeledValue(lines, [/^(?:full\s*name|name)\s*[:：.\-]?\s*(.+)$/i]);

  const rawFather = findLabeledValue(lines, [
    /(?:পিতার\s*নাম|পিতা|বাবার\s*নাম|স্বামীর\s*নাম|স্বামী)\s*[:：.\-]?\s*(.+)$/,
  ]);
  const rawFatherEn = findLabeledValue(lines, [
    /(?:father'?s?\s*name|father|husband'?s?\s*name|spouse)\s*[:：.\-]?\s*(.+)$/i,
  ]);

  const rawMother = findLabeledValue(lines, [/(?:মাতার\s*নাম|মাতা|মায়ের\s*নাম)\s*[:：.\-]?\s*(.+)$/]);
  const rawMotherEn = findLabeledValue(lines, [/(?:mother'?s?\s*name|mother)\s*[:：.\-]?\s*(.+)$/i]);

  const fatherNameBn = containsBengali(rawFather) ? rawFather : '';
  const fatherNameEn = (rawFatherEn || (!containsBengali(rawFather) ? rawFather : '')).toUpperCase();

  const motherNameBn = containsBengali(rawMother) ? rawMother : '';
  const motherNameEn = (rawMotherEn || (!containsBengali(rawMother) ? rawMother : '')).toUpperCase();

  return {
    nameBn: containsBengali(nameBn) ? nameBn : '',
    nameEn: nameEn && !containsBengali(nameEn) ? nameEn.toUpperCase() : '',
    fatherNameBn,
    fatherNameEn,
    motherNameBn,
    motherNameEn,
    dateOfBirth: extractDateOfBirth(rawText, lines).toUpperCase(),
    documentNumber: extractDocumentNumber(rawText, docType),
  };
}

export interface RunOcrOptions {
  imageDataUrl: string;
  documentType: DocumentType;
  rotationDeg?: number;
  enhanceContrast?: boolean;
  onProgress: (state: OcrProgressState) => void;
  signal?: AbortSignal;
}

export interface RunOcrResult {
  rawText: string;
  extracted: ExtractedDocData;
  confidence: number;
  note?: string;
}

/**
 * High-accuracy server-side AI Vision OCR via /api/ocr.
 * Accurately reads real Bangladesh NID cards & Birth Certificates in both Bengali & English.
 */
export async function runSmartAiOcr({
  imageDataUrl,
  documentType,
  rotationDeg = 0,
  onProgress,
  signal,
}: RunOcrOptions): Promise<RunOcrResult> {
  if (signal?.aborted) {
    throw new Error('স্ক্যান বাতিল করা হয়েছে।');
  }

  onProgress({
    isScanning: true,
    stage: 'preparing',
    progress: 12,
    statusMessage: 'ছবি প্রস্তুত করা হচ্ছে...',
  });

  const { base64, mimeType } = await prepareImageForVisionAi(imageDataUrl, rotationDeg);

  if (signal?.aborted) {
    throw new Error('স্ক্যান বাতিল করা হয়েছে।');
  }

  onProgress({
    isScanning: true,
    stage: 'recognizing',
    progress: 26,
    statusMessage: 'দ্রুত স্ক্যানের জন্য ছবি পাঠানো হচ্ছে...',
  });

  // Smooth real-time visual step while awaiting the fast vision response
  let currentPct = 26;
  const progressTimer = window.setInterval(() => {
    if (signal?.aborted) return;
    if (currentPct < 88) {
      currentPct = Math.min(88, currentPct + (currentPct < 60 ? 12 : 5));
      onProgress({
        isScanning: true,
        stage: currentPct > 65 ? 'parsing' : 'recognizing',
        progress: currentPct,
        statusMessage:
          currentPct > 65
            ? 'বাংলা ও ইংরেজি তথ্য সাজানো হচ্ছে...'
            : 'ডকুমেন্টের লেখা শনাক্ত করা হচ্ছে...',
      });
    }
  }, 450);

  // Add a 28-second timeout guard so slow mobile networks never hang indefinitely
  const timeoutController = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, 28000);

  const forwardAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      window.clearInterval(progressTimer);
      throw new Error('স্ক্যান বাতিল করা হয়েছে।');
    }
    signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch('/api/ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentType,
        imageBase64: base64,
        mimeType,
      }),
      signal: timeoutController.signal,
    });

    const data = (await response.json()) as {
      error?: string;
      nameBn?: string;
      nameEn?: string;
      fatherNameBn?: string;
      fatherNameEn?: string;
      motherNameBn?: string;
      motherNameEn?: string;
      dateOfBirth?: string;
      documentNumber?: string;
      rawText?: string;
      confidence?: number;
      note?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || 'স্মার্ট AI স্ক্যান সম্পন্ন করা যায়নি।');
    }

    onProgress({
      isScanning: true,
      stage: 'done',
      progress: 100,
      statusMessage: 'স্ক্যান সফলভাবে সম্পন্ন হয়েছে!',
    });

    return {
      rawText: data.rawText ?? '',
      confidence: typeof data.confidence === 'number' ? data.confidence : 90,
      note: data.note,
      extracted: {
        nameBn: data.nameBn ?? '',
        nameEn: (data.nameEn ?? '').toUpperCase(),
        fatherNameBn: data.fatherNameBn ?? '',
        fatherNameEn: (data.fatherNameEn ?? '').toUpperCase(),
        motherNameBn: data.motherNameBn ?? '',
        motherNameEn: (data.motherNameEn ?? '').toUpperCase(),
        dateOfBirth: (data.dateOfBirth ?? '').toUpperCase(),
        documentNumber: data.documentNumber ?? '',
      },
    };
  } catch (err) {
    if (timedOut) {
      throw new Error(
        'নেটওয়ার্ক ধীর হওয়ার কারণে সময় শেষ হয়েছে। ছোট/স্পষ্ট ছবি দিয়ে আবার চেষ্টা করুন।'
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('স্ক্যান বাতিল করা হয়েছে।');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
    window.clearInterval(progressTimer);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }
}

function mapLoggerProgress(
  status: string,
  progress: number
): { stage: OcrProgressState['stage']; pct: number; label: string } {
  const safe = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;

  if (status.includes('loading tesseract core')) {
    return {
      stage: 'loading',
      pct: Math.round(5 + safe * 15),
      label: 'লোকাল OCR ইঞ্জিন প্রস্তুত হচ্ছে...',
    };
  }
  if (status.includes('loading language traineddata')) {
    return {
      stage: 'loading',
      pct: Math.round(20 + safe * 28),
      label: 'বাংলা ও ইংরেজি ভাষার ডেটা লোড হচ্ছে...',
    };
  }
  if (status.includes('initializing api') || status.includes('initializing tesseract')) {
    return {
      stage: 'initializing',
      pct: Math.round(48 + safe * 10),
      label: 'ডকুমেন্ট বিশ্লেষণ শুরু হচ্ছে...',
    };
  }
  if (status.includes('recognizing text')) {
    return {
      stage: 'recognizing',
      pct: Math.round(58 + safe * 38),
      label: 'ছবি থেকে লেখা পড়া হচ্ছে...',
    };
  }
  return {
    stage: 'initializing',
    pct: Math.round(10 + safe * 15),
    label: 'প্রস্তুত হচ্ছে...',
  };
}

export async function runLocalOcr({
  imageDataUrl,
  documentType,
  rotationDeg = 0,
  enhanceContrast = true,
  onProgress,
  signal,
}: RunOcrOptions): Promise<RunOcrResult> {
  let worker: Worker | null = null;
  let aborted = false;

  const handleAbort = () => {
    aborted = true;
    if (worker) {
      void worker.terminate();
      worker = null;
    }
  };

  if (signal) {
    if (signal.aborted) {
      throw new Error('স্ক্যান বাতিল করা হয়েছে।');
    }
    signal.addEventListener('abort', handleAbort, { once: true });
  }

  try {
    onProgress({
      isScanning: true,
      stage: 'preparing',
      progress: 4,
      statusMessage: 'ছবি প্রস্তুত করা হচ্ছে...',
    });

    const processedUrl = await preprocessImageForOcr(imageDataUrl, rotationDeg, enhanceContrast);

    if (aborted) {
      throw new Error('স্ক্যান বাতিল করা হয়েছে।');
    }

    worker = await createWorker(['ben', 'eng'], 1, {
      logger: (msg) => {
        if (aborted) return;
        const mapped = mapLoggerProgress(msg.status ?? '', msg.progress ?? 0);
        onProgress({
          isScanning: true,
          stage: mapped.stage,
          progress: mapped.pct,
          statusMessage: mapped.label,
        });
      },
    });

    if (aborted) {
      await worker.terminate();
      worker = null;
      throw new Error('স্ক্যান বাতিল করা হয়েছে।');
    }

    const result = await worker.recognize(processedUrl);

    if (aborted) {
      throw new Error('স্ক্যান বাতিল করা হয়েছে।');
    }

    onProgress({
      isScanning: true,
      stage: 'parsing',
      progress: 97,
      statusMessage: 'শনাক্তকৃত তথ্য সাজানো হচ্ছে...',
    });

    const rawText = result.data.text ?? '';
    const extracted = parseDocumentText(rawText, documentType);

    onProgress({
      isScanning: true,
      stage: 'done',
      progress: 100,
      statusMessage: 'স্ক্যান সফলভাবে সম্পন্ন হয়েছে!',
    });

    return {
      rawText,
      extracted,
      confidence: Math.round(result.data.confidence ?? 0),
    };
  } finally {
    if (signal) {
      signal.removeEventListener('abort', handleAbort);
    }
    if (worker) {
      await worker.terminate();
      worker = null;
    }
  }
}
