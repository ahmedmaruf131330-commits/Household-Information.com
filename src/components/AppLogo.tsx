interface AppLogoProps {
  className?: string;
}

export function AppLogo({ className = 'w-9 h-9' }: AppLogoProps) {
  return (
    <div
      className={`${className} rounded-xl bg-[#08634E] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#08634E]/20`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-[58%] h-[58%]"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 8V6a2 2 0 0 1 2-2h2" />
        <path d="M16 4h2a2 2 0 0 1 2 2v2" />
        <path d="M20 16v2a2 2 0 0 1-2 2h-2" />
        <path d="M8 20H6a2 2 0 0 1-2-2v-2" />
        <path d="M7 12h10" />
        <rect x="8" y="8" width="8" height="8" rx="1.5" strokeOpacity="0.45" />
      </svg>
    </div>
  );
}
