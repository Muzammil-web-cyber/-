import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  Pause,
  Play,
  Sun,
} from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import { KNOWLEDGE_SLIDES } from '../data/knowledgeGallery';
import { ALL_SARFI_QAWANIN } from '../data/sarfiQawanin';
import type { UIStrings } from '../lib/i18n';
import { getNextRank } from '../lib/ranks';
import { formatUrduFraction, toUrduDigits } from '../lib/numerals';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { AppView, StageId, UserProfile } from '../types/sarf';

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
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});

  const rankInfo = getNextRank(user?.knowledgeLights ?? 0);
  const completed = user?.completedChapters ?? [];
  const totalSlides = KNOWLEDGE_SLIDES.length;
  const currentSlide = KNOWLEDGE_SLIDES[activeSlide];

  // Auto-advance the 10-image gallery smoothly
  useEffect(() => {
    if (!isPlaying || isHovered) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % totalSlides);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPlaying, isHovered, totalSlides]);

  const goPrev = () => {
    setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const goNext = () => {
    setActiveSlide((prev) => (prev + 1) % totalSlides);
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-10 pb-16 space-y-8 sm:space-y-12 page-enter">
      {/* Grounded Editorial Hero + 10-Image Auto-Sliding Knowledge Gallery */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-4 sm:space-y-5 bg-white/90 border border-[#CFE0D8] rounded-2xl p-4 sm:p-8 shadow-xs">
          <h1 className="font-editorial text-[21px] sm:text-[28px] lg:text-[30px] font-bold text-[#0F3D34] leading-[1.95]">
            {t.homeTitle}
          </h1>

          <p className="text-[14px] sm:text-[16px] text-[#525E59] leading-[2.05] max-w-xl">
            {t.homeDesc}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onOpenStage('foundation')}
              className="touch-btn inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeStartBtn}</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="touch-btn inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0F3D34] bg-[#E7F0ED] hover:bg-[#d8e7e2] rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeGuideBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('books')}
              className="touch-btn inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0F3D34] bg-white border border-[#DED9CC] hover:border-[#0F3D34] rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{t.homeBooksBtn}</span>
            </button>
          </div>

          {user && (
            <div className="pt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#525E59] border-t border-[#DED9CC]/80 leading-[2.2]">
              <span className="font-bold text-[#0F3D34]">
                {rankInfo.current.title}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#A67C2E] font-bold">
                <Sun className="w-4 h-4 shrink-0" />
                <span>{toUrduDigits(user.knowledgeLights)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Award className="w-4 h-4 text-[#0F3D34] shrink-0" />
                <span>{toUrduDigits(user.earnedSeals?.length ?? 0)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Flame className="w-4 h-4 text-[#1A211F] shrink-0" />
                <span>{toUrduDigits(user.streakDays || 1)} دن</span>
              </span>
            </div>
          )}
        </div>

        {/* 10-Image Auto-Sliding Carousel with Quran & Hadith Below Each Image */}
        <div
          className="lg:col-span-6 flex flex-col bg-white border border-[#DED9CC] rounded-2xl overflow-hidden shadow-xs"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={() => setIsHovered(true)}
          onTouchEnd={() => setIsHovered(false)}
        >
          {/* Image Stage */}
          <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] bg-[#0F3D34] overflow-hidden">
            {KNOWLEDGE_SLIDES.map((slide, idx) => {
              const isActive = idx === activeSlide;
              const failed = failedSlides[slide.id];
              return (
                <div
                  key={slide.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {!failed ? (
                    <img
                      src={slide.image}
                      alt={slide.alt}
                      referrerPolicy="no-referrer"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={() =>
                        setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#0F3D34] via-[#175246] to-[#234d42] flex items-center justify-center p-6 text-white text-center">
                      <BookOpen className="w-12 h-12 opacity-60" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Subtle Navigation Arrows on Edges */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="پچھلی تصویر"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="اگلی تصویر"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Quran / Hadith Caption Directly BELOW Each Image */}
          <div className="flex-1 p-4 sm:p-5 bg-[#FAF8F2] border-t border-[#DED9CC] flex flex-col justify-between gap-3">
            <div className="space-y-2 text-center">
              <div className="flex items-center justify-center gap-2 text-[11px] sm:text-xs text-[#525E59] leading-[2.2]">
                <span className="font-bold text-[#0F3D34]">{currentSlide.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold ltr-frac">
                  {formatUrduFraction(activeSlide + 1, totalSlides)}
                </span>
              </div>

              <p
                key={`ar-${currentSlide.id}`}
                dir="rtl"
                lang="ar"
                className="font-arabic text-[18px] sm:text-[22px] font-bold text-[#0F3D34] leading-[2.05] page-enter"
              >
                {currentSlide.arabic}
              </p>

              <p
                key={`ur-${currentSlide.id}`}
                className="text-[13px] sm:text-[15px] text-[#2A3330] leading-[2] page-enter"
              >
                {currentSlide.urdu}
              </p>

              <p className="text-[11px] sm:text-xs text-[#A67C2E] font-bold">
                — {currentSlide.source}
              </p>
            </div>

            {/* Slide Indicator Dots + Play/Pause */}
            <div className="pt-2 border-t border-[#E6E0D3] flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap justify-center flex-1">
                {KNOWLEDGE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`تصویر ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'w-5 bg-[#0F3D34]'
                        : 'w-2 bg-[#C8C2B4] hover:bg-[#8B9892]'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'سلائیڈ روکیں' : 'سلائیڈ چلائیں'}
                className="min-w-[36px] min-h-[36px] rounded-lg border border-[#DED9CC] bg-white hover:bg-[#EFECE4] text-[#0F3D34] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Separate Sequential Levels */}
      <section className="space-y-4 sm:space-y-5 pt-4 border-t border-[#DED9CC]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs sm:text-sm text-[#525E59]">{t.homeStagesSub}</p>
            <h2 className="font-editorial text-[20px] sm:text-[26px] font-bold text-[#1A211F]">
              {t.homeStagesHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="touch-btn text-xs sm:text-sm font-bold text-[#0F3D34] hover:underline cursor-pointer px-2"
          >
            {t.viewAllChapters}
          </button>
        </div>

        {isTeacher && (
          <div className="bg-[#E7F0ED]/70 border border-[#0F3D34]/20 text-[#0F3D34] text-xs sm:text-sm px-4 py-3 rounded-xl">
            {t.teacherBypassNote}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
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
                className={`text-start rounded-2xl p-4 sm:p-6 flex flex-col justify-between transition-all cursor-pointer group border ${
                  locked
                    ? 'bg-[#F4F1E9] border-[#DED9CC] opacity-90 hover:border-[#A67C2E]/60'
                    : isRules
                      ? 'bg-[#FFFBF9] border-[#5B2333]/35 hover:border-[#5B2333] hover:shadow-sm'
                      : 'bg-white border-[#DED9CC] hover:border-[#0F3D34] hover:shadow-sm'
                }`}
              >
                <div className="space-y-2">
                  <div className="text-xs sm:text-sm text-[#525E59] flex items-center justify-between gap-2">
                    <span
                      className={`font-bold ${
                        locked ? 'text-[#525E59]' : isRules ? 'text-[#5B2333]' : 'text-[#0F3D34]'
                      }`}
                    >
                      {t.stageWord} {toUrduDigits(idx + 1)}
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
                    className={`font-editorial text-[18px] sm:text-[22px] font-bold transition-colors ${
                      locked
                        ? 'text-[#525E59]'
                        : isRules
                          ? 'text-[#2D171E] group-hover:text-[#5B2333]'
                          : 'text-[#1A211F] group-hover:text-[#0F3D34]'
                    }`}
                  >
                    {stage.title.split(':')[1]?.trim() || stage.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#525E59] leading-[2.2]">
                    {stage.subtitle}
                  </p>
                </div>

                <div className="pt-3 mt-4 border-t border-[#EFECE4] flex items-center justify-between gap-2 text-xs sm:text-sm leading-[2.2]">
                  {locked ? (
                    <span className="text-[#9A3434] inline-flex items-center gap-1.5 font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        {t.stageWord} {toUrduDigits(lockInfo.prevStageNumber ?? 0)}:{' '}
                        <span className="ltr-frac">
                          {formatUrduFraction(lockInfo.passedCount, lockInfo.requiredCount)}
                        </span>
                      </span>
                    </span>
                  ) : (
                    <>
                      <span className="text-[#525E59] font-bold">
                        {isRules ? (
                          <span>{toUrduDigits(ALL_SARFI_QAWANIN.length)} قوانین · پی ڈی ایف</span>
                        ) : (
                          <>
                            <span className="ltr-frac">
                              {formatUrduFraction(done, total)}
                            </span>{' '}
                            · {toUrduDigits(stage.chapterRange)}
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
