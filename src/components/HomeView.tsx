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
  Sun,
  Trophy,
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
import { formatUrduFraction, formatUrduPercent, toUrduDigits } from '../lib/numerals';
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

interface DashboardCardItem {
  key: string;
  onClick: () => void;
  title: string;
  subtitle: string;
  meta?: string;
  icon: typeof Layers;
  iconWrap: string;
  accentLine: string;
  metaTone: string;
  badgeText?: string;
  progressPct?: number;
}

function SectionHeading({
  numberLabel,
  title,
  subtitle,
}: {
  numberLabel: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3 px-0.5 border-b border-[#DFD6C2] dark:border-[#243B35] pb-1.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-7 h-7 rounded-lg bg-[#0F3D34] dark:bg-[#D4AF5A]/20 border border-[#D4AF5A]/55 text-[#F2D58C] text-xs font-bold flex items-center justify-center shrink-0">
          {numberLabel}
        </span>
        <h2 className="font-editorial text-[19px] sm:text-[22px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[2.2] py-0.5 overflow-visible">
          {title}
        </h2>
      </div>
      {subtitle && (
        <span className="text-[11px] sm:text-xs text-[#6B5A32] dark:text-[#C8B98D] leading-[1.9] shrink-0 pb-1">
          {subtitle}
        </span>
      )}
    </div>
  );
}

function ManuscriptCard({ item }: { item: DashboardCardItem }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={item.onClick}
      className="relative w-full min-w-0 h-full text-start bg-[#FCFBF7] dark:bg-[#11201C] border border-[#DED5C0] dark:border-[#253D37] hover:border-[#A67C2E] dark:hover:border-[#D4AF5A] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.985] transition-all cursor-pointer group overflow-visible"
    >
      <span
        aria-hidden="true"
        className={`absolute top-0 inset-x-4 h-[2.5px] rounded-b-full ${item.accentLine}`}
      />

      {item.badgeText && (
        <span className="absolute -top-2 -left-1.5 min-w-[24px] h-[24px] px-1.5 rounded-full bg-[#9A3434] text-white text-[11px] font-bold flex items-center justify-center shadow border border-white dark:border-[#11201C]">
          {item.badgeText}
        </span>
      )}

      <div className="flex items-start gap-3 min-w-0">
        <span
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-black/5 dark:border-white/10 flex items-center justify-center shrink-0 ${item.iconWrap}`}
        >
          <Icon className="w-5 h-5" strokeWidth={1.8} />
        </span>

        <div className="min-w-0 flex-1 overflow-visible">
          <h3
            className={`${
              /^[A-Za-z0-9 &·-]+$/.test(item.title)
                ? 'font-ui text-[15px] sm:text-[16px] font-extrabold leading-snug py-1'
                : 'font-editorial text-[16px] sm:text-[18px] font-bold leading-[2.2] py-0.5'
            } text-[#1A211F] dark:text-[#F4EFE3] group-hover:text-[#0F3D34] dark:group-hover:text-[#F2D58C] overflow-visible`}
          >
            {item.title}
          </h3>
          <p className="text-[11.5px] sm:text-xs text-[#525E59] dark:text-[#B4C4BE] leading-[1.95]">
            {item.subtitle}
          </p>
        </div>
      </div>

      {(item.meta || typeof item.progressPct === 'number') && (
        <div className="space-y-1.5 pt-1 border-t border-[#ECE6D8] dark:border-[#1F352F]">
          {typeof item.progressPct === 'number' && (
            <div className="w-full h-1.5 rounded-full bg-[#E8E1D0] dark:bg-[#1C302B] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#D4AF5A] to-[#0F3D34] dark:from-[#F2D58C] dark:to-[#3E9D84] transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, item.progressPct))}%` }}
              />
            </div>
          )}
          {item.meta && (
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] sm:text-xs font-bold leading-[1.9] ${item.metaTone}`}>
                {item.meta}
              </span>
              <ChevronLeft className="w-3.5 h-3.5 text-[#A67C2E] dark:text-[#D4AF5A] opacity-75 group-hover:-translate-x-0.5 transition-transform shrink-0" />
            </div>
          )}
        </div>
      )}
    </button>
  );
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
    if (!user) {
      setFeaturedStudents([]);
      return;
    }
    fetchFeaturedStudents()
      .then(setFeaturedStudents)
      .catch(() => setFeaturedStudents([]));
  }, [user?.uid]);

  const weekendChampion =
    featuredStudents.find((f) => f.position === 1) ?? featuredStudents[0] ?? null;
  const topFeaturedList = [...featuredStudents]
    .sort((a, b) => a.position - b.position)
    .slice(0, 5);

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

  const scrollToDailyQuestion = () => {
    const el = document.getElementById('daily-question-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate('dailyQuestions');
    }
  };

  const rulesDone = completed.includes(RULES_LEVEL_COMPLETE_ID) ? 1 : 0;
  const totalChapters = ALL_CHAPTERS.length;
  const doneChapters = ALL_CHAPTERS.filter((c) => completed.includes(c.id)).length;
  const totalModules = totalChapters + 1;
  const doneModules = doneChapters + rulesDone;
  const overallPct = totalModules > 0 ? Math.round((doneModules / totalModules) * 100) : 0;
  const nextChapter =
    ALL_CHAPTERS.find((c) => !completed.includes(c.id)) ?? ALL_CHAPTERS[0];
  const isNewStudent = completed.length === 0;

  const unreadTestNotifs = notifications.filter(
    (n) => !n.read && (n.status === 'new_test' || n.status === 'test_result')
  ).length;

  const learnCards: DashboardCardItem[] = [
    {
      key: 'levels',
      onClick: () => onNavigate('levels'),
      title: 'منازلِ صرف',
      subtitle: '۵ تدریسی درجات اور ترتیب وار اسباق',
      meta: `${lang === 'ur' ? 'پیشرفت' : 'Progress'}: `,
      icon: Layers,
      iconWrap: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE]',
      accentLine: 'bg-[#0F3D34] dark:bg-[#D4AF5A]',
      metaTone: 'text-[#0F3D34] dark:text-[#A9DFCE]',
      progressPct: overallPct,
    },
    {
      key: 'gardans',
      onClick: () => onNavigate('gardans'),
      title: 'خزانۂ گردان',
      subtitle: `${toUrduDigits(21)} ابواب کی مکمل گردانیں اور معانی`,
      meta: 'گردانیں کھولیں',
      icon: Repeat2,
      iconWrap: 'bg-[#EBF1FA] dark:bg-[#172C46] text-[#1E3A5F] dark:text-[#98C2F0]',
      accentLine: 'bg-[#1E3A5F] dark:bg-[#6EA4DC]',
      metaTone: 'text-[#1E3A5F] dark:text-[#98C2F0]',
    },
    {
      key: 'ijra',
      onClick: () => onNavigate('ijra'),
      title: 'میدانِ اجراء',
      subtitle: 'صیغہ پہچان اور عملی گردان مشق',
      meta: 'مشق شروع کریں',
      icon: PenTool,
      iconWrap: 'bg-[#EFEFF5] dark:bg-[#232538] text-[#3D405B] dark:text-[#C5C9E3]',
      accentLine: 'bg-[#3D405B] dark:bg-[#9FA4C4]',
      metaTone: 'text-[#3D405B] dark:text-[#C5C9E3]',
    },
    {
      key: 'books',
      onClick: () => onNavigate('books'),
      title: 'خزانۂ کتب',
      subtitle: 'کتبِ صرف کا مطالعہ اور PDF ڈاؤنلوڈ',
      meta: 'کتب خانہ کھولیں',
      icon: BookMarked,
      iconWrap: 'bg-[#F8ECED] dark:bg-[#361B23] text-[#5B2333] dark:text-[#E5A7B9]',
      accentLine: 'bg-[#5B2333] dark:bg-[#BA6D83]',
      metaTone: 'text-[#5B2333] dark:text-[#E5A7B9]',
    },
  ];

  const examCards: DashboardCardItem[] = [
    {
      key: 'tests',
      onClick: () => onNavigate('tests'),
      title: 'My Tests',
      subtitle: 'امتحانی پرچے، Test اور نتائج',
      meta:
        unreadTestNotifs > 0
          ? `${toUrduDigits(unreadTestNotifs)} نئی اطلاع موجود ہے`
          : 'View Tests & Results',
      icon: ClipboardCheck,
      iconWrap: 'bg-[#E6F7F5] dark:bg-[#113532] text-[#0F766E] dark:text-[#5EEAD4]',
      accentLine: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
      metaTone:
        unreadTestNotifs > 0
          ? 'text-[#9A3434] dark:text-[#F09A9A]'
          : 'text-[#0F766E] dark:text-[#5EEAD4]',
      badgeText: unreadTestNotifs > 0 ? toUrduDigits(unreadTestNotifs > 9 ? '9+' : unreadTestNotifs) : undefined,
    },
    {
      key: 'standings',
      onClick: () => onNavigate('standings'),
      title: 'Leaderboard',
      subtitle: 'ہفتہ وار نمایاں شاگرد اور پہلی پوزیشن',
      meta: 'Open Leaderboard',
      icon: Trophy,
      iconWrap: 'bg-[#FBF3E0] dark:bg-[#332712] text-[#7A5917] dark:text-[#F2D58C]',
      accentLine: 'bg-[#A67C2E] dark:bg-[#E5BC5E]',
      metaTone: 'text-[#7A5917] dark:text-[#F2D58C]',
    },
    {
      key: 'quiz',
      onClick: () => onNavigate('quiz'),
      title: 'Quiz',
      subtitle: 'موضوع وار مشقی Quiz اور اعادہ',
      meta: `Total Coins: ${toUrduDigits(quizCoins)}`,
      icon: Coins,
      iconWrap: 'bg-[#FEF3C7] dark:bg-[#3A280A] text-[#B45309] dark:text-[#FCD34D]',
      accentLine: 'bg-[#B45309] dark:bg-[#F59E0B]',
      metaTone: 'text-[#B45309] dark:text-[#FCD34D]',
    },
  ];

  const recordCards: DashboardCardItem[] = [
    {
      key: 'mistakes',
      onClick: () => onNavigate('mistakes'),
      title: 'دفترِ اصلاح',
      subtitle: 'غلطیوں کی بیاض اور دوبارہ مشق',
      meta: `محفوظ سوالات: ${toUrduDigits(mistakeCount)}`,
      icon: BookX,
      iconWrap: 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F09A9A]',
      accentLine: 'bg-[#9A3434] dark:bg-[#D97979]',
      metaTone: 'text-[#9A3434] dark:text-[#F09A9A]',
    },
    {
      key: 'certificate',
      onClick: () => onNavigate('certificate'),
      title: 'Certificate',
      subtitle: 'تکمیلِ نصاب پر خودکار مہر و سند',
      meta: 'Check Status',
      icon: GraduationCap,
      iconWrap: 'bg-[#EFF3E4] dark:bg-[#232B14] text-[#3F4A23] dark:text-[#C5D98E]',
      accentLine: 'bg-[#4F6128] dark:bg-[#8EAA4D]',
      metaTone: 'text-[#3F4A23] dark:text-[#C5D98E]',
    },
    {
      key: 'profile',
      onClick: () => onNavigate('profile'),
      title: 'Settings & Profile',
      subtitle: 'Profile، فونٹ، رنگ اور تھیم کا انتخاب',
      meta: 'Open Settings',
      icon: Settings,
      iconWrap: 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]',
      accentLine: 'bg-[#0F3D34] dark:bg-[#D4AF5A]',
      metaTone: 'text-[#0F3D34] dark:text-[#F2D58C]',
    },
  ];

  return (
    <div
      dir="rtl"
      className="max-w-5xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-14 space-y-5 sm:space-y-6 page-enter overflow-x-clip"
    >
      {/* Top Manuscript Progress & Daily Goal Summary (Existing Data Only) */}
      <section className="relative rounded-3xl overflow-hidden border border-[#D4AF5A]/65 bg-gradient-to-l from-[#0B3129] via-[#0F3D34] to-[#164A3F] text-white shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-2xl border border-[#F2D58C]/22"
        />
        <div className="relative z-10 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-[11px] sm:text-xs font-bold text-[#F2D58C] leading-[1.9]">
                {user ? `السلام علیکم، ${user.displayName}` : 'مکتبِ صرف'}
              </p>
              <h1 className="font-editorial text-[22px] sm:text-[28px] font-bold text-[#FFF7DC] leading-[2.15] py-0.5 overflow-visible">
                تعلیمی ڈیش بورڈ و روزانہ ہدف
              </h1>
            </div>

            <div className="inline-flex items-center gap-2 self-start sm:self-center px-3.5 py-2 rounded-xl bg-white/10 border border-[#F2D58C]/35 shrink-0">
              <Sparkles className="w-4 h-4 text-[#F2D58C] shrink-0" />
              <span className="text-xs font-bold text-[#FFF4CE] leading-[1.8]">
                {dailyDoneToday ? 'آج کا ہدف مکمل ✓' : 'آج کا ہدف: ۵ سوالات'}
              </span>
            </div>
          </div>

          {/* Overall Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#DFECE8]">
              <span className="font-bold leading-[1.9]">مجموعی پیشرفتِ نصاب</span>
              <span className="font-bold text-[#F2D58C] inline-flex items-center gap-1.5">
                <span dir="ltr">{formatUrduFraction(doneModules, totalModules)}</span>
                <span>({formatUrduPercent(overallPct)})</span>
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/25 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#F2D58C] via-[#D4AF5A] to-[#68C7AD] transition-all duration-500"
                style={{ width: `${Math.max(overallPct > 0 ? 4 : 0, Math.min(100, overallPct))}%` }}
              />
            </div>
          </div>

          {/* Compact Inline Metrics Row (Urdu Numerals) */}
          {user && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 flex items-center gap-2 min-w-0">
                <Sun className="w-4 h-4 text-[#F2D58C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10.5px] text-[#C8DBD5] leading-[1.7]">انوارِ علم</p>
                  <p className="text-sm font-bold text-[#FFF4CE] leading-[1.4]">
                    {toUrduDigits(user.knowledgeLights)}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-[#A9DFCE] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10.5px] text-[#C8DBD5] leading-[1.7]">حاصل مہریں</p>
                  <p className="text-sm font-bold text-[#FFF4CE] leading-[1.4]">
                    {toUrduDigits(user.earnedSeals?.length ?? 0)}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 flex items-center gap-2 min-w-0">
                <Flame className="w-4 h-4 text-[#F8C26A] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10.5px] text-[#C8DBD5] leading-[1.7]">مسلسل حاضری</p>
                  <p className="text-sm font-bold text-[#FFF4CE] leading-[1.4]">
                    {toUrduDigits(user.streakDays || 1)} دن
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-white/8 border border-white/12 px-3 py-2 flex items-center gap-2 min-w-0">
                <Coins className="w-4 h-4 text-[#F2D58C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10.5px] font-ui text-[#C8DBD5] leading-[1.7]">Coins</p>
                  <p className="text-sm font-bold text-[#FFF4CE] leading-[1.4]">
                    {toUrduDigits(quizCoins)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* آغاز یہاں سے — Prominent at top for new students; compact link for returning students */}
      {isNewStudent ? (
        <button
          type="button"
          onClick={() => onNavigate('guide')}
          className="w-full text-start rounded-2xl border-2 border-[#D4AF5A] bg-gradient-to-l from-[#FFF8E6] via-[#FCFBF7] to-[#F3ECD6] dark:from-[#262010] dark:via-[#142420] dark:to-[#1E1A0E] p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-[#0F3D34] text-[#F2D58C] border border-[#D4AF5A]/60 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 overflow-visible">
              <p className="text-[11px] font-bold text-[#8A651E] dark:text-[#F2D58C] leading-[1.8]">
                نئے طلبہ کے لیے رہنمائی
              </p>
              <h2 className="font-editorial text-[19px] sm:text-[22px] font-bold text-[#0F3D34] dark:text-[#FFF4CE] leading-[2.2] py-0.5 overflow-visible">
                آغاز یہاں سے
              </h2>
              <p className="text-xs text-[#525E59] dark:text-[#C5D1CC] leading-[1.9]">
                استعمال کا طریقہ، درجات کی ترتیب اور روزانہ سوالات کے اصول جانیں۔
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F3D34] text-[#FFF4CE] text-xs font-bold shrink-0 group-hover:bg-[#175246] transition-colors">
            <span>رہنمائی کھولیں</span>
            <ChevronLeft className="w-4 h-4" />
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DFD6C2] dark:border-[#243B35] bg-[#FAF7EE] dark:bg-[#101F1B] px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-4 h-4 text-[#0F3D34] dark:text-[#F2D58C] shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#E5E2D8] leading-[1.9]">
              آغاز یہاں سے — استعمال کا طریقہ و رہنمائی
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>کھولیں</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Visible Leaderboard Section (Always visible on dashboard) */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-[#D4AF5A]/80 bg-gradient-to-l from-[#0B352D] via-[#0F3D34] to-[#194A3E] text-white p-4 sm:p-5 shadow-md space-y-3.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#F2D58C]/20"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] shrink-0 ring-2 ring-[#F2D58C]/40">
              {weekendChampion ? (
                <Crown className="w-5 h-5" strokeWidth={1.9} />
              ) : (
                <Trophy className="w-5 h-5" strokeWidth={1.9} />
              )}
            </div>
            <div className="min-w-0 overflow-visible">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-ui text-base sm:text-lg font-extrabold text-[#FFF4CE] leading-tight">
                  Leaderboard
                </h2>
                {isWeekend && weekendChampion && (
                  <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-[#D4AF5A]/25 border border-[#F2D58C]/40 text-[#F5E0A3]">
                    ہفتہ و اتوار خصوصی
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-[#C7DDD6] leading-[1.85]">
                ہفتہ وار نمایاں شاگرد اور پہلی پوزیشن
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('standings')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E5C572] text-[#0B2822] text-xs font-ui font-extrabold shrink-0 transition-colors cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>View Leaderboard</span>
          </button>
        </div>

        <div className="relative z-10">
          {topFeaturedList.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {topFeaturedList.map((student) => (
                <div
                  key={student.id}
                  className={`rounded-xl px-3.5 py-2.5 flex items-center gap-3 border ${
                    student.position === 1
                      ? 'bg-[#D4AF5A]/20 border-[#F2D58C]/65'
                      : 'bg-white/8 border-white/15'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      student.position === 1
                        ? 'gold-seal-3d text-[#0B2822]'
                        : 'bg-white/15 text-[#F2D58C] border border-[#F2D58C]/35'
                    }`}
                  >
                    {toUrduDigits(student.position)}
                  </span>
                  <div className="min-w-0 flex-1 overflow-visible">
                    <p className="font-editorial text-[16px] sm:text-[17px] font-bold text-[#FFF7DC] leading-[2.05] truncate">
                      {student.displayName}
                    </p>
                    <p className="text-[10.5px] text-[#D7EAE4] leading-[1.6]">
                      {student.position === 1 ? 'پہلی پوزیشن' : `پوزیشن ${toUrduDigits(student.position)}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-white/8 border border-white/15 px-4 py-3 text-xs sm:text-sm text-[#DFECE8] leading-[1.9]">
              {user
                ? 'اس ہفتے کے نمایاں طالب علم استاد کی نامزدگی کے بعد یہاں نمایاں ہوں گے — روزانہ Quiz حل کر کے Coins جمع کریں!'
                : 'Leaderboard دیکھنے کے لیے Sign in کریں اور ہفتہ وار مقابلے میں شامل ہوں۔'}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 1: آج کا کام */}
      <section className="space-y-3">
        <SectionHeading numberLabel="۱" title="آج کا کام" subtitle="یومیہ معمول" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Most Prominent Card: سبق جاری رکھیں */}
          <button
            type="button"
            onClick={() =>
              onOpenChapter ? onOpenChapter(nextChapter.id) : onNavigate('levels')
            }
            className="sm:col-span-2 relative text-start rounded-2xl border-2 border-[#D4AF5A]/80 bg-gradient-to-br from-[#0F3D34] via-[#134B40] to-[#0B2D26] text-white p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.99] transition-all cursor-pointer group overflow-visible"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="w-12 h-12 rounded-xl gold-seal-3d text-[#0B2822] flex items-center justify-center shrink-0 shadow">
                  <BookOpen className="w-6 h-6" strokeWidth={1.9} />
                </span>
                <div className="min-w-0 overflow-visible">
                  <p className="text-[11px] font-bold text-[#F2D58C] leading-[1.8]">
                    {completed.length === 0 ? 'اپنا پہلا قدم رکھیں' : 'اگلا منتظر سبق'}
                  </p>
                  <h3 className="font-editorial text-[20px] sm:text-[23px] font-bold text-[#FFF7DC] leading-[2.2] py-0.5 overflow-visible">
                    سبق جاری رکھیں
                  </h3>
                  <p className="text-xs sm:text-sm text-[#D7EAE4] leading-[1.9]">
                    باب {toUrduDigits(nextChapter.number)}: {nextChapter.title}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/15">
              <div className="flex items-center justify-between gap-2 text-xs text-[#DFECE8]">
                <span className="leading-[1.8]">نصاب کی تکمیل</span>
                <span className="font-bold text-[#F2D58C] inline-flex items-center gap-1.5">
                  <span dir="ltr">{formatUrduFraction(doneModules, totalModules)}</span>
                  <span>({formatUrduPercent(overallPct)})</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#F2D58C] to-[#D4AF5A] transition-all duration-500"
                  style={{ width: `${Math.max(overallPct > 0 ? 5 : 0, Math.min(100, overallPct))}%` }}
                />
              </div>
              <div className="flex items-center justify-end pt-0.5">
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#D4AF5A] text-[#0B2822] text-xs font-bold group-hover:bg-[#E5C572] transition-colors">
                  <span>{completed.length === 0 ? 'پہلا سبق شروع کریں' : 'سبق کھولیں'}</span>
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </div>
            </div>
          </button>

          {/* آج کا سوال */}
          <ManuscriptCard
            item={{
              key: 'daily-question',
              onClick: scrollToDailyQuestion,
              title: 'آج کا سوال',
              subtitle: 'روزانہ کی علمی بحث، قاعدہ اور صیغہ',
              meta: 'مکمل جواب پڑھیں',
              icon: HelpCircle,
              iconWrap: 'bg-[#E6F3F4] dark:bg-[#14363A] text-[#145259] dark:text-[#8FD7DE]',
              accentLine: 'bg-[#145259] dark:bg-[#5AAEB6]',
              metaTone: 'text-[#145259] dark:text-[#8FD7DE]',
            }}
          />

          {/* Daily Quiz (5 questions, 25 Coins) */}
          <ManuscriptCard
            item={{
              key: 'daily-quiz',
              onClick: () => onNavigate('dailyQuestions'),
              title: 'Daily Quiz',
              subtitle: `روزانہ ${toUrduDigits(5)} سوالات · ${toUrduDigits(25)} Coins`,
              meta: dailyDoneToday ? 'Completed Today ✓' : 'Start Quiz',
              icon: Sparkles,
              iconWrap: 'bg-[#FEF3C7] dark:bg-[#3A280A] text-[#92400E] dark:text-[#FCD34D]',
              accentLine: 'bg-[#D4AF5A] dark:bg-[#F2D58C]',
              metaTone: dailyDoneToday
                ? 'text-[#0F3D34] dark:text-[#9CE0C9]'
                : 'text-[#92400E] dark:text-[#FCD34D]',
              badgeText: dailyDoneToday ? undefined : toUrduDigits(5),
            }}
          />
        </div>
      </section>

      {/* SECTION 2: سیکھیں */}
      <section className="space-y-3">
        <SectionHeading numberLabel="۲" title="سیکھیں" subtitle="درس، گردان اور کتب" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {learnCards.map((item) => {
            if (item.key === 'levels') {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  className="relative w-full min-w-0 h-full text-start bg-[#FCFBF7] dark:bg-[#11201C] border border-[#DED5C0] dark:border-[#253D37] hover:border-[#A67C2E] dark:hover:border-[#D4AF5A] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.985] transition-all cursor-pointer group overflow-visible"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 inset-x-4 h-[2.5px] rounded-b-full ${item.accentLine}`}
                  />
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-black/5 dark:border-white/10 flex items-center justify-center shrink-0 ${item.iconWrap}`}
                    >
                      <Layers className="w-5 h-5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1 overflow-visible">
                      <h3 className="font-editorial text-[16px] sm:text-[18px] font-bold text-[#1A211F] dark:text-[#F4EFE3] group-hover:text-[#0F3D34] dark:group-hover:text-[#F2D58C] leading-[2.2] py-0.5 overflow-visible">
                        {item.title}
                      </h3>
                      <p className="text-[11.5px] sm:text-xs text-[#525E59] dark:text-[#B4C4BE] leading-[1.95]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-1 border-t border-[#ECE6D8] dark:border-[#1F352F]">
                    <div className="w-full h-1.5 rounded-full bg-[#E8E1D0] dark:bg-[#1C302B] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#D4AF5A] to-[#0F3D34] dark:from-[#F2D58C] dark:to-[#3E9D84] transition-all duration-500"
                        style={{ width: `${Math.max(0, Math.min(100, overallPct))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[11px] sm:text-xs font-bold leading-[1.9] ${item.metaTone} inline-flex items-center gap-1.5`}>
                        <span>پیشرفت:</span>
                        <span dir="ltr">{formatUrduFraction(doneModules, totalModules)}</span>
                      </span>
                      <ChevronLeft className="w-3.5 h-3.5 text-[#A67C2E] dark:text-[#D4AF5A] opacity-75 group-hover:-translate-x-0.5 transition-transform shrink-0" />
                    </div>
                  </div>
                </button>
              );
            }
            return <ManuscriptCard key={item.key} item={item} />;
          })}
        </div>
      </section>

      {/* SECTION 3: آزمائش */}
      <section className="space-y-3">
        <SectionHeading numberLabel="۳" title="آزمائش" subtitle="Test, Quiz & Leaderboard" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {examCards.map((item) => (
            <ManuscriptCard key={item.key} item={item} />
          ))}
        </div>
      </section>

      {/* SECTION 4: میرا ریکارڈ */}
      <section className="space-y-3">
        <SectionHeading numberLabel="۴" title="میرا ریکارڈ" subtitle="اصلاح، Certificate & Settings" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {recordCards.map((item) => (
            <ManuscriptCard key={item.key} item={item} />
          ))}
        </div>
      </section>

      {/* Secondary Utilities: Install App + Teacher-Only استاد پینل */}
      <section
        className={`grid grid-cols-1 gap-3 ${isTeacher ? 'sm:grid-cols-2' : ''}`}
      >
        <button
          type="button"
          onClick={handleInstallAppClick}
          className="w-full text-start rounded-2xl border border-[#CFC5AC] dark:border-[#2C4740] bg-[#F7F3E7] dark:bg-[#101E1A] hover:border-[#0F3D34] dark:hover:border-[#D4AF5A] px-4 py-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#172B25] border border-[#DFD6C2] dark:border-[#2F4E45] text-[#0F3D34] dark:text-[#F2D58C] flex items-center justify-center shrink-0">
              {isInstalled ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Download className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0 overflow-visible">
              <h3 className="font-ui text-[15px] sm:text-[16px] font-extrabold text-[#1A211F] dark:text-[#F0ECE1] leading-snug py-0.5">
                {isInstalled ? 'App Installed' : 'Install App'}
              </h3>
              <p className="text-[11.5px] text-[#525E59] dark:text-[#B4C4BE] leading-[1.9]">
                {isInstalled
                  ? 'آف لائن مطالعے کے لیے تیار'
                  : 'فون یا کمپیوٹر کی ہوم اسکرین پر محفوظ کریں'}
              </p>
            </div>
          </div>
          <span className="text-xs font-ui font-bold text-[#0F3D34] dark:text-[#F2D58C] inline-flex items-center gap-1 shrink-0">
            <span>{isInstalled ? 'Details' : 'Install'}</span>
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          </span>
        </button>

        {isTeacher && (
          <button
            type="button"
            onClick={() => onNavigate('teacher')}
            className="w-full text-start rounded-2xl border-2 border-[#3C5875] dark:border-[#6C98C6] bg-gradient-to-l from-[#1A2E44] via-[#213851] to-[#17283B] text-white px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white/12 border border-[#A0C4E8]/40 text-[#F2D58C] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div className="min-w-0 overflow-visible">
                <h3 className="font-editorial text-[16px] sm:text-[18px] font-bold text-[#FFF4CE] leading-[2.15] py-0.5 overflow-visible">
                  استاد پینل
                </h3>
                <p className="text-[11.5px] text-[#C8DAEC] leading-[1.9]">
                  صرف استاد اکاؤنٹ کے لیے: جانچ، ٹیسٹ اور نامزدگی
                </p>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-[#F2D58C] shrink-0 group-hover:-translate-x-0.5 transition-transform" />
          </button>
        )}
      </section>

      {/* Quran & Hadith Showcase Banner */}
      <section
        className="banner-3d glass-card border border-[#D4AF5A]/55 dark:border-[#E5BC5E]/35 rounded-2xl overflow-hidden bg-gradient-to-br from-[#FAF8F2] via-white to-[#EFECE4] dark:from-[#0D1E1A] dark:via-[#122621] dark:to-[#0A1613]"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => setIsHovered(false)}
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="relative sm:col-span-5 h-[140px] sm:h-[192px] bg-[#0F3D34] overflow-hidden">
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
                className="font-arabic text-[16px] sm:text-[20px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[2] page-enter"
              >
                {currentSlide.arabic}
              </p>
              <p
                key={`ur-${currentSlide.id}`}
                className="text-xs sm:text-[13px] text-[#2A3330] dark:text-[#D9E0DC] leading-[2] page-enter"
              >
                {currentSlide.urdu}
              </p>
            </div>

            <div className="pt-1.5 border-t border-[#E6E0D3]/80 dark:border-[#243B35] flex items-center justify-between gap-2">
              <p className="text-[10.5px] sm:text-xs font-bold text-[#A67C2E] dark:text-[#E5BC5E] leading-[1.8]">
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
                        ? 'w-3.5 bg-[#0F3D34] dark:bg-[#E5BC5E]'
                        : 'w-1.5 bg-[#C8C2B4] dark:bg-[#3A4F49]'
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  aria-label={isPlaying ? 'روکیں' : 'چلائیں'}
                  className="ms-1 w-6 h-6 rounded-md border border-[#DED9CC] dark:border-[#254039] bg-white dark:bg-[#14221F] text-[#0F3D34] dark:text-[#E5BC5E] flex items-center justify-center cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Sarfi Rule / Sigha & Verbatim آج کا سوال Section */}
      <div id="daily-question-section" className="scroll-mt-20">
        <DailyCard lang={lang} t={t} />
      </div>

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
                ما شاء اللہ! مکتبِ صرف آپ کے آلے پر کامیابی سے انسٹال ہے اور آف لائن اسباق کے لیے تیار ہے۔
              </p>
            ) : isIOS ? (
              <div className="bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl p-3.5 text-xs sm:text-sm text-[#2A3330] dark:text-[#E5E2D8] leading-[2.05] text-start space-y-1.5">
                <p className="font-bold text-[#0F3D34] dark:text-[#A9DFCE] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>آئی فون (Safari) کا طریقہ:</span>
                </p>
                <p>۱۔ نیچے Share (شیئر) والا بٹن دبائیں۔</p>
                <p>۲۔ فہرست میں Add to Home Screen منتخب کریں۔</p>
              </div>
            ) : (
              <div className="bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl p-3.5 text-xs sm:text-sm text-[#2A3330] dark:text-[#E5E2D8] leading-[2.05] text-start space-y-1.5">
                <p className="font-bold text-[#0F3D34] dark:text-[#A9DFCE] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>موبائل یا کمپیوٹر پر طریقہ:</span>
                </p>
                <p>۱۔ براؤزر کے اوپر کونے میں تین نقطے (⋮) یا مینو دبائیں۔</p>
                <p>۲۔ «ایپ انسٹال کریں» یا Add to Home screen منتخب کریں۔</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              className="touch-btn w-full px-5 py-2 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
            >
              ٹھیک ہے
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
