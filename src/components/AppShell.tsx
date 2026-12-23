import type { ReactNode } from 'react';
import { History, Home, LogIn, Settings, UserRound } from 'lucide-react';
import type { AppPage, UserProfile } from '../types.ts';

interface AppShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  children: ReactNode;
}

interface NavItem {
  id: AppPage;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'হোম', icon: Home },
  { id: 'history', label: 'হিস্ট্রি', icon: History },
  { id: 'settings', label: 'সেটিংস', icon: Settings },
  { id: 'developer', label: 'ডেভেলপার', icon: UserRound },
];

export function AppShell({
  currentPage,
  onNavigate,
  user,
  onOpenAuth,
  children,
}: AppShellProps) {
  const navActiveId: AppPage =
    currentPage === 'nid' || currentPage === 'birth' ? 'home' : currentPage;

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F9F6] text-[#0F241E] dark:bg-[#0B1512] dark:text-[#ECF5F1] transition-colors duration-200">
      {/* Desktop Top Bar — strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/90 dark:bg-[#0F1D19]/90 backdrop-blur-md border-b border-[#DCECE6] dark:border-[#1E352D]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-base sm:text-lg font-bold tracking-tight text-[#08634E] dark:text-[#3FD0AE] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Household Information Assistant
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="প্রধান নেভিগেশন"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = navActiveId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#08634E] text-[#08634E] dark:border-[#3FD0AE] dark:text-[#3FD0AE] font-semibold'
                      : 'border-transparent text-[#49635B] hover:text-[#0F241E] dark:text-[#9BB5AC] dark:hover:text-[#ECF5F1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-[#E8F4EF] text-[#08634E] hover:bg-[#DAECE5] dark:bg-[#193028] dark:text-[#7CE5CB] dark:hover:bg-[#213F35] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={user.email}
              >
                <UserRound className="w-4 h-4 shrink-0" />
                <span className="max-w-[110px] truncate">{user.fullName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#08634E] text-white hover:bg-[#064E3D] dark:bg-[#158468] dark:hover:bg-[#107058] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>লগইন</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {children}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#DCECE6] dark:border-[#1E352D] py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#547067] dark:text-[#89A59B]">
          <span>Household Information Assistant · ব্যক্তিগত তথ্য সহায়তাকারী অ্যাপ</span>
          <span>OCR ফলাফল বাংলাদেশ সরকার কর্তৃক আনুষ্ঠানিকভাবে যাচাইকৃত নয়</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar (4 sections, height 64px <= 15% cap with 56px top bar) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0F1D19]/95 backdrop-blur-md border-t border-[#DCECE6] dark:border-[#1E352D] pb-safe"
        aria-label="মোবাইল নেভিগেশন"
      >
        <div className="grid grid-cols-4 h-full items-center max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = navActiveId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#08634E] dark:text-[#3FD0AE] font-semibold'
                    : 'text-[#5C766E] dark:text-[#8BA69C]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
