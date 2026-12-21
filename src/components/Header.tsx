import { useState, useRef, useEffect } from 'react';
import { Bell, Menu, X, CheckCheck } from 'lucide-react';
import type { UIStrings } from '../lib/i18n';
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
  t,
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
      <div className="max-w-6xl mx-auto px-3 sm:px-6 min-h-[60px] sm:min-h-[76px] py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => {
            onNavigate('home');
            setMobileOpen(false);
            setNotifOpen(false);
          }}
          className="font-editorial text-[20px] sm:text-[26px] lg:text-[28px] font-bold text-[#0F3D34] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity py-1.5 sm:py-2 px-1 leading-[1.9] overflow-visible min-h-[44px] inline-flex items-center"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line Urdu nav links */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4 text-[15px] font-bold overflow-visible">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'stage' &&
                (currentView === 'chapter' || currentView === 'curriculum'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`touch-btn px-2 py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer leading-[2] overflow-visible ${
                  active
                    ? 'border-[#0F3D34] text-[#0F3D34]'
                    : 'border-transparent text-[#525E59] hover:text-[#1A211F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notification Bell + Account button + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {user && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setMobileOpen(false);
                }}
                aria-label={t.notificationsTitle}
                className="relative min-w-[42px] min-h-[42px] sm:min-w-[46px] sm:min-h-[46px] p-2 text-[#1A211F] hover:bg-[#EFECE4] rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-[#9A3434] text-white text-[10px] font-ui font-bold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-[66px] sm:inset-x-auto sm:top-14 sm:left-0 sm:w-96 sm:absolute bg-white border border-[#DED9CC] rounded-xl shadow-xl overflow-hidden z-50">
                  <div className="px-3.5 py-2.5 bg-[#F6F4EE] border-b border-[#DED9CC] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#1A211F]">
                      {t.notificationsTitle}
                    </span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#0F3D34] hover:underline cursor-pointer min-h-[36px] px-1 whitespace-nowrap shrink-0"
                        >
                          <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>سب پڑھے ہوئے نشان زد کریں</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="بند کریں"
                        className="sm:hidden p-1 text-[#525E59] hover:text-[#1A211F] rounded-lg cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="max-h-[60vh] sm:max-h-80 overflow-y-auto divide-y divide-[#EFECE4]">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs sm:text-sm text-[#525E59]">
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
                            className={`w-full text-start p-3 sm:p-4 hover:bg-[#F6F4EE] transition-colors space-y-1 cursor-pointer ${
                              n.read ? 'bg-white' : 'bg-[#E7F0ED]/55'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] sm:text-xs">
                              <span
                                className={`font-bold ${
                                  n.status === 'approved' || n.status === 'certificate_approved'
                                    ? 'text-[#0F3D34]'
                                    : 'text-[#9A3434]'
                                }`}
                              >
                                {n.status === 'certificate_approved'
                                  ? 'سند منظور ہو گئی'
                                  : n.status === 'certificate_rejected'
                                    ? 'سند کے متعلق پیغام'
                                    : n.status === 'approved'
                                      ? `${t.approvedLabel} · ${t.teacherScoreLabel}: `
                                      : `${t.revisionLabel} · ${t.teacherScoreLabel}: `}
                                {!isCert && (
                                  <span className="ltr-frac">{n.teacherScore}/10</span>
                                )}
                              </span>
                              <span className="text-[#525E59] font-ui text-[10px] sm:text-[11px]" dir="ltr">
                                {formatTimestampUrdu(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-[#1A211F] break-words">
                              {isCert
                                ? n.chapterTitle
                                : `${n.chapterTitle} — سوال ${n.questionIndex}`}
                            </p>
                            <p className="text-xs sm:text-sm text-[#343E3B] leading-[1.9] line-clamp-2">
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
              className={`min-h-[42px] sm:min-h-[46px] inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-ui font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[115px] sm:max-w-[165px] ${
                currentView === 'profile'
                  ? 'bg-[#0F3D34] text-white'
                  : 'text-[#0F3D34] bg-[#E7F0ED] hover:bg-[#d8e7e2]'
              }`}
            >
              {user.photoUrl && (
                <img
                  src={user.photoUrl}
                  alt={user.displayName}
                  className="w-5 h-5 sm:w-6 sm:h-6 rounded-full object-cover shrink-0 border border-white/60"
                />
              )}
              <span className="truncate">{user.displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenAuth('signin');
                setMobileOpen(false);
              }}
              className="touch-btn px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-bold text-white bg-[#0F3D34] hover:bg-[#175246] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="مینو"
            className="lg:hidden min-w-[42px] min-h-[42px] sm:min-w-[46px] sm:min-h-[46px] p-2 text-[#1A211F] hover:bg-[#EFECE4] rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-[#DED9CC] px-3 sm:px-4 py-3 space-y-1">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                currentView === item.id ||
                (item.id === 'stage' &&
                  (currentView === 'chapter' || currentView === 'curriculum'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer leading-[1.9] ${
                    active
                      ? 'bg-[#E7F0ED] text-[#0F3D34]'
                      : 'text-[#525E59] hover:bg-[#F6F4EE]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('certificate')}
              className="touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold text-[#525E59] hover:bg-[#F6F4EE] cursor-pointer leading-[1.9]"
            >
              {t.navCertificate}
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('signup');
                  setMobileOpen(false);
                }}
                className="touch-btn text-start px-3.5 py-2 rounded-xl text-sm font-bold text-[#0F3D34] hover:bg-[#E7F0ED] cursor-pointer leading-[1.9]"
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
