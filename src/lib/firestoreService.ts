import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  increment,
  arrayUnion,
  deleteDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';
import {
  getWeekStartDateKey,
  getWeekStartDateKeyFromDateKey,
  isLeaderBoardRevealWindow,
} from './dailyQuestions';
import { computeUpdatedStreak, getRankForLights } from './ranks';
import {
  formatDeadlineUrdu,
  getTestLevelLabel,
  isStudentEligibleForTest,
} from './testLevels';
import type {
  Bookmark,
  CertificateRequest,
  CertificateStatus,
  DailyQuizAttempt,
  DailyWeeklyScore,
  FeaturedStudent,
  LeaderboardEntry,
  ObjectiveAttempt,
  StageId,
  SubmissionPhoto,
  SubmissionStatus,
  SubmissionType,
  Test,
  TestAnswer,
  TestLevelId,
  TestPhoto,
  TestQuestion,
  TestSubmission,
  UserProfile,
  WrittenSubmission,
} from '../types/sarf';
import type {
  LevelExamCloudSubmission,
  LevelExamRecording,
} from '../types/levels';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function ensureUserProfile(user: {
  uid: string;
  username?: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
}): Promise<{ profile: UserProfile; isTeacher: boolean; isNewUser: boolean }> {
  const userRef = doc(db, 'users', user.uid);
  const teacherRef = doc(db, 'teachers', user.uid);
  const isAdmin =
    Boolean(user.emailVerified) && user.email === BOOTSTRAPPED_ADMIN_EMAIL;

  let isTeacher = isAdmin;
  if (!isTeacher && user.emailVerified) {
    try {
      const tSnap = await getDoc(teacherRef);
      if (tSnap.exists()) {
        isTeacher = true;
      }
    } catch {
      isTeacher = false;
    }
  }

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
  }

  const safeName = (user.displayName || user.username || user.email?.split('@')[0] || 'طالبِ علم')
    .trim()
    .slice(0, 80);

  const sanitizedUsername = (user.username || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-.]/g, '')
    .slice(0, 40);

  if (!snap.exists()) {
    const streak = computeUpdatedStreak('', 0);
    const newProfile: UserProfile = {
      uid: user.uid,
      ...(sanitizedUsername.length >= 2 ? { username: sanitizedUsername } : {}),
      displayName: safeName,
      email: (user.email || '').slice(0, 120),
      role: isAdmin ? 'teacher' : 'student',
      knowledgeLights: 0,
      streakDays: streak.streakDays,
      lastStudyDate: streak.lastStudyDate,
      completedChapters: [],
      earnedSeals: [],
    };
    const lbEntry: LeaderboardEntry = {
      uid: user.uid,
      displayName: safeName,
      rankTitle: getRankForLights(0).title,
      knowledgeLights: 0,
      sealsCount: 0,
      chaptersCompleted: 0,
    };

    try {
      const batch = writeBatch(db);
      batch.set(userRef, {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'leaderboard', user.uid), {
        ...lbEntry,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
    return { profile: newProfile, isTeacher, isNewUser: true };
  }

  const existing = snap.data() as UserProfile;
  const effectiveIsTeacher = isTeacher || (user.emailVerified && existing.role === 'teacher');
  return { profile: existing, isTeacher: effectiveIsTeacher, isNewUser: false };
}

export async function recordObjectiveAttempt(params: {
  profile: UserProfile;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  score: number;
  total?: number;
  answers: number[];
}): Promise<{
  lightsEarned: number;
  newSealId: string | null;
  updatedProfile: UserProfile;
}> {
  const { profile, chapterId, chapterNumber, chapterTitle, score, answers } = params;
  const total = params.total === 10 || answers.length === 10 ? 10 : 5;
  const attemptId = makeSafeId(`obj_${chapterNumber}`);
  const passThreshold = Math.ceil(total * 0.9); // 90% required (5/5 or 9/10)
  const passed = score >= passThreshold;
  const perfect = score === total;
  const alreadyCompleted = profile.completedChapters.includes(chapterId);

  let lightsEarned = score * (total === 5 ? 10 : 5); // 50 base lights for perfect
  if (perfect) lightsEarned += 40;
  else if (passed) lightsEarned += 15;
  if (alreadyCompleted) {
    lightsEarned = Math.min(lightsEarned, 20);
  }

  const emeraldSeal = `ch_${chapterNumber}_emerald`;
  const goldSeal = `ch_${chapterNumber}_gold`;
  let newSealId: string | null = null;
  if (perfect && !profile.earnedSeals.includes(goldSeal)) {
    newSealId = goldSeal;
  } else if (passed && !profile.earnedSeals.includes(emeraldSeal)) {
    newSealId = emeraldSeal;
  }

  const streak = computeUpdatedStreak(profile.lastStudyDate, profile.streakDays);
  const nextLights = profile.knowledgeLights + lightsEarned;
  const nextCompleted =
    passed && !alreadyCompleted
      ? [...profile.completedChapters, chapterId].slice(0, 25)
      : profile.completedChapters;
  const nextSeals =
    newSealId && !profile.earnedSeals.includes(newSealId)
      ? [...profile.earnedSeals, newSealId].slice(0, 50)
      : profile.earnedSeals;

  const attemptPayload = {
    id: attemptId,
    studentId: profile.uid,
    studentName: profile.displayName.slice(0, 80),
    chapterId: chapterId.slice(0, 40),
    chapterTitle: chapterTitle.slice(0, 160),
    score: Math.max(0, Math.min(total, Math.round(score))),
    total,
    lightsEarned,
    answers: answers.slice(0, total).map((n) => Math.round(n)),
    completedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'objectiveAttempts', attemptId), attemptPayload);
    const userUpdates: Record<string, unknown> = {
      knowledgeLights: nextLights,
      streakDays: streak.streakDays,
      lastStudyDate: streak.lastStudyDate,
      updatedAt: serverTimestamp(),
    };
    if (passed && !alreadyCompleted) {
      userUpdates.completedChapters = arrayUnion(chapterId);
    }
    if (newSealId) {
      userUpdates.earnedSeals = arrayUnion(newSealId);
    }
    batch.update(doc(db, 'users', profile.uid), userUpdates);
    batch.set(
      doc(db, 'leaderboard', profile.uid),
      {
        uid: profile.uid,
        displayName: profile.displayName.slice(0, 80),
        rankTitle: getRankForLights(nextLights).title,
        knowledgeLights: nextLights,
        sealsCount: nextSeals.length,
        chaptersCompleted: nextCompleted.length,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `objectiveAttempts/${attemptId}`);
  }

  return {
    lightsEarned,
    newSealId,
    updatedProfile: {
      ...profile,
      knowledgeLights: nextLights,
      streakDays: streak.streakDays,
      lastStudyDate: streak.lastStudyDate,
      completedChapters: nextCompleted,
      earnedSeals: nextSeals,
    },
  };
}

export async function submitWrittenAnswer(params: {
  existingSubmissionId?: string;
  profile: UserProfile;
  chapterId: string;
  chapterTitle: string;
  questionId: string;
  questionIndex: number;
  questionText: string;
  submissionType: SubmissionType;
  typedAnswer: string;
  photoData?: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' | 'image/png' } | null;
}): Promise<WrittenSubmission> {
  const {
    existingSubmissionId,
    profile,
    chapterId,
    chapterTitle,
    questionId,
    questionIndex,
    questionText,
    submissionType,
    typedAnswer,
    photoData,
  } = params;

  const submissionId = existingSubmissionId || makeSafeId(`sub_${questionId}`);
  const hasPhoto = Boolean(photoData?.dataUrl);
  const subRef = doc(db, 'writtenSubmissions', submissionId);
  const photoRef = doc(db, 'submissionPhotos', submissionId);

  try {
    const batch = writeBatch(db);
    if (existingSubmissionId) {
      batch.update(subRef, {
        submissionType,
        typedAnswer: typedAnswer.trim().slice(0, 4000),
        hasPhoto: submissionType === 'photo' ? true : hasPhoto,
        status: 'pending' as SubmissionStatus,
        teacherScore: 0,
        lightsAwarded: 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(subRef, {
        id: submissionId,
        studentId: profile.uid,
        studentName: profile.displayName.slice(0, 80),
        chapterId: chapterId.slice(0, 40),
        chapterTitle: chapterTitle.slice(0, 160),
        questionId: questionId.slice(0, 60),
        questionIndex,
        questionText: questionText.slice(0, 1000),
        submissionType,
        typedAnswer: typedAnswer.trim().slice(0, 4000),
        hasPhoto,
        status: 'pending' as SubmissionStatus,
        teacherScore: 0,
        teacherFeedback: '',
        reviewedBy: '',
        lightsAwarded: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (photoData && hasPhoto) {
      batch.set(photoRef, {
        submissionId,
        studentId: profile.uid,
        mimeType: photoData.mimeType,
        dataUrl: photoData.dataUrl,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `writtenSubmissions/${submissionId}`);
  }

  return {
    id: submissionId,
    studentId: profile.uid,
    studentName: profile.displayName,
    chapterId,
    chapterTitle,
    questionId,
    questionIndex,
    questionText,
    submissionType,
    typedAnswer: typedAnswer.trim(),
    hasPhoto,
    status: 'pending',
    teacherScore: 0,
    teacherFeedback: '',
    reviewedBy: '',
    lightsAwarded: 0,
  };
}

export async function fetchSubmissionPhoto(submissionId: string): Promise<SubmissionPhoto | null> {
  try {
    const snap = await getDoc(doc(db, 'submissionPhotos', submissionId));
    if (!snap.exists()) return null;
    return snap.data() as SubmissionPhoto;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `submissionPhotos/${submissionId}`);
  }
}

export async function fetchStudentData(uid: string): Promise<{
  attempts: ObjectiveAttempt[];
  submissions: WrittenSubmission[];
  bookmarks: Bookmark[];
}> {
  try {
    const [attSnap, subSnap, bmSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'objectiveAttempts'),
          where('studentId', '==', uid),
          limit(100)
        )
      ),
      getDocs(
        query(
          collection(db, 'writtenSubmissions'),
          where('studentId', '==', uid),
          limit(150)
        )
      ),
      getDocs(
        query(
          collection(db, 'bookmarks'),
          where('userId', '==', uid),
          limit(50)
        )
      ),
    ]);

    const attempts = attSnap.docs.map((d) => d.data() as ObjectiveAttempt);
    attempts.sort((a, b) => (b.completedAt?.seconds ?? 0) - (a.completedAt?.seconds ?? 0));

    const submissions = subSnap.docs.map((d) => d.data() as WrittenSubmission);
    submissions.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));

    const bookmarks = bmSnap.docs.map((d) => d.data() as Bookmark);
    bookmarks.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));

    return { attempts, submissions, bookmarks };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studentData');
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'leaderboard'),
        where('knowledgeLights', '>=', 0),
        orderBy('knowledgeLights', 'desc'),
        limit(100)
      )
    );
    return snap.docs.map((d) => d.data() as LeaderboardEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}

