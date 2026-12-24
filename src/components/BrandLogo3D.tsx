interface BrandLogo3DProps {
  compact?: boolean;
  label?: string;
}

export function BrandLogo3D({ compact = false, label = 'مکتبِ صرف' }: BrandLogo3DProps) {
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      <span
        className={`relative shrink-0 inline-flex items-center justify-center rounded-xl logo-medallion-3d ${
          compact ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9 sm:w-11 sm:h-11'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="mlGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF2C8" />
              <stop offset="48%" stopColor="#E4B858" />
              <stop offset="100%" stopColor="#9A6D1F" />
            </linearGradient>
            <linearGradient id="mlPage" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EFE5CC" />
            </linearGradient>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="url(#mlGold)" strokeWidth="2.4" strokeOpacity="0.85" />
          <g transform="translate(32 33)">
            <path d="M-2 12 C-10 7 -18 8 -23 11 L-23 -10 C-17 -13 -9 -12 -2 -8 Z" fill="url(#mlPage)" stroke="url(#mlGold)" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M2 12 C10 7 18 8 23 11 L23 -10 C17 -13 9 -12 2 -8 Z" fill="url(#mlPage)" stroke="url(#mlGold)" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M-2.2 -8 Q0 -6 2.2 -8 L2.2 12 Q0 14 -2.2 12 Z" fill="url(#mlGold)" />
            <polygon points="0,-21 3.5,-16.5 0,-12 -3.5,-16.5" fill="url(#mlGold)" />
            <path d="M-24 14 Q-12 10 0 16 Q12 10 24 14" fill="none" stroke="url(#mlGold)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </svg>
      </span>
      <span
        className={`logo-3d-text font-editorial font-bold whitespace-nowrap overflow-visible leading-[2.25] py-1.5 inline-block ${
          compact ? 'text-[18px] sm:text-[22px]' : 'text-[19px] sm:text-[24px] lg:text-[26px]'
        }`}
      >
        {label}
      </span>
    </span>
  );
}
