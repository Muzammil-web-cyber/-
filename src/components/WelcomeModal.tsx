import { useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { getTodayHadith } from '../data/dailyHadiths';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { speakArabic } from '../lib/speech';

interface WelcomeModalProps {
  name: string;
  lang: AppLanguage;
  t: UIStrings;
  isNewSignup?: boolean;
  onClose: () => void;
  onHideToday: () => void;
}

export function WelcomeModal({
  name,
  lang,
  t,
  isNewSignup = false,
  onClose,
  onHideToday,
}: WelcomeModalProps) {
  const hadith = getTodayHadith();
  const [dontShowToday, setDontShowToday] = useState(false);

  const handleDismiss = () => {
    if (dontShowToday) {
      onHideToday();
    } else {
      onClose();
    }
  };

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      onClick={handleDismiss}
    >
      <div
        className="max-w-lg w-full max-h-[92vh] overflow-y-auto bg-[#FFFDF8] dark:bg-[#13221F] border-2 border-[#C9A227]/65 rounded-3xl shadow-2xl p-5 sm:p-7 text-center space-y-4 relative page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t.close}
          className="absolute top-3 end-3 p-2 text-[#52615B] dark:text-[#A8B6B0] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] rounded-xl cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Greeting */}
        <div className="space-y-1 pt-1">
          <p className="text-[11px] sm:text-xs font-bold text-[#9A711D] dark:text-[#E5BC5E]">
            {isNewSignup
              ? lang === 'ur'
                ? 'مکتبِ صرف میں خوش آمدید'
                : 'Welcome to Maktab-e-Sarf'
              : lang === 'ur'
                ? 'آج کی صحیح حدیث'
                : 'Daily Authentic Hadith'}
          </p>
          <h2 className="font-editorial text-[20px] sm:text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-1 overflow-visible">
            {t.welcomeTitle}، {name}
          </h2>
        </div>

        {/* Daily Sahih Hadith Box */}
        <div className="maktab-inset px-4 py-4 sm:px-5 sm:py-5 space-y-3">
          <div className="flex items-center justify-center gap-2">
            <span className="text-[11px] font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
              {lang === 'ur' ? 'قال رسول الله ﷺ' : 'The Messenger of Allah ﷺ said:'}
            </span>
            <button
              type="button"
              onClick={() => speakArabic(hadith.arabic)}
              aria-label={t.listenAudio}
              className="p-1.5 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] hover:opacity-85 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-[19px] sm:text-[23px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.1]"
          >
            {hadith.arabic}
          </p>

          <p
            dir="rtl"
            className="text-xs sm:text-sm text-[#2A3330] dark:text-[#E5E2D8] leading-[2.3]"
          >
            {hadith.urdu}
          </p>

          {lang === 'en' && (
            <p
              dir="ltr"
              className="text-xs sm:text-sm font-ui text-[#52615B] dark:text-[#C5D1CC] leading-relaxed italic"
            >
              &ldquo;{hadith.english}&rdquo;
            </p>
          )}

          <p className="text-[11px] font-bold text-[#9A711D] dark:text-[#E5BC5E]">
            — {lang === 'ur' ? hadith.sourceUr : hadith.sourceEn}
          </p>
        </div>

        {/* Short Durood line */}
        <p
          dir="rtl"
          lang="ar"
          className="font-arabic text-[14px] sm:text-[16px] text-[#52615B] dark:text-[#B5C4BE] leading-[1.95]"
        >
          {t.duroodLine1}
        </p>

        <div className="space-y-3 pt-1">
          <button
            type="button"
            onClick={handleDismiss}
            className="maktab-btn-primary touch-btn w-full sm:w-auto px-8 py-2.5 text-xs sm:text-sm cursor-pointer"
          >
            {t.welcomeContinue}
          </button>

          <div className="pt-2 border-t border-[#EFECE4] dark:border-[#243B35] flex items-center justify-center">
            <label
              dir="ltr"
              className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-ui text-[#52615B] dark:text-[#B5C4BE] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={dontShowToday}
                onChange={(e) => setDontShowToday(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-[#C8C2B0] dark:border-[#34544B] accent-[#0B3D2E] dark:accent-[#E5BC5E] cursor-pointer"
              />
              <span>Don&apos;t show again today</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
