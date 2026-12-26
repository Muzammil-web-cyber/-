import { lazy, Suspense } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, BookOpen, Lock, PenTool, Puzzle } from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import { ALL_SARFI_QAWANIN } from '../data/sarfiQawanin';
import type { UIStrings } from '../lib/i18n';
import { formatUrduFraction, formatUrduPercent, toUrduDigits } from '../lib/numerals';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { ObjectiveAttempt, StageId, UserProfile, WrittenSubmission } from '../types/sarf';
import { ViewLoadingFallback } from './ViewLoadingFallback';

const RulesLevelView = lazy(() =>
  import('./RulesLevelView').then((m) => ({ default: m.RulesLevelView }))
);

const LIBRARY_IMG = '/src/assets/images/library_abwab_banner_1797782043563.jpg';

const STAGE_THEME: Record<
  StageId,
  { accent: string; softBg: string; levelNum: string }
> = {
  foundation: {
    accent: 'text-[#0F3D34]',
    softBg: 'from-[#0F3D34]/90 via-[#0F3D34]/75 to-[#175246]/55',
    levelNum: 'درجہ 1',
  },
  core: {
    accent: 'text-[#144c41]',
    softBg: 'from-[#144c41]/92 via-[#0F3D34]/75 to-[#2c5c50]/55',
    levelNum: 'درجہ 2',
  },
  abwab: {
    accent: 'text-[#6e521e]',
    softBg: 'from-[#3a2d12]/92 via-[#524019]/75 to-[#0F3D34]/55',
    levelNum: 'درجہ 3',
  },
  rules: {
    accent: 'text-[#5B2333]',
    softBg: 'from-[#461926]/94 via-[#5B2333]/80 to-[#0F3D34]/55',
    levelNum: 'درجہ 4',
  },
  advanced: {
    accent: 'text-[#1A211F]',
    softBg: 'from-[#182120]/95 via-[#0F3D34]/80 to-[#223431]/60',
    levelNum: 'درجہ 5',
  },
};

interface StagePageViewProps {
  stageId: StageId;
  user: UserProfile | null;
  isTeacher: boolean;
  t: UIStrings;
  attempts: ObjectiveAttempt[];
  submissions: WrittenSubmission[];
  onSelectStage: (stageId: StageId) => void;
  onOpenChapter: (chapterId: string) => void;
  onRulesLevelCompleted: () => Promise<void>;
  onOpenConjugator: () => void;
  onGoHome: () => void;
}

