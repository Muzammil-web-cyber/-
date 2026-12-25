import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Bell, CheckCheck, Coins, Globe, Menu, Moon, Search, Settings, Sun, X } from 'lucide-react';
import { BrandLogo3D } from './BrandLogo3D';
import { loadQuizWallet } from './QuizView';
import type { ThemeMode } from '../hooks/useTheme';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { toUrduDigits } from '../lib/numerals';
import { formatTimestampUrdu } from '../lib/speech';
import type {
  AppView,
  StageId,
  TeacherNotification,
  UserProfile,
} from '../types/sarf';

interface HeaderProps {
  currentView: AppView;
  activeStageId: StageId;
  t: UIStrings;
  lang: AppLanguage;
  onToggleLang: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onOpenStage: (stageId: StageId) => void;
  onOpenChapter: (chapterId: string) => void;
  user: UserProfile | null;
  isTeacher: boolean;
  onOpenAuth: (tab: 'signin' | 'signup') => void;
  notifications: TeacherNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenSearch?: () => void;
  canGoBack?: boolean;
  onBack?: () => void;
}

export function Header({
  currentView,
  t,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenChapter,
  user,
  isTeacher,
  onOpenAuth,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
  onOpenSearch,
  canGoBack,
  onBack,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quizCoins, setQuizCoins] = useState<number>(() => loadQuizWallet(user?.uid).coins);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const refreshCoins = () => setQuizCoins(loadQuizWallet(user?.uid).coins);
    refreshCoins();
    window.addEventListener('maktab-quiz-wallet-updated', refreshCoins);
    return () => window.removeEventListener('maktab-quiz-wallet-updated', refreshCoins);
  }, [user?.uid]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const firstName = user?.displayName
    ? user.displayName.trim().split(/\s+/)[0] || user.displayName
    : '';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'guide', label: t.navGuide },
    { id: 'levels', label: t.navStages },
    { id: 'books', label: t.navBooks },
    { id: 'conjugator', label: t.navConjugator },
    { id: 'mistakes', label: t.navMistakes },
    { id: 'standings', label: t.navStandings },
    ...(isTeacher ? [{ id: 'teacher' as AppView, label: t.navTeacher }] : []),
  ];

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F6F4EE]/92 dark:bg-[#0B1412]/92 backdrop-blur-md border-b border-[#DED9CC] dark:border-[#1E332E] transition-colors no-print overflow-visible">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 min-h-[58px] sm:min-h-[66px] py-1.5 flex items-center justify-between gap-2 sm:gap-3 overflow-visible">
        {/* Zone 1: Back Arrow (when inside sub-page) + 3D Brand Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          {canGoBack && onBack && (
            <button
              type="button"
              onClick={() => {
                onBack();
                setMobileOpen(false);
                setNotifOpen(false);
              }}
              aria-label={lang === 'ur' ? 'واپس مین مینو' : 'Back'}
              title={lang === 'ur' ? 'واپس مین مینو' : 'Back'}
              className="min-h-[38px] sm:min-h-[42px] px-2 sm:px-2.5 rounded-xl border border-[#0F3D34]/25 dark:border-[#E5BC5E]/40 bg-[#E7F0ED] dark:bg-[#19332D] text-[#0F3D34] dark:text-[#F2D58C] hover:bg-[#d8e7e2] dark:hover:bg-[#23453D] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              {t.dir === 'rtl' ? (
                <ArrowRight className="w-4 h-4 shrink-0" />
              ) : (
                <ArrowLeft className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {lang === 'ur' ? 'واپس' : 'Back'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileOpen(false);
              setNotifOpen(false);
            }}
            className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity py-1 px-0.5 min-h-[44px] inline-flex items-center"
          >
            <BrandLogo3D compact={lang === 'en'} label={t.brand} />
          </button>
        </div>

        {/* Zone 2: Clean single-line nav links */}
        <nav className="hidden xl:flex items-center gap-1.5 text-[13px] font-bold overflow-visible">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'levels' &&
                (currentView === 'stage' ||
                  currentView === 'chapter' ||
                  currentView === 'curriculum'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`touch-btn px-2 py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer leading-[1.95] overflow-visible ${
                  active
                    ? 'border-[#0F3D34] dark:border-[#E5BC5E] text-[#0F3D34] dark:text-[#F2D58C]'
                    : 'border-transparent text-[#525E59] dark:text-[#B5C4BE] hover:text-[#1A211F] dark:hover:text-[#F0ECE1]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search + Coins + Bell + Student First Name + Theme + Lang + Mobile Menu */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0 overflow-visible">
          {onOpenSearch && (
            <button
              type="button"
              onClick={() => {
                onOpenSearch();
                setMobileOpen(false);
                setNotifOpen(false);
              }}
              aria-label="Search"
              title="Search"
              className="hidden sm:inline-flex min-h-[42px] px-2.5 lg:px-3 py-1.5 rounded-xl border border-[#DED9CC] dark:border-[#243B35] bg-white/85 dark:bg-[#13221F] text-[#525E59] dark:text-[#C5D1CC] hover:border-[#0F3D34] dark:hover:border-[#E5BC5E] hover:text-[#0F3D34] dark:hover:text-[#F2D58C] transition-colors cursor-pointer items-center gap-2 shrink-0"
            >
              <Search className="w-4 h-4 text-[#0F3D34] dark:text-[#E5BC5E] shrink-0" />
              <span className="hidden lg:inline xl:hidden 2xl:inline font-ui text-xs font-semibold whitespace-nowrap">
                Search...
              </span>
            </button>
          )}

          {/* Always-visible Total Coins Badge next to Search Bar (Desktop/Tablet) */}
          <button
            type="button"
            onClick={() => {
              onNavigate('quiz');
              setMobileOpen(false);
              setNotifOpen(false);
            }}
            dir="ltr"
            aria-label={`Coins: ${quizCoins}`}
            title="Total Coins — Open Quiz"
            className="hidden sm:inline-flex min-h-[42px] px-3 py-1.5 rounded-xl border border-[#D4AF5A]/80 dark:border-[#E5BC5E]/65 bg-gradient-to-r from-[#FFF7DF] to-[#F7E6B2] dark:from-[#36280B] dark:to-[#291E08] text-[#6E4906] dark:text-[#FCD34D] hover:brightness-95 transition-all cursor-pointer items-center gap-1.5 shadow-xs shrink-0"
          >
            <Coins className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0" strokeWidth={2.2} />
            <span className="text-sm font-extrabold leading-none tabular-nums">
              {toUrduDigits(quizCoins)}
            </span>
            <span className="font-ui text-[11px] font-bold tracking-tight">
              Coins
            </span>
          </button>

          {user && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setMobileOpen(false);
                }}
                aria-label={t.notificationsTitle}
                title={t.notificationsTitle}
                className="relative min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] p-2 text-[#1A211F] dark:text-[#F0ECE1] border border-[#DED9CC] dark:border-[#243B35] bg-white/80 dark:bg-[#13221F] hover:bg-[#EFECE4] dark:hover:bg-[#1B332E] rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#9A3434] text-white text-[10px] font-ui font-bold rounded-full flex items-center justify-center tabular-nums shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className={`fixed inset-x-3 top-[66px] sm:inset-x-auto sm:top-14 sm:w-96 sm:absolute bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl shadow-xl overflow-hidden z-50 ${
                    t.dir === 'rtl' ? 'sm:left-0' : 'sm:right-0'
                  }`}
                >
                  <div className="px-3.5 py-2.5 bg-[#F6F4EE] dark:bg-[#0D1816] border-b border-[#DED9CC] dark:border-[#243B35] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                      {t.notificationsTitle}
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#0F3D34] dark:text-[#E5BC5E] hover:underline cursor-pointer min-h-[36px] px-1 whitespace-nowrap shrink-0"
                        >
                          <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.markAllRead}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label={t.close}
                        className="sm:hidden p-1 text-[#525E59] dark:text-[#A8B6B0] hover:text-[#1A211F] rounded-lg cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-[60vh] sm:max-h-80 overflow-y-auto divide-y divide-[#EFECE4] dark:divide-[#20332F]">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs sm:text-sm text-[#525E59] dark:text-[#A8B6B0]">
                        {t.notificationsEmpty}
                      </p>
                    ) : (
                      notifications.map((n) => {
                        const isCert =
                          n.status === 'certificate_approved' ||
                          n.status === 'certificate_rejected';
                        const isDirectMsg = n.status === 'teacher_message';
                        const isNewTest = n.status === 'new_test';
                        const isTestResult = n.status === 'test_result';
                        const isTestNotif = isNewTest || isTestResult;
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.read) onMarkNotificationRead(n.id);
                              setNotifOpen(false);
                              if (isCert) {
                                onNavigate('certificate');
                              } else if (isTestNotif) {
                                onNavigate('tests');
                              } else if (!isDirectMsg && n.chapterId) {
                                onOpenChapter(n.chapterId);
                              }
                            }}
                            className={`w-full text-start p-3 sm:p-4 hover:bg-[#F6F4EE] dark:hover:bg-[#192E29] transition-colors space-y-1 cursor-pointer ${
                              n.read
                                ? 'bg-white dark:bg-[#13221F]'
                                : 'bg-[#E7F0ED]/55 dark:bg-[#1A352F]/75'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] sm:text-xs">
                              <span
                                className={`font-bold ${
                                  isDirectMsg || isNewTest
                                    ? 'text-[#A67C2E] dark:text-[#E5BC5E]'
                                    : n.status === 'approved' ||
                                        n.status === 'certificate_approved' ||
                                        isTestResult
                                      ? 'text-[#0F3D34] dark:text-[#9CE0C9]'
                                      : 'text-[#9A3434] dark:text-[#F09A9A]'
                                }`}
                              >
                                {isNewTest
                                  ? 'آپ کا نیا ٹیسٹ آ گیا ہے'
                                  : isTestResult
                                    ? 'آپ کے ٹیسٹ کا نتیجہ آ گیا ہے'
                                    : isDirectMsg
                                      ? t.teacherMsgLabel
                                      : n.status === 'certificate_approved'
                                        ? lang === 'ur'
                                          ? 'سند منظور ہو گئی'
                                          : 'Certificate Approved'
                                        : n.status === 'certificate_rejected'
                                          ? lang === 'ur'
                                            ? 'سند کے متعلق پیغام'
                                            : 'Certificate Update'
                                          : n.status === 'approved'
                                            ? `${t.approvedLabel} · ${t.teacherScoreLabel}: `
                                            : `${t.revisionLabel} · ${t.teacherScoreLabel}: `}
                                {!isCert && !isDirectMsg && !isTestNotif && (
                                  <span className="ltr-frac">{n.teacherScore}/10</span>
                                )}
                              </span>
                              <span
                                className="text-[#525E59] dark:text-[#A8B6B0] font-ui text-[10px] sm:text-[11px]"
                                dir="ltr"
                              >
                                {formatTimestampUrdu(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1] break-words">
                              {isCert || isDirectMsg || isTestNotif
                                ? n.chapterTitle
                                : `${n.chapterTitle} — سوال ${n.questionIndex}`}
                            </p>
                            <p className="text-xs sm:text-sm text-[#343E3B] dark:text-[#C5D1CC] leading-[1.9] line-clamp-3">
                              {n.message}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => {
                onNavigate('profile');
                setMobileOpen(false);
                setNotifOpen(false);
              }}
              title={user.displayName}
              className={`min-h-[38px] sm:min-h-[42px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer overflow-visible leading-[2] ${
                currentView === 'profile'
                  ? 'bg-[#0F3D34] text-white'
                  : 'text-[#0F3D34] dark:text-[#D9ECE5] bg-[#E7F0ED] dark:bg-[#19332D] hover:bg-[#d8e7e2] dark:hover:bg-[#23453D]'
              }`}
            >
              {user.photoUrl && (
                <img
                  src={user.photoUrl}
                  alt={firstName}
                  className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/60"
                />
              )}
              <span className="overflow-visible py-0.5">{firstName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenAuth('signin');
                setMobileOpen(false);
              }}
              className="touch-btn px-3.5 sm:px-5 py-1.5 text-xs sm:text-sm font-bold text-white bg-[#0F3D34] hover:bg-[#175246] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.lightModeLabel : t.darkModeLabel}
            title={theme === 'dark' ? t.lightModeLabel : t.darkModeLabel}
            className="hidden sm:inline-flex min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] p-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] bg-white/80 dark:bg-[#13221F] text-[#1A211F] dark:text-[#F2D58C] hover:bg-[#EFECE4] dark:hover:bg-[#1B332E] transition-colors cursor-pointer items-center justify-center shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={lang === 'ur' ? 'Switch to English' : 'اردو میں دیکھیں'}
            title={lang === 'ur' ? 'Switch to English' : 'اردو میں دیکھیں'}
            className="hidden md:inline-flex min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border border-[#DED9CC] dark:border-[#243B35] bg-white/80 dark:bg-[#13221F] text-[#0F3D34] dark:text-[#E5BC5E] hover:bg-[#E7F0ED] dark:hover:bg-[#1B332E] text-xs font-ui font-bold items-center gap-1 transition-colors cursor-pointer shrink-0"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{t.langSwitchLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="Menu"
            className="xl:hidden min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] p-2 text-[#1A211F] dark:text-[#F0ECE1] hover:bg-[#EFECE4] dark:hover:bg-[#1B332E] rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Always-Visible Search Bar + Total Coins Strip */}
      <div className="sm:hidden border-t border-[#E6E0D3] dark:border-[#1E332E] bg-[#FAF8F2]/95 dark:bg-[#0D1916]/95 px-3 py-2 flex items-center gap-2">
        {onOpenSearch ? (
          <button
            type="button"
            onClick={() => {
              onOpenSearch();
              setMobileOpen(false);
              setNotifOpen(false);
            }}
            dir="ltr"
            aria-label="Search"
            className="flex-1 min-w-0 min-h-[36px] px-3 rounded-xl border border-[#DED9CC] dark:border-[#243B35] bg-white dark:bg-[#13221F] text-[#64706B] dark:text-[#9DB0A9] flex items-center gap-2 text-start cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#0F3D34] dark:text-[#E5BC5E] shrink-0" />
            <span className="font-ui text-xs truncate">Search lessons, abwab, rules...</span>
          </button>
        ) : (
          <div className="flex-1" />
        )}

        <button
          type="button"
          onClick={() => {
            onNavigate('quiz');
            setMobileOpen(false);
            setNotifOpen(false);
          }}
          dir="ltr"
          aria-label={`Coins: ${quizCoins}`}
          className="min-h-[36px] px-3 rounded-xl border border-[#D4AF5A]/85 dark:border-[#E5BC5E]/65 bg-gradient-to-r from-[#FFF7DF] to-[#F7E6B2] dark:from-[#36280B] dark:to-[#291E08] text-[#6E4906] dark:text-[#FCD34D] inline-flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
        >
          <Coins className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0" strokeWidth={2.2} />
          <span className="text-xs font-extrabold leading-none tabular-nums">
            {toUrduDigits(quizCoins)}
          </span>
          <span className="font-ui text-[11px] font-bold leading-none">
            Coins
          </span>
        </button>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-white dark:bg-[#111E1B] border-b border-[#DED9CC] dark:border-[#243B35] px-3 sm:px-4 py-3 space-y-1">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                currentView === item.id ||
                (item.id === 'levels' &&
                  (currentView === 'stage' ||
                    currentView === 'chapter' ||
                    currentView === 'curriculum'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer leading-[1.9] ${
                    active
                      ? 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]'
                      : 'text-[#525E59] dark:text-[#C5D1CC] hover:bg-[#F6F4EE] dark:hover:bg-[#182B26]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('tests')}
              className={`touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer leading-[1.9] ${
                currentView === 'tests'
                  ? 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]'
                  : 'text-[#525E59] dark:text-[#C5D1CC] hover:bg-[#F6F4EE] dark:hover:bg-[#182B26]'
              }`}
            >
              My Test
            </button>
            <button
              type="button"
              onClick={() => handleNav('certificate')}
              className="touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold text-[#525E59] dark:text-[#C5D1CC] hover:bg-[#F6F4EE] dark:hover:bg-[#182B26] cursor-pointer leading-[1.9]"
            >
              {t.navCertificate}
            </button>
            <button
              type="button"
              onClick={() => handleNav('profile')}
              className={`touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer leading-[2.2] inline-flex items-center gap-2 ${
                currentView === 'profile'
                  ? 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C]'
                  : 'text-[#525E59] dark:text-[#C5D1CC] hover:bg-[#F6F4EE] dark:hover:bg-[#182B26]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Settings &amp; Profile</span>
            </button>
            <div className="flex items-center gap-2 pt-2 border-t border-[#EFECE4] dark:border-[#243B35] sm:hidden">
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex-1 touch-btn px-3 py-1.5 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-bold text-[#1A211F] dark:text-[#F2D58C] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'dark' ? t.lightModeLabel : t.darkModeLabel}</span>
              </button>
              <button
                type="button"
                onClick={onToggleLang}
                className="flex-1 touch-btn px-3 py-1.5 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-ui font-bold text-[#0F3D34] dark:text-[#E5BC5E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{t.langSwitchLabel}</span>
              </button>
            </div>
            {!user && (
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('signup');
                  setMobileOpen(false);
                }}
                className="touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold text-[#0F3D34] dark:text-[#E5BC5E] hover:bg-[#E7F0ED] dark:hover:bg-[#182B26] cursor-pointer leading-[2.2]"
              >
                {t.signUp}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
