import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  BookX,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  Pause,
  Play,
  Repeat2,
  ShieldCheck,
  Sun,
  Trophy,
} from 'lucide-react';
import { DailyCard } from './DailyCard';
import { ALL_CHAPTERS, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import { KNOWLEDGE_SLIDES } from '../data/knowledgeGallery';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { loadMistakes } from '../lib/mistakeNotebook';
import { getNextRank } from '../lib/ranks';
import { formatUrduFraction, toUrduDigits } from '../lib/numerals';
import type { AppView, UserProfile } from '../types/sarf';

interface HomeViewProps {
  user: UserProfile | null;
  isTeacher: boolean;
  lang: AppLanguage;
  t: UIStrings;
  onNavigate: (view: AppView) => void;
  onOpenChapter?: (chapterId: string) => void;
  onOpenAuth: (tab: 'signin' | 'signup') => void;
}

export function HomeView({
  user,
  isTeacher,
  lang,
  t,
  onNavigate,
  onOpenChapter,
}: HomeViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const [mistakeCount, setMistakeCount] = useState<number>(() => loadMistakes(user?.uid).length);

  useEffect(() => {
    const refresh = () => setMistakeCount(loadMistakes(user?.uid).length);
    refresh();
    window.addEventListener('maktab-mistakes-updated', refresh);
    return () => window.removeEventListener('maktab-mistakes-updated', refresh);
  }, [user?.uid]);

  const rankInfo = getNextRank(user?.knowledgeLights ?? 0);
  const completed = user?.completedChapters ?? [];
  const totalSlides = KNOWLEDGE_SLIDES.length;
  const currentSlide = KNOWLEDGE_SLIDES[activeSlide];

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

  const goPrev = () => setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setActiveSlide((prev) => (prev + 1) % totalSlides);

  const ForwardIcon = t.dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <div
      dir={t.dir}
      className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-10 pb-16 space-y-8 sm:space-y-10 page-enter"
    >
      {/* Hero + 10-Image Auto-Sliding Knowledge Gallery */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div className="lg:col-span-6 glass-card flex flex-col justify-center space-y-4 sm:space-y-5 border border-[#CFE0D8] dark:border-[#254039] rounded-2xl p-5 sm:p-8">
          <h1 className="font-editorial text-[21px] sm:text-[28px] lg:text-[30px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[1.95]">
            {t.homeTitle}
          </h1>

          <p className="text-[14px] sm:text-[16px] text-[#525E59] dark:text-[#C5D1CC] leading-[2.05] max-w-xl">
            {t.homeDesc}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('levels')}
              className="touch-btn inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl transition-all hover:-translate-y-0.5 shadow-sm cursor-pointer"
            >
              <span>{t.homeStartBtn}</span>
              <ForwardIcon className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="touch-btn inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#D9ECE5] bg-[#E7F0ED] dark:bg-[#19332D] hover:bg-[#d8e7e2] dark:hover:bg-[#23453D] rounded-xl transition-colors cursor-pointer"
            >
              <span>{t.homeGuideBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('books')}
              className="touch-btn inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#E5BC5E] bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#254039] hover:border-[#0F3D34] rounded-xl transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{t.homeBooksBtn}</span>
            </button>
          </div>

          {user && (
            <div className="pt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#525E59] dark:text-[#C5D1CC] border-t border-[#DED9CC]/80 dark:border-[#243B35] leading-[2.2]">
              <span className="font-bold text-[#0F3D34] dark:text-[#A9DFCE]">
                {rankInfo.current.title}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#A67C2E] dark:text-[#E5BC5E] font-bold">
                <Sun className="w-4 h-4 shrink-0" />
                <span>{lang === 'ur' ? toUrduDigits(user.knowledgeLights) : user.knowledgeLights}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Award className="w-4 h-4 text-[#0F3D34] dark:text-[#A9DFCE] shrink-0" />
                <span>
                  {lang === 'ur'
                    ? toUrduDigits(user.earnedSeals?.length ?? 0)
                    : user.earnedSeals?.length ?? 0}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Flame className="w-4 h-4 text-[#1A211F] dark:text-[#F2D58C] shrink-0" />
                <span>
                  {lang === 'ur'
                    ? `${toUrduDigits(user.streakDays || 1)} دن`
                    : `${user.streakDays || 1}d`}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* 10-Image Auto-Sliding Carousel with Quran & Hadith Below Each Image */}
        <div
          className="lg:col-span-6 glass-card flex flex-col border border-[#DED9CC] dark:border-[#254039] rounded-2xl overflow-hidden"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={() => setIsHovered(true)}
          onTouchEnd={() => setIsHovered(false)}
        >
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

            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 p-4 sm:p-5 bg-[#FAF8F2]/90 dark:bg-[#101D1A] border-t border-[#DED9CC] dark:border-[#243B35] flex flex-col justify-between gap-3">
            <div className="space-y-2 text-center" dir="rtl">
              <div className="flex items-center justify-center gap-2 text-[11px] sm:text-xs text-[#525E59] dark:text-[#A9B8B2] leading-[2.2]">
                <span className="font-bold text-[#0F3D34] dark:text-[#A9DFCE]">
                  {currentSlide.category}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold ltr-frac">
                  {formatUrduFraction(activeSlide + 1, totalSlides)}
                </span>
              </div>

              <p
                key={`ar-${currentSlide.id}`}
                lang="ar"
                className="font-arabic text-[18px] sm:text-[22px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[2.05] page-enter"
              >
                {currentSlide.arabic}
              </p>

              <p
                key={`ur-${currentSlide.id}`}
                className="text-[13px] sm:text-[15px] text-[#2A3330] dark:text-[#D9E0DC] leading-[2] page-enter"
              >
                {currentSlide.urdu}
              </p>

              <p className="text-[11px] sm:text-xs text-[#A67C2E] dark:text-[#E5BC5E] font-bold">
                — {currentSlide.source}
              </p>
            </div>

            <div className="pt-2 border-t border-[#E6E0D3] dark:border-[#243B35] flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap justify-center flex-1">
                {KNOWLEDGE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'w-5 bg-[#0F3D34] dark:bg-[#E5BC5E]'
                        : 'w-2 bg-[#C8C2B4] dark:bg-[#3A4F49] hover:bg-[#8B9892]'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
                className="min-w-[36px] min-h-[36px] rounded-lg border border-[#DED9CC] dark:border-[#254039] bg-white dark:bg-[#14221F] hover:bg-[#EFECE4] dark:hover:bg-[#1D352F] text-[#0F3D34] dark:text-[#E5BC5E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Beginner Quick-Start Guide — only shown until Lesson 1 is completed */}
      {user && completed.length === 0 && (
        <section className="glass-card border border-[#D4AF5A]/55 dark:border-[#E5BC5E]/35 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] sm:text-xs font-bold text-[#A67C2E] dark:text-[#E5BC5E]">
                {lang === 'ur' ? 'نئے طالب علم کے لیے رہنمائی' : 'New Student Quick Start'}
              </p>
              <h2 className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0F3D34] dark:text-[#F2D58C] py-0">
                {lang === 'ur' ? 'یہاں سے شروع کریں — پہلا سبق' : 'Start Here — Lesson 1'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenChapter
                  ? onOpenChapter(ALL_CHAPTERS[0].id)
                  : onNavigate('levels')
              }
              className="touch-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              <span>{lang === 'ur' ? 'پہلا سبق کھولیں' : 'Open Lesson 1'}</span>
              <ForwardIcon className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
            {[
              {
                num: lang === 'ur' ? '۱' : '1',
                title: lang === 'ur' ? 'سبق پڑھیں' : 'Read Lesson 1',
                desc:
                  lang === 'ur'
                    ? 'آسان اردو میں بنیادی تعارف دیکھیں۔'
                    : 'Learn the core concept in simple steps.',
              },
              {
                num: lang === 'ur' ? '۲' : '2',
                title: lang === 'ur' ? 'آواز کے ساتھ سنیں' : 'Listen to Audio',
                desc:
                  lang === 'ur'
                    ? 'قاعدہ اور عربی مثال کی تلاوت سنیں۔'
                    : 'Hear the rule and Arabic examples aloud.',
              },
              {
                num: lang === 'ur' ? '۳' : '3',
                title: lang === 'ur' ? 'مختصر مشق کریں' : 'Take Short Quiz',
                desc:
                  lang === 'ur'
                    ? 'غلط سوال خود بخود غلطیوں کی کاپی میں جمع ہوگا۔'
                    : 'Missed questions save to your Mistake Notebook.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="flex items-start gap-3 bg-[#FAF8F2] dark:bg-[#101D1A] border border-[#E6E0D3] dark:border-[#243B35] rounded-xl p-3"
              >
                <span className="w-7 h-7 rounded-full bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {step.num}
                </span>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-[1.8]">
                    {step.title}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#525E59] dark:text-[#A9B8B2] leading-[1.9]">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Daily Sarfi Rule or Daily Sigha */}
      <DailyCard lang={lang} t={t} />

      {/* One-Page-Per-Section Hub Cards */}
      <section className="space-y-4 sm:space-y-5 pt-4 border-t border-[#DED9CC] dark:border-[#243B35]">
        <div>
          <p className="text-xs sm:text-sm text-[#525E59] dark:text-[#A8B6B0] leading-[2.1]">
            {t.homeStagesSub}
          </p>
          <h2 className="font-editorial text-[20px] sm:text-[26px] font-bold text-[#1A211F] dark:text-[#F0ECE1]">
            {t.homeStagesHeading}
          </h2>
        </div>

        {(() => {
          const rulesDone = completed.includes(RULES_LEVEL_COMPLETE_ID) ? 1 : 0;
          const totalChapters = ALL_CHAPTERS.length;
          const doneChapters = ALL_CHAPTERS.filter((c) => completed.includes(c.id)).length;

          const hubCards: {
            view: AppView;
            title: string;
            desc: string;
            meta: string;
            accent: string;
            titleHover: string;
            iconBg: string;
            borderHover: string;
            icon: typeof Layers;
          }[] = [
            {
              view: 'levels',
              title: t.hubLevelsTitle,
              desc: t.hubLevelsDesc,
              meta:
                lang === 'ur'
                  ? `مکمل: ${formatUrduFraction(doneChapters + rulesDone, totalChapters + 1)}`
                  : `Done: ${doneChapters + rulesDone}/${totalChapters + 1}`,
              accent: 'text-[#0F3D34] dark:text-[#A9DFCE]',
              titleHover: 'group-hover:text-[#0F3D34] dark:group-hover:text-[#F2D58C]',
              iconBg: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE]',
              borderHover: 'hover:border-[#0F3D34] dark:hover:border-[#E5BC5E]',
              icon: Layers,
            },
            {
              view: 'conjugator',
              title: t.hubConjTitle,
              desc: t.hubConjDesc,
              meta: lang === 'ur' ? '۳ ذیلی صفحات' : '3 Sub-pages',
              accent: 'text-[#1E3A5F] dark:text-[#98C2F0]',
              titleHover: 'group-hover:text-[#1E3A5F] dark:group-hover:text-[#98C2F0]',
              iconBg: 'bg-[#EBF1FA] dark:bg-[#172C46] text-[#1E3A5F] dark:text-[#98C2F0]',
              borderHover: 'hover:border-[#1E3A5F] dark:hover:border-[#6EA4DC]',
              icon: Repeat2,
            },
            {
              view: 'mistakes',
              title: t.hubMistakesTitle,
              desc: t.hubMistakesDesc,
              meta:
                lang === 'ur'
                  ? `محفوظ: ${toUrduDigits(mistakeCount)}`
                  : `Saved: ${mistakeCount}`,
              accent: 'text-[#9A3434] dark:text-[#F09A9A]',
              titleHover: 'group-hover:text-[#9A3434] dark:group-hover:text-[#F09A9A]',
              iconBg: 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F09A9A]',
              borderHover: 'hover:border-[#9A3434] dark:hover:border-[#D97979]',
              icon: BookX,
            },
            {
              view: 'books',
              title: t.hubBooksTitle,
              desc: t.hubBooksDesc,
              meta: lang === 'ur' ? 'مطالعہ و ڈاؤنلوڈ' : 'Read & PDF',
              accent: 'text-[#5B2333] dark:text-[#E5A7B9]',
              titleHover: 'group-hover:text-[#5B2333] dark:group-hover:text-[#E5A7B9]',
              iconBg: 'bg-[#F8ECED] dark:bg-[#361B23] text-[#5B2333] dark:text-[#E5A7B9]',
              borderHover: 'hover:border-[#5B2333] dark:hover:border-[#BA6D83]',
              icon: BookMarked,
            },
            {
              view: 'guide',
              title: t.hubGuideTitle,
              desc: t.hubGuideDesc,
              meta: lang === 'ur' ? 'مرحلہ وار رہنمائی' : 'Step-by-step',
              accent: 'text-[#145259] dark:text-[#8FD7DE]',
              titleHover: 'group-hover:text-[#145259] dark:group-hover:text-[#8FD7DE]',
              iconBg: 'bg-[#E6F3F4] dark:bg-[#14363A] text-[#145259] dark:text-[#8FD7DE]',
              borderHover: 'hover:border-[#145259] dark:hover:border-[#5AAEB6]',
              icon: Compass,
            },
            {
              view: 'standings',
              title: t.hubStandingsTitle,
              desc: t.hubStandingsDesc,
              meta: lang === 'ur' ? 'ہفتہ وار و مجموعی' : 'Weekly & All-Time',
              accent: 'text-[#7A5917] dark:text-[#F2D58C]',
              titleHover: 'group-hover:text-[#7A5917] dark:group-hover:text-[#F2D58C]',
              iconBg: 'bg-[#FBF3E0] dark:bg-[#332712] text-[#7A5917] dark:text-[#F2D58C]',
              borderHover: 'hover:border-[#A67C2E] dark:hover:border-[#E5BC5E]',
              icon: Trophy,
            },
            {
              view: 'certificate',
              title: t.hubCertTitle,
              desc: t.hubCertDesc,
              meta: lang === 'ur' ? 'خودکار سند' : 'Auto-generated',
              accent: 'text-[#3F4A23] dark:text-[#C5D98E]',
              titleHover: 'group-hover:text-[#3F4A23] dark:group-hover:text-[#C5D98E]',
              iconBg: 'bg-[#EFF3E4] dark:bg-[#232B14] text-[#3F4A23] dark:text-[#C5D98E]',
              borderHover: 'hover:border-[#4F6128] dark:hover:border-[#8EAA4D]',
              icon: GraduationCap,
            },
            ...(isTeacher
              ? [
                  {
                    view: 'teacher' as AppView,
                    title: t.hubTeacherTitle,
                    desc: t.hubTeacherDesc,
                    meta: lang === 'ur' ? 'صرف استاد کے لیے' : 'Teacher Only',
                    accent: 'text-[#243B53] dark:text-[#A0C4E8]',
                    titleHover: 'group-hover:text-[#243B53] dark:group-hover:text-[#A0C4E8]',
                    iconBg: 'bg-[#E9EFF6] dark:bg-[#192838] text-[#243B53] dark:text-[#A0C4E8]',
                    borderHover: 'hover:border-[#243B53] dark:hover:border-[#6C98C6]',
                    icon: ShieldCheck,
                  },
                ]
              : []),
          ];

          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {hubCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.view}
                    type="button"
                    onClick={() => onNavigate(card.view)}
                    className={`glass-card border border-[#DED9CC] dark:border-[#243B35] ${card.borderHover} rounded-2xl p-5 sm:p-6 text-start flex flex-col justify-between gap-4 transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer group`}
                  >
                    <div className="space-y-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className={`font-editorial text-[20px] sm:text-[23px] font-bold text-[#1A211F] dark:text-[#F0ECE1] ${card.titleHover} transition-colors`}>
                        {card.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#525E59] dark:text-[#B5C4BE] leading-[2.2]">
                        {card.desc}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#EFECE4] dark:border-[#243B35] flex items-center justify-between gap-2 text-xs sm:text-sm leading-[2.2]">
                      <span className="text-[#525E59] dark:text-[#A8B6B0] font-bold">
                        {card.meta}
                      </span>
                      <span className={`font-bold inline-flex items-center gap-1 ${card.accent}`}>
                        <span>{t.openPage}</span>
                        <ForwardIcon className="w-4 h-4 shrink-0" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })()}
      </section>
    </div>
  );
}
