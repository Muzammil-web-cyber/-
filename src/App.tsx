/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { GuideView } from './components/GuideView';
import { StagePageView } from './components/StagePageView';
import { BooksLibraryView } from './components/BooksLibraryView';
import { CurriculumView } from './components/CurriculumView';
import { ChapterView } from './components/ChapterView';
import { ConjugatorView } from './components/ConjugatorView';
import { TeacherDashboardView } from './components/TeacherDashboardView';
import { CertificateView, StandingsView } from './components/StandingsAndCertificateView';
import { AuthView } from './components/AuthView';
import { ProfileView } from './components/ProfileView';
import { WelcomeModal } from './components/WelcomeModal';
import { FloatingWhatsAppButton, InlineWhatsAppLink } from './components/WhatsAppButton';
import { ALL_CHAPTERS, CURRICULUM_STAGES, getChapterById } from './data/curriculum';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './lib/firebase';
import { TRANSLATIONS, type AppLanguage } from './lib/i18n';
import { isChapterUnlocked } from './lib/stageUnlock';
import {
  ensureUserProfile,
  fetchStudentData,
  markAllNotificationsRead,
  markNotificationRead,
  removeBookmark,
} from './lib/firestoreService';
import type {
  AppView,
  Bookmark,
  ObjectiveAttempt,
  StageId,
  TeacherNotification,
  UserProfile,
  WrittenSubmission,
} from './types/sarf';

function readInitialLang(): AppLanguage {
  try {
    const saved = localStorage.getItem('maktab_lang');
    if (saved === 'en' || saved === 'ar' || saved === 'ur') return saved;
  } catch {
    // ignore storage errors
  }
  return 'ur';
}

