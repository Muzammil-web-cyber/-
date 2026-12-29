import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  BookOpen,
} from 'lucide-react';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { getLevelLessons } from '../data/levels';
import type { UIStrings } from '../lib/i18n';
import { loadCompletedLessonIds, markLessonCompleted } from '../lib/levelProgress';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { ObjectiveAttempt, StageId, UserProfile, WrittenSubmission } from '../types/sarf';
import { ViewLoadingFallback } from './ViewLoadingFallback';

const LevelLessonView = lazy(() =>
  import('./LevelLessonView').then((m) => ({ default: m.LevelLessonView }))
);
const LevelExamView = lazy(() =>
  import('./LevelExamView').then((m) => ({ default: m.LevelExamView }))
);

const LIBRARY_IMG = '/src/assets/images/library_abwab_banner_1797782043563.jpg';

const STAGE_THEME: Record<StageId, { softBg: string; levelNum: string }> = {
  foundation: {
    softBg: 'from-[#0F3D34]/90 via-[#0F3D34]/75 to-[#175246]/55',
    levelNum: 'درجہ 1',
  },
  core: {
    softBg: 'from-[#144c41]/92 via-[#0F3D34]/75 to-[#2c5c50]/55',
    levelNum: 'درجہ 2',
  },
  abwab: {
    softBg: 'from-[#3a2d12]/92 via-[#524019]/75 to-[#0F3D34]/55',
    levelNum: 'درجہ 3',
  },
  rules: {
    softBg: 'from-[#461926]/94 via-[#5B2333]/80 to-[#0F3D34]/55',
    levelNum: 'درجہ 4',
  },
  advanced: {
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
  onSelectStage,
  onGoHome,
}: StagePageViewProps) {
  const userId = user?.uid ?? null;
  const [completedLessons, setCompletedLessons] = useState<string[]>(() =>
    loadCompletedLessonIds(userId)
  );
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [examOpen, setExamOpen] = useState(false);

  useEffect(() => {
    setCompletedLessons(loadCompletedLessonIds(userId));
  }, [userId]);

  useEffect(() => {
    setActiveLessonId(null);
    setExamOpen(false);
  }, [stageId]);

  const stageIndex = CURRICULUM_STAGES.findIndex((s) => s.id === stageId);
  const stage = CURRICULUM_STAGES[stageIndex] ?? CURRICULUM_STAGES[0];
  const prevStage = stageIndex > 0 ? CURRICULUM_STAGES[stageIndex - 1] : null;
  const nextStage =
    stageIndex < CURRICULUM_STAGES.length - 1 ? CURRICULUM_STAGES[stageIndex + 1] : null;

  const lessons = useMemo(() => getLevelLessons(stage.id), [stage.id]);
  const completedInStage = lessons.filter((l) => completedLessons.includes(l.id)).length;
  const totalInStage = lessons.length;
  const pct = totalInStage > 0 ? Math.round((completedInStage / totalInStage) * 100) : 0;

  const lockInfo = getStageLockInfo(
    stage.id,
    user?.completedChapters ?? [],
    isTeacher,
    userId,
    completedLessons,
    user?.teacherUnlockedLevels
  );
  const nextLockInfo = nextStage
    ? getStageLockInfo(
        nextStage.id,
        user?.completedChapters ?? [],
        isTeacher,
        userId,
        completedLessons,
        user?.teacherUnlockedLevels
      )
    : null;

  const theme = STAGE_THEME[stage.id];

  const handleCompleteLesson = (lessonId: string) => {
    const next = markLessonCompleted(userId, lessonId);
    setCompletedLessons(next);
  };

  if (examOpen && lockInfo.unlocked) {
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <LevelExamView
          stageId={stage.id}
          userId={userId ?? undefined}
          studentName={user?.displayName}
          userVoiceMarks={user?.levelExamVoiceMarks}
          onBack={() => {
            setExamOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </Suspense>
    );
  }

  if (activeLessonId && lockInfo.unlocked) {
    const activeIdx = lessons.findIndex((l) => l.id === activeLessonId);
    const activeLesson = lessons[activeIdx];
    if (activeLesson) {
      return (
        <Suspense fallback={<ViewLoadingFallback />}>
          <LevelLessonView
            lesson={activeLesson}
            totalLessonsInLevel={lessons.length}
            isCompleted={completedLessons.includes(activeLesson.id)}
            hasPrev={activeIdx > 0}
            hasNext={activeIdx < lessons.length - 1}
            onBack={() => {
              setActiveLessonId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPrev={() => {
              const prev = lessons[activeIdx - 1];
              if (prev) {
                setActiveLessonId(prev.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            onNext={() => {
              const nxt = lessons[activeIdx + 1];
              if (nxt) {
                setActiveLessonId(nxt.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            onComplete={() => handleCompleteLesson(activeLesson.id)}
            onOpenExam={() => {
              setActiveLessonId(null);
              setExamOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </Suspense>
      );
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-20 space-y-8 page-enter">
      {/* Top Breadcrumb + 5-Level Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onGoHome}
          className="touch-btn inline-flex items-center gap-2 px-2 text-sm font-bold text-[#0E5A4C] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>تمام درجات پر واپس</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F7F0E1] dark:bg-[#162622] rounded-2xl border border-[#DFCFAF] dark:border-[#243B35]">
          {CURRICULUM_STAGES.map((st, idx) => {
            const stLock = getStageLockInfo(
              st.id,
              user?.completedChapters ?? [],
              isTeacher,
              userId,
              completedLessons,
              user?.teacherUnlockedLevels
            );
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStage(st.id)}
                className={`touch-btn px-3.5 py-2 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  st.id === stage.id
                    ? 'bg-[#FFFEF9] dark:bg-[#0B4F42] text-[#0E5A4C] dark:text-[#F5D77A] shadow-xs border border-[#B08D57]/55'
                    : stLock.unlocked
                      ? 'text-[#4C625B] dark:text-[#B5C4BE] hover:text-[#0E5A4C] dark:hover:text-white'
                      : 'text-[#848C88] opacity-85'
                }`}
              >
                {!stLock.unlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                <span>
                  {t.stageWord} {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Banner */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#C9A227]/65 dark:border-[#243B35] bg-[#0B4F42] text-white shadow-[0_16px_34px_-18px_rgba(14,90,76,0.45)]">
        <img
          src={LIBRARY_IMG}
          alt={stage.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className={`relative z-10 bg-gradient-to-l ${theme.softBg} p-6 sm:p-10 space-y-4`}>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-white/90 leading-[2]">
            <span>{theme.levelNum}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{totalInStage} اسباق</span>
            <span aria-hidden="true">·</span>
            <span>{stage.difficulty}</span>
          </div>

          <h1 className="font-editorial text-[24px] sm:text-[30px] font-bold text-white">
            {stage.title}
          </h1>
          <p className="text-white/95 max-w-3xl leading-[2.1]">
            {stage.subtitle}
          </p>

          <div className="pt-2 max-w-md space-y-2">
            <div className="flex items-center justify-between text-sm text-white/90 tabular-nums">
              <span>مکمل اسباق</span>
              <span className="font-bold">
                <span dir="ltr">
                  {completedInStage}/{totalInStage}
                </span>{' '}
                ({pct}%)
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

      {/* Locked State */}
      {!lockInfo.unlocked ? (
        <div className="bg-[#FFFEF9] dark:bg-[#14221F] border border-[#B08D57]/45 dark:border-[#243B35] rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF0F0] text-[#9A3434] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="font-editorial text-[26px] font-bold text-[#132A24] dark:text-[#F0ECE1]">
            یہ درجہ ابھی بند ہے
          </h2>
          {lockInfo.teacherLocked ? (
            <p className="text-[#4C625B] dark:text-[#B5C4BE] max-w-xl mx-auto leading-[2.1]">
              یہ درجہ فی الحال استاد کی جانب سے بند کیا گیا ہے۔ کھولنے کے لیے استاد سے رابطہ کریں۔
            </p>
          ) : (
            <>
              <p className="text-[#4C625B] dark:text-[#B5C4BE] max-w-xl mx-auto leading-[2.1] tabular-nums">
                {lockInfo.prevStageShortTitle} کے تمام{' '}
                <strong>{lockInfo.requiredCount}</strong> اسباق مکمل کریں (
                <strong dir="ltr">
                  {lockInfo.passedCount}/{lockInfo.requiredCount}
                </strong>
                ) تاکہ یہ درجہ کھل سکے۔
              </p>
              {lockInfo.prevStageId && (
                <button
                  type="button"
                  onClick={() => onSelectStage(lockInfo.prevStageId!)}
                  className="touch-btn inline-flex items-center gap-2 px-6 py-3 bg-[#0E5A4C] hover:bg-[#B08D57] text-white font-bold rounded-2xl transition-colors cursor-pointer"
                >
                  <span>{lockInfo.prevStageShortTitle} کھولیں</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Ordered Lessons List — Zero marks, zero page numbers */}
          {lessons.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            return (
              <div
                key={lesson.id}
                onClick={() => {
                  setActiveLessonId(lesson.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="bg-[#FFFEF9] dark:bg-[#14221F] border border-[#C9A227]/45 dark:border-[#243B35] hover:border-[#B08D57] rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all cursor-pointer group shadow-[0_8px_22px_-14px_rgba(14,90,76,0.16)] hover:shadow-[0_14px_28px_-14px_rgba(176,141,87,0.3)]"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-[#4C625B] dark:text-[#B5C4BE]">
                    <span className="font-bold text-[#0E5A4C] dark:text-[#E5BC5E] tabular-nums">
                      سبق {lesson.order}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[#0E5A4C] dark:text-[#A9DFCE] font-bold">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-[#C9A227]" />
                        <span>مکمل</span>
                      </span>
                    )}
                  </div>

                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#132A24] dark:text-[#F0ECE1] group-hover:text-[#0E5A4C] dark:group-hover:text-[#F2D58C] transition-colors">
                    {lesson.title}
                  </h2>
                  <p className="text-sm text-[#4C625B] dark:text-[#B5C4BE] leading-[2]">
                    {lesson.summary}
                  </p>
                </div>

                <button
                  type="button"
                  className="touch-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0E5A4C] group-hover:bg-[#B08D57] text-white text-sm font-bold rounded-2xl transition-colors self-start md:self-center whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                >
                  <BookOpen className="w-4 h-4 shrink-0 text-[#F5D77A] group-hover:text-white transition-colors" />
                  <span>سبق پڑھیں</span>
                </button>
              </div>
            );
          })}

          {/* End-of-Level Exam Button (All 5 Levels) */}
          <div className="bg-gradient-to-l from-[#5B2333] via-[#6B2B3D] to-[#0B3D2E] text-white rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg border border-[#C9A227]/40 mt-6">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl font-bold text-white">
                {stage.title.split(':')[0]} کا امتحان
              </h2>
              <p className="text-sm text-white/90">
                اسی درجے کے اسباق سے معروضی، مختصر اور زبانی گردان کے سوالات
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setExamOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="touch-btn inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#E5BC5E] hover:bg-[#D4AF37] text-[#093326] text-sm sm:text-base font-bold rounded-2xl cursor-pointer shrink-0 shadow-sm"
            >
              <ClipboardCheck className="w-5 h-5 shrink-0" />
              <span>امتحان شروع کریں</span>
            </button>
          </div>
        </div>
      )}

      {/* Prev / Next Stage Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#DED9CC] dark:border-[#243B35]">
        {prevStage ? (
          <button
            type="button"
            onClick={() => onSelectStage(prevStage.id)}
            className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] text-[#1A211F] dark:text-[#F0ECE1] text-sm font-bold rounded-xl transition-colors cursor-pointer"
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
                : 'bg-[#EFECE4] dark:bg-[#162622] text-[#525E59] dark:text-[#A8B6B0] border border-[#DED9CC] dark:border-[#243B35]'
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
