import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Printer,
  RotateCcw,
  Share2,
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
  const [sharedToastId, setSharedToastId] = useState<string | null>(null);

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

  const handleShareMistake = (item: MistakeEntry) => {
    const text = `مکتبِ صرف — غلطی کا نوٹ\n(${sourceLabel(item.source)}: ${item.sourceTitle})\n\nسوال: ${item.question}\n${item.arabicPrompt ? `عربی: ${item.arabicPrompt}\n` : ''}درست جواب: ${item.correctAnswer}\n${item.explanation ? `وضاحت: ${item.explanation}\n` : ''}\n(مکتبِ صرف - علمِ صرف آسان اردو میں)`;
    if (navigator.share) {
      navigator.share({
        title: 'مکتبِ صرف — غلطی کا نوٹ',
        text,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text).then(() => {
        setSharedToastId(item.id);
        window.setTimeout(() => setSharedToastId(null), 2500);
      });
    }
  };

  return (
    <div
      dir={t.dir}
      className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 page-enter"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="touch-btn inline-flex items-center gap-2 px-2 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <BackIcon className="w-4 h-4 shrink-0" />
          <span>{t.backHome}</span>
        </button>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="touch-btn inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-2xl bg-[#0B3D2E] text-white hover:bg-[#14532D] shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'PDF پرنٹ / محفوظ کریں' : 'Export / Print PDF'}</span>
            </button>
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
          </div>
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
                className="maktab-card p-4 sm:p-6 space-y-3 relative"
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
                      onClick={() => handleShareMistake(item)}
                      title={lang === 'ur' ? 'شیئر کریں یا کاپی کریں' : 'Share or copy'}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FAF6EA] dark:bg-[#242E29] text-[#0B3D2E] dark:text-[#F2D58C] border border-[#C9A227]/40 font-bold hover:bg-[#F2E8D0] cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ur' ? 'شیئر' : 'Share'}</span>
                    </button>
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

                {sharedToastId === item.id && (
                  <div className="absolute top-2 left-2 z-10 bg-[#0B3D2E] text-[#F2D58C] text-[11px] px-3 py-1 rounded-lg shadow-lg font-bold star-pop">
                    {lang === 'ur' ? 'کلپ بورڈ پر کاپی ہو گیا!' : 'Copied to clipboard!'}
                  </div>
                )}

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

      {/* Printable Document for PDF Export / Offline Review */}
      <div className="hidden print:block print-mistakes-notebook bg-white text-[#1A211F] p-6 space-y-6 font-ui" dir="rtl">
        <div className="border-b-2 border-[#0B3D2E] pb-4 text-center space-y-1">
          <h2 className="text-2xl font-bold text-[#0B3D2E]">مکتبِ صرف — غلطیوں کی بیاض (Offline Study Notes)</h2>
          <p className="text-xs text-[#52615B]">Maktab-e-Sarf · علمِ صرف آسان اردو میں</p>
        </div>

        <div className="space-y-4">
          {items.map((item, idx) => (
            <div key={item.id} className="border border-[#E2DAC6] rounded-xl p-4 space-y-2 break-inside-avoid">
              <div className="flex justify-between items-center text-xs font-bold text-[#0B3D2E]">
                <span>سوال #{idx + 1} — {sourceLabel(item.source)}: {item.sourceTitle}</span>
                {item.reviewCount > 0 && <span>دہرایا گیا: {item.reviewCount} بار</span>}
              </div>
              <p className="text-base font-bold text-[#16221E]">{item.question}</p>
              {item.arabicPrompt && (
                <p className="font-arabic text-xl text-[#0B3D2E] bg-[#FAF6EA] p-2 rounded-lg">{item.arabicPrompt}</p>
              )}
              <div className="bg-[#FAF8F2] p-3 rounded-lg space-y-1 text-xs">
                <p className="text-[#0B3D2E] font-bold">درست جواب: {item.correctAnswer}</p>
                {item.yourAnswer && <p className="text-[#9A3434]">آپ کا پچھلا جواب: {item.yourAnswer}</p>}
                {item.explanation && <p className="text-[#52615B]">وضاحت: {item.explanation}</p>}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-[#E2DAC6] text-center text-xs text-[#52615B]">
          مکتبِ صرف · maktabesarf@gmail.com
        </div>
      </div>
    </div>
  );
}
