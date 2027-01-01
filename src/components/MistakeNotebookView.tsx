import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import {
  clearMistakes,
  incrementMistakeReview,
  loadMistakes,
  removeMistake,
  type MistakeEntry,
} from '../lib/mistakeNotebook';
import { toUrduDigits } from '../lib/numerals';
import { speakArabic } from '../lib/speech';
import type { AppView } from '../types/sarf';

interface MistakeNotebookViewProps {
  userId?: string | null;
  lang: AppLanguage;
  t: UIStrings;
  onNavigate: (view: AppView) => void;
}

export function MistakeNotebookView({
  userId,
  lang,
  t,
  onNavigate,
}: MistakeNotebookViewProps) {
  const [items, setItems] = useState<MistakeEntry[]>(() => loadMistakes(userId));
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<'all' | 'chapter' | 'rules' | 'conjugator'>('all');

  useEffect(() => {
    const refresh = () => setItems(loadMistakes(userId));
    refresh();
    window.addEventListener('maktab-mistakes-updated', refresh);
    return () => window.removeEventListener('maktab-mistakes-updated', refresh);
  }, [userId]);

  const filtered = filter === 'all' ? items : items.filter((item) => item.source === filter);

  const BackIcon = t.dir === 'rtl' ? ArrowRight : ArrowLeft;

  const sourceLabel = (src: MistakeEntry['source']) => {
    if (src === 'chapter') return lang === 'ur' ? 'اسباق' : 'Lessons';
    if (src === 'rules') return lang === 'ur' ? 'صرفی قوانین' : 'Rules';
    return lang === 'ur' ? 'گردان و اجراء' : 'Conjugation';
  };

  return (
    <div
      dir={t.dir}
      className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 page-enter"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="touch-btn inline-flex items-center gap-2 px-2 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <BackIcon className="w-4 h-4 shrink-0" />
          <span>{t.backHome}</span>
        </button>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearMistakes(userId);
              setItems([]);
            }}
            className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-2xl border border-[#9A3434]/35 text-[#9A3434] dark:text-[#F09A9A] hover:bg-[#FAF0F0] dark:hover:bg-[#3A1D1D] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'بیاض صاف کریں' : 'Clear All'}</span>
          </button>
        )}
      </div>

      <div className="maktab-hero p-5 sm:p-8 space-y-2">
        <h1 className="font-editorial text-[23px] sm:text-[30px] font-bold text-white">
          {t.mistakesTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[#EAF2EE] leading-[2.2]">{t.mistakesSub}</p>
      </div>

      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(['all', 'chapter', 'rules', 'conjugator'] as const).map((key) => {
            const count =
              key === 'all' ? items.length : items.filter((i) => i.source === key).length;
            const label =
              key === 'all' ? (lang === 'ur' ? 'سب' : 'All') : sourceLabel(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`touch-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                    : 'bg-[#FFFDF8] dark:bg-[#14221F] text-[#52615B] dark:text-[#C5D1CC] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
                }`}
              >
                {label} ({lang === 'ur' ? toUrduDigits(count) : count})
              </button>
            );
          })}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="maktab-card-gold p-8 sm:p-12 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822]">
            <BookOpen className="w-7 h-7" />
          </div>
          <p className="text-sm sm:text-base font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[2.1]">
            {t.mistakesEmpty}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const isRevealed = Boolean(revealed[item.id]);
            const pickedIdx = picked[item.id];
            const isPickedCorrect =
              pickedIdx !== undefined && pickedIdx === item.correctOptionIndex;

            return (
              <article
                key={item.id}
                className="maktab-card p-4 sm:p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52615B] dark:text-[#A9B8B2]">
                  <span className="font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
                    {sourceLabel(item.source)} · {item.sourceTitle}
                  </span>
                  <div className="flex items-center gap-2">
                    {item.reviewCount > 0 && (
                      <span>
                        {lang === 'ur'
                          ? `دہرایا گیا: ${toUrduDigits(item.reviewCount)}`
                          : `Reviewed: ${item.reviewCount}`}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setItems(removeMistake(userId, item.id))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] font-bold hover:opacity-85 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'یاد ہو گیا' : 'Mastered'}</span>
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className="text-sm sm:text-base font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[2.15]"
                >
                  {item.question}
                </p>

                {item.arabicPrompt && (
                  <div className="maktab-inset flex flex-wrap items-center gap-3 px-4 py-2.5">
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-[22px] sm:text-[26px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]"
                    >
                      {item.arabicPrompt}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakArabic(item.arabicPrompt || '')}
                      className="p-2 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] cursor-pointer"
                      aria-label={t.listenAudio}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {item.options && item.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {item.options.map((opt, idx) => {
                      const chosen = pickedIdx === idx;
                      const isCorrect = idx === item.correctOptionIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          dir="rtl"
                          onClick={() => {
                            setPicked((prev) => ({ ...prev, [item.id]: idx }));
                            setRevealed((prev) => ({ ...prev, [item.id]: true }));
                            setItems(incrementMistakeReview(userId, item.id));
                          }}
                          className={`touch-btn text-start px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                            isRevealed && isCorrect
                              ? 'bg-[#E8F2EE] dark:bg-[#193B33] border-[#0B3D2E] dark:border-[#4BA38E] text-[#0B3D2E] dark:text-[#C4F0E2]'
                              : chosen && !isCorrect
                                ? 'bg-[#FAF0F0] dark:bg-[#3A1E1E] border-[#9A3434] text-[#9A3434] dark:text-[#F5B0B0]'
                                : 'bg-[#FFFDF8] dark:bg-[#111E1B] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#E5E2D8] hover:border-[#C9A227]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRevealed((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                      if (!isRevealed) {
                        setItems(incrementMistakeReview(userId, item.id));
                      }
                    }}
                    className="maktab-btn-primary touch-btn px-4 py-2 text-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {isRevealed
                        ? lang === 'ur'
                          ? 'جواب چھپائیں'
                          : 'Hide Answer'
                        : lang === 'ur'
                          ? 'درست جواب دیکھیں'
                          : 'Show Correct Answer'}
                    </span>
                  </button>
                  {isPickedCorrect && (
                    <span className="text-xs font-bold text-[#0B3D2E] dark:text-[#86DFC4] star-pop">
                      {lang === 'ur' ? 'شاباش! اب یہ جواب درست ہے۔' : 'Great job! Correct now.'}
                    </span>
                  )}
                </div>

                {isRevealed && (
                  <div
                    dir="rtl"
                    className="maktab-inset p-3.5 space-y-1 text-xs sm:text-sm leading-[2.1]"
                  >
                    <p className="text-[#9A3434] dark:text-[#F09A9A]">
                      <strong>{lang === 'ur' ? 'آپ کا پچھلا جواب:' : 'Previous answer:'}</strong>{' '}
                      {item.yourAnswer || '—'}
                    </p>
                    <p className="text-[#0B3D2E] dark:text-[#9CE0C9]">
                      <strong>{lang === 'ur' ? 'درست جواب:' : 'Correct answer:'}</strong>{' '}
                      {item.correctAnswer}
                    </p>
                    {item.explanation && (
                      <p className="text-[#52615B] dark:text-[#C5D1CC]">{item.explanation}</p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
