/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { AuthView } from './components/AuthView';
import { ViewLoadingFallback } from './components/ViewLoadingFallback';

const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const LevelsHubView = lazy(() =>
  import('./components/LevelsHubView').then((m) => ({ default: m.LevelsHubView }))
);
const StagePageView = lazy(() =>
  import('./components/StagePageView').then((m) => ({ default: m.StagePageView }))
);
const BooksLibraryView = lazy(() =>
  import('./components/BooksLibraryView').then((m) => ({ default: m.BooksLibraryView }))
);
const CurriculumView = lazy(() =>
  import('./components/CurriculumView').then((m) => ({ default: m.CurriculumView }))
);
const ChapterView = lazy(() =>
  import('./components/ChapterView').then((m) => ({ default: m.ChapterView }))
);
const ConjugatorView = lazy(() =>
  import('./components/ConjugatorView').then((m) => ({ default: m.ConjugatorView }))
);
const TayseerGardanView = lazy(() =>
  import('./components/TayseerGardanView').then((m) => ({ default: m.TayseerGardanView }))
);
const QuizView = lazy(() =>
  import('./components/QuizView').then((m) => ({ default: m.QuizView }))
);
const GlobalSearchModal = lazy(() =>
  import('./components/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal }))
);
const MistakeNotebookView = lazy(() =>
  import('./components/MistakeNotebookView').then((m) => ({ default: m.MistakeNotebookView }))
);
const TeacherDashboardView = lazy(() =>
  import('./components/TeacherDashboardView').then((m) => ({ default: m.TeacherDashboardView }))
);
const StudentTestView = lazy(() =>
  import('./components/StudentTestView').then((m) => ({ default: m.StudentTestView }))
);
const StandingsView = lazy(() =>
  import('./components/StandingsAndCertificateView').then((m) => ({ default: m.StandingsView }))
);
const CertificateView = lazy(() =>
  import('./components/StandingsAndCertificateView').then((m) => ({ default: m.CertificateView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const WelcomeModal = lazy(() =>
  import('./components/WelcomeModal').then((m) => ({ default: m.WelcomeModal }))
);
const DailyQuestionsModal = lazy(() =>
  import('./components/DailyQuestionsModal').then((m) => ({ default: m.DailyQuestionsModal }))
);
const DailyQuestionsView = lazy(() =>
  import('./components/DailyQuestionsView').then((m) => ({ default: m.DailyQuestionsView }))
);
const LeaderBoardView = lazy(() =>
  import('./components/LeaderBoardView').then((m) => ({ default: m.LeaderBoardView }))
);
const FlowerShower = lazy(() =>
  import('./components/FlowerShower').then((m) => ({ default: m.FlowerShower }))
);
const AIChatModal = lazy(() =>
  import('./components/AIChatModal').then((m) => ({ default: m.AIChatModal }))
);
const RootTreeExplorerView = lazy(() =>
  import('./components/RootTreeExplorerView').then((m) => ({ default: m.RootTreeExplorerView }))
);
const StudyGroupsView = lazy(() =>
  import('./components/StudyGroupsView').then((m) => ({ default: m.StudyGroupsView }))
);
import {
  OfflineStatusBanner,
  PWAInstallBanner,
  PWAUpdateBanner,
} from './components/PWABanners';
import { PushNotificationPrompt } from './components/PushNotificationPrompt';
import { OwnerContactLinks } from './components/WhatsAppButton';
import { Logo } from './components/Logo';
import {
  ALL_CHAPTERS,
  CURRICULUM_STAGES,
  RULES_LEVEL_COMPLETE_ID,
  getChapterById,
} from './data/curriculum';
import { useTheme } from './hooks/useTheme';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './lib/firebase';
import {
  TRANSLATIONS,
  getSavedLanguage,
  saveLanguage,
  type AppLanguage,
} from './lib/i18n';
import { toUrduDigits } from './lib/numerals';
import { isChapterUnlocked } from './lib/stageUnlock';
import {
  ensureUserProfile,
  fetchStudentData,
  fetchStudentDailyQuizAttempts,
  flushOfflineQueue,
  markAllNotificationsRead,
  markNotificationRead,
  markRulesLevelComplete,
  removeBookmark,
} from './lib/firestoreService';
import {
  hideDailyPopupToday,
  isDailyPopupHiddenToday,
  loadLocalDailyAttempt,
  saveLocalDailyAttempt,
} from './lib/dailyQuestions';
import type {
  AppView,
  Bookmark,
  ObjectiveAttempt,
  StageId,
  TeacherNotification,
  UserProfile,
  WrittenSubmission,
} from './types/sarf';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function MainApp() {
  const { theme, toggleTheme, accent, setAccent, fontFamily, setFontFamily } = useTheme();
  const [lang, setLang] = useState<AppLanguage>(getSavedLanguage);
  const t = TRANSLATIONS[lang];

  const handleToggleLang = () => {
    const next: AppLanguage = lang === 'ur' ? 'en' : 'ur';
    setLang(next);
    saveLanguage(next);
  };

  const [view, setView] = useState<AppView>('home');
  const [activeStageId, setActiveStageId] = useState<StageId>('foundation');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(ALL_CHAPTERS[0].id);
  const [authInitialTab, setAuthInitialTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const pendingUsernameRef = useRef<string | undefined>(undefined);
  const shouldShowWelcomeRef = useRef<boolean>(false);
  const justSignedUpRef = useRef<boolean>(false);

  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [welcomeIsNew, setWelcomeIsNew] = useState(false);
  const [dailyQuestionsOpen, setDailyQuestionsOpen] = useState(false);
  const [showFlowers, setShowFlowers] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiChatMounted, setAiChatMounted] = useState(false);
  const [selectedGardanVerbId, setSelectedGardanVerbId] = useState<string | undefined>(undefined);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);

  const [attempts, setAttempts] = useState<ObjectiveAttempt[]>([]);
  const [submissions, setSubmissions] = useState<WrittenSubmission[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notifications, setNotifications] = useState<TeacherNotification[]>([]);

  // Safety timeout so first load never hangs indefinitely on slow mobile networks
  useEffect(() => {
    const timer = window.setTimeout(() => setAuthReady(true), 4500);
    return () => window.clearTimeout(timer);
  }, []);

  // Keep browser/mobile Back button inside Maktab-e-Sarf (returns to Main Menu instead of exiting)
  const historyInitializedRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!historyInitializedRef.current) {
      historyInitializedRef.current = true;
      window.history.replaceState({ maktabView: 'home' }, '');
    }
    const onPopState = (e: PopStateEvent) => {
      const state = e.state as { maktabView?: AppView; stageId?: StageId; chapterId?: string } | null;
      if (state?.maktabView) {
        if (state.stageId) setActiveStageId(state.stageId);
        if (state.chapterId) setSelectedChapterId(state.chapterId);
        setAuthError(null);
        setView(state.maktabView);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        // Re-anchor at home so pressing Back never abruptly closes the web app
        setAuthError(null);
        setView('home');
        window.history.pushState({ maktabView: 'home' }, '');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushHistory = (nextView: AppView, extra?: { stageId?: StageId; chapterId?: string }) => {
    if (typeof window === 'undefined') return;
    try {
      window.history.pushState({ maktabView: nextView, ...extra }, '');
    } catch {
      // ignore history errors
    }
  };

  // Sync HTML lang/dir with active language and keep canonical/og:url in sync
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;

    const pageUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', pageUrl);
  }, [lang, t.dir]);

  // Initial Firestore connectivity verification and offline sync flush
  useEffect(() => {
    testConnection();
    const onOnline = () => {
      flushOfflineQueue().catch(() => {});
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUserProfile(null);
        setIsTeacher(false);
        setAttempts([]);
        setSubmissions([]);
        setBookmarks([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      try {
        const chosenUsername = pendingUsernameRef.current;
        pendingUsernameRef.current = undefined;

        const {
          profile,
          isTeacher: teacherFlag,
          isNewUser,
        } = await ensureUserProfile({
          uid: fbUser.uid,
          username: chosenUsername,
          displayName: chosenUsername || fbUser.displayName,
          email: fbUser.email,
          emailVerified: fbUser.emailVerified,
        });
        setUserProfile(profile);
        setIsTeacher(teacherFlag);

        // Show flower shower on first-time signup; show daily Sahih Hadith on every visit unless user chose "آج کے دن دوبارہ یہ شو نہ ہو"
        const flowersShownKey = `maktab_flowers_shown_${fbUser.uid}`;
        const hideHadithTodayKey = `maktab_hadith_hide_today_${fbUser.uid}_${getTodayDateKey()}`;
        let hadithHiddenToday = false;
        let flowersAlreadyShown = false;
        try {
          hadithHiddenToday = localStorage.getItem(hideHadithTodayKey) === '1';
          flowersAlreadyShown = Boolean(localStorage.getItem(flowersShownKey));
        } catch {
          // ignore storage errors
        }

        const todayKey = getTodayDateKey();
        const studentDailyAttempts = await fetchStudentDailyQuizAttempts(fbUser.uid).catch(
          () => []
        );
        const todayAttemptFromServer = studentDailyAttempts.find(
          (item) => item.dateKey === todayKey
        );
        if (todayAttemptFromServer) {
          saveLocalDailyAttempt(fbUser.uid, todayAttemptFromServer);
        }

        const alreadyDoneToday =
          Boolean(todayAttemptFromServer) ||
          Boolean(loadLocalDailyAttempt(fbUser.uid, todayKey));
        const dailyPopupHidden = isDailyPopupHiddenToday(fbUser.uid, todayKey);

        if (isNewUser || justSignedUpRef.current) {
          justSignedUpRef.current = false;
          shouldShowWelcomeRef.current = false;
          setWelcomeIsNew(true);
          if (!flowersAlreadyShown || isNewUser) {
            setShowFlowers(true);
            try {
              localStorage.setItem(flowersShownKey, '1');
            } catch {
              // ignore storage errors
            }
          }
          setWelcomeOpen(true);
        } else if (shouldShowWelcomeRef.current) {
          shouldShowWelcomeRef.current = false;
          setWelcomeIsNew(false);
          setWelcomeOpen(true);
        } else if (!hadithHiddenToday) {
          setWelcomeIsNew(false);
          setWelcomeOpen(true);
        } else if (!alreadyDoneToday && !dailyPopupHidden) {
          // Daily Hadith was hidden today — show Today's 5 Questions popup directly
          setDailyQuestionsOpen(true);
        }

        const studentData = await fetchStudentData(fbUser.uid);
        setAttempts(studentData.attempts);
        setSubmissions(studentData.submissions);
        setBookmarks(studentData.bookmarks);
      } catch (err) {
        console.error('Auth initialization error:', err);
        setAuthError('پروفائل لوڈ کرنے میں مسئلہ پیش آیا۔ براہ کرم صفحہ تازہ کریں۔');
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Live Teacher-Comment Notifications Subscription
  const uid = userProfile?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, 'notifications'),
      where('studentId', '==', uid),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as TeacherNotification);
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setNotifications(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );
    return unsub;
  }, [authReady, uid]);

  // Live user profile sync so teacher level unlock/lock toggles apply immediately
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => {
        console.warn('Live user profile listener warning:', err);
      }
    );
    return unsub;
  }, [authReady, uid]);

  const handleOpenAuth = (tab: 'signin' | 'signup' | 'reset' = 'signin') => {
    setAuthInitialTab(tab);
    setView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = (isNewSignup = false) => {
    shouldShowWelcomeRef.current = true;
    setWelcomeIsNew(isNewSignup);
    if (isNewSignup) {
      justSignedUpRef.current = true;
      setShowFlowers(true);
    }
    setWelcomeOpen(true);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const maybeOpenDailyQuestionsPopup = (uidForCheck?: string) => {
    const todayKey = getTodayDateKey();
    const targetUid = uidForCheck ?? userProfile?.uid;
    if (!targetUid) return;
    if (loadLocalDailyAttempt(targetUid, todayKey)) return;
    if (isDailyPopupHiddenToday(targetUid, todayKey)) return;
    setDailyQuestionsOpen(true);
  };

  const handleCloseWelcome = () => {
    setWelcomeOpen(false);
    maybeOpenDailyQuestionsPopup();
  };

  const handleHideHadithToday = () => {
    setWelcomeOpen(false);
    if (userProfile?.uid) {
      try {
        localStorage.setItem(
          `maktab_hadith_hide_today_${userProfile.uid}_${getTodayDateKey()}`,
          '1'
        );
      } catch {
        // ignore storage errors
      }
      maybeOpenDailyQuestionsPopup(userProfile.uid);
    }
  };

  const handleCloseDailyQuestions = () => {
    setDailyQuestionsOpen(false);
  };

  const handleHideDailyQuestionsToday = () => {
    setDailyQuestionsOpen(false);
    hideDailyPopupToday(userProfile?.uid, getTodayDateKey());
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setWelcomeOpen(false);
      setWelcomeIsNew(false);
      setDailyQuestionsOpen(false);
      setShowFlowers(false);
      setView('home');
    } catch {
      setAuthError('لاگ آؤٹ کرنے میں مسئلہ پیش آیا۔');
    }
  };

  const handleOpenStage = (stageId: StageId) => {
    setAuthError(null);
    setActiveStageId(stageId);
    setView('stage');
    pushHistory('stage', { stageId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenChapter = (chapterId: string) => {
    const ch = getChapterById(chapterId);
    if (!ch) return;
    const completed = userProfile?.completedChapters ?? [];
    if (!isChapterUnlocked(chapterId, completed, isTeacher, userProfile?.uid, userProfile?.teacherUnlockedLevels)) {
      setAuthError(null);
      setActiveStageId(ch.stage);
      setView('stage');
      pushHistory('stage', { stageId: ch.stage });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthError(null);
    setActiveStageId(ch.stage);
    setSelectedChapterId(chapterId);
    setView('chapter');
    pushHistory('chapter', { stageId: ch.stage, chapterId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRulesLevelCompleted = async () => {
    if (!userProfile) return;
    try {
      const updated = await markRulesLevelComplete(userProfile, RULES_LEVEL_COMPLETE_ID);
      setUserProfile(updated);
    } catch {
      setAuthError('درجہ 4 کی تکمیل سرور پر محفوظ نہیں ہو سکی۔ براہ کرم انٹرنیٹ چیک کریں۔');
    }
  };

  const handleNavigate = (nextView: AppView) => {
    if (nextView === 'teacher' && !isTeacher) {
      setView('home');
      return;
    }
    if (nextView === 'gardans') {
      setSelectedGardanVerbId(undefined);
    }
    setAuthError(null);
    setView(nextView);
    pushHistory(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBack = () => {
    setAuthError(null);
    if (view === 'chapter') {
      setView('stage');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (view === 'stage') {
      setView('levels');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSelectedGardanVerbId(undefined);
    setView('home');
    pushHistory('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmissionSaved = (saved: WrittenSubmission) => {
    setSubmissions((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      if (exists) {
        return prev.map((s) => (s.id === saved.id ? saved : s));
      }
      return [saved, ...prev];
    });
  };

  const handleRemoveBookmark = async (id: string) => {
    try {
      await removeBookmark(id);
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    } catch {
      setAuthError('نشان حذف نہیں ہو سکا۔');
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await markNotificationRead(id);
    } catch {
      // handled in helper
    }
  };

  const handleMarkAllRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await markAllNotificationsRead(unreadIds);
    } catch {
      // handled in helper
    }
  };

  const activeChapter = getChapterById(selectedChapterId) ?? ALL_CHAPTERS[0];

  // Fast opening loading screen — compact viewport fit so footer shows without scrolling
  if (!authReady) {
    return (
      <div
        dir="ltr"
        lang="en"
        className="h-dvh overflow-hidden bg-[#0B3D2E] text-white flex flex-col items-center justify-between px-4 py-6 text-center font-ui"
      >
        <div className="h-2" aria-hidden="true" />

        <div className="space-y-4 max-w-xs w-full">
          <Logo
            size={64}
            className="w-16 h-16 mx-auto rounded-2xl ring-1 ring-[#D4AF5A]/60 shadow-lg"
          />
          <div className="space-y-1.5">
            <h1 className="font-ui text-2xl sm:text-4xl font-bold tracking-tight text-white py-0 leading-tight">
              Maktab-e-Sarf
            </h1>
            <div className="w-14 h-[2px] bg-[#D4AF5A] mx-auto rounded-full" />
          </div>

          <div className="space-y-2">
            <div className="w-40 h-1 bg-white/20 rounded-full mx-auto overflow-hidden">
              <div className="w-16 h-full bg-[#D4AF5A] rounded-full splash-bar" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-white/85 tracking-wide">
              Loading...
            </p>
          </div>
        </div>

        <footer className="space-y-0.5 pb-1">
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/60">
            Developed by
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#F2D58C]">
            Muhammad Muzammil Hussain
          </p>
        </footer>
      </div>
    );
  }

  // Mandatory Sign Up / Sign In gate for unauthenticated visitors
  if (!userProfile) {
    return (
      <div className="min-h-screen bg-[#051310] flex flex-col">
        <OfflineStatusBanner />
        <PWAInstallBanner />
        <PWAUpdateBanner />
        <div className="flex-1 flex flex-col">
          {authError && (
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 w-full">
              <div className="bg-[#FAF0F0] border border-[#9A3434]/30 text-[#9A3434] text-sm px-4 py-3 rounded-xl flex items-center justify-between gap-4 leading-[2.2]">
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={() => setAuthError(null)}
                  className="touch-btn px-2 text-sm font-bold hover:underline cursor-pointer"
                >
                  {t.close}
                </button>
              </div>
            </div>
          )}
          <AuthView
            initialTab="signup"
            hideBack
            onSignupMeta={(uname) => {
              pendingUsernameRef.current = uname;
            }}
            onSuccess={handleAuthSuccess}
            onBack={() => {}}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      dir={t.dir}
      className="min-h-screen flex flex-col islamic-bg text-[#1A211F] dark:text-[#F0ECE1] transition-colors duration-300"
    >
      {showFlowers && (
        <Suspense fallback={null}>
          <FlowerShower
            active={showFlowers}
            welcomeName={welcomeIsNew ? userProfile?.displayName : undefined}
            onComplete={() => setShowFlowers(false)}
          />
        </Suspense>
      )}

      {aiChatMounted && (
        <Suspense fallback={null}>
          <AIChatModal open={aiChatOpen} onClose={() => setAiChatOpen(false)} lang={lang} t={t} />
        </Suspense>
      )}

      {searchOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onNavigate={handleNavigate}
            onOpenChapter={handleOpenChapter}
            onOpenGardanVerb={(verbId) => {
              setAuthError(null);
              setSelectedGardanVerbId(verbId);
              setView('gardans');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </Suspense>
      )}

      <Header
        currentView={view}
        activeStageId={activeStageId}
        t={t}
        lang={lang}
        onToggleLang={handleToggleLang}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={handleNavigate}
        onOpenStage={handleOpenStage}
        onOpenChapter={handleOpenChapter}
        user={userProfile}
        isTeacher={isTeacher}
        onOpenAuth={handleOpenAuth}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllRead}
        onOpenSearch={() => setSearchOpen(true)}
        canGoBack={view !== 'home'}
        onBack={handleGoBack}
      />

      <OfflineStatusBanner />
      <PWAInstallBanner />
      <PushNotificationPrompt uid={userProfile?.uid} />
      <PWAUpdateBanner />

      {welcomeOpen && userProfile && (
        <Suspense fallback={null}>
          <WelcomeModal
            name={userProfile.displayName}
            lang={lang}
            t={t}
            isNewSignup={welcomeIsNew}
            onClose={handleCloseWelcome}
            onHideToday={handleHideHadithToday}
          />
        </Suspense>
      )}

      {!welcomeOpen && dailyQuestionsOpen && userProfile && (
        <Suspense fallback={null}>
          <DailyQuestionsModal
            user={userProfile}
            onClose={handleCloseDailyQuestions}
            onHideToday={handleHideDailyQuestionsToday}
            onOpenFolder={() => {
              setDailyQuestionsOpen(false);
              handleNavigate('dailyQuestions');
            }}
          />
        </Suspense>
      )}

      {authError && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 w-full no-print">
          <div className="bg-[#FAF0F0] border border-[#9A3434]/30 text-[#9A3434] text-xs sm:text-sm px-4 py-3 rounded-xl flex items-center justify-between gap-4">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="touch-btn px-2 text-xs sm:text-sm font-bold hover:underline cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <Suspense fallback={<ViewLoadingFallback />}>
          {view === 'home' && (
            <HomeView
              user={userProfile}
              isTeacher={isTeacher}
              lang={lang}
              t={t}
              notifications={notifications}
              onNavigate={handleNavigate}
              onOpenChapter={handleOpenChapter}
              onOpenAuth={handleOpenAuth}
              onOpenAIChat={() => {
                setAiChatMounted(true);
                setAiChatOpen(true);
              }}
            />
          )}

          {view === 'guide' && (
            <GuideView
              t={t}
              lang={lang}
              onNavigate={handleNavigate}
              onOpenStage={handleOpenStage}
              onOpenChapter={handleOpenChapter}
            />
          )}

          {view === 'levels' && (
            <LevelsHubView
              user={userProfile}
              isTeacher={isTeacher}
              lang={lang}
              t={t}
              onOpenStage={handleOpenStage}
              onNavigate={handleNavigate}
            />
          )}

          {view === 'stage' && (
            <StagePageView
              stageId={activeStageId}
              user={userProfile}
              isTeacher={isTeacher}
              t={t}
              attempts={attempts}
              submissions={submissions}
              onSelectStage={handleOpenStage}
              onOpenChapter={handleOpenChapter}
              onRulesLevelCompleted={handleRulesLevelCompleted}
              onOpenConjugator={() => handleNavigate('conjugator')}
              onGoHome={() => handleNavigate('levels')}
            />
          )}

          {view === 'books' && <BooksLibraryView t={t} />}

          {view === 'curriculum' && (
            <CurriculumView
              user={userProfile}
              isTeacher={isTeacher}
              attempts={attempts}
              submissions={submissions}
              bookmarks={bookmarks}
              onOpenChapter={handleOpenChapter}
              onOpenRulesLevel={() => handleOpenStage('rules')}
              onRemoveBookmark={handleRemoveBookmark}
            />
          )}

          {view === 'chapter' && (
            <ChapterView
              chapter={activeChapter}
              user={userProfile}
              submitLabel={t.submitAnswer}
              submittingLabel={t.submitting}
              submissions={submissions}
              bookmarks={bookmarks}
              onBack={() => handleOpenStage(activeChapter.stage)}
              onSignIn={() => handleOpenAuth('signin')}
              onUserUpdated={setUserProfile}
              onSubmissionSaved={handleSubmissionSaved}
              onBookmarksChanged={setBookmarks}
            />
          )}

          {view === 'conjugator' && (
            <ConjugatorView userId={userProfile?.uid} isTeacher={isTeacher} />
          )}

          {view === 'gardans' && (
            <TayseerGardanView
              initialVerbId={selectedGardanVerbId}
              onOpenIjra={() => handleNavigate('ijra')}
            />
          )}

          {view === 'ijra' && (
            <ConjugatorView
              userId={userProfile?.uid}
              isTeacher={isTeacher}
              initialPage="seegha_exam"
            />
          )}

          {view === 'quiz' && <QuizView userId={userProfile?.uid} />}

          {view === 'dailyQuestions' && <DailyQuestionsView user={userProfile} />}

          {view === 'leaderBoard' && (
            <LeaderBoardView
              user={userProfile}
              onSignIn={() => handleOpenAuth('signin')}
            />
          )}

          {view === 'tests' && (
            <StudentTestView
              user={userProfile}
              isTeacher={isTeacher}
              onSignIn={() => handleOpenAuth('signin')}
            />
          )}

          {view === 'mistakes' && (
            <MistakeNotebookView
              userId={userProfile?.uid}
              lang={lang}
              t={t}
              onNavigate={handleNavigate}
            />
          )}

          {view === 'standings' && (
            <StandingsView
              user={userProfile}
              isTeacher={isTeacher}
              lang={lang}
              t={t}
              onSignIn={() => handleOpenAuth('signin')}
              onNavigate={handleNavigate}
            />
          )}

          {view === 'certificate' && (
            <CertificateView
              user={userProfile}
              attempts={attempts}
              submissions={submissions}
              onSignIn={() => handleOpenAuth('signin')}
              onNavigate={handleNavigate}
            />
          )}

          {view === 'roots' && (
            <RootTreeExplorerView lang={lang} t={t} onNavigate={handleNavigate} />
          )}

          {view === 'groups' && (
            <StudyGroupsView
              user={userProfile}
              lang={lang}
              t={t}
              onNavigate={handleNavigate}
              onSignIn={() => handleOpenAuth('signin')}
            />
          )}

          {view === 'teacher' && (
            isTeacher ? (
              <TeacherDashboardView
                user={userProfile}
                isTeacher={isTeacher}
                onSignIn={() => handleOpenAuth('signin')}
              />
            ) : (
              <HomeView
                user={userProfile}
                isTeacher={false}
                lang={lang}
                t={t}
                onNavigate={handleNavigate}
                onOpenChapter={handleOpenChapter}
                onOpenAuth={handleOpenAuth}
                onOpenAIChat={() => {
                  setAiChatMounted(true);
                  setAiChatOpen(true);
                }}
              />
            )
          )}

          {view === 'auth' && (
            <AuthView
              initialTab={authInitialTab}
              onSignupMeta={(uname) => {
                pendingUsernameRef.current = uname;
              }}
              onSuccess={handleAuthSuccess}
              onBack={() => handleNavigate('home')}
            />
          )}

          {view === 'profile' && userProfile && (
            <ProfileView
              user={userProfile}
              isTeacher={isTeacher}
              attempts={attempts}
              submissions={submissions}
              theme={theme}
              onToggleTheme={toggleTheme}
              accent={accent}
              onSelectAccent={setAccent}
              fontFamily={fontFamily}
              onSelectFont={setFontFamily}
              onUserUpdated={setUserProfile}
              onNavigate={handleNavigate}
              onOpenChapter={handleOpenChapter}
              onSignOut={handleSignOut}
            />
          )}
        </Suspense>
      </main>

      <footer className="border-t border-[#E2DAC6] dark:border-[#1E332E] bg-[#FAF8F2]/90 dark:bg-[#0B1412]/85 backdrop-blur-sm py-6 px-4 sm:px-6 no-print transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#52615B] dark:text-[#B5C4BE]">
          <p className="font-editorial text-[20px] sm:text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-1 overflow-visible">
            {t.brand}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('guide')}
              className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
            >
              {t.navGuide}
            </button>
            {CURRICULUM_STAGES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => handleOpenStage(st.id)}
                className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
              >
                {t.stageWord} {lang === 'ur' ? toUrduDigits(idx + 1) : idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNavigate('books')}
              className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
            >
              {t.navBooks}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('conjugator')}
              className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
            >
              {t.navConjugator}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('mistakes')}
              className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
            >
              {t.navMistakes}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('roots')}
              className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
            >
              {lang === 'ur' ? 'شجرۂ مادہ' : 'Root Explorer'}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('groups')}
              className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
            >
              {lang === 'ur' ? 'مطالعاتی حلقے' : 'Study Groups'}
            </button>
            {isTeacher && (
              <button
                type="button"
                onClick={() => handleNavigate('teacher')}
                className="touch-btn px-2 hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] cursor-pointer"
              >
                {t.navTeacher}
              </button>
            )}
          </div>
        </div>
        <div className="max-w-6xl mx-auto mt-4 flex justify-center">
          <OwnerContactLinks variant="footer" showUrduPrefix={lang === 'ur'} />
        </div>
        <p dir="ltr" className="text-center text-[11px] sm:text-xs font-ui text-[#52615B] dark:text-[#A8B6B0] mt-3 pt-3 border-t border-[#E2DAC6]/80 dark:border-[#1E332E]">
          Developed by <span className="font-semibold text-[#0B3D2E] dark:text-[#F2D58C]">Muhammad Muzammil Hussain</span>
        </p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
