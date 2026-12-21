import { useState } from 'react';
import { ArrowLeft, Award, BookOpen, Flame, Lock, Sun } from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import { ALL_SARFI_QAWANIN } from '../data/sarfiQawanin';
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
  const completed = user?.completedChapters ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-16 space-y-12 page-enter">
      {/* Grounded Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5 bg-white/85 border border-[#CFE0D8] rounded-2xl p-6 sm:p-8 shadow-xs">
          <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-[#0F3D34]">
            {t.homeTitle}
          </h1>

          <p className="text-[#525E59] leading-[2.2] max-w-xl">
            {t.homeDesc}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenStage('foundation')}
              className="touch-btn inline-flex items-center gap-2.5 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeStartBtn}</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="touch-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-[#0F3D34] bg-[#E7F0ED] hover:bg-[#d8e7e2] rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeGuideBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('books')}
              className="touch-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-[#0F3D34] bg-white border border-[#DED9CC] hover:border-[#0F3D34] rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{t.homeBooksBtn}</span>
            </button>
          </div>

          {user && (
            <div className="pt-4 flex flex-wrap items-center gap-6 text-sm text-[#525E59] border-t border-[#DED9CC]/80">
              <span className="font-bold text-[#0F3D34]">
                {rankInfo.current.title}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums text-[#A67C2E] font-bold">
                <Sun className="w-4 h-4 shrink-0" />
                <span>{user.knowledgeLights}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums font-bold">
                <Award className="w-4 h-4 text-[#0F3D34] shrink-0" />
                <span>{user.earnedSeals?.length ?? 0}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums font-bold">
                <Flame className="w-4 h-4 text-[#1A211F] shrink-0" />
                <span>{user.streakDays || 1} دن</span>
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
              <p className="font-arabic text-[24px] sm:text-[28px] leading-[2.2]">
                {t.faithDuaArabic}
              </p>
              <p className="text-sm text-white/95">{t.faithDuaMeaning}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Separate Sequential Levels */}
      <section className="space-y-5 pt-4 border-t border-[#DED9CC]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-[#525E59]">{t.homeStagesSub}</p>
            <h2 className="font-editorial text-[26px] sm:text-[28px] font-bold text-[#1A211F]">
              {t.homeStagesHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="touch-btn text-sm font-bold text-[#0F3D34] hover:underline cursor-pointer px-2"
          >
            {t.viewAllChapters}
          </button>
        </div>

        {isTeacher && (
          <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 text-[#0F3D34] text-sm px-4 py-3 rounded-xl">
            {t.teacherBypassNote}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CURRICULUM_STAGES.map((stage, idx) => {
            const isRules = Boolean(stage.isRulesLevel);
            const chs = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
            const done = isRules
              ? completed.includes(RULES_LEVEL_COMPLETE_ID)
                ? 1
                : 0
              : chs.filter((c) => completed.includes(c.id)).length;
            const total = isRules ? 1 : chs.length;
            const stagePassed = done === total && total > 0;
            const lockInfo = getStageLockInfo(stage.id, completed, isTeacher);
            const locked = !lockInfo.unlocked;

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onOpenStage(stage.id)}
                className={`text-start rounded-2xl p-6 flex flex-col justify-between transition-all cursor-pointer group border ${
                  locked
                    ? 'bg-[#F4F1E9] border-[#DED9CC] opacity-90 hover:border-[#A67C2E]/60'
                    : isRules
                      ? 'bg-[#FFFBF9] border-[#5B2333]/35 hover:border-[#5B2333] hover:shadow-sm'
                      : 'bg-white border-[#DED9CC] hover:border-[#0F3D34] hover:shadow-sm'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="text-sm text-[#525E59] flex items-center justify-between gap-2">
                    <span
                      className={`font-bold ${
                        locked ? 'text-[#525E59]' : isRules ? 'text-[#5B2333]' : 'text-[#0F3D34]'
                      }`}
                    >
                      {t.stageWord} {idx + 1}
                    </span>
                    <span
                      className={
                        stagePassed
                          ? 'text-[#0F3D34] font-bold'
                          : locked
                            ? 'text-[#9A3434] font-bold'
                            : 'font-bold text-[#0F3D34]'
                      }
                    >
                      {stagePassed ? t.passedLabel : locked ? t.lockedLabel : t.unlockedLabel}
                    </span>
                  </div>
                  <h3
                    className={`font-editorial text-[24px] font-bold transition-colors ${
                      locked
                        ? 'text-[#525E59]'
                        : isRules
                          ? 'text-[#2D171E] group-hover:text-[#5B2333]'
                          : 'text-[#1A211F] group-hover:text-[#0F3D34]'
                    }`}
                  >
                    {stage.title.split(':')[1]?.trim() || stage.title}
                  </h3>
                  <p className="text-sm text-[#525E59] leading-[2.1]">
                    {stage.subtitle}
                  </p>
                </div>

                <div className="pt-4 mt-5 border-t border-[#EFECE4] flex items-center justify-between gap-2 text-sm">
                  {locked ? (
                    <span className="text-[#9A3434] inline-flex items-center gap-1.5 font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        {t.stageWord} {lockInfo.prevStageNumber}:{' '}
                        <span className="ltr-frac">
                          {lockInfo.passedCount}/{lockInfo.requiredCount}
                        </span>
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className="text-[#525E59] font-bold">
                        {isRules ? (
                          <span>{ALL_SARFI_QAWANIN.length} قوانین · PDF</span>
                        ) : (
                          <>
                            <span className="ltr-frac">
                              {done}/{total}
                            </span>{' '}
                            · {stage.chapterRange}
                          </>
                        )}
                      </span>
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
                          isRules ? 'text-[#5B2333]' : 'text-[#0F3D34]'
                        }`}
                      >
                        <span>{t.openPage}</span>
                        <ArrowLeft className="w-4 h-4 shrink-0" />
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
