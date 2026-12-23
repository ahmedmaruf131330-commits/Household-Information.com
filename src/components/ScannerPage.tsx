import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ImagePlus,
  RotateCw,
  Save,
  ScanLine,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { SmartScanModal } from './SmartScanModal.tsx';
import { runLocalOcr, runSmartAiOcr } from '../lib/ocr.ts';
import { copyTextToClipboard, formatAllDocFieldsText } from '../lib/clipboard.ts';
import type {
  DocumentType,
  ExtractedDocData,
  OcrEngineMode,
  OcrProgressState,
  PrivacySettings,
  UserProfile,
} from '../types.ts';

interface ScannerPageProps {
  mode: DocumentType;
  user: UserProfile | null;
  privacy: PrivacySettings;
  onUpdatePrivacy: (next: PrivacySettings) => void;
  onBack: () => void;
  onRequireAuth: (reason: string) => void;
  onSave: (
    docType: DocumentType,
    extracted: ExtractedDocData,
    options?: { rawText?: string }
  ) => Promise<void>;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_FORM: ExtractedDocData = {
  nameBn: '',
  nameEn: '',
  fatherNameBn: '',
  fatherNameEn: '',
  motherNameBn: '',
  motherNameEn: '',
  dateOfBirth: '',
  documentNumber: '',
};

const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12 MB safety limit

export function ScannerPage({
  mode,
  user,
  privacy,
  onUpdatePrivacy,
  onBack,
  onRequireAuth,
  onSave,
  onToast,
}: ScannerPageProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [engineMode, setEngineMode] = useState<OcrEngineMode>('ai');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('');
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [enhanceContrast, setEnhanceContrast] = useState<boolean>(true);
  const [extracted, setExtracted] = useState<ExtractedDocData>({ ...EMPTY_FORM });
  const [hasScanned, setHasScanned] = useState<boolean>(false);
  const [rawText, setRawText] = useState<string>('');
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [scanNote, setScanNote] = useState<string>('');
  const [showRawText, setShowRawText] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  const [progressState, setProgressState] = useState<OcrProgressState>({
    isScanning: false,
    stage: 'preparing',
    progress: 0,
    statusMessage: 'প্রস্তুত হচ্ছে...',
  });

  useEffect(() => {
    abortRef.current?.abort();
    setImageDataUrl(null);
    setImageName('');
    setRotationDeg(0);
    setExtracted({ ...EMPTY_FORM });
    setHasScanned(false);
    setRawText('');
    setOcrConfidence(null);
    setScanNote('');
    setShowRawText(false);
    setProgressState((prev) => ({ ...prev, isScanning: false, progress: 0 }));
  }, [mode]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const isNid = mode === 'nid';
  const title = isNid ? 'NID কার্ড স্ক্যানার' : 'জন্ম নিবন্ধন স্ক্যানার';
  const subtitle = isNid
    ? 'জাতীয় পরিচয়পত্রের সামনের অংশ পরিষ্কার আলোতে তুলুন অথবা গ্যালারি থেকে ছবি নির্বাচন করুন।'
    : 'পুরাতন বা নতুন জন্ম নিবন্ধন সনদের পরিষ্কার ছবি তুলুন অথবা গ্যালারি থেকে আপলোড করুন।';
  const numberLabel = isNid ? 'জাতীয় পরিচয় পত্র নং' : 'জন্ম নিবন্ধন নং';
  const numberPlaceholder = isNid ? '১০, ১৩ বা ১৭ ডিজিটের নম্বর' : '১৭ ডিজিটের জন্ম নিবন্ধন নং';

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onToast('error', 'অনুগ্রহ করে শুধুমাত্র একটি ছবির ফাইল (JPG, PNG, WebP) নির্বাচন করুন।');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      onToast('error', 'ছবির আকার ১২ এমবির কম হতে হবে।');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageName(file.name);
        setRotationDeg(0);
        setHasScanned(false);
        setRawText('');
        setOcrConfidence(null);
        setScanNote('');
      }
    };
    reader.onerror = () => {
      onToast('error', 'ছবিটি লোড করা যায়নি। পুনরায় চেষ্টা করুন।');
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageDataUrl(null);
    setImageName('');
    setRotationDeg(0);
    setOcrConfidence(null);
    setScanNote('');
  };

