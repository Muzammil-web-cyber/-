interface BrandLogo3DProps {
  compact?: boolean;
  label?: string;
}

export function BrandLogo3D({ compact = false, label = 'Maktab-e-Sarf' }: BrandLogo3DProps) {
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none" dir="ltr">
      <img
        src="/assets/app-logo.png"
        alt="Maktab-e-Sarf"
        className={`shrink-0 rounded-xl object-contain drop-shadow-sm ${
          compact ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-10 h-10 sm:w-11 sm:h-11'
        }`}
      />
      <span
        className={`font-ui font-extrabold tracking-tight text-[#0F3D34] dark:text-[#F2D58C] whitespace-nowrap leading-none ${
          compact ? 'text-[15px] sm:text-[18px]' : 'text-[16px] sm:text-[20px] lg:text-[21px]'
        }`}
      >
        {label}
      </span>
    </span>
  );
}