export function StagePageView({
  stageId,
  user,
  isTeacher,
  t,
  attempts,
  submissions,
  onSelectStage,
  onOpenChapter,
  onRulesLevelCompleted,
  onOpenConjugator,
  onGoHome,
}: StagePageViewProps) {
  const completed = user?.completedChapters ?? [];
  const stageIndex = CURRICULUM_STAGES.findIndex((s) => s.id === stageId);
  const stage = CURRICULUM_STAGES[stageIndex] ?? CURRICULUM_STAGES[0];
  const prevStage = stageIndex > 0 ? CURRICULUM_STAGES[stageIndex - 1] : null;
  const nextStage =
    stageIndex < CURRICULUM_STAGES.length - 1 ? CURRICULUM_STAGES[stageIndex + 1] : null;

  const lockInfo = getStageLockInfo(stage.id, completed, isTeacher);
  const nextLockInfo = nextStage
    ? getStageLockInfo(nextStage.id, completed, isTeacher)
    : null;

  const isRulesLevel = Boolean(stage.isRulesLevel);
  const rulesLevelDone = completed.includes(RULES_LEVEL_COMPLETE_ID);
  const chapters = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
  const completedInStage = isRulesLevel
    ? rulesLevelDone
      ? 1
      : 0
    : chapters.filter((c) => completed.includes(c.id)).length;
  const totalInStage = isRulesLevel ? 1 : chapters.length;
  const pct = totalInStage > 0 ? Math.round((completedInStage / totalInStage) * 100) : 0;
  const theme = STAGE_THEME[stage.id];

  const getBestAttempt = (chapterId: string): ObjectiveAttempt | null => {
    const chAtt = attempts.filter((a) => a.chapterId === chapterId);
    if (!chAtt.length) return null;
    return chAtt.reduce((best, cur) => {
      const bp = best.score / (best.total || 10);
      const cp = cur.score / (cur.total || 10);
      return cp > bp ? cur : best;
    });
  };

  const getWrittenStats = (chapterId: string) => {
    const list = submissions.filter((s) => s.chapterId === chapterId);
    const total = new Set(list.map((s) => s.questionId)).size;
    const approved = new Set(
      list.filter((s) => s.status === 'approved').map((s) => s.questionId)
    ).size;
    return { total, approved };
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-20 space-y-8 page-enter">
      {/* Top Breadcrumb + 5-Level Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onGoHome}
          className="touch-btn inline-flex items-center gap-2 px-2 text-sm font-bold text-[#0F3D34] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>تمام درجات پر واپس</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EFECE4] rounded-xl">
          {CURRICULUM_STAGES.map((st, idx) => {
            const stLock = getStageLockInfo(st.id, completed, isTeacher);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStage(st.id)}
                className={`touch-btn px-3.5 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  st.id === stage.id
                    ? 'bg-white text-[#0F3D34] shadow-sm'
                    : stLock.unlocked
                      ? 'text-[#525E59] hover:text-[#1A211F]'
                      : 'text-[#848C88] opacity-85'
                }`}
              >
                {!stLock.unlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                <span>
                  {t.stageWord} {toUrduDigits(idx + 1)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Stage Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#DED9CC] bg-[#0F3D34] text-white">
        <img
          src={LIBRARY_IMG}
          alt={stage.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className={`relative z-10 bg-gradient-to-l ${theme.softBg} p-6 sm:p-10 space-y-4`}>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-white/90 leading-[2.2]">
            <span>{theme.levelNum}</span>
            <span aria-hidden="true">·</span>
            <span>{toUrduDigits(stage.chapterRange)}</span>
            <span aria-hidden="true">·</span>
            <span>سطح: {stage.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>{lockInfo.unlocked ? t.unlockedLabel : t.lockedLabel}</span>
          </div>

          <h1 className="font-editorial text-[24px] sm:text-[30px] font-bold text-white">
            {toUrduDigits(stage.title)}
          </h1>
          <p className="text-white/95 max-w-3xl leading-[2.2]">
            {toUrduDigits(stage.subtitle)}
          </p>
          <p className="text-sm text-[#e3c485] font-bold leading-[2.2]">
            مقصد: {toUrduDigits(stage.goal)}
          </p>

          <div className="pt-2 max-w-md space-y-2">
            <div className="flex items-center justify-between text-sm text-white/90 leading-[2.2]">
              <span>اس درجے میں پیش رفت</span>
              <span className="font-bold">
                {isRulesLevel ? (
                  rulesLevelDone ? (
                    <span className="ltr-frac">
                      {formatUrduFraction(ALL_SARFI_QAWANIN.length, ALL_SARFI_QAWANIN.length)}
                    </span>
                  ) : (
                    formatUrduPercent(pct)
                  )
                ) : (
                  <>
                    <span className="ltr-frac">{formatUrduFraction(completedInStage, totalInStage)}</span>{' '}
                    ({formatUrduPercent(pct)})
                  </>
                )}
              </span>
            </div>
            <div className="w-full h-2.5 bg-white/25 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#e3c485] rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {isTeacher && (
        <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 text-[#0F3D34] text-sm px-4 py-3 rounded-xl">
          {t.teacherBypassNote}
        </div>
      )}

      {/* Locked State Gate */}
      {!lockInfo.unlocked ? (
        <div className="bg-white border border-[#DED9CC] rounded-2xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#FAF0F0] text-[#9A3434] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="font-editorial text-[26px] font-bold text-[#1A211F]">
            یہ درجہ ابھی بند ہے
          </h2>
          <p className="text-[#525E59] max-w-xl mx-auto leading-[2.2]">
            {lockInfo.prevIsRulesLevel ? (
              <>
                اگلا درجہ کھولنے کے لیے پہلے{' '}
                <strong className="text-[#0F3D34]">{lockInfo.prevStageShortTitle}</strong> کے
                تمام {toUrduDigits(8)} ابواب کے امتحانات (کم از کم{' '}
                <strong>{formatUrduPercent(90)}</strong>) پاس کرنا ضروری ہے۔
              </>
            ) : (
              <>
                اگلا درجہ کھولنے کے لیے پہلے{' '}
                <strong className="text-[#0F3D34]">{lockInfo.prevStageShortTitle}</strong> کے
                تمام <strong>{toUrduDigits(lockInfo.requiredCount)}</strong> اسباق کے معروضی امتحانات (کم از کم{' '}
                <strong className="ltr-frac">{formatUrduFraction(5, 5)}</strong> ·{' '}
                <strong>{formatUrduPercent(90)}</strong>) پاس کرنا ضروری ہے۔ ابھی آپ نے{' '}
                <strong className="ltr-frac">
                  {formatUrduFraction(lockInfo.passedCount, lockInfo.requiredCount)}
                </strong>{' '}
                اسباق پاس کیے ہیں۔
              </>
            )}
          </p>
          {lockInfo.prevStageId && (
            <button
              type="button"
              onClick={() => onSelectStage(lockInfo.prevStageId!)}
              className="touch-btn inline-flex items-center gap-2 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white font-bold rounded-xl transition-colors cursor-pointer"
            >
              <span>{lockInfo.prevStageShortTitle} مکمل کریں</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      ) : isRulesLevel ? (
        <Suspense fallback={<ViewLoadingFallback compact />}>
          <RulesLevelView
            userId={user?.uid}
            isTeacher={isTeacher}
            isLevelAlreadyComplete={rulesLevelDone}
            revisionHint={stage.revisionHint}
            onCompleteLevel={onRulesLevelCompleted}
            onOpenLevel5={() => onSelectStage('advanced')}
          />
        </Suspense>
      ) : (
        <div className="space-y-5">
          {/* Short revision of previous level */}
          {stage.revisionHint && (
            <div className="bg-[#FAF6EA] border border-[#DEC98A] rounded-2xl p-5 text-[#563E10] space-y-1.5">
              <p className="font-bold">مختصر اعادہ (پچھلے درجے سے ربط)</p>
              <p className="leading-[2.1]">{stage.revisionHint}</p>
            </div>
          )}

          {/* Chapters of This Stage */}
          <div className="space-y-4">
            {chapters.map((chapter) => {
              const isCompleted = completed.includes(chapter.id);
              const best = getBestAttempt(chapter.id);
              const written = getWrittenStats(chapter.id);

              return (
                <div
                  key={chapter.id}
                  onClick={() => onOpenChapter(chapter.id)}
                  className="bg-white border border-[#DED9CC] hover:border-[#0F3D34] rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all cursor-pointer group hover:shadow-sm"
                >
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#525E59] leading-[2.2]">
                      <span className="font-bold text-[#0F3D34]">
                        {t.chapterWord} {toUrduDigits(chapter.number)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{chapter.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>تقریباً {toUrduDigits(chapter.estimatedMinutes)} منٹ</span>
                      {isCompleted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#0F3D34] font-bold">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            {t.passedLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-editorial text-[22px] sm:text-[26px] font-bold text-[#1A211F] group-hover:text-[#0F3D34] transition-colors">
                      {chapter.title}
                    </h2>
                    <p className="text-[#525E59] leading-[2.2]">
                      {chapter.subtitle}
                    </p>

                    <div className="flex flex-wrap items-center gap-5 pt-2 text-sm text-[#525E59] leading-[2.2]">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-[#0F3D34] shrink-0" />
                        <span>
                          معروضی:{' '}
                          {best !== null ? (
                            <span className="ltr-frac font-bold text-[#0F3D34]">
                              {formatUrduFraction(best.score, best.total || 10)}
                            </span>
                          ) : (
                            `${toUrduDigits(5)} سوالات (پاس: ${formatUrduPercent(90)})`
                          )}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <PenTool className="w-4 h-4 text-[#A67C2E] shrink-0" />
                        <span>
                          مشقی:{' '}
                          <span className="ltr-frac font-bold text-[#1A211F]">
                            {formatUrduFraction(written.total, 15)}
                          </span>{' '}
                          جمع شدہ · {toUrduDigits(45)} منٹ امتحان
                        </span>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="touch-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0F3D34] group-hover:bg-[#175246] text-white text-sm font-bold rounded-xl transition-colors self-start md:self-center whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>سبق کھولیں</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Level 5 Direct Link to All 22 Abwab Seegha Identification Practice */}
          {stage.id === 'advanced' && (
            <div className="bg-[#EEF3FA] border border-[#1E3A5F]/25 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <p className="font-bold text-[#1E3A5F] text-lg inline-flex items-center gap-2">
                  <Puzzle className="w-5 h-5 shrink-0" />
                  <span>22 ابواب صیغہ پہچان کی عملی مشق</span>
                </p>
                <p className="text-[#394B61] leading-[2.1]">
                  صرف باب نصر ہی نہیں بلکہ تمام 22 ابواب (6 ثلاثی مجرد، 12 مزید فیہ، 1 رباعی مجرد، 3
                  رباعی مزید فیہ) کی مکمل گردانیں اور صیغہ پہچان کے امتحانات گردان و اجراء میں حل کریں۔
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenConjugator}
                className="touch-btn inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#1E3A5F] hover:bg-[#274A78] text-white font-bold rounded-xl cursor-pointer shrink-0"
              >
                <span>گردان و اجراء کھولیں</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Prev / Next Stage Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#DED9CC]">
        {prevStage ? (
          <button
            type="button"
            onClick={() => onSelectStage(prevStage.id)}
            className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#DED9CC] hover:border-[#0F3D34] text-[#1A211F] text-sm font-bold rounded-xl transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>پچھلا درجہ: {prevStage.title.split(':')[0]}</span>
          </button>
        ) : (
          <div />
        )}

        {nextStage && (
          <button
            type="button"
            onClick={() => onSelectStage(nextStage.id)}
            className={`touch-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl transition-colors cursor-pointer ${
              nextLockInfo?.unlocked
                ? 'bg-[#0F3D34] hover:bg-[#175246] text-white'
                : 'bg-[#EFECE4] text-[#525E59] border border-[#DED9CC]'
            }`}
          >
            {!nextLockInfo?.unlocked && <Lock className="w-4 h-4 shrink-0" />}
            <span>
              {nextLockInfo?.unlocked
                ? `اگلا درجہ: ${nextStage.title.split(':')[0]}`
                : `${nextStage.title.split(':')[0]} (بند ہے)`}
            </span>
            {nextLockInfo?.unlocked && <ArrowLeft className="w-4 h-4 shrink-0" />}
          </button>
        )}
      </div>
    </div>
  );
}
