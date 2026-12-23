import { useState } from 'react';
import {
  ArrowRight,
  CreditCard,
  FileText,
  History,
  ShieldCheck,
  Users,
  CalendarDays,
  Globe2,
} from 'lucide-react';
import { AppLogo } from './AppLogo.tsx';
import { formatCountBn } from '../lib/format.ts';
import type { AppPage, VisitorMetrics } from '../types.ts';

const HERO_IMG = '/src/assets/images/hero_doc_scan_1797987843424.jpg';
const NID_IMG = '/src/assets/images/nid_card_visual_1797987846449.jpg';
const BIRTH_IMG = '/src/assets/images/birth_cert_visual_1797987846185.jpg';

interface HomePageProps {
  onNavigate: (page: AppPage) => void;
  visitors: VisitorMetrics;
  savedCount: number;
  isLoggedIn: boolean;
}

export function HomePage({
  onNavigate,
  visitors,
  savedCount,
  isLoggedIn,
}: HomePageProps) {
  const [heroError, setHeroError] = useState(false);
  const [nidImgError, setNidImgError] = useState(false);
  const [birthImgError, setBirthImgError] = useState(false);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hero Section — Balanced 2-Column Split on Desktop */}
      <section className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
            <div className="flex items-center gap-3.5 mb-5">
              <AppLogo className="w-12 h-12" />
              <div>
                <p className="text-xs font-medium text-[#08634E] dark:text-[#3FD0AE]">
                  খানা তথ্য সহকারী
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F241E] dark:text-[#ECF5F1] leading-snug text-balance">
                  Household Information Assistant
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#466159] dark:text-[#A9C2B9] max-w-xl mb-6">
              জাতীয় পরিচয়পত্র (NID) ও জন্ম নিবন্ধন সনদ সরাসরি আপনার ডিভাইসে স্ক্যান করে
              বাংলা ও ইংরেজি লেখা দ্রুত সংগ্রহ, সম্পাদনা এবং সুরক্ষিতভাবে সংরক্ষণ করুন।
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('nid')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#08634E] hover:bg-[#064E3D] dark:bg-[#158468] dark:hover:bg-[#107058] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>NID স্ক্যান শুরু করুন</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('birth')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>জন্ম নিবন্ধন স্ক্যান</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-[#557068] dark:text-[#8CA79D]">
              <ShieldCheck className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
              <span>ব্রাউজারে লোকাল OCR প্রসেসিং</span>
              <span aria-hidden="true">·</span>
              <span>বাংলা ও ইংরেজি সমর্থিত</span>
              <span aria-hidden="true">·</span>
              <span>কোনো ছবি সার্ভারে আপলোড হয় না</span>
            </div>
          </div>

          <div className="lg:col-span-5 relative bg-[#ECF7F3] dark:bg-[#162923] min-h-[220px] sm:min-h-[260px] lg:min-h-full flex items-center justify-center">
            {!heroError ? (
              <img
                src={HERO_IMG}
                alt="স্মার্টফোনে জাতীয় পরিচয়পত্র ও জন্ম নিবন্ধন সনদ স্ক্যান করার চিত্র"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-8 text-center flex flex-col items-center gap-3 text-[#08634E] dark:text-[#3FD0AE]">
                <AppLogo className="w-16 h-16" />
                <p className="text-sm font-medium">স্মার্ট ডকুমেন্ট স্ক্যানার</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-width 3-Column Visitor Counter Strip */}
      <section
        aria-label="ভিজিটর পরিসংখ্যান"
        className="grid grid-cols-3 gap-3 sm:gap-5"
      >
        <div className="rounded-2xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#526E65] dark:text-[#8FA99F] mb-2">
            <Users className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <span className="text-xs font-medium truncate">লাইভ ভিজিটর</span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#08634E] dark:text-[#3FD0AE] tabular-nums">
            {formatCountBn(visitors.liveVisitors)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#526E65] dark:text-[#8FA99F] mb-2">
            <CalendarDays className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <span className="text-xs font-medium truncate">আজকের ভিজিটর</span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#0F241E] dark:text-[#ECF5F1] tabular-nums">
            {formatCountBn(visitors.todayVisitors)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#526E65] dark:text-[#8FA99F] mb-2">
            <Globe2 className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <span className="text-xs font-medium truncate">মোট ভিজিটর</span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#0F241E] dark:text-[#ECF5F1] tabular-nums">
            {formatCountBn(visitors.totalVisitors)}
          </p>
        </div>
      </section>

      {/* Primary Scanner & History Cards */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="text-lg sm:text-xl font-bold text-[#0F241E] dark:text-[#ECF5F1]">
            প্রধান সেবাসমূহ
          </h2>
          <span className="text-xs text-[#547067] dark:text-[#8FA99F]">
            যেকোনো একটি অপশন নির্বাচন করুন
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* NID Scanner Card */}
          <button
            type="button"
            onClick={() => onNavigate('nid')}
            className="group text-left rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] hover:border-[#08634E]/50 dark:hover:border-[#3FD0AE]/50 overflow-hidden transition-all duration-200 flex flex-col cursor-pointer"
          >
            <div className="aspect-[4/3] w-full bg-[#ECF7F3] dark:bg-[#162923] overflow-hidden">
              {!nidImgError ? (
                <img
                  src={NID_IMG}
                  alt="জাতীয় পরিচয়পত্র (NID) কার্ড স্ক্যানার"
                  referrerPolicy="no-referrer"
                  onError={() => setNidImgError(true)}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#08634E] dark:text-[#3FD0AE]">
                  <CreditCard className="w-14 h-14 opacity-60" />
                </div>
              )}
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="text-lg font-bold text-[#0F241E] dark:text-[#ECF5F1]">
                  NID কার্ড স্ক্যানার
                </h3>
                <ArrowRight className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] group-hover:translate-x-1 transition-transform shrink-0" />
              </div>
              <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] leading-relaxed mb-4 flex-1">
                জাতীয় পরিচয়পত্রের সামনের অংশ স্ক্যান করে নাম, পিতা-মাতার নাম, জন্ম তারিখ ও NID নম্বর বের করুন।
              </p>
              <div className="text-xs font-medium text-[#557068] dark:text-[#8CA79D] flex items-center gap-1.5">
                <span>স্মার্ট ও পুরাতন NID</span>
                <span aria-hidden="true">·</span>
                <span>ক্যামেরা ও গ্যালারি</span>
              </div>
            </div>
          </button>

          {/* Birth Registration Scanner Card */}
          <button
            type="button"
            onClick={() => onNavigate('birth')}
            className="group text-left rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] hover:border-[#08634E]/50 dark:hover:border-[#3FD0AE]/50 overflow-hidden transition-all duration-200 flex flex-col cursor-pointer"
          >
            <div className="aspect-[4/3] w-full bg-[#ECF7F3] dark:bg-[#162923] overflow-hidden">
              {!birthImgError ? (
                <img
                  src={BIRTH_IMG}
                  alt="জন্ম নিবন্ধন সনদ স্ক্যানার"
                  referrerPolicy="no-referrer"
                  onError={() => setBirthImgError(true)}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#08634E] dark:text-[#3FD0AE]">
                  <FileText className="w-14 h-14 opacity-60" />
                </div>
              )}
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="text-lg font-bold text-[#0F241E] dark:text-[#ECF5F1]">
                  জন্ম নিবন্ধন স্ক্যানার
                </h3>
                <ArrowRight className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] group-hover:translate-x-1 transition-transform shrink-0" />
              </div>
              <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] leading-relaxed mb-4 flex-1">
                পুরাতন ও নতুন জন্ম নিবন্ধন সনদ থেকে ১৭ ডিজিটের নম্বরসহ সব তথ্য স্বয়ংক্রিয়ভাবে সংগ্রহ করুন।
              </p>
              <div className="text-xs font-medium text-[#557068] dark:text-[#8CA79D] flex items-center gap-1.5">
                <span>১৭-ডিজিট নম্বর</span>
                <span aria-hidden="true">·</span>
                <span>পুরাতন ও নতুন ফরম্যাট</span>
              </div>
            </div>
          </button>

          {/* Scan History Card */}
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="group text-left rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] hover:border-[#08634E]/50 dark:hover:border-[#3FD0AE]/50 overflow-hidden transition-all duration-200 flex flex-col cursor-pointer"
          >
            <div className="aspect-[4/3] w-full bg-[#EBF6F2] dark:bg-[#152822] p-6 flex flex-col justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#08634E] dark:bg-[#158468] text-white flex items-center justify-center">
                <History className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#4D6A61] dark:text-[#8FAEA3] mb-1">
                  {isLoggedIn ? 'মোট সংরক্ষিত রেকর্ড' : 'লগইন করলে রেকর্ড দেখুন'}
                </p>
                <p className="text-4xl font-bold text-[#08634E] dark:text-[#3FD0AE] tabular-nums">
                  {isLoggedIn ? formatCountBn(savedCount) : '—'}
                </p>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="text-lg font-bold text-[#0F241E] dark:text-[#ECF5F1]">
                  স্ক্যান হিস্ট্রি
                </h3>
                <ArrowRight className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] group-hover:translate-x-1 transition-transform shrink-0" />
              </div>
              <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] leading-relaxed mb-4 flex-1">
                আগের স্ক্যান করা সকল NID ও জন্ম নিবন্ধন তথ্য অনুসন্ধান, বিস্তারিত দেখা এবং পরিচালনা করুন।
              </p>
              <div className="text-xs font-medium text-[#557068] dark:text-[#8CA79D] flex items-center gap-1.5">
                <span>তাৎক্ষণিক অনুসন্ধান</span>
                <span aria-hidden="true">·</span>
                <span>নিরাপদ মুছে ফেলা</span>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Honest Disclaimer Notice */}
      <section className="rounded-2xl bg-[#EAF4F0] dark:bg-[#11221C] border border-[#D4E6DF] dark:border-[#1E362E] p-4 sm:p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm leading-relaxed text-[#3F5A52] dark:text-[#A5C0B6]">
          গুরুত্বপূর্ণ তথ্য: এই অ্যাপের OCR স্ক্যান ফলাফল শুধুমাত্র ব্যক্তিগত তথ্য সংগ্রহের সুবিধার জন্য।
          এটি কোনোভাবেই বাংলাদেশ সরকার বা সংশ্লিষ্ট কর্তৃপক্ষ কর্তৃক আনুষ্ঠানিকভাবে যাচাইকৃত নয়।
          সংরক্ষণের আগে অনুগ্রহ করে প্রতিটি তথ্য নিজ দায়িত্বে মিলিয়ে নিন।
        </p>
      </section>
    </div>
  );
}
