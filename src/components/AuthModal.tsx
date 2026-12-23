import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, UserRound, X } from 'lucide-react';
import { registerUser, signInUser } from '../lib/storage.ts';
import { isSupabaseConfigured } from '../lib/supabase.ts';
import type { UserProfile } from '../types.ts';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
  reasonMessage?: string;
}

export function AuthModal({
  isOpen,
  onClose,
  onAuthenticated,
  reasonMessage,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetMessages = () => {
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await registerUser(fullName, email, password);
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        if (res.info) {
          setInfoMsg(res.info);
          return;
        }
        if (res.user) {
          onAuthenticated(res.user);
          setFullName('');
          setPassword('');
          onClose();
        }
      } else {
        const res = await signInUser(email, password);
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        if (res.user) {
          onAuthenticated(res.user);
          setPassword('');
          onClose();
        }
      }
    } catch {
      setErrorMsg('দুঃখিত, প্রক্রিয়াটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="animate-modal-enter w-full max-w-md rounded-3xl bg-white dark:bg-[#12211C] text-[#0F241E] dark:text-[#ECF5F1] border border-[#DCECE6] dark:border-[#213A31] shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4 border-b border-[#E5F0EC] dark:border-[#1E352D]">
          <div>
            <h2
              id="auth-modal-title"
              className="text-xl font-bold text-[#08634E] dark:text-[#3FD0AE]"
            >
              {mode === 'login' ? 'অ্যাকাউন্টে লগইন করুন' : 'নতুন অ্যাকাউন্ট তৈরি করুন'}
            </h2>
            <p className="text-xs text-[#547067] dark:text-[#92ADA3] mt-1">
              {reasonMessage ||
                'আপনার স্ক্যান করা তথ্য সুরক্ষিতভাবে সংরক্ষণ ও দেখতে সাইন ইন করুন।'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A756D] hover:bg-[#EFF7F4] dark:hover:bg-[#1B312A] transition-colors cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EDF5F2] dark:bg-[#192D26] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                resetMessages();
              }}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#08634E] shadow-sm dark:bg-[#0D1A16] dark:text-[#3FD0AE]'
                  : 'text-[#557068] dark:text-[#93AEA4]'
              }`}
            >
              লগইন
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                resetMessages();
              }}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#08634E] shadow-sm dark:bg-[#0D1A16] dark:text-[#3FD0AE]'
                  : 'text-[#557068] dark:text-[#93AEA4]'
              }`}
            >
              রেজিস্ট্রেশন
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-900/60 text-sm">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-[#E8F6F0] text-[#08634E] border border-[#BFE3D5] dark:bg-[#163128] dark:text-[#7DE4CA] dark:border-[#245040] text-sm">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#3C564E] dark:text-[#B2C9C1] mb-1.5">
                  পূর্ণ নাম
                </label>
                <div className="relative">
                  <UserRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B867E]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="আপনার পূর্ণ নাম লিখুন"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#F6FBF9] dark:bg-[#0D1A16] border border-[#D4E6DF] dark:border-[#233D34] text-sm text-[#0F241E] dark:text-[#ECF5F1] placeholder:text-[#7B958D]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#3C564E] dark:text-[#B2C9C1] mb-1.5">
                ইমেইল ঠিকানা
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B867E]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#F6FBF9] dark:bg-[#0D1A16] border border-[#D4E6DF] dark:border-[#233D34] text-sm text-[#0F241E] dark:text-[#ECF5F1] placeholder:text-[#7B958D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C564E] dark:text-[#B2C9C1] mb-1.5">
                পাসওয়ার্ড
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B867E]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                  className="w-full min-h-[46px] pl-10 pr-12 rounded-xl bg-[#F6FBF9] dark:bg-[#0D1A16] border border-[#D4E6DF] dark:border-[#233D34] text-sm text-[#0F241E] dark:text-[#ECF5F1] placeholder:text-[#7B958D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#5E7971] hover:bg-[#E7F2EE] dark:hover:bg-[#1A3028] cursor-pointer"
                  aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] rounded-xl bg-[#08634E] hover:bg-[#064E3D] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting
                ? 'অপেক্ষা করুন...'
                : mode === 'login'
                  ? 'লগইন করুন'
                  : 'অ্যাকাউন্ট তৈরি করুন'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#E6F1ED] dark:border-[#1E352D] flex items-start gap-2.5 text-xs text-[#547067] dark:text-[#8DA89E]">
            <ShieldCheck className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0 mt-0.5" />
            <span>
              {isSupabaseConfigured
                ? 'আপনার তথ্য Supabase এনক্রিপ্টেড প্রমাণীকরণ ও Row Level Security দ্বারা সুরক্ষিত।'
                : 'বর্তমানে নিরাপদ লোকাল ব্রাউজার মোড চালু রয়েছে। Supabase সংযুক্ত করলে ক্লাউড সিঙ্ক স্বয়ংক্রিয়ভাবে সক্রিয় হবে।'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
