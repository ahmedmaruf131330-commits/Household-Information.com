import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div
      className="fixed top-18 md:top-20 right-4 left-4 md:left-auto md:w-[380px] z-50 animate-modal-enter"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex items-start gap-3 p-4 rounded-2xl border shadow-lg backdrop-blur-md ${
          isSuccess
            ? 'bg-white/95 dark:bg-[#122620]/95 border-[#A9DBC8] dark:border-[#245A47] text-[#0B3A2E] dark:text-[#D5F5EA]'
            : 'bg-white/95 dark:bg-[#271515]/95 border-red-200 dark:border-red-900/70 text-red-900 dark:text-red-100'
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
        )}
        <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
          aria-label="বার্তা বন্ধ করুন"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
