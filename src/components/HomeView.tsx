import { useEffect, useState } from 'react';
import {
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
  GraduationCap,
  HelpCircle,
  Layers,
  Pause,
  PenTool,
  Play,
  Repeat2,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { DailyCard } from './DailyCard';
import { Logo } from './Logo';
import { GeometricArchDivider, MihrabArchCrown } from './MihrabOrnament';
import { loadQuizWallet } from '../lib/quizWallet';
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
  onOpenAIChat?: () => void;
}

interface FolderItem {
  key: string;
  onClick: () => void;
  title: string;
  subtitle: string;
  icon: typeof Layers;
  iconClass: string;
  badgeText?: string;
}

export function HomeView({
  user,
  isTeacher,
  lang,
  t,
  notifications = [],
  onNavigate,
  onOpenAIChat,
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

  const unreadTestNotifs = notifications.filter(
    (n) => !n.read && (n.status === 'new_test' || n.status === 'test_result')
  ).length;

  const folders: FolderItem[] = [
    {
      key: 'guide',
      onClick: () => onNavigate('guide'),
      title: 'استعمال کا طریقہ',
      subtitle: 'تعارف و رہنمائی',
      icon: Compass,
      iconClass: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE]',
    },
    {
      key: 'levels',
      onClick: () => onNavigate('levels'),
      title: 'درجات',
      subtitle: 'اسباق و امتحانات',
      icon: Layers,
      iconClass: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]',
    },
    {
      key: 'gardans',
      onClick: () => onNavigate('gardans'),
      title: 'گردانیں',
      subtitle: 'تیسیر ابواب الصرف',
      icon: Repeat2,
      iconClass: 'bg-[#EBF1FA] dark:bg-[#172C46] text-[#1E3A5F] dark:text-[#98C2F0]',
    },
    {
      key: 'ijra',
      onClick: () => onNavigate('ijra'),
      title: 'اجراء',
      subtitle: 'صیغہ پہچان مشق',
      icon: PenTool,
      iconClass: 'bg-[#EFEFF5] dark:bg-[#232538] text-[#3D405B] dark:text-[#C5C9E3]',
    },
    {
      key: 'dailyQuestions',
      onClick: () => onNavigate('dailyQuestions'),
      title: 'آج کے سوالات',
      subtitle: dailyDoneToday ? 'آج مکمل شدہ ✓' : 'روزانہ 5 نئے سوالات',
      icon: HelpCircle,
      iconClass: 'bg-[#E6F3F4] dark:bg-[#14363A] text-[#145259] dark:text-[#8FD7DE]',
      badgeText: dailyDoneToday ? undefined : toUrduDigits(5),
    },
    {
      key: 'quiz',
      onClick: () => onNavigate('quiz'),
      title: 'ذہنی آزمائش',
      subtitle: `سوالات · ${toUrduDigits(quizCoins)} کوائن`,
      icon: Coins,
      iconClass: 'bg-[#FEF3C7] dark:bg-[#3A280A] text-[#B45309] dark:text-[#FCD34D]',
    },
    {
      key: 'books',
      onClick: () => onNavigate('books'),
      title: 'کتبِ صرف',
      subtitle: 'مطالعہ و PDF کتب',
      icon: BookMarked,
      iconClass: 'bg-[#F8ECED] dark:bg-[#361B23] text-[#5B2333] dark:text-[#E5A7B9]',
    },
    {
      key: 'mistakes',
      onClick: () => onNavigate('mistakes'),
      title: 'غلطیوں کی بیاض',
      subtitle: `محفوظ سوالات: ${toUrduDigits(mistakeCount)}`,
      icon: BookX,
      iconClass: 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F09A9A]',
    },
    {
      key: 'tests',
      onClick: () => onNavigate('tests'),
      title: 'My Test',
      subtitle: 'ٹیسٹ اور نتائج',
      icon: ClipboardCheck,
      iconClass: 'bg-[#E6F7F5] dark:bg-[#113532] text-[#0F766E] dark:text-[#5EEAD4]',
      badgeText:
        unreadTestNotifs > 0
          ? unreadTestNotifs > 9
            ? '9+'
            : String(unreadTestNotifs)
          : undefined,
    },
    {
      key: 'leaderBoard',
      onClick: () => onNavigate('leaderBoard'),
      title: 'Leader Board',
      subtitle: 'ہفتہ وار پوزیشنز',
      icon: Crown,
      iconClass: 'bg-[#FFF3D1] dark:bg-[#3B2A0C] text-[#92620A] dark:text-[#FCD34D]',
    },
    {
      key: 'standings',
      onClick: () => onNavigate('standings'),
      title: 'نمایاں طالب علم',
      subtitle: 'ہفتہ وار کارکردگی',
      icon: Trophy,
      iconClass: 'bg-[#FBF3E0] dark:bg-[#332712] text-[#7A5917] dark:text-[#F2D58C]',
    },
    {
      key: 'certificate',
      onClick: () => onNavigate('certificate'),
      title: 'اعزازی سند',
      subtitle: 'سرکاری سند و مہر',
      icon: GraduationCap,
      iconClass: 'bg-[#EFF3E4] dark:bg-[#232B14] text-[#3F4A23] dark:text-[#C5D98E]',
    },
    {
      key: 'profile',
      onClick: () => onNavigate('profile'),
      title: 'Settings & Profile',
      subtitle: 'نام، فونٹ اور تھیم',
      icon: Settings,
      iconClass: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]',
    },
    {
      key: 'install',
      onClick: handleInstallAppClick,
      title: isInstalled ? 'ایپ انسٹال شدہ ہے' : 'ایپ انسٹال کریں',
      subtitle: isInstalled ? 'آف لائن مطالعہ' : 'ہوم اسکرین پر محفوظ کریں',
      icon: isInstalled ? CheckCircle2 : Download,
      iconClass: 'bg-[#F7F3E7] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]',
    },
    ...(isTeacher
      ? [
          {
            key: 'teacher',
            onClick: () => onNavigate('teacher'),
            title: 'Control Panel',
            subtitle: 'طلباء، ٹیسٹ اور جانچ',
            icon: ShieldCheck,
            iconClass: 'bg-[#1E3A5F]/12 dark:bg-[#1E3A5F]/45 text-[#1E3A5F] dark:text-[#98C2F0]',
          },
        ]
      : []),
    {
      key: 'geminiAi',
      onClick: () => onOpenAIChat?.(),
      title: 'Help by Maktab-e-sarf AI',
      subtitle: 'Ask from Sarf Bhutral',
      icon: Sparkles,
      iconClass: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]',
    },
  ];

  return (
    <div
      dir="rtl"
      className="max-w-5xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-12 space-y-4 sm:space-y-5 page-enter"
    >
      {/* Mihrab Arch Hero Header — Deep Teal & Copper-Gold */}
      <section className="relative overflow-hidden rounded-t-[54px] sm:rounded-t-[110px] rounded-b-3xl bg-gradient-to-b from-[#0E5A4C] via-[#0C5245] to-[#0B4F42] border-2 border-[#C9A227]/85 ring-1 ring-inset ring-[#F3D785]/35 shadow-[0_18px_40px_-16px_rgba(11,79,66,0.45)] px-4 pt-1.5 pb-5 sm:px-8 sm:pt-2 sm:pb-6 text-center">
        <MihrabArchCrown variant="teal" />
        <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 pt-0.5">
          <Logo
            size={56}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ring-2 ring-[#C9A227]/75 shadow-md"
          />
          <h1 className="font-editorial text-[22px] sm:text-[28px] font-bold text-[#F5D77A] leading-[1.65] py-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
            مکتبِ صرف
          </h1>
          <p
            dir="ltr"
            className="font-ui text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#FFF8E7]/90 leading-tight"
          >
            Maktab-e-Sarf
          </p>
          <p className="font-editorial text-xs sm:text-sm text-[#DCECE7] leading-[1.85] py-0">
            علمِ صرف آسان اردو میں
          </p>
        </div>
      </section>

      {/* Weekend Featured Student Highlight (Saturday & Sunday only) */}
      {isWeekend && weekendChampion && (
        <button
          type="button"
          onClick={() => onNavigate('standings')}
          className="w-full text-start relative overflow-hidden rounded-3xl border-2 border-[#C9A227] bg-gradient-to-l from-[#0B4F42] via-[#0E5A4C] to-[#126858] text-white px-4 py-4 sm:px-6 sm:py-4.5 shadow-lg hover:shadow-xl transition-all cursor-pointer group"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl gold-seal-3d flex items-center justify-center text-[#0B2822] shrink-0 ring-2 ring-[#F2D58C]/45">
                <Crown className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.8} />
              </div>
              <div className="min-w-0 overflow-visible">
                <p className="text-[11px] sm:text-xs font-bold text-[#F5E0A3] leading-[1.85]">
                  اس ہفتے پہلی پوزیشن حاصل کرنے والے (ہفتہ و اتوار)
                </p>
                <p className="font-editorial text-lg sm:text-2xl font-bold text-[#FFF4CE] leading-[2.1] py-0.5 overflow-visible">
                  {weekendChampion.displayName}
                </p>
                {featuredStudents.length > 1 && (
                  <p className="text-[11px] text-[#C7DDD6] leading-[1.85]">
                    {featuredStudents
                      .filter((f) => f.id !== weekendChampion.id)
                      .slice(0, 3)
                      .map((f) => `${toUrduDigits(f.position)}۔ ${f.displayName}`)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#D4AF5A]/25 border border-[#F2D58C]/50 text-[11px] sm:text-xs font-bold text-[#FFF4CE] shrink-0 group-hover:bg-[#C9A227] group-hover:text-[#0B4F42] transition-colors">
              <Trophy className="w-3.5 h-3.5" />
              <span>نمایاں طالب علم دیکھیں</span>
            </span>
          </div>
        </button>
      )}

      {/* Arch Verse Card — Quran & Hadith Showcase Banner */}
      <section
        className="banner-3d relative rounded-t-[44px] sm:rounded-t-[84px] rounded-b-3xl overflow-hidden border-[1.5px] border-[#B08D57]/85 dark:border-[#C9A227]/55 ring-1 ring-inset ring-[#C9A227]/45 bg-gradient-to-b from-[#FFFEF9] via-[#FBF6EC] to-[#F7F0E1] dark:from-[#0D1E1A] dark:via-[#122621] dark:to-[#0A1613]"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => setIsHovered(false)}
      >
        <div className="bg-gradient-to-b from-[#F7F0E1]/75 to-transparent dark:from-[#0B4F42]/25 px-3 pt-1">
          <MihrabArchCrown variant="ivory" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch border-t border-[#DFCFAF]/70 dark:border-[#243B35]">
          <div className="relative sm:col-span-5 h-[108px] sm:h-[150px] bg-[#0B4F42] overflow-hidden">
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
              aria-label="پچھلی سلائیڈ"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="اگلی سلائیڈ"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="absolute bottom-1.5 right-2 z-20 px-2 py-0.5 rounded-md bg-black/55 text-[#F8E2A6] text-[10.5px] font-bold backdrop-blur-xs inline-flex items-center gap-1">
              <span>{currentSlide.category}</span>
              <span>·</span>
              <span dir="ltr">{formatUrduFraction(activeSlide + 1, totalSlides)}</span>
            </span>
          </div>

          <div className="sm:col-span-7 px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col justify-between gap-2 text-center sm:text-start">
            <div className="space-y-1.5" dir="rtl">
              <p
                key={`ar-${currentSlide.id}`}
                lang="ar"
                className="font-arabic text-[16px] sm:text-[20px] font-bold text-[#0E5A4C] dark:text-[#F2D58C] leading-[2] page-enter"
              >
                {currentSlide.arabic}
              </p>
              <p
                key={`ur-${currentSlide.id}`}
                className="text-xs sm:text-[13px] text-[#132A24] dark:text-[#D9E0DC] leading-[2] page-enter"
              >
                {currentSlide.urdu}
              </p>
            </div>

            <div className="pt-1.5 border-t border-[#DFCFAF]/80 dark:border-[#243B35] flex items-center justify-between gap-2">
              <p className="text-[10.5px] sm:text-xs font-bold text-[#B08D57] dark:text-[#E5BC5E] leading-[1.8]">
                — {currentSlide.source}
              </p>

              <div className="flex items-center gap-1">
                {KNOWLEDGE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`سلائیڈ ${toUrduDigits(idx + 1)}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'w-3.5 bg-[#0E5A4C] dark:bg-[#E5BC5E]'
                        : 'w-1.5 bg-[#D4C6AA] dark:bg-[#3A4F49]'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  aria-label={isPlaying ? 'روکیں' : 'چلائیں'}
                  className="ms-1 w-6 h-6 rounded-md border border-[#B08D57]/45 dark:border-[#254039] bg-[#FFFEF9] dark:bg-[#14221F] text-[#0E5A4C] dark:text-[#E5BC5E] hover:border-[#C9A227] flex items-center justify-center cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <GeometricArchDivider />

      {/* Compact Soft-White Lesson & Module Card Grid */}
      <section className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2.5 sm:gap-3">
        {folders.map((folder) => {
          const Icon = folder.icon;
          const isLatin = /^[A-Za-z0-9 &·-]+$/.test(folder.title);
          return (
            <button
              key={folder.key}
              type="button"
              onClick={folder.onClick}
              className="relative bg-[#FFFEF9] dark:bg-[#13221F] border border-[#C9A227]/45 dark:border-[#B08D57]/40 hover:border-[#B08D57] dark:hover:border-[#C9A227] rounded-2xl sm:rounded-3xl px-2 py-2.5 sm:px-2.5 sm:py-3.5 flex flex-col items-center justify-center text-center gap-1.5 shadow-[0_8px_22px_-12px_rgba(14,90,76,0.14),0_2px_6px_-2px_rgba(176,141,87,0.12)] hover:shadow-[0_14px_28px_-12px_rgba(14,90,76,0.22),0_4px_12px_-4px_rgba(201,162,39,0.24)] hover:-translate-y-0.5 active:scale-[0.97] transition-all cursor-pointer group min-h-[84px] sm:min-h-[96px]"
            >
              {folder.badgeText && (
                <span className="absolute top-1.5 left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9A3434] text-white text-[9.5px] font-bold flex items-center justify-center shadow-xs">
                  {folder.badgeText}
                </span>
              )}
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#E6F2EF] dark:bg-[#163B33] text-[#0E5A4C] dark:text-[#7FD4C0] border border-[#0E5A4C]/18 ring-1 ring-[#C9A227]/30 flex items-center justify-center shrink-0 transition-all group-hover:scale-105 group-hover:bg-[#0E5A4C] group-hover:text-[#F5D77A] dark:group-hover:bg-[#C9A227] dark:group-hover:text-[#0B3D2E]">
                <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5" strokeWidth={1.85} />
              </span>
              <div className="w-full min-w-0">
                <h2
                  className={`${
                    isLatin
                      ? 'font-ui text-[10.5px] sm:text-[11.5px] font-extrabold leading-[1.25] py-0.5'
                      : 'font-editorial text-[12.5px] sm:text-[13.5px] font-bold leading-[1.75] overflow-visible'
                  } text-[#132A24] dark:text-[#F0ECE1] group-hover:text-[#0E5A4C] dark:group-hover:text-[#F2D58C]`}
                >
                  {folder.title}
                </h2>
                <p className="hidden sm:block text-[9.5px] text-[#52615B] dark:text-[#A8B6B0] leading-[1.45] truncate">
                  {folder.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      <GeometricArchDivider />

      {/* Daily Sarfi Rule / Sigha & Verbatim آج کا سوال Section */}
      <DailyCard lang={lang} t={t} />

      {/* Install App Instructions Modal */}
      {installGuideOpen && (
        <div
          dir={t.dir}
          className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setInstallGuideOpen(false)}
        >
          <div
            className="max-w-sm w-full bg-[#FFFDF8] dark:bg-[#13221F] border border-[#E2DAC6] dark:border-[#2B4840] rounded-3xl p-5 sm:p-6 space-y-4 text-center shadow-2xl relative page-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              aria-label={t.close}
              className="absolute top-3 end-3 p-1.5 text-[#52615B] dark:text-[#A8B6B0] hover:text-[#16221E] dark:hover:text-white rounded-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center gap-2 pt-1">
              <img
                src="/icons/icon-192.png"
                alt="Maktab-e-Sarf"
                className="w-14 h-14 rounded-2xl border border-[#C9A227]/60 shadow-md"
              />
              <h3 dir="ltr" className="font-ui text-[17px] font-extrabold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
                {isInstalled ? 'Maktab-e-Sarf (Installed)' : 'Install Maktab-e-Sarf'}
              </h3>
            </div>

            {isInstalled ? (
              <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#C5D1CC] leading-[2]">
                ما شاء اللہ! مکتبِ صرف آپ کے آلے پر کامیابی سے انسٹال ہے اور آف لائن اسباق کے لیے تیار ہے۔
              </p>
            ) : isIOS ? (
              <div className="bg-[#FAF7F0] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-2xl p-3.5 text-xs sm:text-sm text-[#24302C] dark:text-[#E5E2D8] leading-[2.05] text-start space-y-1.5">
                <p className="font-bold text-[#0B3D2E] dark:text-[#A9DFCE] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>آئی فون (Safari) کا طریقہ:</span>
                </p>
                <p>1۔ نیچے Share (شیئر) والا بٹن دبائیں۔</p>
                <p>2۔ فہرست میں Add to Home Screen منتخب کریں۔</p>
              </div>
            ) : (
              <div className="bg-[#FAF7F0] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-2xl p-3.5 text-xs sm:text-sm text-[#24302C] dark:text-[#E5E2D8] leading-[2.05] text-start space-y-1.5">
                <p className="font-bold text-[#0B3D2E] dark:text-[#A9DFCE] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>موبائل یا کمپیوٹر پر طریقہ:</span>
                </p>
                <p>1۔ براؤزر کے اوپر کونے میں تین نقطے (⋮) یا مینو دبائیں۔</p>
                <p>2۔ «ایپ انسٹال کریں» یا Add to Home screen منتخب کریں۔</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              className="touch-btn w-full px-5 py-2 bg-[#0E5A4C] hover:bg-[#B08D57] text-white text-xs sm:text-sm font-bold rounded-2xl transition-colors cursor-pointer"
            >
              ٹھیک ہے
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