export function isWeekendDisplayDay(date: Date = new Date()): boolean {
  return isLeaderBoardRevealWindow(date); // Sunday 00:00 PKT through Sunday 23:59:59 PKT (Asia/Karachi)
}

export function getDefaultWeekLabel(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      timeZone: 'Asia/Karachi',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    return `ہفتہ — ${formatted}`.slice(0, 60);
  } catch {
    return 'رواں ہفتہ';
  }
}

export async function fetchFeaturedStudents(): Promise<FeaturedStudent[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'featuredStudents'),
        where('isActive', '==', true),
        limit(20)
      )
    );
    const items = snap.docs.map((d) => d.data() as FeaturedStudent);
    items.sort(
      (a, b) =>
        a.position - b.position || b.knowledgeLights - a.knowledgeLights
    );
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'featuredStudents');
  }
}

export async function fetchAllFeaturedStudentsForTeacher(): Promise<FeaturedStudent[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'featuredStudents'), limit(50))
    );
    const items = snap.docs.map((d) => d.data() as FeaturedStudent);
    items.sort(
      (a, b) =>
        Number(b.isActive) - Number(a.isActive) ||
        a.position - b.position ||
        b.knowledgeLights - a.knowledgeLights
    );
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'featuredStudents');
  }
}

export async function nominateFeaturedStudent(params: {
  studentId: string;
  displayName: string;
  rankTitle: string;
  position: number;
  note: string;
  weekLabel: string;
  knowledgeLights: number;
  chaptersCompleted: number;
  isActive: boolean;
  teacherUid: string;
}): Promise<FeaturedStudent> {
  const safeId = params.studentId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const clampedPos = Math.max(1, Math.min(50, Math.round(params.position || 1)));
  const payload = {
    id: safeId,
    studentId: safeId,
    displayName: params.displayName.trim().slice(0, 80) || 'طالب علم',
    rankTitle: params.rankTitle.trim().slice(0, 40),
    position: clampedPos,
    note: params.note.trim().slice(0, 300),
    weekLabel: params.weekLabel.trim().slice(0, 60),
    knowledgeLights: Math.max(0, Math.min(100000, Math.round(params.knowledgeLights || 0))),
    chaptersCompleted: Math.max(0, Math.min(25, Math.round(params.chaptersCompleted || 0))),
    isActive: Boolean(params.isActive),
    nominatedBy: params.teacherUid,
  };

  try {
    await setDoc(doc(db, 'featuredStudents', safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `featuredStudents/${safeId}`);
  }

  return payload;
}

export async function removeFeaturedStudent(entryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'featuredStudents', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `featuredStudents/${entryId}`);
  }
}

// ------------------------------------------------------------------
// Daily 5 Questions (آج کے سوالات) — +5 correct / -1 wrong coins
// ------------------------------------------------------------------

export async function fetchStudentDailyQuizAttempts(
  studentId: string
): Promise<DailyQuizAttempt[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'dailyQuizAttempts'),
        where('studentId', '==', studentId),
        limit(30)
      )
    );
    const items = snap.docs.map((d) => d.data() as DailyQuizAttempt);
    items.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'dailyQuizAttempts');
  }
}

