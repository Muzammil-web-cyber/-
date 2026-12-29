import { ArrowLeft, ArrowRight, Award, Lock } from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { getLevelLessons } from '../data/levels';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { loadCompletedLessonIds } from '../lib/levelProgress';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { AppView, StageId, UserProfile } from '../types/sarf';

interface LevelsHubViewProps {
  user: UserProfile | null;
  isTeacher: boolean;
  lang: AppLanguage;
  t: UIStrings;
  onOpenStage: (stageId: StageId) => void;
  onNavigate: (view: AppView) => void;
}

const BOOK_SPINES = [
  'bg-gradient-to-b from-[#175B4B] to-[#0B2E26]',
  'bg-gradient-to-b from-[#234A78] to-[#132944]',
  'bg-gradient-to-b from-[#723244] to-[#411824]',
  'bg-gradient-to-b from-[#9A6F22] to-[#5E410F]',
  'bg-gradient-to-b from-[#2E5548] to-[#162C24]',
];

export function LevelsHubView({
  user,
  isTeacher,
  lang,
  t,
  onOpenStage,
  onNavigate,
}: LevelsHubViewProps) {
  const completedLessons = loadCompletedLessonIds(user?.uid);
  const BackIcon = t.dir === 'rtl' ? ArrowRight : ArrowLeft;
  const ForwardIcon = t.dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <div
      dir={t.dir}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 page-enter"
    >
      {/* Top navigation row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="touch-btn inline-flex items-center gap-2 px-3 rounded-2xl text-sm font-bold text-[#0E5A4C] dark:text-[#A9DFCE] hover:bg-[#E6F2EF] dark:hover:bg-[#193B33] transition-colors cursor-pointer"
        >
          <BackIcon className="w-4 h-4 shrink-0" />
          <span>{t.backHome}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('curriculum')}
          className="touch-btn px-4 py-2 bg-[#FFFEF9] dark:bg-[#14221F] border border-[#B08D57]/45 dark:border-[#243B35] hover:border-[#B08D57] hover:bg-[#F7F0E1] text-[#0E5A4C] dark:text-[#E5BC5E] text-xs sm:text-sm font-bold rounded-2xl shadow-xs transition-colors cursor-pointer"
        >
          {t.viewAllChapters}
        </button>
      </div>

      {/* Page heading */}
      <div className="bg-gradient-to-l from-[#083C32] via-[#0E5A4C] to-[#0B4F42] text-white rounded-3xl p-6 sm:p-8 space-y-2 shadow-[0_16px_34px_-18px_rgba(14,90,76,0.45)] border-2 border-[#C9A227]/65">
        <h1 className="font-editorial text-[24px] sm:text-[30px] font-bold text-[#F5D77A]">
          {lang === 'ur' ? 'تدریسی درجات (5 مراحل)' : 'Study Levels (5 Volumes)'}
        </h1>
        <p className="text-sm sm:text-base text-[#FAF5EA] leading-[2.1]">
          {lang === 'ur'
            ? 'کسی بھی درجے پر کلک کریں تاکہ اس کے اسباق اور امتحان کھل سکیں۔ ہر اگلا درجہ پچھلے درجے کے تمام اسباق مکمل ہونے پر کھلتا ہے۔'
            : 'Select any level to open its lessons and exam. Each next level unlocks after completing the previous level lessons.'}
        </p>
      </div>

      {/* 3D Books Standing on a Shelf */}
      <div className="book-shelf-perspective">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 pb-4">
          {CURRICULUM_STAGES.map((stage, idx) => {
            const isRules = Boolean(stage.isRulesLevel);
            const lessons = getLevelLessons(stage.id);
            const done = lessons.filter((l) => completedLessons.includes(l.id)).length;
            const total = lessons.length;
            const stagePassed = done === total && total > 0;
            const lockInfo = getStageLockInfo(
              stage.id,
              user?.completedChapters ?? [],
              isTeacher,
              user?.uid,
              completedLessons,
              user?.teacherUnlockedLevels
            );
            const locked = !lockInfo.unlocked;
            const spineClass = BOOK_SPINES[idx % BOOK_SPINES.length];

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onOpenStage(stage.id)}
                className={`book-card-3d text-start overflow-hidden flex flex-col justify-between cursor-pointer group border ${
                  locked
                    ? 'bg-[#F2EEE4] dark:bg-[#141E1C] border-[#D5CCBA] dark:border-[#283834]'
                    : isRules
                      ? 'bg-gradient-to-br from-[#FFFDF9] via-[#FDF5F6] to-[#F7ECEE] dark:from-[#21191D] dark:to-[#181316] border-[#5B2333]/35 dark:border-[#8D4A5E]/40'
                      : 'bg-gradient-to-br from-[#FFFFFF] via-[#FCFBF7] to-[#F3F0E6] dark:from-[#172824] dark:to-[#111E1B] border-[#D8D0BE] dark:border-[#28423B]'
                }`}
              >
                {/* 3D Book Spine Edge */}
                <span
                  aria-hidden="true"
                  className={`absolute top-0 bottom-0 start-0 w-3.5 ${
                    locked
                      ? 'bg-gradient-to-b from-[#9E9689] to-[#746D61] dark:from-[#3A4643] dark:to-[#222B29]'
                      : spineClass
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-6 start-0.5 w-2.5 h-[2px] bg-[#E5BC5E]/75 rounded-full"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-6 start-0.5 w-2.5 h-[2px] bg-[#E5BC5E]/75 rounded-full"
                />

                <div className="ps-7 pe-5 pt-5 pb-4 space-y-3 relative">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-xs sm:text-sm font-bold leading-[2] ${
                        locked
                          ? 'text-[#6A6F6C] dark:text-[#96A29E]'
                          : isRules
                            ? 'text-[#5B2333] dark:text-[#E5A7B9]'
                            : 'text-[#0F3D34] dark:text-[#A9DFCE]'
                      }`}
                    >
                      {t.stageWord} {idx + 1}
                    </span>

                    {stagePassed ? (
                      <span
                        title={t.passedLabel}
                        className="gold-seal-3d seal-stamp w-10 h-10 rounded-full inline-flex items-center justify-center text-[#0B2822] shrink-0"
                      >
                        <Award className="w-5 h-5" />
                      </span>
                    ) : locked ? (
                      <span
                        title={t.lockedLabel}
                        className="lock-badge-3d w-10 h-10 rounded-xl inline-flex items-center justify-center text-[#2D2A24] dark:text-[#D9E0DC] shrink-0"
                      >
                        <Lock className="w-5 h-5" />
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] text-[11px] font-bold">
                        {t.unlockedLabel}
                      </span>
                    )}
                  </div>

                  <h2
                    dir="rtl"
                    className={`font-editorial text-[20px] sm:text-[23px] font-bold transition-colors py-0 ${
                      locked
                        ? 'text-[#525E59] dark:text-[#8E9B96]'
                        : isRules
                          ? 'text-[#2D171E] dark:text-[#F5E6EA] group-hover:text-[#5B2333] dark:group-hover:text-[#F2BAC9]'
                          : 'text-[#1A211F] dark:text-[#F0ECE1] group-hover:text-[#0F3D34] dark:group-hover:text-[#F2D58C]'
                    }`}
                  >
                    {stage.title.split(':')[1]?.trim() || stage.title}
                  </h2>

                  <p
                    dir="rtl"
                    className="text-xs sm:text-sm text-[#525E59] dark:text-[#B5C4BE] leading-[2.1]"
                  >
                    {stage.subtitle}
                  </p>
                </div>

                <div className="ps-7 pe-5 py-3 border-t border-[#E6DFCF] dark:border-[#243B35] bg-white/55 dark:bg-black/15 flex items-center justify-between gap-2 text-xs sm:text-sm leading-[2] tabular-nums">
                  {locked ? (
                    <span className="text-[#9A3434] dark:text-[#F09A9A] inline-flex items-center gap-1.5 font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      {lockInfo.teacherLocked ? (
                        <span>{lang === 'ur' ? 'استاد کی جانب سے بند' : 'Locked by Teacher'}</span>
                      ) : (
                        <span>
                          {t.stageWord} {lockInfo.prevStageNumber}:{' '}
                          <span dir="ltr">
                            {lockInfo.passedCount}/{lockInfo.requiredCount}
                          </span>
                        </span>
                      )}
                    </span>
                  ) : (
                    <>
                      <span className="text-[#525E59] dark:text-[#C5D1CC] font-bold">
                        <span dir="ltr">
                          {done}/{total}
                        </span>{' '}
                        · {stage.chapterRange}
                      </span>
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
                          isRules
                            ? 'text-[#5B2333] dark:text-[#E5A7B9]'
                            : 'text-[#0F3D34] dark:text-[#E5BC5E]'
                        }`}
                      >
                        <span>{t.openPage}</span>
                        <ForwardIcon className="w-4 h-4 shrink-0" />
                      </span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className="h-3 rounded-full bg-gradient-to-b from-[#C8B899] via-[#9E8762] to-[#6E5B3F] dark:from-[#3C3326] dark:via-[#2A2319] dark:to-[#18130D] shadow-lg mx-1"
        />
      </div>
    </div>
  );
}
