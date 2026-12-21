import { X } from 'lucide-react';
import type { UIStrings } from '../lib/i18n';

interface WelcomeModalProps {
  name: string;
  t: UIStrings;
  onClose: () => void;
}

export function WelcomeModal({ name, t, onClose }: WelcomeModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-lg w-full bg-white border border-[#DED9CC] rounded-2xl overflow-hidden shadow-xl p-5 sm:p-8 text-center space-y-4 sm:space-y-5 relative page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label={t.close}
          className="absolute top-3 end-3 p-2 text-[#525E59] hover:text-[#1A211F] rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 rounded-xl px-3.5 py-4 sm:px-4 sm:py-5 space-y-2">
          <p className="font-arabic text-[20px] sm:text-[26px] font-bold text-[#0F3D34] leading-[1.95]">
            {t.duroodLine1}
          </p>
          <p className="font-arabic text-[15px] sm:text-[18px] text-[#1A211F] leading-[2]">
            {t.duroodLine2}
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-editorial text-[20px] sm:text-[26px] font-bold text-[#1A211F]">
            {t.welcomeTitle}، {name}
          </h2>
          <p className="text-xs sm:text-sm text-[#525E59] leading-[2.05]">
            {t.welcomeNote}
          </p>
        </div>

        <button
          onClick={onClose}
          className="touch-btn px-7 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer"
        >
          {t.welcomeContinue}
        </button>
      </div>
    </div>
  );
}