export async function fetchWeeklyDailyQuizAttemptsForTeacher(
  cutoffDateKey: string
): Promise<DailyQuizAttempt[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'dailyQuizAttempts'),
        where('dateKey', '>=', cutoffDateKey),
        limit(400)
      )
    );
    const items = snap.docs.map((d) => d.data() as DailyQuizAttempt);
    items.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'dailyQuizAttempts');
  }
}

export async function submitDailyQuizAttempt(params: {
  studentId: string;
  studentName: string;
  dateKey: string;
  correctCount: number;
  wrongCount: number;
  questionIds: string[];
}): Promise<DailyQuizAttempt> {
  const safeUid = params.studentId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeDate = params.dateKey.slice(0, 10);
  const attemptId = `${safeUid}__${safeDate}`;
  const correctCount = Math.max(0, Math.min(5, Math.round(params.correctCount)));
  const wrongCount = 5 - correctCount;
  const coinsEarned = correctCount * 5 - wrongCount;
  const safeName = (params.studentName || 'طالب علم').trim().slice(0, 80);
  const payload = {
    id: attemptId,
    studentId: safeUid,
    studentName: safeName,
    dateKey: safeDate,
    correctCount,
    wrongCount,
    coinsEarned,
    questionIds: params.questionIds.slice(0, 5).map((q) => String(q).slice(0, 40)),
  };

  const weekKey = getWeekStartDateKeyFromDateKey(safeDate);
  const scoreId = `${safeUid}__${weekKey}`;
  const scoreRef = doc(db, 'dailyWeeklyScores', scoreId);
  const attemptRef = doc(db, 'dailyQuizAttempts', attemptId);

  try {
    const existingSnap = await getDoc(scoreRef);
    const batch = writeBatch(db);
    batch.set(attemptRef, {
      ...payload,
      completedAt: serverTimestamp(),
    });

    if (existingSnap.exists()) {
      const prev = existingSnap.data() as DailyWeeklyScore;
      if (prev.lastDateKey !== safeDate) {
        batch.update(scoreRef, {
          displayName: safeName,
          coins: Math.max(-35, Math.min(175, (prev.coins || 0) + coinsEarned)),
          daysCompleted: Math.max(1, Math.min(7, (prev.daysCompleted || 0) + 1)),
          correctTotal: Math.max(0, Math.min(35, (prev.correctTotal || 0) + correctCount)),
          lastDateKey: safeDate,
          isPublic: true,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      batch.set(scoreRef, {
        id: scoreId,
        studentId: safeUid,
        displayName: safeName,
        weekKey,
        coins: coinsEarned,
        daysCompleted: 1,
        correctTotal: correctCount,
        lastDateKey: safeDate,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dailyQuizAttempts/${attemptId}`);
  }

  return payload;
}

export async function fetchWeeklyLeaderBoardTop3(
  weekKey: string = getWeekStartDateKey()
): Promise<DailyWeeklyScore[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'dailyWeeklyScores'),
        where('weekKey', '==', weekKey),
        where('isPublic', '==', true),
        limit(100)
      )
    );
    const items = snap.docs.map((d) => d.data() as DailyWeeklyScore);
    items.sort(
      (a, b) =>
        b.coins - a.coins ||
        b.correctTotal - a.correctTotal ||
        b.daysCompleted - a.daysCompleted ||
        a.displayName.localeCompare(b.displayName)
    );
    return items.slice(0, 3);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'dailyWeeklyScores');
  }
}

export async function syncWeeklyDailyScoresForTeacher(
  attempts: DailyQuizAttempt[],
  weekKey: string = getWeekStartDateKey()
): Promise<void> {
  const weekAttempts = attempts.filter((a) => a.dateKey >= weekKey);
  if (weekAttempts.length === 0) return;

  const agg = new Map<
    string,
    {
      studentId: string;
      displayName: string;
      coins: number;
      daysCompleted: number;
      correctTotal: number;
      lastDateKey: string;
    }
  >();

  for (const att of weekAttempts) {
    const safeUid = att.studentId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    const prev = agg.get(safeUid);
    if (!prev) {
      agg.set(safeUid, {
        studentId: safeUid,
        displayName: (att.studentName || 'طالب علم').trim().slice(0, 80),
        coins: att.coinsEarned || 0,
        daysCompleted: 1,
        correctTotal: att.correctCount || 0,
        lastDateKey: att.dateKey,
      });
    } else {
      prev.coins += att.coinsEarned || 0;
      prev.daysCompleted += 1;
      prev.correctTotal += att.correctCount || 0;
      if (att.dateKey > prev.lastDateKey) {
        prev.lastDateKey = att.dateKey;
        if (att.studentName) {
          prev.displayName = att.studentName.trim().slice(0, 80);
        }
      }
    }
  }

  try {
    const batch = writeBatch(db);
    let count = 0;
    for (const row of agg.values()) {
      if (count >= 400) break;
      const scoreId = `${row.studentId}__${weekKey}`;
      batch.set(doc(db, 'dailyWeeklyScores', scoreId), {
        id: scoreId,
        studentId: row.studentId,
        displayName: row.displayName,
        weekKey,
        coins: Math.max(-35, Math.min(175, row.coins)),
        daysCompleted: Math.max(1, Math.min(7, row.daysCompleted)),
        correctTotal: Math.max(0, Math.min(35, row.correctTotal)),
        lastDateKey: row.lastDateKey,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
    if (count > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'dailyWeeklyScores');
  }
}

export async function fetchTeacherSubmissions(): Promise<WrittenSubmission[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'writtenSubmissions'), limit(200))
    );
    const items = snap.docs.map((d) => d.data() as WrittenSubmission);
    items.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'writtenSubmissions');
  }
}

export async function fetchTeacherStudents(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    const students = snap.docs.map((d) => d.data() as UserProfile);
    students.sort((a, b) => b.knowledgeLights - a.knowledgeLights);
    return students;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchTeacherObjectiveAttempts(): Promise<ObjectiveAttempt[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'objectiveAttempts'), limit(200))
    );
    const attempts = snap.docs.map((d) => d.data() as ObjectiveAttempt);
    attempts.sort((a, b) => (b.completedAt?.seconds ?? 0) - (a.completedAt?.seconds ?? 0));
    return attempts;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'objectiveAttempts');
  }
}

export async function gradeSubmission(params: {
  submission: WrittenSubmission;
  teacherUid: string;
  status: 'approved' | 'needs_revision';
  teacherScore: number;
  teacherFeedback: string;
  chapterNumber?: number;
}): Promise<{ teacherScore: number }> {
  const { submission, teacherUid, status, teacherScore, teacherFeedback } = params;
  const clampedScore = Math.max(0, Math.min(10, Math.round(teacherScore)));
  const notifId = makeSafeId('ntf');
  const trimmedFeedback = teacherFeedback.trim().slice(0, 1500);
  const fallbackMsg =
    status === 'approved'
      ? `آپ کے مشقی سوال ${submission.questionIndex} کو منظور کر لیا گیا ہے (${clampedScore}/10)۔`
      : `آپ کے مشقی سوال ${submission.questionIndex} میں اصلاح درکار ہے۔`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'writtenSubmissions', submission.id), {
      status,
      teacherScore: clampedScore,
      teacherFeedback: trimmedFeedback,
      reviewedBy: teacherUid,
      lightsAwarded: 0,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      studentId: submission.studentId,
      submissionId: submission.id,
      chapterId: submission.chapterId.slice(0, 40),
      chapterTitle: submission.chapterTitle.slice(0, 160),
      questionIndex: submission.questionIndex,
      status,
      teacherScore: clampedScore,
      message: (trimmedFeedback || fallbackMsg).slice(0, 1500),
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `writtenSubmissions/${submission.id}`);
  }

  return { teacherScore: clampedScore };
}

export async function markNotificationRead(notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notifId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export async function markAllNotificationsRead(notifIds: string[]): Promise<void> {
  if (notifIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of notifIds.slice(0, 30)) {
      batch.update(doc(db, 'notifications', id), { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function addBookmark(params: {
  userId: string;
  chapterId: string;
  title: string;
  note: string;
}): Promise<Bookmark> {
  const id = makeSafeId('bm');
  const bookmark: Bookmark = {
    id,
    userId: params.userId,
    chapterId: params.chapterId.slice(0, 40),
    title: params.title.trim().slice(0, 120),
    note: params.note.trim().slice(0, 1000),
  };
  try {
    await setDoc(doc(db, 'bookmarks', id), {
      ...bookmark,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookmarks/${id}`);
  }
  return bookmark;
}

export async function removeBookmark(bookmarkId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bookmarks', bookmarkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bookmarks/${bookmarkId}`);
  }
}

export async function updateStudentProfile(params: {
  uid: string;
  displayName?: string;
  photoUrl?: string;
}): Promise<void> {
  const userUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  let cleanName: string | undefined;

  if (typeof params.displayName === 'string') {
    cleanName = params.displayName.trim().slice(0, 80);
    if (cleanName) {
      userUpdates.displayName = cleanName;
    }
  }
  if (typeof params.photoUrl === 'string') {
    userUpdates.photoUrl = params.photoUrl.slice(0, 150000);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', params.uid), userUpdates);
    if (cleanName) {
      batch.update(doc(db, 'leaderboard', params.uid), {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
  }
}

export async function updateStudentDisplayName(
  uid: string,
  displayName: string
): Promise<void> {
  await updateStudentProfile({ uid, displayName });
}

export async function fetchStudentCertificateRequest(
  studentId: string
): Promise<CertificateRequest | null> {
  try {
    const snap = await getDoc(doc(db, 'certificateRequests', studentId));
    if (!snap.exists()) return null;
    return snap.data() as CertificateRequest;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `certificateRequests/${studentId}`);
  }
}

export async function submitCertificateRequest(params: {
  profile: UserProfile;
  avgQuizScore: number;
  approvedWritten: number;
  existingStatus?: CertificateStatus | null;
}): Promise<CertificateRequest> {
  const { profile, avgQuizScore, approvedWritten, existingStatus } = params;
  const payload = {
    studentId: profile.uid,
    studentName: profile.displayName.trim().slice(0, 80),
    username: (profile.username || '').trim().slice(0, 40),
    email: profile.email.trim().slice(0, 120),
    chaptersCompleted: profile.completedChapters?.length ?? 0,
    avgQuizScore: Math.max(0, Math.min(100, Math.round(avgQuizScore))),
    approvedWritten: Math.max(0, Math.min(100, approvedWritten)),
    knowledgeLights: Math.max(0, Math.min(100000, profile.knowledgeLights ?? 0)),
    sealsCount: Math.max(0, Math.min(100, profile.earnedSeals?.length ?? 0)),
    status: 'pending' as CertificateStatus,
    serialNumber: '',
    grade: '',
    teacherNote: '',
    reviewedBy: '',
    issuedAt: '',
  };

  try {
    const ref = doc(db, 'certificateRequests', profile.uid);
    if (existingStatus === 'rejected') {
      await updateDoc(ref, {
        ...payload,
        requestedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        requestedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `certificateRequests/${profile.uid}`);
  }

  return payload;
}

export async function fetchAllCertificateRequests(): Promise<CertificateRequest[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'certificateRequests'), limit(100))
    );
    const list = snap.docs.map((d) => d.data() as CertificateRequest);
    list.sort((a, b) => (b.requestedAt?.seconds ?? 0) - (a.requestedAt?.seconds ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'certificateRequests');
  }
}

export async function reviewCertificateRequest(params: {
  request: CertificateRequest;
  teacherUid: string;
  decision: 'approved' | 'rejected';
  serialNumber: string;
  grade: string;
  teacherNote: string;
}): Promise<CertificateRequest> {
  const { request, teacherUid, decision, serialNumber, grade, teacherNote } = params;
  const cleanSerial = serialNumber.trim().slice(0, 40);
  const cleanGrade = grade.trim().slice(0, 40);
  const cleanNote = teacherNote.trim().slice(0, 1000);
  const issuedAt =
    decision === 'approved'
      ? new Intl.DateTimeFormat('en-GB', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        }).format(new Date())
      : '';

  const notifId = makeSafeId('cert_notif');
  const notifMessage =
    decision === 'approved'
      ? `Congratulations! Your official certificate (${cleanSerial}) has been approved and delivered to your Certificate Inbox.${cleanNote ? ` Note: ${cleanNote}` : ''}`
      : cleanNote || 'Your certificate request requires further review. Please check with your teacher.';

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'certificateRequests', request.studentId), {
      status: decision,
      serialNumber: decision === 'approved' ? cleanSerial : '',
      grade: decision === 'approved' ? cleanGrade : '',
      teacherNote: cleanNote,
      reviewedBy: teacherUid,
      issuedAt,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      studentId: request.studentId,
      submissionId: request.studentId,
      chapterId: 'certificate',
      chapterTitle: 'Official Board Certificate',
      questionIndex: 0,
      status: decision === 'approved' ? 'certificate_approved' : 'certificate_rejected',
      teacherScore: Math.max(0, Math.min(100, request.avgQuizScore)),
      message: notifMessage.slice(0, 1500),
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `certificateRequests/${request.studentId}`);
  }

  return {
    ...request,
    status: decision,
    serialNumber: decision === 'approved' ? cleanSerial : '',
    grade: decision === 'approved' ? cleanGrade : '',
    teacherNote: cleanNote,
    reviewedBy: teacherUid,
    issuedAt,
  };
}

export async function markRulesLevelComplete(
  profile: UserProfile,
  markerId = 'rules-complete'
): Promise<UserProfile> {
  if (profile.completedChapters.includes(markerId)) {
    return profile;
  }
  const nextCompleted = [...profile.completedChapters, markerId].slice(0, 25);
  const nextLights = profile.knowledgeLights + 80;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', profile.uid), {
      completedChapters: arrayUnion(markerId),
      knowledgeLights: nextLights,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'leaderboard', profile.uid),
      {
        uid: profile.uid,
        displayName: profile.displayName.slice(0, 80),
        rankTitle: getRankForLights(nextLights).title,
        knowledgeLights: nextLights,
        sealsCount: profile.earnedSeals.length,
        chaptersCompleted: nextCompleted.length,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${profile.uid}`);
  }
  return {
    ...profile,
    completedChapters: nextCompleted,
    knowledgeLights: nextLights,
  };
}

export async function sendDirectTeacherMessage(params: {
  studentId: string;
  subject?: string;
  message: string;
}): Promise<void> {
  const { studentId, subject, message } = params;
  const cleanMessage = message.trim().slice(0, 1450);
  const cleanSubject = (subject || 'استاد کا پیغام').trim().slice(0, 140);
  if (!studentId || !cleanMessage) {
    throw new Error('Student and message are required');
  }
  const notifId = makeSafeId('msg');
  try {
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      studentId,
      submissionId: notifId,
      chapterId: 'teacher-message',
      chapterTitle: cleanSubject,
      questionIndex: 0,
      status: 'teacher_message',
      teacherScore: 0,
      message: cleanMessage,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
  }
}

// ------------------------------------------------------------------
// Tests (ٹیسٹ) — Separate Photo Docs + Server-Enforced Deadlines
// ------------------------------------------------------------------

export async function uploadTestPhoto(params: {
  testId: string;
  kind: 'question' | 'answer';
  ownerId: string;
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png';
  dataUrl: string;
}): Promise<string> {
  const photoId = makeSafeId(params.kind === 'question' ? 'tqimg' : 'taimg');
  try {
    await setDoc(doc(db, 'testPhotos', photoId), {
      id: photoId,
      testId: params.testId,
      kind: params.kind,
      ownerId: params.ownerId,
      mimeType: params.mimeType,
      dataUrl: params.dataUrl,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `testPhotos/${photoId}`);
  }
  return photoId;
}

export async function fetchTestPhoto(photoId: string): Promise<TestPhoto | null> {
  try {
    const snap = await getDoc(doc(db, 'testPhotos', photoId));
    if (!snap.exists()) return null;
    return snap.data() as TestPhoto;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `testPhotos/${photoId}`);
  }
}

export async function deleteTestPhoto(photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testPhotos', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testPhotos/${photoId}`);
  }
}