function MainApp() {
  const [language, setLanguage] = useState<AppLanguage>(readInitialLang);
  const t = TRANSLATIONS[language];

  const [view, setView] = useState<AppView>('home');
  const [activeStageId, setActiveStageId] = useState<StageId>('foundation');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(ALL_CHAPTERS[0].id);
  const [authInitialTab, setAuthInitialTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const pendingUsernameRef = useRef<string | undefined>(undefined);
  const shouldShowWelcomeRef = useRef<boolean>(false);

  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isTeacher, setIsTeacher] = useState(false);

  const [attempts, setAttempts] = useState<ObjectiveAttempt[]>([]);
  const [submissions, setSubmissions] = useState<WrittenSubmission[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [notifications, setNotifications] = useState<TeacherNotification[]>([]);

  // Sync HTML lang, dir, canonical URL, and og:url
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = t.dir;
    try {
      localStorage.setItem('maktab_lang', language);
    } catch {
      // ignore storage errors
    }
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
  }, [language, t.dir]);

  // Initial Firestore connectivity verification
  useEffect(() => {
    testConnection();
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

        const { profile, isTeacher: teacherFlag } = await ensureUserProfile({
          uid: fbUser.uid,
          username: chosenUsername,
          displayName: chosenUsername || fbUser.displayName,
          email: fbUser.email,
          emailVerified: fbUser.emailVerified,
        });
        setUserProfile(profile);
        setIsTeacher(teacherFlag);

        if (shouldShowWelcomeRef.current) {
          shouldShowWelcomeRef.current = false;
          setWelcomeOpen(true);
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

  const handleOpenAuth = (tab: 'signin' | 'signup' | 'reset' = 'signin') => {
    setAuthInitialTab(tab);
    setView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = () => {
    shouldShowWelcomeRef.current = true;
    setWelcomeOpen(true);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setWelcomeOpen(false);
      setView('home');
    } catch {
      setAuthError('لاگ آؤٹ کرنے میں مسئلہ پیش آیا۔');
    }
  };

  const handleOpenStage = (stageId: StageId) => {
    setAuthError(null);
    setActiveStageId(stageId);
    setView('stage');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenChapter = (chapterId: string) => {
    const ch = getChapterById(chapterId);
    if (!ch) return;
    const completed = userProfile?.completedChapters ?? [];
    if (!isChapterUnlocked(chapterId, completed, isTeacher)) {
      setAuthError(null);
      setActiveStageId(ch.stage);
      setView('stage');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthError(null);
    setActiveStageId(ch.stage);
    setSelectedChapterId(chapterId);
    setView('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (nextView: AppView) => {
    if (nextView === 'teacher' && !isTeacher) {
      setView('home');
      return;
    }
    setAuthError(null);
    setView(nextView);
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F4EE] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="font-editorial text-4xl font-bold text-[#0F3D34]">{t.brand}</p>
        <p className="text-sm text-[#525E59]">لوڈ ہو رہا ہے...</p>
      </div>
    );
  }

  // Mandatory Sign Up / Sign In gate for unauthenticated visitors
  if (!userProfile) {
    return (
      <div className="min-h-screen bg-[#F4F3EF] flex flex-col justify-center">
        {authError && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 w-full">
            <div className="bg-[#FAF0F0] border border-[#9A3434]/30 text-[#9A3434] text-sm px-4 py-3 rounded-lg flex items-center justify-between gap-4">
              <span>{authError}</span>
              <button
                onClick={() => setAuthError(null)}
                className="text-xs font-semibold hover:underline cursor-pointer"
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
        <FloatingWhatsAppButton />
      </div>
    );
  }

  const VIEW_BG_MAP: Record<AppView, string> = {
    home: 'bg-[#F3F7F4]',
    guide: 'bg-[#EEF6F6]',
    stage: 'bg-[#F5F4EC]',
    curriculum: 'bg-[#F4F6EF]',
    books: 'bg-[#FAF2F3]',
    conjugator: 'bg-[#EFF3FA]',
    standings: 'bg-[#FAF5E6]',
    certificate: 'bg-[#F9F6EE]',
    chapter: 'bg-[#F7F5EF]',
    teacher: 'bg-[#F1F4F8]',
    auth: 'bg-[#F4F3EF]',
    profile: 'bg-[#F4F3EF]',
  };

  return (
    <div className={`min-h-screen flex flex-col text-[#1A211F] transition-colors duration-300 ${VIEW_BG_MAP[view] || 'bg-[#F6F4EE]'}`}>
      <Header
        currentView={view}
        activeStageId={activeStageId}
        language={language}
        t={t}
        onChangeLanguage={setLanguage}
        onNavigate={handleNavigate}
        onOpenStage={handleOpenStage}
        onOpenChapter={handleOpenChapter}
        user={userProfile}
        isTeacher={isTeacher}
        onOpenAuth={handleOpenAuth}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllRead}
      />

      {welcomeOpen && userProfile && (
        <WelcomeModal
          name={userProfile.displayName}
          t={t}
          onClose={() => setWelcomeOpen(false)}
        />
      )}

      {authError && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 w-full no-print">
          <div className="bg-[#FAF0F0] border border-[#9A3434]/30 text-[#9A3434] text-sm px-4 py-3 rounded-lg flex items-center justify-between gap-4">
            <span>{authError}</span>
            <button
              onClick={() => setAuthError(null)}
              className="text-xs font-semibold hover:underline cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            user={userProfile}
            isTeacher={isTeacher}
            t={t}
            onNavigate={handleNavigate}
            onOpenStage={handleOpenStage}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {view === 'guide' && (
          <GuideView
            language={language}
            t={t}
            onNavigate={handleNavigate}
            onOpenStage={handleOpenStage}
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
            onGoHome={() => handleNavigate('home')}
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

        {view === 'standings' && (
          <StandingsView user={userProfile} onSignIn={() => handleOpenAuth('signin')} />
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
              t={t}
              onNavigate={handleNavigate}
              onOpenStage={handleOpenStage}
              onOpenAuth={handleOpenAuth}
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
            onUserUpdated={setUserProfile}
            onNavigate={handleNavigate}
            onOpenChapter={handleOpenChapter}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      <footer className="border-t border-[#DED9CC] bg-[#EFECE4]/60 py-7 px-4 sm:px-6 no-print">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#525E59]">
          <p className="font-editorial text-xl font-bold text-[#0F3D34]">
            {t.brand}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button onClick={() => handleNavigate('guide')} className="hover:text-[#0F3D34] cursor-pointer">
              {t.navGuide}
            </button>
            {CURRICULUM_STAGES.map((st, idx) => (
              <button
                key={st.id}
                onClick={() => handleOpenStage(st.id)}
                className="hover:text-[#0F3D34] cursor-pointer"
              >
                {t.stageWord} {idx + 1}
              </button>
            ))}
            <button onClick={() => handleNavigate('books')} className="hover:text-[#0F3D34] cursor-pointer">
              {t.navBooks}
            </button>
            <button onClick={() => handleNavigate('conjugator')} className="hover:text-[#0F3D34] cursor-pointer">
              {t.navConjugator}
            </button>
            {isTeacher && (
              <button onClick={() => handleNavigate('teacher')} className="hover:text-[#0F3D34] cursor-pointer">
                {t.navTeacher}
              </button>
            )}
            <InlineWhatsAppLink label={language === 'en' ? 'Contact' : 'رابطہ کریں'} />
          </div>
        </div>
      </footer>
      <FloatingWhatsAppButton />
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
