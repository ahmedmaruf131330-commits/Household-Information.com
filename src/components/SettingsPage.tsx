import { useState } from 'react';
import {
  Laptop,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase.ts';
import type { PrivacySettings, ThemeMode, UserProfile } from '../types.ts';

interface SettingsPageProps {
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  privacy: PrivacySettings;
  onUpdatePrivacy: (next: PrivacySettings) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onClearTempData: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function SettingsPage({
  themeMode,
  onChangeTheme,
  privacy,
  onUpdatePrivacy,
  user,
  onOpenAuth,
  onSignOut,
  onClearTempData,
  onToast,
}: SettingsPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onSignOut();
      onToast('success', 'আপনি সফলভাবে লগআউট হয়েছেন।');
    } catch {
      onToast('error', 'লগআউট করতে সমস্যা হয়েছে।');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleConfirmClearTemp = () => {
    onClearTempData();
    setConfirmClear(false);
    onToast('success', 'অস্থায়ী সেশন এবং ইমেজ ডেটা সফলভাবে মুছে ফেলা হয়েছে।');
  };

  const themeOptions: { id: ThemeMode; label: string; desc: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'লাইট থিম', desc: 'উজ্জ্বল সবুজ ও সাদা', icon: Sun },
    { id: 'dark', label: 'ডার্ক থিম', desc: 'চোখের আরামদায়ক অন্ধকার', icon: Moon },
    { id: 'system', label: 'সিস্টেম ডিফল্ট', desc: 'ডিভাইসের সেটিংস অনুযায়ী', icon: Laptop },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F241E] dark:text-[#ECF5F1]">সেটিংস</h1>
        <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] mt-1">
          থিম, গোপনীয়তা সম্মতি, অস্থায়ী ডেটা এবং অ্যাকাউন্ট পরিচালনা করুন।
        </p>
      </div>

      {/* Account Card */}
      <section className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[#0F241E] dark:text-[#ECF5F1] mb-4">
          অ্যাকাউন্ট তথ্য
        </h2>
        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#EBF6F2] dark:bg-[#183028] text-[#08634E] dark:text-[#3FD0AE] flex items-center justify-center shrink-0">
                <UserRound className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-[#0F241E] dark:text-[#ECF5F1] truncate">
                  {user.fullName}
                </p>
                <p className="text-xs text-[#547067] dark:text-[#8FA99F] truncate">
                  {user.email} · {user.mode === 'supabase' ? 'ক্লাউড সিঙ্ক সক্রিয়' : 'লোকাল ব্রাউজার মোড'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/60 text-red-700 dark:text-red-300 text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isLoggingOut ? 'লগআউট হচ্ছে...' : 'লগআউট'}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3]">
              আপনার স্ক্যান রেকর্ড নিরাপদে সংরক্ষণ করতে লগইন করুন।
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#08634E] hover:bg-[#064E3D] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>লগইন করুন</span>
            </button>
          </div>
        )}
      </section>

      {/* Theme Selector */}
      <section className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[#0F241E] dark:text-[#ECF5F1] mb-4">
          অ্যাপের থিম
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#08634E] bg-[#EBF6F2] text-[#08634E] dark:border-[#3FD0AE] dark:bg-[#18332A] dark:text-[#7CE5CB]'
                    : 'border-[#DCECE6] dark:border-[#203830] hover:bg-[#F6FBF9] dark:hover:bg-[#152822] text-[#0F241E] dark:text-[#ECF5F1]'
                }`}
                aria-pressed={active}
              >
                <Icon className="w-5 h-5 mb-2.5" />
                <p className="text-sm font-bold">{opt.label}</p>
                <p
                  className={`text-xs mt-0.5 ${
                    active
                      ? 'text-[#0E5E4B] dark:text-[#8CDCC7]'
                      : 'text-[#5A756D] dark:text-[#8BA69C]'
                  }`}
                >
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy & AI Processing Consent */}
      <section className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE]" />
          <h2 className="text-base font-bold text-[#0F241E] dark:text-[#ECF5F1]">
            গোপনীয়তা ও AI প্রসেসিং সম্মতি
          </h2>
        </div>

        <label className="flex items-start justify-between gap-4 py-1 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1]">
              AI / OCR প্রসেসিং সম্মতি
            </p>
            <p className="text-xs text-[#547067] dark:text-[#8FA99F] mt-0.5 leading-relaxed">
              স্মার্ট AI স্ক্যান (উচ্চ নির্ভুলতায় বাংলা ও ইংরেজি শনাক্তকরণ) অথবা লোকাল Tesseract OCR ব্যবহারের অনুমতি দিন। কোনো ডকুমেন্ট ছবি সার্ভারে স্থায়ীভাবে সংরক্ষিত হয় না।
            </p>
          </div>
          <input
            type="checkbox"
            checked={privacy.ocrConsent}
            onChange={(e) => onUpdatePrivacy({ ...privacy, ocrConsent: e.target.checked })}
            className="w-5 h-5 mt-1 accent-[#08634E] rounded shrink-0 cursor-pointer"
          />
        </label>

        <div className="border-t border-[#E8F2EE] dark:border-[#1D342C]" />

        <label className="flex items-start justify-between gap-4 py-1 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1]">
              সংরক্ষণের পর ছবির প্রিভিউ মুছে ফেলুন
            </p>
            <p className="text-xs text-[#547067] dark:text-[#8FA99F] mt-0.5 leading-relaxed">
              তথ্য হিস্ট্রিতে সেভ করার সঙ্গে সঙ্গে স্ক্রিন থেকে অস্থায়ী ডকুমেন্ট ছবিটি স্বয়ংক্রিয়ভাবে পরিষ্কার হবে।
            </p>
          </div>
          <input
            type="checkbox"
            checked={privacy.clearImageAfterSave}
            onChange={(e) =>
              onUpdatePrivacy({ ...privacy, clearImageAfterSave: e.target.checked })
            }
            className="w-5 h-5 mt-1 accent-[#08634E] rounded shrink-0 cursor-pointer"
          />
        </label>

        <div className="border-t border-[#E8F2EE] dark:border-[#1D342C]" />

        <label className="flex items-start justify-between gap-4 py-1 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1]">
              সম্পূর্ণ Raw OCR টেক্সট সংরক্ষণ করুন
            </p>
            <p className="text-xs text-[#547067] dark:text-[#8FA99F] mt-0.5 leading-relaxed">
              চালু রাখলে যাচাইকৃত ঘরের পাশাপাশি স্ক্যান করা মূল টেক্সটও হিস্ট্রিতে সংরক্ষিত হবে।
            </p>
          </div>
          <input
            type="checkbox"
            checked={privacy.saveRawText}
            onChange={(e) => onUpdatePrivacy({ ...privacy, saveRawText: e.target.checked })}
            className="w-5 h-5 mt-1 accent-[#08634E] rounded shrink-0 cursor-pointer"
          />
        </label>

        <div className="border-t border-[#E8F2EE] dark:border-[#1D342C] pt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1]">
              অস্থায়ী সেশন ও ইমেজ ডেটা মুছুন
            </p>
            <p className="text-xs text-[#547067] dark:text-[#8FA99F] mt-0.5">
              সংরক্ষিত অ্যাকাউন্ট হিস্ট্রি অক্ষত রেখেই ব্রাউজারের অস্থায়ী ক্যাশ পরিষ্কার করে।
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#EFF7F4] hover:bg-[#E1EFEA] dark:bg-[#1A3028] dark:hover:bg-[#233E34] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>পরিষ্কার করুন</span>
          </button>
        </div>
      </section>

      {/* Storage & Security Notice */}
      <section className="rounded-2xl bg-[#EAF4F0] dark:bg-[#11221C] border border-[#D4E6DF] dark:border-[#1E362E] p-4 sm:p-5 text-xs sm:text-sm leading-relaxed text-[#3F5A52] dark:text-[#A5C0B6] space-y-1.5">
        <p className="font-semibold text-[#08634E] dark:text-[#3FD0AE]">
          নিরাপত্তা ও ডেটা সংরক্ষণ নীতিমালা
        </p>
        <p>
          {isSupabaseConfigured
            ? 'ডাটাবেজ সংযোগ: Supabase PostgreSQL (Row Level Security সক্রিয়)। কোনো ডকুমেন্ট ছবি সার্ভারে আপলোড হয় না এবং frontend কোডে কখনো service_role কী ব্যবহার করা হয় না।'
            : 'ডেটা সংরক্ষণ মোড: লোকাল ব্রাউজার স্টোরেজ (Supabase পরিবেশ ভেরিয়েবল যুক্ত করলে স্বয়ংক্রিয়ভাবে ক্লাউড PostgreSQL সিঙ্ক চালু হবে)। কোনো ডকুমেন্ট ছবি বাইরে পাঠানো হয় না।'}
        </p>
        <p>
          এই অ্যাপের OCR ফলাফল বাংলাদেশ সরকার কর্তৃক আনুষ্ঠানিকভাবে যাচাইকৃত নয়।
        </p>
      </section>

      {/* Clear Confirmation Modal */}
      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="clear-temp-title"
        >
          <div className="animate-modal-enter w-full max-w-sm rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#213A31] shadow-2xl p-6 text-center">
            <h3
              id="clear-temp-title"
              className="text-lg font-bold text-[#0F241E] dark:text-[#ECF5F1] mb-2"
            >
              অস্থায়ী ডেটা মুছে ফেলবেন?
            </h3>
            <p className="text-sm text-[#547067] dark:text-[#96B1A8] mb-6">
              বর্তমান সেশনের অস্থায়ী ছবি এবং সেশন ক্যাশ পরিষ্কার হয়ে যাবে।
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-[#EFF7F4] dark:bg-[#1A3028] text-[#355249] dark:text-[#B4CCC3] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmClearTemp}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-[#08634E] hover:bg-[#064E3D] text-white cursor-pointer"
              >
                হ্যাঁ, পরিষ্কার করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