export function generateTestId(): string {
  return makeSafeId('test');
}

export async function saveTest(params: {
  id: string;
  isNew: boolean;
  title: string;
  testDate: string;
  level: TestLevelId;
  deadline: string;
  totalMarks: number;
  questions: TestQuestion[];
  questionPhotoIds: string[];
  teacherUid: string;
  isPublished: boolean;
  isClosed: boolean;
}): Promise<Test> {
  const cleanDeadlineDate = new Date(params.deadline);
  if (Number.isNaN(cleanDeadlineDate.getTime())) {
    throw new Error('براہ کرم درست آخری تاریخ اور وقت منتخب کریں۔');
  }
  const cleanDeadlineIso = cleanDeadlineDate.toISOString();
  const cleanTotalMarks = Math.max(1, Math.min(1000, Math.round(params.totalMarks || 100)));
  const cleanQuestions = params.questions
    .filter((q) => q.questionText.trim().length > 0 || q.photoIds.length > 0)
    .slice(0, 30)
    .map((q, idx) => ({
      id: q.id || `q_${idx + 1}`,
      questionText: q.questionText.trim().slice(0, 1000),
      photoIds: q.photoIds.slice(0, 5),
    }));
  const cleanPaperPhotos = params.questionPhotoIds.slice(0, 10);

  if (cleanQuestions.length === 0 && cleanPaperPhotos.length === 0) {
    throw new Error('کم از کم ایک سوال تحریر کریں یا سوالنامے کی تصویر اپلوڈ کریں۔');
  }

  const ref = doc(db, 'tests', params.id);
  const sharedFields = {
    title: params.title.trim().slice(0, 160),
    testDate: params.testDate.trim().slice(0, 20),
    level: params.level,
    deadline: cleanDeadlineIso,
    deadlineTs: Timestamp.fromDate(cleanDeadlineDate),
    totalMarks: cleanTotalMarks,
    questions: cleanQuestions,
    questionPhotoIds: cleanPaperPhotos,
    isPublished: Boolean(params.isPublished),
    isClosed: Boolean(params.isClosed),
    updatedAt: serverTimestamp(),
  };

  try {
    if (params.isNew) {
      await setDoc(ref, {
        id: params.id,
        ...sharedFields,
        createdBy: params.teacherUid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, sharedFields);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      params.isNew ? OperationType.CREATE : OperationType.UPDATE,
      `tests/${params.id}`
    );
  }

  return {
    id: params.id,
    title: sharedFields.title,
    testDate: sharedFields.testDate,
    level: sharedFields.level,
    deadline: cleanDeadlineIso,
    deadlineTs: {
      seconds: Math.floor(cleanDeadlineDate.getTime() / 1000),
      nanoseconds: 0,
    },
    totalMarks: cleanTotalMarks,
    questions: cleanQuestions,
    questionPhotoIds: cleanPaperPhotos,
    createdBy: params.teacherUid,
    isPublished: sharedFields.isPublished,
    isClosed: sharedFields.isClosed,
  };
}

export async function setTestStatus(params: {
  testId: string;
  isPublished?: boolean;
  isClosed?: boolean;
}): Promise<void> {
  const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof params.isPublished === 'boolean') updates.isPublished = params.isPublished;
  if (typeof params.isClosed === 'boolean') updates.isClosed = params.isClosed;
  try {
    await updateDoc(doc(db, 'tests', params.testId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tests/${params.testId}`);
  }
}

export async function notifyStudentsOfNewTest(params: {
  test: Pick<Test, 'id' | 'title' | 'level' | 'deadline' | 'totalMarks'>;
  students: UserProfile[];
}): Promise<number> {
  const { test, students } = params;
  const targets = students.filter(
    (s) =>
      s.role !== 'teacher' &&
      isStudentEligibleForTest(test.level, s.completedChapters ?? [])
  );
  if (targets.length === 0) return 0;

  const levelLabel = getTestLevelLabel(test.level, true);
  const msg = `آپ کا نیا ٹیسٹ آ گیا ہے: "${test.title}" (${levelLabel} · کل نمبر: ${test.totalMarks} · آخری تاریخ: ${formatDeadlineUrdu(test.deadline)})۔ "My Test" میں جا کر حل کریں۔`;

  let sent = 0;
  for (let i = 0; i < targets.length; i += 400) {
    const chunk = targets.slice(i, i + 400);
    try {
      const batch = writeBatch(db);
      for (const st of chunk) {
        const notifId = makeSafeId('ntst');
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          studentId: st.uid,
          submissionId: test.id,
          chapterId: 'new-test',
          chapterTitle: test.title.slice(0, 160),
          questionIndex: 0,
          status: 'new_test',
          teacherScore: 0,
          message: msg.slice(0, 1500),
          read: false,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      sent += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notifications');
    }
  }
  return sent;
}

export async function fetchAllTestsForTeacher(): Promise<Test[]> {
  try {
    const snap = await getDocs(query(collection(db, 'tests'), limit(150)));
    const list = snap.docs.map((d) => d.data() as Test);
    list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tests');
  }
}

export async function fetchPublishedTests(): Promise<Test[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'tests'), where('isPublished', '==', true), limit(100))
    );
    const list = snap.docs.map((d) => d.data() as Test);
    list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tests');
  }
}

export async function fetchStudentTestSubmissions(
  studentId: string
): Promise<TestSubmission[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'testSubmissions'),
        where('studentId', '==', studentId),
        limit(100)
      )
    );
    const list = snap.docs.map((d) => d.data() as TestSubmission);
    list.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testSubmissions');
  }
}

export async function fetchTestSubmissionsForTeacher(
  testId?: string
): Promise<TestSubmission[]> {
  try {
    const q = testId
      ? query(
          collection(db, 'testSubmissions'),
          where('testId', '==', testId),
          limit(200)
        )
      : query(collection(db, 'testSubmissions'), limit(300));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as TestSubmission);
    list.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testSubmissions');
  }
}

export async function submitTestAnswers(params: {
  test: Pick<Test, 'id' | 'totalMarks'>;
  profile: UserProfile;
  answers: TestAnswer[];
  overallAnswer: string;
  answerPhotoIds: string[];
  existsAlready: boolean;
}): Promise<TestSubmission> {
  const { test, profile, answers, overallAnswer, answerPhotoIds, existsAlready } = params;
  const subId = `${test.id}__${profile.uid}`;
  const subRef = doc(db, 'testSubmissions', subId);

  const cleanAnswers = answers.slice(0, 30).map((a) => ({
    questionId: a.questionId,
    typedAnswer: a.typedAnswer.trim().slice(0, 2000),
  }));
  const cleanOverall = overallAnswer.trim().slice(0, 4000);
  const cleanPhotos = answerPhotoIds.slice(0, 10);

  try {
    if (existsAlready) {
      await updateDoc(subRef, {
        studentName: profile.displayName.slice(0, 80),
        answers: cleanAnswers,
        overallAnswer: cleanOverall,
        answerPhotoIds: cleanPhotos,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(subRef, {
        id: subId,
        testId: test.id,
        studentId: profile.uid,
        studentName: profile.displayName.slice(0, 80),
        answers: cleanAnswers,
        overallAnswer: cleanOverall,
        answerPhotoIds: cleanPhotos,
        status: 'submitted',
        teacherScore: 0,
        totalMarks: test.totalMarks,
        teacherFeedback: '',
        reviewedBy: '',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `testSubmissions/${subId}`);
  }

  return {
    id: subId,
    testId: test.id,
    studentId: profile.uid,
    studentName: profile.displayName,
    answers: cleanAnswers,
    overallAnswer: cleanOverall,
    answerPhotoIds: cleanPhotos,
    status: 'submitted',
    teacherScore: 0,
    totalMarks: test.totalMarks,
    teacherFeedback: '',
    reviewedBy: '',
  };
}

export async function gradeTestSubmission(params: {
  submission: TestSubmission;
  testTitle: string;
  teacherUid: string;
  teacherScore: number;
  teacherFeedback: string;
}): Promise<TestSubmission> {
  const { submission, testTitle, teacherUid, teacherScore, teacherFeedback } = params;
  const maxMarks = Math.max(1, Math.min(1000, submission.totalMarks || 100));
  const clampedScore = Math.max(0, Math.min(maxMarks, Math.round(teacherScore)));
  const notifId = makeSafeId('tres');
  const cleanFeedback = teacherFeedback.trim().slice(0, 1500);
  const msg = `آپ کے ٹیسٹ کا نتیجہ آ گیا ہے: "${testTitle}" — نمبر: ${clampedScore}/${maxMarks}${
    cleanFeedback ? ` · استاد کا تبصرہ: ${cleanFeedback}` : ''
  }`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'testSubmissions', submission.id), {
      status: 'graded',
      teacherScore: clampedScore,
      teacherFeedback: cleanFeedback,
      reviewedBy: teacherUid,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      studentId: submission.studentId,
      submissionId: submission.id,
      chapterId: 'test-result',
      chapterTitle: testTitle.slice(0, 160),
      questionIndex: 0,
      status: 'test_result',
      teacherScore: clampedScore,
      message: msg.slice(0, 1500),
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `testSubmissions/${submission.id}`);
  }

  return {
    ...submission,
    status: 'graded',
    teacherScore: clampedScore,
    teacherFeedback: cleanFeedback,
    reviewedBy: teacherUid,
  };
}

export type FileSearchBookKey = 'bhutral' | 'khadimiya';

export async function saveFileSearchConfig(params: {
  storeName: string;
  bookTitle: string;
  fileName: string;
  teacherUid: string;
  book?: FileSearchBookKey;
}): Promise<void> {
  const bookKey: FileSearchBookKey = params.book === 'khadimiya' ? 'khadimiya' : 'bhutral';
  const docId = bookKey === 'khadimiya' ? 'sarf_khadimiya_store' : 'fileSearch';
  const defaultTitle = bookKey === 'khadimiya' ? 'تعلیلات خادمیہ' : 'مترجم صرف بھترال';
  const defaultFile = bookKey === 'khadimiya' ? 'talilat-khadimiya.pdf' : 'sarf-bhutral.pdf';

  try {
    await setDoc(doc(db, 'appConfig', docId), {
      storeName: params.storeName.trim().slice(0, 160),
      bookTitle: (params.bookTitle || defaultTitle).trim().slice(0, 120),
      fileName: (params.fileName || defaultFile).trim().slice(0, 180),
      updatedBy: params.teacherUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appConfig/${docId}`);
  }
}

const VALID_STAGE_KEYS: StageId[] = ['foundation', 'core', 'abwab', 'rules', 'advanced'];

export async function updateStudentLevelAccess(params: {
  studentId: string;
  teacherUnlockedLevels: Partial<Record<StageId, boolean>>;
}): Promise<Partial<Record<StageId, boolean>>> {
  const sanitized: Partial<Record<StageId, boolean>> = {};
  for (const key of VALID_STAGE_KEYS) {
    const val = params.teacherUnlockedLevels[key];
    if (typeof val === 'boolean') {
      sanitized[key] = val;
    }
  }
  try {
    await updateDoc(doc(db, 'users', params.studentId), {
      teacherUnlockedLevels: sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${params.studentId}`);
  }
  return sanitized;
}

// ------------------------------------------------------------------
// Level Exam Voice Recordings (Storage with Firestore base64 fallback)
// ------------------------------------------------------------------

const VALID_VOICE_QUESTION_IDS = new Set([
  'e1-1',
  'e1-2',
  'e2-1',
  'e2-2',
  'e3-1',
  'e3-2',
  'e4-1',
  'e4-2',
  'e5-1',
  'e5-2',
]);

function getLocalExamDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getAudioExtensionFromMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('mp4') || lower.includes('m4a')) return 'mp4';
  if (lower.includes('ogg')) return 'ogg';
  return 'webm';
}

async function uploadExamAudioWithFallback(params: {
  studentId: string;
  submissionId: string;
  questionId: string;
  mimeType: string;
  dataUrl: string;
}): Promise<{
  storageType: 'storage' | 'firestore';
  storagePath: string;
  downloadUrl: string;
  audioDataUrl: string;
}> {
  const ext = getAudioExtensionFromMime(params.mimeType);
  const storagePath = `levelExamRecordings/${params.studentId}/${params.submissionId}/${params.questionId}.${ext}`.slice(
    0,
    300
  );

  // Attempt Firebase Storage first; fall back to Firestore base64 if Storage is unavailable/unconfigured
  try {
    const storageRef = ref(storage, storagePath);
    const timeoutPromise = new Promise<never>((_, reject) =>
      window.setTimeout(() => reject(new Error('STORAGE_TIMEOUT')), 6500)
    );
    await Promise.race([
      uploadString(storageRef, params.dataUrl, 'data_url'),
      timeoutPromise,
    ]);
    const downloadUrl = await Promise.race([
      getDownloadURL(storageRef),
      timeoutPromise,
    ]);
    if (downloadUrl && downloadUrl.length >= 10 && downloadUrl.length <= 1500) {
      return {
        storageType: 'storage',
        storagePath,
        downloadUrl,
        audioDataUrl: '',
      };
    }
  } catch {
    // Graceful fallback to Firestore base64 when Firebase Storage is unavailable or blocked
  }

  if (!params.dataUrl || params.dataUrl.length < 20) {
    throw new Error('آواز کی ریکارڈنگ درست نہیں ہے۔ براہ کرم دوبارہ ریکارڈ کریں۔');
  }
  if (params.dataUrl.length > 780000) {
    throw new Error(
      'ریکارڈنگ کا حجم زیادہ ہے (زیادہ سے زیادہ 780 KB)۔ براہ کرم مختصر ریکارڈنگ کر کے دوبارہ جمع کروائیں۔'
    );
  }

  return {
    storageType: 'firestore',
    storagePath: '',
    downloadUrl: '',
    audioDataUrl: params.dataUrl,
  };
}

export async function submitLevelExamWithRecordings(params: {
  submissionId?: string;
  studentId: string;
  studentName: string;
  stageId: StageId;
  levelNumber: number;
  dateKey?: string;
  mcqScoreMarks: number;
  mcqTotalMarks: number;
  totalExamMarks: number;
  mcqAnswers: Record<string, number>;
  shortAnswers: Record<string, string>;
  recordings: Array<{
    questionId: string;
    questionKind: 'sarf_sagheer' | 'sarf_kabeer';
    questionPrompt: string;
    maxMarks: 5 | 2;
    mimeType: string;
    durationSec: number;
    sizeBytes: number;
    dataUrl: string;
  }>;
}): Promise<{
  submission: LevelExamCloudSubmission;
  recordings: LevelExamRecording[];
  usedFirestoreFallback: boolean;
}> {
  const safeUid = params.studentId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const submissionId = (params.submissionId || makeSafeId(`lexam_${params.stageId}`))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  const safeName = (params.studentName || 'طالب علم').trim().slice(0, 80) || 'طالب علم';
  const dateKey =
    params.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)
      ? params.dateKey
      : getLocalExamDateKey();

  const cleanMcqAnswers: Record<string, number> = {};
  for (const [k, v] of Object.entries(params.mcqAnswers).slice(0, 15)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      cleanMcqAnswers[k.slice(0, 30)] = Math.round(v);
    }
  }

  const cleanShortAnswers: Record<string, string> = {};
  for (const [k, v] of Object.entries(params.shortAnswers).slice(0, 15)) {
    if (typeof v === 'string') {
      cleanShortAnswers[k.slice(0, 30)] = v.trim().slice(0, 2000);
    }
  }

  const mcqTotalMarks = Math.max(0, Math.min(50, Math.round(params.mcqTotalMarks)));
  const mcqScoreMarks = Math.max(0, Math.min(mcqTotalMarks, Math.round(params.mcqScoreMarks)));
  const voiceMaxMarks = Math.max(
    0,
    Math.min(
      20,
      params.recordings.reduce((sum, r) => sum + r.maxMarks, 0)
    )
  );
  const totalExamMarks = Math.max(1, Math.min(100, Math.round(params.totalExamMarks)));

  const preparedRecordings: LevelExamRecording[] = [];
  let usedFirestoreFallback = false;

  for (const rec of params.recordings.slice(0, 5)) {
    const recId = `${submissionId}_${rec.questionId}`
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 120);

    const uploaded = await uploadExamAudioWithFallback({
      studentId: safeUid,
      submissionId,
      questionId: rec.questionId,
      mimeType: rec.mimeType || 'audio/webm',
      dataUrl: rec.dataUrl,
    });
    if (uploaded.storageType === 'firestore') {
      usedFirestoreFallback = true;
    }

    preparedRecordings.push({
      id: recId,
      submissionId,
      studentId: safeUid,
      studentName: safeName,
      stageId: params.stageId,
      levelNumber: Math.max(1, Math.min(5, Math.round(params.levelNumber))),
      questionId: rec.questionId.slice(0, 40),
      questionKind: rec.questionKind,
      questionPrompt: rec.questionPrompt.trim().slice(0, 500) || rec.questionKind,
      maxMarks: rec.questionKind === 'sarf_sagheer' ? 5 : 2,
      teacherScore: -1,
      graded: false,
      reviewedBy: '',
      storageType: uploaded.storageType,
      storagePath: uploaded.storagePath,
      downloadUrl: uploaded.downloadUrl,
      audioDataUrl: uploaded.audioDataUrl,
      mimeType: (rec.mimeType || 'audio/webm').slice(0, 80),
      durationSec: Math.max(1, Math.min(300, Math.round(rec.durationSec || 1))),
      sizeBytes: Math.max(1, Math.min(10000000, Math.round(rec.sizeBytes || 100))),
      dateKey,
    });
  }

  const recordingIds = preparedRecordings.map((r) => r.id);
  const submissionPayload: LevelExamCloudSubmission = {
    id: submissionId,
    studentId: safeUid,
    studentName: safeName,
    stageId: params.stageId,
    levelNumber: Math.max(1, Math.min(5, Math.round(params.levelNumber))),
    dateKey,
    mcqScoreMarks,
    mcqTotalMarks,
    voiceMaxMarks,
    voiceScoreMarks: 0,
    totalExamMarks,
    mcqAnswers: cleanMcqAnswers,
    shortAnswers: cleanShortAnswers,
    recordingIds,
    voiceScores: {},
    status: 'submitted',
    reviewedBy: '',
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'levelExamSubmissions', submissionId), {
      ...submissionPayload,
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const rec of preparedRecordings) {
      batch.set(doc(db, 'levelExamRecordings', rec.id), {
        ...rec,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `levelExamSubmissions/${submissionId}`);
  }

  return {
    submission: submissionPayload,
    recordings: preparedRecordings,
    usedFirestoreFallback,
  };
}

export async function fetchStudentLatestLevelExam(
  studentId: string,
  stageId: StageId
): Promise<{
  submission: LevelExamCloudSubmission | null;
  recordings: LevelExamRecording[];
}> {
  try {
    const [subSnap, recSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'levelExamSubmissions'),
          where('studentId', '==', studentId),
          limit(25)
        )
      ),
      getDocs(
        query(
          collection(db, 'levelExamRecordings'),
          where('studentId', '==', studentId),
          limit(50)
        )
      ),
    ]);

    const subs = subSnap.docs
      .map((d) => d.data() as LevelExamCloudSubmission)
      .filter((s) => s.stageId === stageId);
    subs.sort((a, b) => (b.submittedAt?.seconds ?? 0) - (a.submittedAt?.seconds ?? 0));
    const latest = subs[0] ?? null;

    const allRecs = recSnap.docs
      .map((d) => d.data() as LevelExamRecording)
      .filter((r) => r.stageId === stageId);
    const matchingRecs = latest
      ? allRecs.filter((r) => r.submissionId === latest.id)
      : allRecs;
    matchingRecs.sort((a, b) => a.questionId.localeCompare(b.questionId));

    return { submission: latest, recordings: matchingRecs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'levelExamSubmissions');
  }
}

export async function fetchAllLevelExamRecordingsForTeacher(): Promise<LevelExamRecording[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'levelExamRecordings'), limit(200))
    );
    const list = snap.docs.map((d) => d.data() as LevelExamRecording);
    list.sort(
      (a, b) =>
        (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0) ||
        a.levelNumber - b.levelNumber ||
        a.questionId.localeCompare(b.questionId)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'levelExamRecordings');
  }
}

export async function gradeLevelExamRecording(params: {
  recording: LevelExamRecording;
  teacherUid: string;
  score: number;
}): Promise<{
  updatedRecording: LevelExamRecording;
  updatedVoiceMarks: Record<string, number>;
}> {
  const { recording, teacherUid } = params;
  const maxMarks = recording.questionKind === 'sarf_sagheer' ? 5 : 2;
  const clampedScore = Math.max(0, Math.min(maxMarks, Math.round(params.score)));

  const recRef = doc(db, 'levelExamRecordings', recording.id);
  const subRef = doc(db, 'levelExamSubmissions', recording.submissionId);
  const userRef = doc(db, 'users', recording.studentId);

  let nextVoiceMarks: Record<string, number> = {};

  try {
    const [subSnap, userSnap] = await Promise.all([
      getDoc(subRef),
      getDoc(userRef),
    ]);

    const batch = writeBatch(db);
    batch.update(recRef, {
      teacherScore: clampedScore,
      graded: true,
      reviewedBy: teacherUid,
      updatedAt: serverTimestamp(),
    });

    if (subSnap.exists()) {
      const subData = subSnap.data() as LevelExamCloudSubmission;
      const nextVoiceScores: Record<string, number> = {
        ...(subData.voiceScores ?? {}),
        [recording.questionId]: clampedScore,
      };
      const voiceScoreMarks = Math.max(
        0,
        Math.min(
          subData.voiceMaxMarks || 20,
          Object.values(nextVoiceScores).reduce(
            (sum, val) => sum + (typeof val === 'number' && val >= 0 ? Math.round(val) : 0),
            0
          )
        )
      );
      batch.update(subRef, {
        voiceScores: nextVoiceScores,
        voiceScoreMarks,
        status: 'graded',
        reviewedBy: teacherUid,
        updatedAt: serverTimestamp(),
      });
    }

    if (userSnap.exists()) {
      const userData = userSnap.data() as UserProfile;
      const existingMarks = userData.levelExamVoiceMarks ?? {};
      const sanitizedMarks: Record<string, number> = {};
      for (const [k, v] of Object.entries(existingMarks)) {
        if (VALID_VOICE_QUESTION_IDS.has(k) && typeof v === 'number' && v >= 0) {
          sanitizedMarks[k] = Math.round(v);
        }
      }
      if (VALID_VOICE_QUESTION_IDS.has(recording.questionId)) {
        sanitizedMarks[recording.questionId] = clampedScore;
      }
      nextVoiceMarks = sanitizedMarks;
      batch.update(userRef, {
        levelExamVoiceMarks: sanitizedMarks,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `levelExamRecordings/${recording.id}`);
  }

  return {
    updatedRecording: {
      ...recording,
      teacherScore: clampedScore,
      graded: true,
      reviewedBy: teacherUid,
    },
    updatedVoiceMarks: nextVoiceMarks,
  };
}

export async function savePushSubscription(params: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  expirationTime?: number;
  enabled?: boolean;
}): Promise<void> {
  const uid = params.userId.trim();
  const endpoint = params.endpoint.trim();
  const p256dh = params.p256dh.trim();
  const authKey = params.auth.trim();
  const expirationTime =
    typeof params.expirationTime === 'number' &&
    Number.isFinite(params.expirationTime) &&
    params.expirationTime > 0
      ? Math.round(params.expirationTime)
      : 0;
  const enabled = params.enabled !== false;

  if (!uid || !endpoint.startsWith('https://') || !p256dh || !authKey) {
    throw new Error('Invalid push subscription payload.');
  }

  const subRef = doc(db, 'pushSubscriptions', uid);
  try {
    const existingSnap = await getDoc(subRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
        expirationTime?: number;
        enabled?: boolean;
      };
      if (
        existingData.endpoint === endpoint &&
        existingData.keys?.p256dh === p256dh &&
        existingData.keys?.auth === authKey &&
        existingData.expirationTime === expirationTime &&
        existingData.enabled === enabled
      ) {
        return;
      }
      await updateDoc(subRef, {
        endpoint,
        keys: { p256dh, auth: authKey },
        expirationTime,
        enabled,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(subRef, {
      userId: uid,
      endpoint,
      keys: { p256dh, auth: authKey },
      expirationTime,
      enabled,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pushSubscriptions/${uid}`);
  }
}

export function queueOfflineSubmission(payload: { collectionName: string; docId: string; data: any }): void {
  try {
    const queue = JSON.parse(localStorage.getItem('maktab_offline_queue') || '[]') as any[];
    queue.push({ ...payload, timestamp: Date.now() });
    localStorage.setItem('maktab_offline_queue', JSON.stringify(queue));
  } catch {
    // ignore
  }
}

export async function flushOfflineQueue(): Promise<number> {
  try {
    const raw = localStorage.getItem('maktab_offline_queue');
    if (!raw) return 0;
    const queue = JSON.parse(raw) as any[];
    if (!Array.isArray(queue) || queue.length === 0) return 0;
    
    let flushedCount = 0;
    const remaining: any[] = [];
    for (const item of queue) {
      try {
        await setDoc(doc(db, item.collectionName, item.docId), {
          ...item.data,
          syncedAt: serverTimestamp(),
        }, { merge: true });
        flushedCount += 1;
      } catch {
        remaining.push(item);
      }
    }
    localStorage.setItem('maktab_offline_queue', JSON.stringify(remaining));
    return flushedCount;
  } catch {
    return 0;
  }
}