  const handleStartScan = async () => {
    if (!imageDataUrl) {
      onToast('error', 'স্ক্যান শুরু করার আগে একটি ছবি নির্বাচন করুন।');
      return;
    }

    if (!privacy.ocrConsent) {
      onToast('error', 'স্ক্যান করতে নিচের গোপনীয়তা সম্মতি চালু করুন।');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setProgressState({
      isScanning: true,
      stage: 'preparing',
      progress: 8,
      statusMessage: 'ছবি প্রস্তুত করা হচ্ছে...',
    });

    try {
      const runner = engineMode === 'ai' ? runSmartAiOcr : runLocalOcr;
      const result = await runner({
        imageDataUrl,
        documentType: mode,
        rotationDeg,
        enhanceContrast,
        onProgress: setProgressState,
        signal: controller.signal,
      });

      setExtracted(result.extracted);
      setRawText(result.rawText);
      setOcrConfidence(result.confidence);
      setScanNote(result.note ?? '');
      setHasScanned(true);
      setProgressState((prev) => ({ ...prev, isScanning: false }));

      const hasAnyField = Boolean(
        result.extracted.nameBn ||
          result.extracted.nameEn ||
          result.extracted.fatherNameBn ||
          result.extracted.fatherNameEn ||
          result.extracted.motherNameBn ||
          result.extracted.motherNameEn ||
          result.extracted.dateOfBirth ||
          result.extracted.documentNumber
      );

      if (!hasAnyField && !result.rawText.trim()) {
        onToast(
          'error',
          'ছবি থেকে স্পষ্ট লেখা শনাক্ত করা যায়নি। ভালো আলোতে সোজা ছবি তুলে আবার চেষ্টা করুন।'
        );
      } else {
        onToast(
          'success',
          'স্ক্যান সফল হয়েছে! সংরক্ষণের আগে প্রতিটি তথ্য যাচাই ও প্রয়োজনে সম্পাদনা করুন।'
        );
      }
    } catch (err) {
      setProgressState((prev) => ({ ...prev, isScanning: false }));
      const message =
        err instanceof Error ? err.message : 'স্ক্যান করার সময় একটি সমস্যা হয়েছে।';
      onToast('error', message);
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancelScan = () => {
    abortRef.current?.abort();
    setProgressState((prev) => ({ ...prev, isScanning: false }));
  };

  const handleFieldChange = (field: keyof ExtractedDocData, value: string) => {
    const nextValue =
      field === 'nameEn' ||
      field === 'fatherNameEn' ||
      field === 'motherNameEn' ||
      field === 'dateOfBirth'
        ? value.toUpperCase()
        : value;
    setExtracted((prev) => ({ ...prev, [field]: nextValue }));
  };

  const hasAnyExtractedValue = Boolean(
    extracted.nameBn.trim() ||
      extracted.nameEn.trim() ||
      extracted.fatherNameBn.trim() ||
      extracted.fatherNameEn.trim() ||
      extracted.motherNameBn.trim() ||
      extracted.motherNameEn.trim() ||
      extracted.dateOfBirth.trim() ||
      extracted.documentNumber.trim()
  );

  const handleCopyField = async (key: string, label: string, value: string) => {
    const clean = value.trim();
    if (!clean) {
      onToast('error', `${label}-এ কপি করার মতো কোনো তথ্য নেই।`);
      return;
    }
    const ok = await copyTextToClipboard(clean);
    if (ok) {
      setCopiedField(key);
      window.setTimeout(() => setCopiedField((cur) => (cur === key ? null : cur)), 1600);
      onToast('success', `${label} কপি করা হয়েছে।`);
    } else {
      onToast('error', 'কপি করা যায়নি।');
    }
  };

  const handleCopyAll = async () => {
    if (!hasAnyExtractedValue) {
      onToast('error', 'কপি করার মতো কোনো তথ্য এখনও নেই।');
      return;
    }
    const formatted = formatAllDocFieldsText(mode, extracted);
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
      onToast('success', 'সবগুলো তথ্য সফলভাবে কপি করা হয়েছে।');
    } else {
      onToast('error', 'কপি করা যায়নি।');
    }
  };

  const handleSaveRecord = async () => {
    if (
      !extracted.nameBn.trim() &&
      !extracted.nameEn.trim() &&
      !extracted.documentNumber.trim()
    ) {
      onToast('error', 'সংরক্ষণের আগে অন্তত নাম অথবা নম্বর লিখুন।');
      return;
    }

    if (mode === 'birth' && extracted.documentNumber.trim()) {
      const digitsOnly = extracted.documentNumber.replace(/\D/g, '');
      if (digitsOnly.length > 0 && digitsOnly.length !== 17) {
        onToast(
          'error',
          'সতর্কতা: জন্ম নিবন্ধন নম্বর সাধারণত ১৭ ডিজিটের হয়ে থাকে। অনুগ্রহ করে নম্বরটি পুনরায় মিলিয়ে নিন।'
        );
        return;
      }
    }

    if (!user) {
      onRequireAuth('স্ক্যান করা তথ্য নিরাপদে সংরক্ষণ করতে প্রথমে লগইন বা রেজিস্ট্রেশন করুন।');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(mode, extracted, {
        rawText: privacy.saveRawText ? rawText : undefined,
      });
      onToast('success', 'তথ্য সফলভাবে আপনার হিস্ট্রিতে সংরক্ষণ করা হয়েছে!');
      setExtracted({ ...EMPTY_FORM });
      setHasScanned(false);
      setRawText('');
      setScanNote('');
      setShowRawText(false);
      if (privacy.clearImageAfterSave) {
        clearImage();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'তথ্য সংরক্ষণ করা যায়নি।';
      onToast('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] flex items-center justify-center text-[#0F241E] dark:text-[#ECF5F1] hover:bg-[#EAF5F0] dark:hover:bg-[#193028] transition-colors shrink-0 cursor-pointer"
          aria-label="হোম পেজে ফিরে যান"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F241E] dark:text-[#ECF5F1]">
            {title}
          </h1>
          <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] mt-1">{subtitle}</p>
        </div>
      </div>

      {/* Main 2-column layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Capture / Preview / Scan Controls */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-5 sm:p-6 space-y-5">
          {/* Hidden File Inputs */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handleFileSelected}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileSelected}
          />

          {/* Scan Engine Mode Selector */}
          <div>
            <p className="text-xs font-semibold text-[#3C564E] dark:text-[#B2C9C1] mb-2">
              স্ক্যানিং পদ্ধতি
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EAF4F0] dark:bg-[#172B24]">
              <button
                type="button"
                onClick={() => setEngineMode('ai')}
                className={`min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  engineMode === 'ai'
                    ? 'bg-white text-[#08634E] shadow-sm dark:bg-[#0D1A16] dark:text-[#3FD0AE]'
                    : 'text-[#4E6860] dark:text-[#96B1A8]'
                }`}
              >
                স্মার্ট AI স্ক্যান
              </button>
              <button
                type="button"
                onClick={() => setEngineMode('local')}
                className={`min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  engineMode === 'local'
                    ? 'bg-white text-[#08634E] shadow-sm dark:bg-[#0D1A16] dark:text-[#3FD0AE]'
                    : 'text-[#4E6860] dark:text-[#96B1A8]'
                }`}
              >
                লোকাল OCR
              </button>
            </div>
          </div>

          {/* Image Preview Area */}
          <div className="relative rounded-2xl border-2 border-dashed border-[#C7DFD6] dark:border-[#244137] bg-[#F4FAF7] dark:bg-[#0D1A16] aspect-[4/3] flex items-center justify-center overflow-hidden">
            {imageDataUrl ? (
              <>
                <img
                  src={imageDataUrl}
                  alt="নির্বাচিত ডকুমেন্টের প্রিভিউ"
                  className="max-w-full max-h-full object-contain transition-transform duration-200"
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                  }}
                />
                {progressState.isScanning && (
                  <div
                    className="pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-[#08634E]/30 to-transparent animate-scan-sweep"
                    aria-hidden="true"
                  />
                )}
              </>
            ) : (
              <div className="p-6 text-center max-w-xs">
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-[#E3F2EC] dark:bg-[#183028] text-[#08634E] dark:text-[#3FD0AE] flex items-center justify-center">
                  <ScanLine className="w-7 h-7" />
                </div>
                <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1] mb-1">
                  এখনও কোনো ছবি নির্বাচন করা হয়নি
                </p>
                <p className="text-xs text-[#547067] dark:text-[#8FA99F]">
                  ক্যামেরা দিয়ে ছবি তুলুন অথবা গ্যালারি থেকে স্পষ্ট ডকুমেন্টের ছবি বেছে নিন।
                </p>
              </div>
            )}
          </div>

          {/* Preview Controls */}
          {imageDataUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#526E65] dark:text-[#8FA99F] truncate max-w-[160px]">
                {imageName || 'নির্বাচিত ছবি'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotationDeg((deg) => (deg + 90) % 360)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#EFF7F4] dark:bg-[#193028] text-[#08634E] dark:text-[#7CE5CB] font-medium hover:bg-[#E1F0EA] dark:hover:bg-[#223F35] transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>ঘোরান</span>
                </button>
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-medium hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছুন</span>
                </button>
              </div>
            </div>
          )}

          {/* Camera & Gallery Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>ক্যামেরা</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span>গ্যালারি</span>
            </button>
          </div>

          {engineMode === 'local' && (
            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer select-none">
              <div>
                <p className="text-sm font-medium text-[#0F241E] dark:text-[#ECF5F1]">
                  ছবির লেখা স্পষ্ট করুন
                </p>
                <p className="text-xs text-[#547067] dark:text-[#8FA99F]">
                  অফলাইন OCR-এর জন্য কনট্রাস্ট সমন্বয় করে
                </p>
              </div>
              <input
                type="checkbox"
                checked={enhanceContrast}
                onChange={(e) => setEnhanceContrast(e.target.checked)}
                className="w-5 h-5 accent-[#08634E] rounded cursor-pointer"
              />
            </label>
          )}

          {/* Consent Warning if disabled */}
          {!privacy.ocrConsent && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs text-amber-900 dark:text-amber-100 leading-relaxed">
                <p className="mb-2">বর্তমানে AI/OCR প্রসেসিং সম্মতি বন্ধ করা আছে।</p>
                <button
                  type="button"
                  onClick={() => onUpdatePrivacy({ ...privacy, ocrConsent: true })}
                  className="font-semibold underline text-amber-900 dark:text-amber-200 cursor-pointer"
                >
                  এখন সম্মতি চালু করুন
                </button>
              </div>
            </div>
          )}

          {/* Primary Scan Button */}
          <button
            type="button"
            onClick={handleStartScan}
            disabled={!imageDataUrl || progressState.isScanning}
            className="w-full min-h-[52px] rounded-xl bg-[#08634E] hover:bg-[#064E3D] dark:bg-[#158468] dark:hover:bg-[#107058] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ScanLine className="w-5 h-5 shrink-0" />
            <span>স্মার্ট স্ক্যান শুরু করুন</span>
          </button>

          <p className="text-xs text-[#547067] dark:text-[#8FA99F] text-center leading-relaxed">
            {engineMode === 'ai'
              ? 'স্মার্ট AI স্ক্যান উচ্চ নির্ভুলতায় বাংলা ও ইংরেজি শনাক্ত করে। কোনো ছবি সার্ভারে স্থায়ীভাবে সংরক্ষিত হয় না।'
              : 'লোকাল OCR সম্পূর্ণ আপনার ব্রাউজারে অফলাইনে কাজ করে; ছবির মান ভালো হলে ফলাফল ভালো আসে।'}
          </p>
        </section>

        {/* Right: All 8 Editable Bilingual Extracted Fields */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F241E] dark:text-[#ECF5F1]">
                সনাক্তকৃত তথ্য যাচাই ও সম্পাদনা
              </h2>
              <p className="text-xs text-[#547067] dark:text-[#8FA99F] mt-0.5">
                {hasScanned
                  ? `স্ক্যান সম্পন্ন${ocrConfidence !== null ? ` · আনুমানিক স্পষ্টতা ${ocrConfidence}%` : ''}`
                  : 'স্ক্যান শেষে বাংলা ও ইংরেজি তথ্য এখানে স্বয়ংক্রিয়ভাবে বসবে অথবা আপনি সরাসরি লিখতে পারবেন।'}
              </p>
            </div>
            {hasScanned && (
              <CheckCircle2 className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0 mt-1" />
            )}
          </div>

          {scanNote && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-100">
              {scanNote}
            </div>
          )}

          <div className="space-y-4 pt-1">
            {(
              [
                {
                  key: 'nameBn',
                  label: 'নাম (বাংলা)',
                  placeholder: 'যেমন: মো. করিম হোসেন',
                  value: extracted.nameBn,
                  inputMode: 'text' as const,
                  tabular: false,
                },
                {
                  key: 'nameEn',
                  label: 'নাম (ইংরেজি)',
                  placeholder: 'e.g. Md. Karim Hossain',
                  value: extracted.nameEn,
                  inputMode: 'text' as const,
                  tabular: false,
                },
                {
                  key: 'fatherNameBn',
                  label: 'পিতার নাম (বাংলা)',
                  placeholder: 'পিতার নাম বাংলায়',
                  value: extracted.fatherNameBn,
                  inputMode: 'text' as const,
                  tabular: false,
                },
                {
                  key: 'fatherNameEn',
                  label: 'পিতার নাম (ইংরেজি)',
                  placeholder: "Father's Name in English",
                  value: extracted.fatherNameEn,
                  inputMode: 'text' as const,
                  tabular: false,
                },
                {
                  key: 'motherNameBn',
                  label: 'মাতার নাম (বাংলা)',
                  placeholder: 'মাতার নাম বাংলায়',
                  value: extracted.motherNameBn,
                  inputMode: 'text' as const,
                  tabular: false,
                },
                {
                  key: 'motherNameEn',
                  label: 'মাতার নাম (ইংরেজি)',
                  placeholder: "Mother's Name in English",
                  value: extracted.motherNameEn,
                  inputMode: 'text' as const,
                  tabular: false,
                },
                {
                  key: 'dateOfBirth',
                  label: 'জন্ম তারিখ',
                  placeholder: 'যেমন: 15 Jan 1998',
                  value: extracted.dateOfBirth,
                  inputMode: 'text' as const,
                  tabular: true,
                },
                {
                  key: 'documentNumber',
                  label: numberLabel,
                  placeholder: numberPlaceholder,
                  value: extracted.documentNumber,
                  inputMode: 'numeric' as const,
                  tabular: true,
                },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-[#3C564E] dark:text-[#B2C9C1] mb-1.5">
                  {field.label}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode={field.inputMode}
                    value={field.value}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className={`flex-1 min-w-0 min-h-[46px] px-4 rounded-xl bg-[#F6FBF9] dark:bg-[#0D1A16] border border-[#D4E6DF] dark:border-[#233D34] text-sm text-[#0F241E] dark:text-[#ECF5F1] placeholder:text-[#7E9890] ${
                      field.tabular ? 'tabular-nums' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyField(field.key, field.label, field.value)}
                    className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      copiedField === field.key
                        ? 'bg-[#08634E] border-[#08634E] text-white dark:bg-[#158468] dark:border-[#158468]'
                        : 'bg-[#F0F8F5] hover:bg-[#E1F1EB] border-[#D4E6DF] text-[#08634E] dark:bg-[#172C25] dark:hover:bg-[#213D34] dark:border-[#233D34] dark:text-[#7CE5CB]'
                    }`}
                    title={`${field.label} কপি করুন`}
                    aria-label={`${field.label} কপি করুন`}
                  >
                    {copiedField === field.key ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Optional Collapsible Raw OCR Text */}
          {rawText && (
            <div className="rounded-xl border border-[#DCECE6] dark:border-[#203830] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowRawText((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#3E5A51] dark:text-[#A4BFB6] bg-[#F5FBF8] dark:bg-[#0E1C17] cursor-pointer"
              >
                <span>শনাক্তকৃত সম্পূর্ণ টেক্সট দেখুন (Raw OCR)</span>
                {showRawText ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {showRawText && (
                <pre className="p-4 text-xs leading-relaxed whitespace-pre-wrap break-words bg-white dark:bg-[#0A1411] text-[#2F4740] dark:text-[#BFD5CD] max-h-52 overflow-y-auto border-t border-[#DCECE6] dark:border-[#203830]">
                  {rawText}
                </pre>
              )}
            </div>
          )}

          {/* Copy All & Save Actions */}
          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={!hasAnyExtractedValue}
              className="w-full min-h-[48px] rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] disabled:opacity-50 disabled:cursor-not-allowed text-[#08634E] dark:text-[#7CE5CB] border border-[#CBE4DA] dark:border-[#284B3E] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>সবগুলো তথ্য কপি হয়েছে!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>সবগুলো তথ্য কপি করুন</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleSaveRecord}
              disabled={isSaving}
              className="w-full min-h-[50px] rounded-xl bg-[#08634E] hover:bg-[#064E3D] dark:bg-[#158468] dark:hover:bg-[#107058] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4 shrink-0" />
              <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'যাচাইকৃত তথ্য সংরক্ষণ করুন'}</span>
            </button>
            <p className="text-[11px] leading-relaxed text-[#58746C] dark:text-[#89A59B] text-center">
              এই তথ্য বাংলাদেশ সরকার কর্তৃক আনুষ্ঠানিকভাবে যাচাইকৃত নয়।
            </p>
          </div>
        </section>
      </div>

      {/* Signature Smart AI Scanning Popup */}
      <SmartScanModal state={progressState} onCancel={handleCancelScan} />
    </div>
  );
}
