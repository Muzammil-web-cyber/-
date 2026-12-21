import { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, BookOpen, Flame, Lock, Sun } from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES } from '../data/curriculum';
import type { UIStrings } from '../lib/i18n';
import { getNextRank } from '../lib/ranks';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { AppView, StageId, UserProfile } from '../types/sarf';

const HERO_IMG = '/src/assets/images/hero_sarf_calligraphy_1797782042063.jpg';

interface HomeViewProps {
  user: UserProfile | null;
  isTeacher: boolean;
  t: UIStrings;
  onNavigate: (view: AppView) => void;
  onOpenStage: (stageId: StageId) => void;
  onOpenAuth: (tab: 'signin' | 'signup') => void;
}

export function HomeView({
  user,
  isTeacher,
  t,
  onNavigate,
  onOpenStage,
}: HomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const rankInfo = getNextRank(user?.knowledgeLights ?? 0);
  const ArrowIcon = t.dir === 'rtl' ? ArrowLeft : ArrowRight;
  const completed = user?.completedChapters ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-16 space-y-12 page-enter">
      {/* Grounded, Human Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5 bg-white/80 border border-[#CFE0D8] rounded-2xl p-6 sm:p-8 shadow-xs">
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#0F3D34] leading-[1.65]">
            {t.homeTitle}
          </h1>

          <p className="text-base sm:text-lg text-[#525E59] leading-[2.1] max-w-xl">
            {t.homeDesc}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onOpenStage('foundation')}
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeStartBtn}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('guide')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F3D34] bg-[#E7F0ED] hover:bg-[#d8e7e2] rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeGuideBtn}</span>
            </button>

            <button
              onClick={() => onNavigate('books')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F3D34] bg-white border border-[#DED9CC] hover:border-[#0F3D34] rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>{t.homeBooksBtn}</span>
            </button>
          </div>

          {user && (
            <div className="pt-3 flex flex-wrap items-center gap-6 text-xs text-[#525E59] border-t border-[#DED9CC]/80">
              <span className="font-semibold text-[#0F3D34]">
                ✨ {rankInfo.current.title}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#A67C2E] font-semibold">
                <Sun className="w-3.5 h-3.5" />
                {user.knowledgeLights}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Award className="w-3.5 h-3.5 text-[#0F3D34]" />
                {user.earnedSeals?.length ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-[#1A211F]" />
                {user.streakDays || 1}
              </span>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-64 sm:h-80 lg:h-full rounded-2xl overflow-hidden border border-[#DED9CC] bg-[#0F3D34]">
            {!imgFailed && (
              <img
                src={HERO_IMG}
                alt="علم الصرف"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F3D34]/90 via-[#0F3D34]/20 to-transparent flex flex-col justify-end p-6 text-white text-center space-y-1">
              <p className="font-arabic text-2xl sm:text-3xl leading-[1.9]">
                {t.faithDuaArabic}
              </p>
              <p className="text-xs text-white/90">{t.faithDuaMeaning}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Separate Stage Pages with Sequential Locking */}
      <section className="space-y-5 pt-4 border-t border-[#DED9CC]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[#525E59]">{t.homeStagesSub}</p>
            <h2 className="font-editorial text-3xl font-bold text-[#1A211F]">
              {t.homeStagesHeading}
            </h2>
          </div>
          <button
            onClick={() => onNavigate('curriculum')}
            className="text-sm font-semibold text-[#0F3D34] hover:underline cursor-pointer"
          >
            {t.viewAllChapters}
          </button>
        </div>

        {isTeacher && (
          <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 text-[#0F3D34] text-xs sm:text-sm px-4 py-2.5 rounded-xl">
            {t.teacherBypassNote}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CURRICULUM_STAGES.map((stage, idx) => {
            const chs = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
            const done = chs.filter((c) => completed.includes(c.id)).length;
            const stagePassed = done === chs.length && chs.length > 0;
            const lockInfo = getStageLockInfo(stage.id, completed, isTeacher);
            const locked = !lockInfo.unlocked;

            return (
              <button
                key={stage.id}
                onClick={() => onOpenStage(stage.id)}
                className={`text-start rounded-2xl p-6 flex flex-col justify-between transition-all cursor-pointer group border ${
                  locked
                    ? 'bg-[#F4F1E9] border-[#DED9CC] opacity-85 hover:border-[#A67C2E]/60'
                    : 'bg-white border-[#DED9CC] hover:border-[#0F3D34] hover:shadow-sm'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-[#525E59] flex items-center justify-between gap-2">
                    <span className={`font-semibold ${locked ? 'text-[#525E59]' : 'text-[#0F3D34]'}`}>
                      {t.stageWord} {idx + 1}
                    </span>
                    <span className={stagePassed ? 'text-[#0F3D34] font-semibold' : locked ? 'text-[#9A3434] font-semibold' : ''}>
                      {stagePassed ? t.passedLabel : locked ? t.lockedLabel : t.unlockedLabel}
                    </span>
                  </div>
                  <h3 className={`font-editorial text-2xl font-bold leading-snug transition-colors ${
                    locked ? 'text-[#525E59]' : 'text-[#1A211F] group-hover:text-[#0F3D34]'
                  }`}>
                    {stage.title.split(':')[1]?.trim() || stage.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#525E59] leading-[2]">
                    {stage.subtitle}
                  </p>
                </div>

                <div className="pt-4 mt-5 border-t border-[#EFECE4] flex items-center justify-between gap-2 text-xs">
                  {locked ? (
                    <span className="text-[#9A3434] inline-flex items-center gap-1 font-medium">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t.stageWord} {lockInfo.prevStageNumber}: {lockInfo.passedCount}/{lockInfo.requiredCount}
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className="text-[#525E59] tabular-nums">
                        {done}/{chs.length} · {stage.chapterRange}
                      </span>
                      <span className="text-[#0F3D34] font-semibold inline-flex items-center gap-1">
                        {t.openPage}
                        <ArrowIcon className="w-3.5 h-3.5" />
                      </span>
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
