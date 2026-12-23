import { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone, ShieldCheck, Info } from 'lucide-react';
import { AppLogo } from './AppLogo.tsx';

const DEV_AVATAR = '/src/assets/images/developer_avatar_1797987848099.jpg';

const DEVELOPER_INFO = {
  name: 'Ahmed Maruf',
  role: 'Full-Stack Web Developer',
  address: 'ঢাকা, বাংলাদেশ (Dhaka, Bangladesh)',
  phoneDisplay: '+880 1700-000000',
  phoneHref: '+8801700000000',
  whatsappNumber: '8801700000000',
  email: 'ahmedmaruf131330@gmail.com',
};

export function DeveloperPage() {
  const [avatarError, setAvatarError] = useState(false);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F241E] dark:text-[#ECF5F1]">ডেভেলপার পরিচিতি</h1>
        <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] mt-1">
          অ্যাপ নির্মাতার সাথে যোগাযোগ ও অ্যাপ সম্পর্কিত বিস্তারিত তথ্য।
        </p>
      </div>

      {/* Developer Profile Card */}
      <section className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] overflow-hidden">
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          <div className="w-28 h-28 rounded-3xl overflow-hidden bg-[#EBF6F2] dark:bg-[#183028] border border-[#D4E6DF] dark:border-[#244238] shrink-0 flex items-center justify-center">
            {!avatarError ? (
              <img
                src={DEV_AVATAR}
                alt={DEVELOPER_INFO.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-[#08634E] dark:text-[#3FD0AE]">AM</span>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-[#0F241E] dark:text-[#ECF5F1]">
              {DEVELOPER_INFO.name}
            </h2>
            <p className="text-sm font-medium text-[#08634E] dark:text-[#3FD0AE] mt-0.5">
              {DEVELOPER_INFO.role}
            </p>
            <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] leading-relaxed mt-3 max-w-lg">
              বাংলাদেশি পরিবার ও সাধারণ ব্যবহারকারীদের দৈনন্দিন ডকুমেন্ট তথ্য ব্যবস্থাপনাকে সহজ, দ্রুত এবং নিরাপদ করার লক্ষ্যে এই অ্যাপটি তৈরি করা হয়েছে।
            </p>

            {/* Quick Contact Actions */}
            <div className="mt-5 flex flex-wrap justify-center sm:justify-start gap-2.5">
              <a
                href={`https://wa.me/${DEVELOPER_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#08634E] hover:bg-[#064E3D] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`tel:${DEVELOPER_INFO.phoneHref}`}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>কল করুন</span>
              </a>
              <a
                href={`mailto:${DEVELOPER_INFO.email}`}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold transition-colors"
              >
                <Mail className="w-4 h-4" />
                <span>ইমেইল</span>
              </a>
            </div>
          </div>
        </div>

        {/* Detailed Contact Rows */}
        <div className="border-t border-[#E6F1ED] dark:border-[#1E352D] divide-y divide-[#EDF5F2] dark:divide-[#1B3129]">
          <div className="px-6 py-4 flex items-center gap-4">
            <MapPin className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <div>
              <p className="text-xs text-[#547067] dark:text-[#8FA99F]">ঠিকানা</p>
              <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1]">
                {DEVELOPER_INFO.address}
              </p>
            </div>
          </div>

          <div className="px-6 py-4 flex items-center gap-4">
            <Phone className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <div>
              <p className="text-xs text-[#547067] dark:text-[#8FA99F]">ফোন নম্বর</p>
              <a
                href={`tel:${DEVELOPER_INFO.phoneHref}`}
                className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1] hover:text-[#08634E] dark:hover:text-[#3FD0AE] tabular-nums"
              >
                {DEVELOPER_INFO.phoneDisplay}
              </a>
            </div>
          </div>

          <div className="px-6 py-4 flex items-center gap-4">
            <MessageCircle className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <div>
              <p className="text-xs text-[#547067] dark:text-[#8FA99F]">WhatsApp যোগাযোগ</p>
              <a
                href={`https://wa.me/${DEVELOPER_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1] hover:text-[#08634E] dark:hover:text-[#3FD0AE] tabular-nums"
              >
                {DEVELOPER_INFO.phoneDisplay}
              </a>
            </div>
          </div>

          <div className="px-6 py-4 flex items-center gap-4">
            <Mail className="w-5 h-5 text-[#08634E] dark:text-[#3FD0AE] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-[#547067] dark:text-[#8FA99F]">ইমেইল ঠিকানা</p>
              <a
                href={`mailto:${DEVELOPER_INFO.email}`}
                className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1] hover:text-[#08634E] dark:hover:text-[#3FD0AE] break-all"
              >
                {DEVELOPER_INFO.email}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* App Information Card */}
      <section className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-6 space-y-4">
        <div className="flex items-center gap-3">
          <AppLogo className="w-10 h-10" />
          <div>
            <h3 className="text-base font-bold text-[#0F241E] dark:text-[#ECF5F1]">
              Household Information Assistant
            </h3>
            <p className="text-xs text-[#547067] dark:text-[#8FA99F]">
              বাংলা ও ইংরেজি স্মার্ট ডকুমেন্ট স্ক্যানার
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
          <div className="flex items-start gap-2.5 text-[#425E55] dark:text-[#A6C1B8]">
            <Info className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0 mt-0.5" />
            <span>প্রযুক্তি: React, Vite, Tailwind CSS, Tesseract.js OCR, Supabase PostgreSQL</span>
          </div>
          <div className="flex items-start gap-2.5 text-[#425E55] dark:text-[#A6C1B8]">
            <ShieldCheck className="w-4 h-4 text-[#08634E] dark:text-[#3FD0AE] shrink-0 mt-0.5" />
            <span>গোপনীয়তা: ডকুমেন্ট ছবি ব্রাউজারেই প্রসেস হয়; কোনো সার্ভারে আপলোড করা হয় না</span>
          </div>
        </div>

        <p className="text-xs text-[#5A756D] dark:text-[#8BA69C] pt-2 border-t border-[#E8F2EE] dark:border-[#1D342C]">
          বিশেষ দ্রষ্টব্য: এই অ্যাপ্লিকেশনটি কোনো সরকারি সেবা নয় এবং OCR ফলাফল বাংলাদেশ সরকার কর্তৃক আনুষ্ঠানিকভাবে যাচাইকৃত নয়।
        </p>
      </section>
    </div>
  );
}
