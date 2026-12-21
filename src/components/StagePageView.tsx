import { ArrowLeft, ArrowRight, CheckCircle2, BookOpen, Lock, PenTool } from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES } from '../data/curriculum';
import type { UIStrings } from '../lib/i18n';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { ObjectiveAttempt, StageId, UserProfile, WrittenSubmission } from '../types/sarf';

const LIBRARY_IMG = '/src/assets/images/library_abwab_banner_1797782043563.jpg';

const STAGE_THEME: Record<
  StageId,
  { accent: string; softBg: string; desc: string; levelNum: string }
> = {
  foundation: {
    accent: 'text-[#0F3D34]',
    softBg: 'from-[#0F3D34]/90 via-[#0F3D34]/75 to-[#175246]/55',
    desc: 'علم الصرف کی مضبوط بنیاد یہاں سے رکھی جاتی ہے: کلمہ، مادہ، میزانِ صرفی، ہفت اقسام اور فعل ماضی کے ۱۴ صیغے۔',
    levelNum: 'درجہ اول',
  },
  core: {
    accent: 'text-[#144c41]',
    softBg: 'from-[#144c41]/92 via-[#0F3D34]/75 to-[#2c5c50]/55',
    desc: 'فعل مضارع، نونِ تاکید، فعل امر و نہی اور تمام اہم اسماء مشتقہ (فاعل، مفعول، ظرف، آلہ، تفضیل) کی جامع پہچان۔',
    levelNum: 'درجہ دوم',
  },
  abwab: {
    accent: 'text-[#6e521e]',
    softBg: 'from-[#3a2d12]/92 via-[#524019]/75 to-[#0F3D34]/55',
    desc: 'ثلاثی مجرد کے چھ ابواب، ثلاثی مزید فیہ کے آٹھ مشہور ابواب (إفعال تا استفعال) اور رباعی کے مکمل قواعد۔',
    levelNum: 'درجہ سوم',
  },
  advanced: {
    accent: 'text-[#1A211F]',
    softBg: 'from-[#182120]/95 via-[#0F3D34]/80 to-[#223431]/60',
    desc: 'مہموز، مضاعف، مثال، اجوف، ناقص، لفيف کی تعلیلات و ادغام اور قرآنی کلمات کی مکمل 6 نکاتی صرفی تحلیل۔',
    levelNum: 'درجہ چہارم',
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

  const chapters = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
  const completedInStage = chapters.filter((c) => completed.includes(c.id)).length;
  const pct = Math.round((completedInStage / chapters.length) * 100);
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
      {/* Top Breadcrumb + Stage Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onGoHome}
          className="inline-flex items-center gap-2 text-sm text-[#0F3D34] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>تمام درجات ({t.backHome})</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE4] rounded-xl">
          {CURRICULUM_STAGES.map((st, idx) => {
            const stLock = getStageLockInfo(st.id, completed, isTeacher);
            return (
              <button
                key={st.id}
                onClick={() => onSelectStage(st.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                  st.id === stage.id
                    ? 'bg-white text-[#0F3D34] shadow-sm'
                    : stLock.unlocked
                      ? 'text-[#525E59] hover:text-[#1A211F]'
                      : 'text-[#848C88] opacity-80'
                }`}
              >
                {!stLock.unlocked && <Lock className="w-3 h-3" />}
                <span>
                  {t.stageWord} {idx + 1}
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
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className={`relative z-10 bg-gradient-to-l ${theme.softBg} p-7 sm:p-10 space-y-4`}>
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
            <span>{theme.levelNum}</span>
            <span aria-hidden="true">·</span>
            <span>{stage.chapterRange}</span>
            <span aria-hidden="true">·</span>
            <span>سطح: {stage.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>{lockInfo.unlocked ? t.unlockedLabel : t.lockedLabel}</span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-snug">
            {stage.title}
          </h1>
          <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-[2.1]">
            {theme.desc}
          </p>

          <div className="pt-2 max-w-md space-y-1.5">
            <div className="flex items-center justify-between text-xs text-white/90 tabular-nums">
              <span>اس درجے میں پیش رفت</span>
              <span>
                {completedInStage} / {chapters.length} ابواب ({pct}%)
              </span>
            </div>
            <div className="w-full h-2 bg-white/25 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#e3c485] rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {isTeacher && (
        <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 text-[#0F3D34] text-xs sm:text-sm px-4 py-2.5 rounded-xl">
          {t.teacherBypassNote}
        </div>
      )}

      {/* Locked State Gate */}
      {!lockInfo.unlocked ? (
        <div className="bg-white border border-[#DED9CC] rounded-2xl p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FAF0F0] text-[#9A3434] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="font-editorial text-3xl font-bold text-[#1A211F]">
            یہ درجہ ابھی <span className="font-ui">LOCK 🔒</span> ہے
          </h2>
          <p className="text-sm sm:text-base text-[#525E59] max-w-lg mx-auto leading-[2.1]">
            اگلا درجہ کھولنے کے لیے پہلے{' '}
            <strong className="text-[#0F3D34]">{lockInfo.prevStageShortTitle}</strong> کے
            تمام <strong>{lockInfo.requiredCount}</strong> ابواب کے معروضی امتحانات (کم از کم{' '}
            <strong>۴/۵ (۸۰٪)</strong> نمبر) پاس کرنا ضروری ہے۔ ابھی آپ نے{' '}
            <strong className="tabular-nums">
              {lockInfo.passedCount}/{lockInfo.requiredCount}
            </strong>{' '}
            ابواب پاس کیے ہیں۔
          </p>
          {lockInfo.prevStageId && (
            <button
              onClick={() => onSelectStage(lockInfo.prevStageId!)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <span>📖 {lockInfo.prevStageShortTitle} مکمل کریں</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        /* Chapters of This Stage */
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
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525E59]">
                    <span className="font-semibold text-[#0F3D34] tabular-nums">
                      📖 {t.chapterWord} {chapter.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{chapter.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">⏱️ تقریباً {chapter.estimatedMinutes} منٹ</span>
                    {isCompleted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#0F3D34] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t.passedLabel}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1A211F] group-hover:text-[#0F3D34] transition-colors">
                    {chapter.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#525E59] leading-[2]">
                    {chapter.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[#525E59] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#0F3D34]" />
                      معروضی: {best !== null ? `${best.score}/${best.total || 10}` : '۵ سوالات'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5 text-[#A67C2E]" />
                      مشقی: {written.total}/15 جمع شدہ · ۴۵ منٹ امتحان
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F3D34] group-hover:bg-[#175246] text-white text-sm font-semibold rounded-xl transition-colors self-start md:self-center whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>باب کھولیں</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Prev / Next Stage Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#DED9CC]">
        {prevStage ? (
          <button
            onClick={() => onSelectStage(prevStage.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#DED9CC] hover:border-[#0F3D34] text-[#1A211F] text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>پچھلا درجہ: {prevStage.title.split(':')[0]}</span>
          </button>
        ) : (
          <div />
        )}

        {nextStage && (
          <button
            onClick={() => onSelectStage(nextStage.id)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
              nextLockInfo?.unlocked
                ? 'bg-[#0F3D34] hover:bg-[#175246] text-white'
                : 'bg-[#EFECE4] text-[#525E59] border border-[#DED9CC]'
            }`}
          >
            {!nextLockInfo?.unlocked && <Lock className="w-4 h-4" />}
            <span>
              {nextLockInfo?.unlocked
                ? `اگلا درجہ: ${nextStage.title.split(':')[0]}`
                : `${nextStage.title.split(':')[0]} (LOCK 🔒)`}
            </span>
            {nextLockInfo?.unlocked && <ArrowLeft className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
