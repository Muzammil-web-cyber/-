import { Sparkles } from 'lucide-react';
import type { AppLanguage } from '../lib/i18n';

interface AIChatFloatingButtonProps {
  onClick: () => void;
  lang: AppLanguage;
}

export function AIChatFloatingButton({ onClick }: AIChatFloatingButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Help by Maktab-e-sarf AI"
      title="Help by Maktab-e-sarf AI"
      className="fixed bottom-12 end-14 sm:bottom-14 sm:end-[72px] z-[100] flex flex-col items-center gap-1 cursor-pointer group no-print"
    >
      <span
        dir="ltr"
        className="px-2 py-0.5 rounded-full bg-[#0F3D34]/95 border border-[#D4AF5A]/80 text-[#F2D58C] font-ui text-[9px] sm:text-[10px] font-bold tracking-tight whitespace-nowrap shadow-md"
      >
        Help by Maktab-e-sarf AI
      </span>
      <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#0F3D34] via-[#175246] to-[#0D352D] group-hover:scale-105 group-active:scale-95 text-[#F2D58C] border-2 border-[#D4AF5A]/75 shadow-[0_8px_24px_rgba(15,61,52,0.45)] flex items-center justify-center transition-all">
        <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-12 transition-transform" />
      </span>
    </button>
  );
}
