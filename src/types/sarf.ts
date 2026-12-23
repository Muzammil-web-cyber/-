export type UserRole = 'student' | 'teacher';

export type StageId = 'foundation' | 'core' | 'abwab' | 'rules' | 'advanced';

export interface LessonSection {
  heading: string;
  body: string;
  examples?: { arabic: string; meaning: string; pattern?: string }[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface ObjectiveQuestion {
  id: string;
  question: string;
  arabicPrompt?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface WrittenQuestion {
  id: string;
  index: number;
  prompt: string;
  arabicReference?: string;
  rubricHint: string;
  sampleAnswerPreview: string;
}

export interface SarfChapter {
  id: string;
  number: number;
  stage: StageId;
  stageTitle: string;
  difficulty: 'آسان' | 'درمیانی' | 'مشکل' | 'ماہرانہ';
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  previousRevision?: string[];
  summaryPoints: string[];
  sections: LessonSection[];
  objectiveQuestions: ObjectiveQuestion[]; // Always 10
  writtenQuestions: WrittenQuestion[];     // Always 5
}

export interface UserProfile {
  uid: string;
  username?: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  role: UserRole;
  knowledgeLights: number;
  streakDays: number;
  lastStudyDate: string;
  completedChapters: string[];
  earnedSeals: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  rankTitle: string;
  knowledgeLights: number;
  sealsCount: number;
  chaptersCompleted: number;
  updatedAt?: unknown;
}

export interface ObjectiveAttempt {
  id: string;
  studentId: string;
  studentName: string;
  chapterId: string;
  chapterTitle: string;
  score: number;
  total: number;
  lightsEarned: number;
  answers: number[];
  completedAt?: { seconds: number; nanoseconds: number } | null;
}

export type SubmissionType = 'typed' | 'photo';
export type SubmissionStatus = 'pending' | 'approved' | 'needs_revision';

export interface WrittenSubmission {
  id: string;
  studentId: string;
  studentName: string;
  chapterId: string;
  chapterTitle: string;
  questionId: string;
  questionIndex: number;
  questionText: string;
  submissionType: SubmissionType;
  typedAnswer: string;
  hasPhoto: boolean;
  status: SubmissionStatus;
  teacherScore: number;
  teacherFeedback: string;
  reviewedBy: string;
  lightsAwarded: number;
  createdAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface SubmissionPhoto {
  submissionId: string;
  studentId: string;
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png';
  dataUrl: string;
  createdAt?: unknown;
}

export interface Bookmark {
  id: string;
  userId: string;
  chapterId: string;
  title: string;
  note: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export interface ConjugationVerb {
  id: string;
  root: string;
  bab: string;
  maadi: string;
  mudari: string;
  masdar: string;
  meaning: string;
  ismFail: string;
  ismMafool: string;
  amr: string;
  nahi: string;
  maadi14: { seegha: string; label: string }[];
  mudari14: { seegha: string; label: string }[];
}

export type CertificateStatus = 'pending' | 'approved' | 'rejected';

export interface CertificateRequest {
  studentId: string;
  studentName: string;
  username: string;
  email: string;
  chaptersCompleted: number;
  avgQuizScore: number;
  approvedWritten: number;
  knowledgeLights: number;
  sealsCount: number;
  status: CertificateStatus;
  serialNumber: string;
  grade: string;
  teacherNote: string;
  reviewedBy: string;
  requestedAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
  issuedAt: string;
}

export interface TeacherNotification {
  id: string;
  studentId: string;
  submissionId: string;
  chapterId: string;
  chapterTitle: string;
  questionIndex: number;
  status:
    | 'approved'
    | 'needs_revision'
    | 'certificate_approved'
    | 'certificate_rejected'
    | 'teacher_message';
  teacherScore: number;
  message: string;
  read: boolean;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export type AppView =
  | 'home'
  | 'guide'
  | 'levels'
  | 'stage'
  | 'books'
  | 'curriculum'
  | 'chapter'
  | 'conjugator'
  | 'gardans'
  | 'ijra'
  | 'quiz'
  | 'mistakes'
  | 'standings'
  | 'teacher'
  | 'certificate'
  | 'auth'
  | 'profile';
