import { useState, useRef, useEffect } from 'react';
import { Bell, Menu, X, CheckCheck } from 'lucide-react';
import type { AppLanguage, UIStrings } from '../lib/i18n';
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
  language: AppLanguage;
  t: UIStrings;
  onChangeLanguage: (lang: AppLanguage) => void;
  onNavigate: (view: AppView) => void;
  onOpenStage: (stageId: StageId) => void;
  onOpenChapter: (chapterId: string) => void;
  user: UserProfile | null;
  isTeacher: boolean;
  onOpenAuth: (tab: 'signin' | 'signup') => void;
  notifications: TeacherNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function Header({
  currentView,
  activeStageId,
  language,
  t,
  onChangeLanguage,
  onNavigate,
  onOpenStage,
  onOpenChapter,
  user,
  isTeacher,
  onOpenAuth,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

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
    { id: 'stage', label: t.navStages },
    { id: 'books', label: t.navBooks },
    { id: 'conjugator', label: t.navConjugator },
    { id: 'standings', label: t.navStandings },
    ...(isTeacher ? [{ id: 'teacher' as AppView, label: t.navTeacher }] : []),
  ];

  const handleNav = (id: AppView) => {
    if (id === 'stage') {
      onOpenStage(activeStageId);
    } else {
      onNavigate(id);
    }
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F6F4EE]/95 backdrop-blur-sm border-b border-[#DED9CC] no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          onClick={() => {
            onNavigate('home');
            setMobileOpen(false);
          }}
          className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F3D34] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity leading-none py-1"
        >
          {t.brand}
        </button>

        {/* Zone 2: Concise single-line nav links (Teacher link only visible to verified teacher) */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'stage' &&
                (currentView === 'chapter' || currentView === 'curriculum'));
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F3D34] text-[#0F3D34] font-semibold'
                    : 'border-transparent text-[#525E59] hover:text-[#1A211F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language switch + Notification Bell (when signed in) + Account action */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Compact Language Switcher */}
          <div
            className="hidden sm:flex items-center bg-[#EFECE4] rounded-lg p-0.5 text-[11px] font-ui font-semibold"
            role="group"
            aria-label="Language"
          >
            {(
              [
                ['ur', 'اردو'],
                ['en', 'EN'],
                ['ar', 'عربی'],
              ] as [AppLanguage, string][]
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-2 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  language === code
                    ? 'bg-white text-[#0F3D34] shadow-sm'
                    : 'text-[#525E59] hover:text-[#1A211F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Real Teacher-Comment Notification Bell */}
          {user && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t.notificationsTitle}
                className="relative p-2 text-[#1A211F] hover:bg-[#EFECE4] rounded-lg transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#9A3434] text-white text-[10px] font-ui font-bold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className={`absolute top-12 w-80 sm:w-96 max-w-[92vw] bg-white border border-[#DED9CC] rounded-xl shadow-lg overflow-hidden z-50 ${
                    t.dir === 'rtl' ? 'left-0' : 'right-0'
                  }`}
                >
                  <div className="px-4 py-3 bg-[#F6F4EE] border-b border-[#DED9CC] flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1A211F]">
                      {t.notificationsTitle}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F3D34] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>{t.markAllRead}</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[#EFECE4]">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#525E59]">
                        {t.notificationsEmpty}
                      </p>
                    ) : (
                      notifications.map((n) => {
                        const isCert =
                          n.status === 'certificate_approved' ||
                          n.status === 'certificate_rejected';
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.read) onMarkNotificationRead(n.id);
                              setNotifOpen(false);
                              if (isCert) {
                                onNavigate('certificate');
                              } else {
                                onOpenChapter(n.chapterId);
                              }
                            }}
                            className={`w-full text-start p-4 hover:bg-[#F6F4EE] transition-colors space-y-1 cursor-pointer ${
                              n.read ? 'bg-white' : 'bg-[#E7F0ED]/55'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  n.status === 'approved' || n.status === 'certificate_approved'
                                    ? 'text-[#0F3D34]'
                                    : 'text-[#9A3434]'
                                }`}
                              >
                                {n.status === 'certificate_approved'
                                  ? '📜 Certificate Approved'
                                  : n.status === 'certificate_rejected'
                                    ? '📜 Certificate Update'
                                    : n.status === 'approved'
                                      ? `${t.approvedLabel} · ${t.teacherScoreLabel}: ${n.teacherScore}/10`
                                      : `${t.revisionLabel} · ${t.teacherScoreLabel}: ${n.teacherScore}/10`}
                              </span>
                              <span className="text-[#525E59] text-[11px]">
                                {formatTimestampUrdu(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#1A211F] truncate">
                              {isCert
                                ? n.chapterTitle
                                : `${n.chapterTitle} — Q${n.questionIndex}`}
                            </p>
                            <p className="text-xs text-[#343E3B] leading-relaxed line-clamp-2">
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
              onClick={() => {
                onNavigate('profile');
                setMobileOpen(false);
              }}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-ui font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[155px] ${
                currentView === 'profile'
                  ? 'bg-[#0F3D34] text-white'
                  : 'text-[#0F3D34] bg-[#E7F0ED] hover:bg-[#d8e7e2]'
              }`}
            >
              {user.photoUrl && (
                <img
                  src={user.photoUrl}
                  alt={user.displayName}
                  className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/60"
                />
              )}
              <span className="truncate">{user.displayName}</span>
            </button>
          ) : (
            <button
              onClick={() => {
                onOpenAuth('signin');
                setMobileOpen(false);
              }}
              className="px-4 py-2 text-xs sm:text-sm font-ui font-semibold text-white bg-[#0F3D34] hover:bg-[#175246] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="مینو"
            className="lg:hidden p-2 text-[#1A211F] hover:bg-[#EFECE4] rounded-lg transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-[#DED9CC] px-4 py-3 space-y-2">
          <div className="flex sm:hidden items-center gap-1 pb-2 border-b border-[#EFECE4]">
            {(
              [
                ['ur', 'اردو'],
                ['en', 'EN'],
                ['ar', 'عربی'],
              ] as [AppLanguage, string][]
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`flex-1 py-1.5 text-xs font-ui font-semibold rounded-md cursor-pointer ${
                  language === code
                    ? 'bg-[#0F3D34] text-white'
                    : 'bg-[#EFECE4] text-[#525E59]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                currentView === item.id ||
                (item.id === 'stage' &&
                  (currentView === 'chapter' || currentView === 'curriculum'));
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`text-start px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E7F0ED] text-[#0F3D34] font-semibold'
                      : 'text-[#525E59] hover:bg-[#F6F4EE]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              onClick={() => handleNav('certificate')}
              className="text-start px-3 py-2.5 rounded-lg text-sm font-medium text-[#525E59] hover:bg-[#F6F4EE] cursor-pointer"
            >
              {t.navCertificate}
            </button>
            {!user && (
              <button
                onClick={() => {
                  onOpenAuth('signup');
                  setMobileOpen(false);
                }}
                className="text-start px-3 py-2.5 rounded-lg text-sm font-semibold text-[#0F3D34] hover:bg-[#E7F0ED] cursor-pointer"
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
