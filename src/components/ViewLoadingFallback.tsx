interface ViewLoadingFallbackProps {
  label?: string;
  compact?: boolean;
}

export function ViewLoadingFallback({
  label = 'لوڈ ہو رہا ہے...',
  compact = false,
}: ViewLoadingFallbackProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        compact
          ? 'w-full py-10 px-4 flex flex-col items-center justify-center gap-3 text-center'
          : 'max-w-4xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-4 text-center'
      }
    >
      <div className="w-full max-w-xs bg-white/90 dark:bg-[#13221F]/90 border border-[#DED9CC] dark:border-[#243B35] rounded-2xl px-6 py-6 shadow-sm space-y-3">
        <div className="w-36 h-1.5 bg-[#0F3D34]/15 dark:bg-white/15 rounded-full mx-auto overflow-hidden">
          <div className="w-16 h-full bg-[#D4AF5A] rounded-full splash-bar" />
        </div>
        <p className="text-xs sm:text-sm font-semibold text-[#0F3D34] dark:text-[#F2D58C]">
          {label}
        </p>
      </div>
    </div>
  );
}
