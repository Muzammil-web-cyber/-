import { useEffect, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  BookX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Coins,
  Compass,
  Crown,
  Download,
  Flame,
  GraduationCap,
  Layers,
  Pause,
  PenTool,
  Play,
  Repeat2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { DailyCard } from './DailyCard';
import { loadQuizWallet } from './QuizView';
import { ALL_CHAPTERS, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import { KNOWLEDGE_SLIDES } from '../data/knowledgeGallery';
import { usePWAInstall } from '../hooks/usePWA';
import { getLocalDateKey, loadLocalDailyAttempt } from '../lib/dailyQuestions';
import { fetchFeaturedStudents, isWeekendDisplayDay } from '../lib/firestoreService';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { loadMistakes } from '../lib/mistakeNotebook';
import { formatUrduFraction, toUrduDigits } from '../lib/numerals';
import type { AppView, FeaturedStudent, TeacherNotification, UserProfile } from '../types/sarf';

interface HomeViewProps {
  user: UserProfile | null;
  isTeacher: boolean;
  lang: AppLanguage;
  t: UIStrings;
  notifications?: TeacherNotification[];
  onNavigate: (view: AppView) => void;
  onOpenChapter?: (chapterId: string) => void;
  onOpenAuth: (tab: 'signin' | 'signup') => void;
}

export function HomeView({
  user,
  isTeacher,
  lang,
  t,
  notifications = [],
  onNavigate,
  onOpenChapter,
}: HomeViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const [mistakeCount, setMistakeCount] = useState<number>(() => loadMistakes(user?.uid).length);
  const [quizCoins, setQuizCoins] = useState<number>(() => loadQuizWallet(user?.uid).coins);
  const [dailyDoneToday, setDailyDoneToday] = useState<boolean>(() =>
    Boolean(loadLocalDailyAttempt(user?.uid, getLocalDateKey()))
  );
  const [featuredStudents, setFeaturedStudents] = useState<FeaturedStudent[]>([]);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isWeekend = isWeekendDisplayDay();

  useEffect(() => {
    const refreshDaily = () =>
      setDailyDoneToday(Boolean(loadLocalDailyAttempt(user?.uid, getLocalDateKey())));
    refreshDaily();
    window.addEventListener('maktab-daily-questions-updated', refreshDaily);
    return () => window.removeEventListener('maktab-daily-questions-updated', refreshDaily);
  }, [user?.uid]);

  useEffect(() => {
    if (!user || !isWeekend) {
      setFeaturedStudents([]);
      return;
    }
    fetchFeaturedStudents()
      .then(setFeaturedStudents)
      .catch(() => setFeaturedStudents([]));
  }, [user?.uid, isWeekend]);

  const weekendChampion =
    featuredStudents.find((f) => f.position === 1) ?? featuredStudents[0] ?? null;

  const handleInstallAppClick = async () => {
    if (isInstalled) {
      setInstallGuideOpen(true);
      return;
    }
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setInstallGuideOpen(true);
      }
      return;
    }
    setInstallGuideOpen(true);
  };

  useEffect(() => {
    const refresh = () => setMistakeCount(loadMistakes(user?.uid).length);
    refresh();
    window.addEventListener('maktab-mistakes-updated', refresh);
    return () => window.removeEventListener('maktab-mistakes-updated', refresh);
  }, [user?.uid]);

  useEffect(() => {
    const refreshCoins = () => setQuizCoins(loadQuizWallet(user?.uid).coins);
    refreshCoins();
    window.addEventListener('maktab-quiz-wallet-updated', refreshCoins);
    return () => window.removeEventListener('maktab-quiz-wallet-updated', refreshCoins);
  }, [user?.uid]);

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

  const rulesDone = completed.includes(RULES_LEVEL_COMPLETE_ID) ? 1 : 0;
  const totalChapters = ALL_CHAPTERS.length;
  const doneChapters = ALL_CHAPTERS.filter((c) => completed.includes(c.id)).length;
  const nextChapter =
    ALL_CHAPTERS.find((c) => !completed.includes(c.id)) ?? ALL_CHAPTERS[0];

  const unreadTestNotifs = notifications.filter(
    (n) => !n.read && (n.status === 'new_test' || n.status === 'test_result')
  ).length;

  const folderBoxes: {
    key: string;
    onClick: () => void;
    title: string;
    meta: string;
    accentBar: string;
    iconBg: string;
    borderHover: string;
    metaColor: string;
    icon: typeof Layers;
    badgeCount?: number;
  }[] = [
    {
      key: 'guide',
      onClick: () => onNavigate('guide'),
      title: lang === 'ur' ? 'استعمال کا طریقہ' : 'How to Use',
      meta: lang === 'ur' ? 'نئے طلبہ' : 'Start Guide',
      accentBar: 'bg-[#145259] dark:bg-[#5AAEB6]',
      iconBg: 'bg-[#E6F3F4] dark:bg-[#14363A] text-[#145259] dark:text-[#8FD7DE]',
      borderHover: 'hover:border-[#145259] dark:hover:border-[#5AAEB6]',
      metaColor: 'text-[#145259] dark:text-[#8FD7DE]',
      icon: Compass,
    },
    {
      key: 'dailyQuestions',
      onClick: () => onNavigate('dailyQuestions'),
      title: lang === 'ur' ? 'آج کے سوالات' : 'Daily Questions',
      meta: dailyDoneToday
        ? lang === 'ur'
          ? 'مکمل ✓'
          : 'Done ✓'
        : lang === 'ur'
          ? '۵ سوالات · +۵'
          : '5 Qs · +5',
      accentBar: 'bg-[#D4AF5A] dark:bg-[#F2D58C]',
      iconBg: 'bg-[#FEF3C7] dark:bg-[#3A280A] text-[#92400E] dark:text-[#FCD34D]',
      borderHover: 'hover:border-[#D4AF5A] dark:hover:border-[#F2D58C]',
      metaColor: dailyDoneToday
        ? 'text-[#0F3D34] dark:text-[#9CE0C9]'
        : 'text-[#92400E] dark:text-[#FCD34D]',
      icon: Sparkles,
      badgeCount: dailyDoneToday ? 0 : 5,
    },
    {
      key: 'levels',
      onClick: () => onNavigate('levels'),
      title: lang === 'ur' ? 'درجات' : 'Levels',
      meta:
        lang === 'ur'
          ? formatUrduFraction(doneChapters + rulesDone, totalChapters + 1)
          : `${doneChapters + rulesDone}/${totalChapters + 1}`,
      accentBar: 'bg-[#0F3D34] dark:bg-[#E5BC5E]',
      iconBg: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE]',
      borderHover: 'hover:border-[#0F3D34] dark:hover:border-[#E5BC5E]',
      metaColor: 'text-[#0F3D34] dark:text-[#A9DFCE]',
      icon: Layers,
    },
    {
      key: 'tests',
      onClick: () => onNavigate('tests'),
      title: 'My Test',
      meta:
        unreadTestNotifs > 0
          ? lang === 'ur'
            ? `${toUrduDigits(unreadTestNotifs)} نئی اطلاع`
            : `${unreadTestNotifs} New`
          : lang === 'ur'
            ? 'ٹیسٹ و نتائج'
            : 'Tests',
      accentBar: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
      iconBg: 'bg-[#E6F7F5] dark:bg-[#113532] text-[#0F766E] dark:text-[#5EEAD4]',
      borderHover: 'hover:border-[#0D9488] dark:hover:border-[#2DD4BF]',
      metaColor:
        unreadTestNotifs > 0
          ? 'text-[#9A3434] dark:text-[#F09A9A]'
          : 'text-[#0F766E] dark:text-[#5EEAD4]',
      icon: ClipboardCheck,
      badgeCount: unreadTestNotifs,
    },
    {
      key: 'gardans',
      onClick: () => onNavigate('gardans'),
      title: lang === 'ur' ? 'گردانیں' : 'Gardans',
      meta: lang === 'ur' ? '۳۱ ابواب' : '31 Abwab',
      accentBar: 'bg-[#1E3A5F] dark:bg-[#6EA4DC]',
      iconBg: 'bg-[#EBF1FA] dark:bg-[#172C46] text-[#1E3A5F] dark:text-[#98C2F0]',
      borderHover: 'hover:border-[#1E3A5F] dark:hover:border-[#6EA4DC]',
      metaColor: 'text-[#1E3A5F] dark:text-[#98C2F0]',
      icon: Repeat2,
    },
    {
      key: 'ijra',
      onClick: () => onNavigate('ijra'),
      title: lang === 'ur' ? 'اجراء' : 'Ijra',
      meta: lang === 'ur' ? 'صیغہ مشق' : 'Practice',
      accentBar: 'bg-[#3D405B] dark:bg-[#9FA4C4]',
      iconBg: 'bg-[#EFEFF5] dark:bg-[#232538] text-[#3D405B] dark:text-[#C5C9E3]',
      borderHover: 'hover:border-[#3D405B] dark:hover:border-[#9FA4C4]',
      metaColor: 'text-[#3D405B] dark:text-[#C5D1CC]',
      icon: PenTool,
    },
    {
      key: 'quiz',
      onClick: () => onNavigate('quiz'),
      title: lang === 'ur' ? 'ذہنی آزمائش' : 'Quiz',
      meta:
        lang === 'ur'
          ? `${toUrduDigits(quizCoins)} کوائن`
          : `${quizCoins} Coins`,
      accentBar: 'bg-[#B45309] dark:bg-[#F59E0B]',
      iconBg: 'bg-[#FEF3C7] dark:bg-[#3A280A] text-[#B45309] dark:text-[#FCD34D]',
      borderHover: 'hover:border-[#B45309] dark:hover:border-[#F59E0B]',
      metaColor: 'text-[#B45309] dark:text-[#FCD34D]',
      icon: Coins,
    },
    {
      key: 'books',
      onClick: () => onNavigate('books'),
      title: lang === 'ur' ? 'کتبِ صرف' : 'Sarf Books',
      meta: lang === 'ur' ? 'PDF کتب' : 'Read & PDF',
      accentBar: 'bg-[#5B2333] dark:bg-[#BA6D83]',
      iconBg: 'bg-[#F8ECED] dark:bg-[#361B23] text-[#5B2333] dark:text-[#E5A7B9]',
      borderHover: 'hover:border-[#5B2333] dark:hover:border-[#BA6D83]',
      metaColor: 'text-[#5B2333] dark:text-[#E5A7B9]',
      icon: BookMarked,
    },
    {
      key: 'mistakes',
      onClick: () => onNavigate('mistakes'),
      title: lang === 'ur' ? 'غلطیوں کی بیاض' : 'Mistakes',
      meta:
        lang === 'ur'
          ? `محفوظ: ${toUrduDigits(mistakeCount)}`
          : `Saved: ${mistakeCount}`,
      accentBar: 'bg-[#9A3434] dark:bg-[#D97979]',
      iconBg: 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F09A9A]',
      borderHover: 'hover:border-[#9A3434] dark:hover:border-[#D97979]',
      metaColor: 'text-[#9A3434] dark:text-[#F09A9A]',
      icon: BookX,
    },
    {
      key: 'standings',
      onClick: () => onNavigate('standings'),
      title: lang === 'ur' ? 'نمایاں طالب علم' : 'Top Students',
      meta: lang === 'ur' ? 'ہفتہ وار' : 'Weekly',
      accentBar: 'bg-[#A67C2E] dark:bg-[#E5BC5E]',
      iconBg: 'bg-[#FBF3E0] dark:bg-[#332712] text-[#7A5917] dark:text-[#F2D58C]',
      borderHover: 'hover:border-[#A67C2E] dark:hover:border-[#E5BC5E]',
      metaColor: 'text-[#7A5917] dark:text-[#F2D58C]',
      icon: Trophy,
    },
    {
      key: 'certificate',
      onClick: () => onNavigate('certificate'),
      title: lang === 'ur' ? 'اعزازی سند' : 'Certificate',
      meta: lang === 'ur' ? 'خودکار سند' : 'Auto Seal',
      accentBar: 'bg-[#4F6128] dark:bg-[#8EAA4D]',
      iconBg: 'bg-[#EFF3E4] dark:bg-[#232B14] text-[#3F4A23] dark:text-[#C5D98E]',
      borderHover: 'hover:border-[#4F6128] dark:hover:border-[#8EAA4D]',
      metaColor: 'text-[#3F4A23] dark:text-[#C5D98E]',
      icon: GraduationCap,
    },
    {
      key: 'profile',
      onClick: () => onNavigate('profile'),
      title: 'Profile & Settings',
      meta: '',
      accentBar: 'bg-[#0F3D34] dark:bg-[#D4AF5A]',
      iconBg: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]',
      borderHover: 'hover:border-[#0F3D34] dark:hover:border-[#D4AF5A]',
      metaColor: 'text-[#0F3D34] dark:text-[#F2D58C]',
      icon: User,
    },
    isTeacher
      ? {
          key: 'teacher',
          onClick: () => onNavigate('teacher'),
          title: lang === 'ur' ? 'استاد پینل' : 'Teacher',
          meta: lang === 'ur' ? 'انتظامیہ' : 'Dashboard',
          accentBar: 'bg-[#243B53] dark:bg-[#6C98C6]',
          iconBg: 'bg-[#E9EFF6] dark:bg-[#192838] text-[#243B53] dark:text-[#A0C4E8]',
          borderHover: 'hover:border-[#243B53] dark:hover:border-[#6C98C6]',
          metaColor: 'text-[#243B53] dark:text-[#A0C4E8]',
          icon: ShieldCheck,
        }
      : {
          key: 'next-lesson',
          onClick: () =>
            onOpenChapter ? onOpenChapter(nextChapter.id) : onNavigate('levels'),
          title:
            completed.length === 0
              ? lang === 'ur'
                ? 'پہلا سبق'
                : 'Lesson 1'
              : lang === 'ur'
                ? 'اگلا سبق'
                : 'Next Lesson',
          meta: lang === 'ur' ? 'فوراً کھولیں' : 'Open Now',
          accentBar: 'bg-[#0F3D34] dark:bg-[#E5BC5E]',
          iconBg: 'bg-[#0F3D34] text-[#F2D58C]',
          borderHover: 'hover:border-[#0F3D34] dark:hover:border-[#E5BC5E]',
          metaColor: 'text-[#0F3D34] dark:text-[#E5BC5E]',
          icon: BookOpen,
        },
  ];

  return (
    <div
      dir={t.dir}
      className="max-w-5xl mx-auto px-2.5 sm:px-5 pt-2.5 sm:pt-4 pb-12 space-y-3 sm:space-y-4 page-enter"
    >
      {/* 1. TOP FRONT: Compact 3D Auto-Sliding Quran & Hadith Showcase Banner */}
      <section
        className="banner-3d glass-card border border-[#D4AF5A]/55 dark:border-[#E5BC5E]/35 rounded-2xl overflow-hidden bg-gradient-to-br from-[#FAF8F2] via-white to-[#EFECE4] dark:from-[#0D1E1A] dark:via-[#122621] dark:to-[#0A1613]"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => setIsHovered(false)}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
          {/* Compact Image Pane */}
          <div className="relative sm:col-span-5 h-[132px] sm:h-[188px] bg-[#0F3D34] overflow-hidden">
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
                      className="w-full h-full object-contain bg-[#0C3028]"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#0F3D34] via-[#175246] to-[#234d42] flex items-center justify-center text-white">
                      <BookOpen className="w-9 h-9 opacity-70" />
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="absolute bottom-1.5 right-2 z-20 px-2 py-0.5 rounded-md bg-black/50 text-[#F8E2A6] text-[10px] font-bold backdrop-blur-xs">
              {currentSlide.category} · {formatUrduFraction(activeSlide + 1, totalSlides)}
            </span>
          </div>

          {/* Compact Quran & Hadith Text Pane */}
          <div className="sm:col-span-7 px-3 py-2 sm:px-5 sm:py-3 flex flex-col justify-between gap-1.5 text-center sm:text-start">
            <div className="space-y-1" dir="rtl">
              <p
                key={`ar-${currentSlide.id}`}
                lang="ar"
                className="font-arabic text-[15px] sm:text-[19px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[1.85] page-enter"
              >
                {currentSlide.arabic}
              </p>
              <p
                key={`ur-${currentSlide.id}`}
                className="text-[11.5px] sm:text-[13px] text-[#2A3330] dark:text-[#D9E0DC] leading-[1.85] page-enter"
              >
                {currentSlide.urdu}
              </p>
            </div>

            <div className="pt-1 border-t border-[#E6E0D3]/80 dark:border-[#243B35] flex items-center justify-between gap-2">
              <p className="text-[10px] sm:text-[11px] font-bold text-[#A67C2E] dark:text-[#E5BC5E] leading-[1.6]">
                — {currentSlide.source}
              </p>

              <div className="flex items-center gap-1">
                {KNOWLEDGE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'w-3.5 bg-[#0F3D34] dark:bg-[#E5BC5E]'
                        : 'w-1.5 bg-[#C8C2B4] dark:bg-[#3A4F49]'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="ms-1 w-6 h-6 rounded-md border border-[#DED9CC] dark:border-[#254039] bg-white dark:bg-[#14221F] text-[#0F3D34] dark:text-[#E5BC5E] flex items-center justify-center cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Weekend Featured Student Highlight (Saturday & Sunday only) */}
      {isWeekend && weekendChampion && (
        <button
          type="button"
          onClick={() => onNavigate('standings')}
          className="w-full text-start relative overflow-hidden rounded-2xl border-2 border-[#D4AF5A] bg-gradient-to-l from-[#0B352D] via-[#0F3D34] to-[#194A3E] text-white px-4 py-3 sm:px-5 sm:py-4 shadow-md hover:shadow-lg transition-all cursor-pointer group"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] shrink-0 ring-2 ring-[#F2D58C]/40">
                <Crown className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] sm:text-xs font-bold text-[#F5E0A3]">
                  {lang === 'ur'
                    ? 'اس ہفتے پہلی پوزیشن حاصل کرنے والے (ہفتہ و اتوار)'
                    : 'First Position This Week (Sat & Sun)'}
                </p>
                <p className="font-editorial text-lg sm:text-2xl font-bold text-[#FFF4CE] leading-snug truncate">
                  {weekendChampion.displayName}
                </p>
                {featuredStudents.length > 1 && (
                  <p className="text-[10.5px] sm:text-xs text-[#C7DDD6] truncate">
                    {featuredStudents
                      .filter((f) => f.id !== weekendChampion.id)
                      .slice(0, 3)
                      .map((f) => `${f.position}. ${f.displayName}`)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#D4AF5A]/25 border border-[#F2D58C]/45 text-[11px] sm:text-xs font-bold text-[#FFF4CE] shrink-0 group-hover:bg-[#D4AF5A]/35 transition-colors">
              <Trophy className="w-3.5 h-3.5" />
              <span>{lang === 'ur' ? 'نمایاں طالب علم دیکھیں' : 'View'}</span>
            </span>
          </div>
        </button>
      )}

      {/* 2. COMPACT SMALL FOLDER BOXES — All 9 together right below the banner */}
      <section className="glass-card border border-[#CFE0D8] dark:border-[#254039] rounded-2xl p-2 sm:p-3 space-y-2">
        {/* Slim 1-line Stats Strip */}
        <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-[#E6E0D3] dark:border-[#243B35]">
          <h1 dir="ltr" className="font-ui text-[14px] sm:text-[16px] font-extrabold tracking-tight text-[#0F3D34] dark:text-[#F2D58C] leading-none">
            Maktab-e-Sarf
          </h1>

          {user && (
            <div className="flex items-center gap-x-2.5 text-[10.5px] sm:text-xs font-bold text-[#525E59] dark:text-[#C5D1CC]">
              <span className="inline-flex items-center gap-1 text-[#A67C2E] dark:text-[#E5BC5E]">
                <Sun className="w-3 h-3 shrink-0" />
                <span>{lang === 'ur' ? toUrduDigits(user.knowledgeLights) : user.knowledgeLights}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#0F3D34] dark:text-[#A9DFCE]">
                <Award className="w-3 h-3 shrink-0" />
                <span>
                  {lang === 'ur'
                    ? toUrduDigits(user.earnedSeals?.length ?? 0)
                    : user.earnedSeals?.length ?? 0}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#1A211F] dark:text-[#F2D58C]">
                <Flame className="w-3 h-3 shrink-0" />
                <span>
                  {lang === 'ur'
                    ? `${toUrduDigits(user.streakDays || 1)} دن`
                    : `${user.streakDays || 1}d`}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* 12 Compact Small Folder Boxes (3×4 on mobile, 4×3 on desktop) */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
          {folderBoxes.map((folder) => {
            const Icon = folder.icon;
            return (
              <button
                key={folder.key}
                type="button"
                onClick={folder.onClick}
                className={`relative bg-white/95 dark:bg-[#101D1A] border border-[#DED9CC] dark:border-[#243B35] ${folder.borderHover} rounded-xl px-1.5 pt-2 pb-1.5 sm:px-2.5 sm:py-2 text-center sm:text-start flex flex-col sm:flex-row items-center sm:justify-start justify-center gap-1 sm:gap-2 shadow-xs hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] transition-all cursor-pointer group overflow-visible`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0 inset-x-2.5 h-[2px] rounded-b-full ${folder.accentBar} opacity-85`}
                />
                {folder.badgeCount && folder.badgeCount > 0 ? (
                  <span className="absolute -top-1.5 -left-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#9A3434] text-white text-[10px] font-ui font-bold flex items-center justify-center shadow">
                    {folder.badgeCount > 9 ? '9+' : folder.badgeCount}
                  </span>
                ) : null}
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 ${folder.iconBg}`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
                <span className="min-w-0 flex flex-col sm:items-start items-center overflow-visible">
                  <span className="font-editorial text-[11px] sm:text-[12.5px] font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-[2.1] py-0.5 overflow-visible">
                    {folder.title}
                  </span>
                  {folder.meta && (
                    <span
                      className={`text-[9.5px] sm:text-[10.5px] font-bold ${folder.metaColor} opacity-90 leading-[1.95] overflow-visible`}
                    >
                      {folder.meta}
                    </span>
                  )}
                </span>
              </button>
            );
          })}

          {/* 12th Folder Box: Install App */}
          <button
            type="button"
            onClick={handleInstallAppClick}
            className="relative bg-gradient-to-br from-[#0F3D34] via-[#155246] to-[#0D352D] hover:from-[#155246] hover:to-[#0F3D34] text-white border border-[#D4AF5A]/65 rounded-xl px-1.5 pt-2 pb-1.5 sm:px-2.5 sm:py-2 text-center sm:text-start flex flex-col sm:flex-row items-center sm:justify-start justify-center gap-1 sm:gap-2 shadow-xs hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] transition-all cursor-pointer overflow-visible"
          >
            <span
              aria-hidden="true"
              className="absolute top-0 inset-x-2.5 h-[2px] rounded-b-full bg-[#E5BC5E]"
            />
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#D4AF5A]/22 border border-[#D4AF5A]/50 text-[#F2D58C] flex items-center justify-center shrink-0">
              {isInstalled ? (
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              ) : (
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </span>
            <span className="min-w-0 flex flex-col sm:items-start items-center overflow-visible">
              <span className="font-editorial text-[11px] sm:text-[12.5px] font-bold text-[#FFF4CE] leading-[2.1] py-0.5 overflow-visible">
                {isInstalled
                  ? lang === 'ur'
                    ? 'انسٹال شدہ'
                    : 'Installed'
                  : lang === 'ur'
                    ? 'ایپ انسٹال'
                    : 'Install App'}
              </span>
              <span className="text-[9.5px] sm:text-[10.5px] font-bold text-[#F2D58C] leading-[1.95] overflow-visible">
                {isInstalled
                  ? lang === 'ur'
                    ? 'آف لائن تیار'
                    : 'Offline Ready'
                  : lang === 'ur'
                    ? 'موبائل ایپ'
                    : 'Get App'}
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* 3. Daily Sarfi Rule or Daily Sigha */}
      <DailyCard lang={lang} t={t} />

      {/* Install App Instructions Modal */}
      {installGuideOpen && (
        <div
          dir={t.dir}
          className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setInstallGuideOpen(false)}
        >
          <div
            className="max-w-sm w-full bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#2B4840] rounded-2xl p-5 sm:p-6 space-y-4 text-center shadow-2xl relative page-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              aria-label={t.close}
              className="absolute top-3 end-3 p-1.5 text-[#525E59] dark:text-[#A8B6B0] hover:text-[#1A211F] dark:hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center gap-2 pt-1">
              <img
                src="/pwa-192x192.png"
                alt="Maktab-e-Sarf"
                className="w-14 h-14 rounded-2xl border border-[#D4AF5A]/50 shadow-md"
              />
              <h3 dir="ltr" className="font-ui text-[17px] font-extrabold text-[#0F3D34] dark:text-[#F2D58C] py-0">
                {isInstalled
                  ? 'Maktab-e-Sarf (Installed)'
                  : 'Install Maktab-e-Sarf'}
              </h3>
            </div>

            {isInstalled ? (
              <p className="text-xs sm:text-sm text-[#525E59] dark:text-[#C5D1CC] leading-[2]">
                {lang === 'ur'
                  ? 'ما شاء اللہ! مکتبِ صرف آپ کے آلے پر کامیابی سے انسٹال ہے اور آف لائن اسباق کے لیے تیار ہے۔'
                  : 'Maktab-e-Sarf is already installed on your device and ready for offline reading.'}
              </p>
            ) : isIOS ? (
              <div className="bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl p-3.5 text-xs sm:text-sm text-[#2A3330] dark:text-[#E5E2D8] leading-[2.05] text-start space-y-1.5">
                <p className="font-bold text-[#0F3D34] dark:text-[#A9DFCE] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ur' ? 'آئی فون (Safari) کا طریقہ:' : 'iPhone (Safari) Steps:'}</span>
                </p>
                <p>
                  {lang === 'ur'
                    ? '۱۔ نیچے Share (شیئر) والا بٹن دبائیں۔'
                    : '1. Tap the Share button at the bottom.'}
                </p>
                <p>
                  {lang === 'ur'
                    ? '۲۔ فہرست میں Add to Home Screen منتخب کریں۔'
                    : '2. Select "Add to Home Screen".'}
                </p>
              </div>
            ) : (
              <div className="bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl p-3.5 text-xs sm:text-sm text-[#2A3330] dark:text-[#E5E2D8] leading-[2.05] text-start space-y-1.5">
                <p className="font-bold text-[#0F3D34] dark:text-[#A9DFCE] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ur' ? 'موبائل یا کمپیوٹر پر طریقہ:' : 'How to Install:'}</span>
                </p>
                <p>
                  {lang === 'ur'
                    ? '۱۔ براؤزر کے اوپر کونے میں تین نقطے (⋮) یا مینو دبائیں۔'
                    : '1. Open the browser menu (⋮).'}
                </p>
                <p>
                  {lang === 'ur'
                    ? '۲۔ «ایپ انسٹال کریں» یا Add to Home screen منتخب کریں۔'
                    : '2. Tap "Install app" or "Add to Home screen".'}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              className="touch-btn w-full px-5 py-2 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
            >
              {lang === 'ur' ? 'ٹھیک ہے' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
