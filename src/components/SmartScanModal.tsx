import { X } from 'lucide-react';
import type { OcrProgressState } from '../types.ts';
import { toBengaliDigits } from '../lib/ocr.ts';

interface SmartScanModalProps {
  state: OcrProgressState;
  onCancel: () => void;
}

export function SmartScanModal({ state, onCancel }: SmartScanModalProps) {
  if (!state.isScanning) return null;

  const pct = Math.max(0, Math.min(100, Math.round(state.progress)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-scan-title"
      aria-describedby="smart-scan-desc"
    >
      <div className="animate-modal-enter w-full max-w-sm rounded-3xl bg-white dark:bg-[#12211C] text-[#0F241E] dark:text-[#ECF5F1] border border-[#DCECE6] dark:border-[#213A31] shadow-2xl p-7 text-center">
        {/* Animated Green Circular Loading + Real Progress Ring */}
        <div className="relative w-28 h-28 mx-auto mb-5 flex items-center justify-center">
          {/* Outer subtle orbiting green arc */}
          <svg
            className="absolute inset-0 w-28 h-28 animate-scan-orbit text-[#08634E]/25 dark:text-[#3FD0AE]/25"
            viewBox="0 0 112 112"
            aria-hidden="true"
          >
            <circle
              cx="56"
              cy="56"
              r="52"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray="48 160"
              strokeLinecap="round"
            />
          </svg>

          {/* Actual progress ring tied to Tesseract.js */}
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              className="stroke-[#E3F1EC] dark:stroke-[#1E362E]"
              strokeWidth="7"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              className="stroke-[#08634E] dark:stroke-[#3FD0AE] transition-[stroke-dashoffset] duration-200 ease-out"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>

          <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-[#08634E] dark:text-[#3FD0AE] tabular-nums">
            {toBengaliDigits(pct)}%
          </span>
        </div>

        {/* Required Bengali heading */}
        <h2
          id="smart-scan-title"
          className="text-xl font-bold text-[#08634E] dark:text-[#3FD0AE] mb-2.5"
        >
          স্মার্ট AI স্ক্যান চলছে...
        </h2>

        {/* Required Bengali message */}
        <p
          id="smart-scan-desc"
          className="text-sm leading-relaxed text-[#466159] dark:text-[#A9C2B9] mb-5"
        >
          বাংলা ও ইংরেজি লেখা সঠিকভাবে শনাক্ত করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।
        </p>

        {/* Live OCR stage bar */}
        <div className="mb-5">
          <div className="h-2 w-full rounded-full bg-[#E6F3EE] dark:bg-[#1C332B] overflow-hidden mb-2">
            <div
              className="h-full rounded-full bg-[#08634E] dark:bg-[#3FD0AE] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs font-medium text-[#526D65] dark:text-[#8FA99F]">
            {state.statusMessage}
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 py-2 rounded-xl text-sm font-medium text-[#4A655D] hover:text-[#0F241E] bg-[#F1F7F4] hover:bg-[#E4F0EB] dark:bg-[#1A2F28] dark:text-[#A7C1B8] dark:hover:bg-[#233D34] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>বাতিল করুন</span>
        </button>
      </div>
    </div>
  );
}
