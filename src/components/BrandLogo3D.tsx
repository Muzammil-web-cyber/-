interface BrandLogo3DProps {
  compact?: boolean;
  label?: string;
  subtitle?: string;
  onDarkBand?: boolean;
}

export function BrandLogo3D({
  compact = false,
  label = 'مکتبِ صرف',
  subtitle,
  onDarkBand = false,
}: BrandLogo3DProps) {
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
      <img
        src="/assets/app-logo.png"
        alt="Maktab-e-Sarf"
        className={`shrink-0 rounded-2xl object-contain transition-transform ${
          onDarkBand
            ? 'ring-1 ring-[#D4AF37]/55 bg-[#FFFDF8]/10 p-0.5 shadow-sm'
            : 'drop-shadow-sm'
        } ${
          compact ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9 sm:w-11 sm:h-11'
        }`}
      />
      <span dir="rtl" className="flex flex-col items-start min-w-0 overflow-visible">
        <span
          className={`font-editorial font-bold whitespace-nowrap leading-[1.55] py-0 overflow-visible ${
            onDarkBand
              ? 'text-[#F5D77A] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
              : 'text-[#0B3D2E] dark:text-[#F2D58C]'
          } ${
            compact ? 'text-[15px] sm:text-[18px]' : 'text-[16px] sm:text-[20px] lg:text-[22px]'
          }`}
        >
          {label}
        </span>
        {subtitle && (
          <span
            className={`font-editorial font-medium whitespace-nowrap leading-[1.45] py-0 overflow-visible ${
              onDarkBand
                ? 'text-[#D7EAE2]'
                : 'text-[#52615B] dark:text-[#B5C4BE]'
            } text-[9.5px] sm:text-[11px]`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
