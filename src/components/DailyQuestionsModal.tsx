import { useState } from 'react';
import { FolderOpen, Sparkles, X } from 'lucide-react';
import {
  DAILY_CORRECT_COINS,
  DAILY_WRONG_PENALTY,
} from '../lib/dailyQuestions';
import { DailyQuestionsRunner } from './DailyQuestionsRunner';
import type { DailyQuizAttempt, UserProfile } from '../types/sarf';

interface DailyQuestionsModalProps {
  user: UserProfile | null;
  onClose: () => void;
  onHideToday: () => void;
  onOpenFolder: () => void;
  onCompleted?: (attempt: DailyQuizAttempt) => void;
}

export function DailyQuestionsModal({
  user,
  onClose,
  onHideToday,
  onOpenFolder,
  onCompleted,
}: DailyQuestionsModalProps) {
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
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      onClick={handleDismiss}
    >
      <div
        className="max-w-lg w-full max-h-[92vh] overflow-y-auto bg-[#FFFDF8] dark:bg-[#13221F] border-2 border-[#C9A227]/70 rounded-3xl shadow-2xl p-4 sm:p-6 space-y-4 relative page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="بند کریں"
          className="absolute top-3 start-3 p-2 text-[#52615B] dark:text-[#A8B6B0] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] rounded-xl cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1 pt-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#9A711D] dark:text-[#E5BC5E]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>روزانہ 5 نئے سوالات · ہفتہ وار نمایاں طالب علم مقابلہ</span>
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0.5">
            آج کے سوالات
          </h2>
          <p className="text-[11px] sm:text-xs text-[#52615B] dark:text-[#C5D1CC] leading-[1.85]">
            ہر درست جواب پر <strong>+{DAILY_CORRECT_COINS} کوائن</strong>، غلط جواب پر{' '}
            <strong>-{DAILY_WRONG_PENALTY} کوائن</strong>۔ ہفتے کے آخر میں انہی کوائن پر نمایاں طالب علم چنا جاتا ہے۔
          </p>
        </div>

        <DailyQuestionsRunner user={user} compact onCompleted={onCompleted} />

        <div className="pt-2 border-t border-[#EFECE4] dark:border-[#243B35] flex flex-wrap items-center justify-between gap-3">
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

          <button
            type="button"
            onClick={onOpenFolder}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3D2E] dark:text-[#F2D58C] hover:underline cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>فولڈر میں کھولیں</span>
          </button>
        </div>
      </div>
    </div>
  );
}
