import type { StageId } from './sarf';

export interface LevelExample {
  arabic: string;
  meaning: string;
  note?: string;
}

export interface LevelTable {
  title?: string;
  headers: string[];
  rows: string[][];
}

export interface LevelRuleItem {
  text: string;
  example: string;
  ruling: 'wajib' | 'jaiz' | 'qaida';
  rulingLabel: string;
}

export interface LevelTalilItem {
  word: string;
  original: string;
  steps: string[];
}

export interface LevelPracticeQuestion {
  id: string;
  question: string;
  arabicPrompt?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface LevelGardanPair {
  mujarradTitle?: string;
  mujarradVerbId?: string;
  mujarradTable?: LevelTable;
  mazeedTitle?: string;
  mazeedTable?: LevelTable;
}

export interface LevelLessonBlock {
  heading: string;
  body: string;
  examples?: LevelExample[];
  tables?: LevelTable[];
}

export interface LevelLesson {
  id: string;
  stageId: StageId;
  levelNumber: 1 | 2 | 3 | 4 | 5;
  order: number;
  title: string;
  summary: string;
  explanation: string;
  blocks?: LevelLessonBlock[];
  examples?: LevelExample[];
  tables?: LevelTable[];
  /** Used in Level 3 to show full Taysir Abwab al-Sarf gardanein */
  tayseerVerbIds?: string[];
  /** Used in Levels 4 & 5: FIRST mujarrad gardan, THEN mazeed gardan */
  gardanPair?: LevelGardanPair;
  /** Used in Levels 4 & 5: rules marked واجب / جائز */
  rules?: LevelRuleItem[];
  /** Used in Levels 4 & 5: 2-3 تعلیلات from the same gardan */
  talilat?: LevelTalilItem[];
  practiceQuestions: LevelPracticeQuestion[];
}

export type LevelExamQuestionKind = 'sarf_sagheer' | 'sarf_kabeer' | 'mcq' | 'short';

export interface LevelExamQuestion {
  id: string;
  kind: LevelExamQuestionKind;
  /** صرف صغیر full gardan = 5 marks; صرف کبیر = 2 marks; every other question = 2 marks */
  marks: 5 | 2;
  prompt: string;
  arabicPrompt?: string;
  /** Voice recitation questions use microphone recording only (no typing input) */
  isVoiceRecitation?: boolean;
  options?: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
  explanation?: string;
  sampleAnswer?: string;
}

export interface LevelExam {
  stageId: StageId;
  levelNumber: 1 | 2 | 3 | 4 | 5;
  title: string;
  questions: LevelExamQuestion[];
}

export interface LevelExamSubmissionRecord {
  id: string;
  stageId: StageId;
  levelNumber: number;
  studentId: string;
  studentName?: string;
  mcqScoreMarks: number;
  mcqTotalMarks: number;
  totalExamMarks: number;
  submittedAt: string;
  dateKey?: string;
  syncStatus?: 'synced' | 'pending_upload';
  syncError?: string;
  mcqAnswers: Record<string, number>;
  shortAnswers: Record<string, string>;
  voiceRecordings: Record<
    string,
    {
      mimeType: string;
      durationSec: number;
      sizeBytes: number;
      sent: boolean;
      dataUrl?: string;
      recordingId?: string;
      storageType?: 'storage' | 'firestore';
      downloadUrl?: string;
    }
  >;
}

export interface LevelExamCloudSubmission {
  id: string;
  studentId: string;
  studentName: string;
  stageId: StageId;
  levelNumber: number;
  dateKey: string;
  mcqScoreMarks: number;
  mcqTotalMarks: number;
  voiceMaxMarks: number;
  voiceScoreMarks: number;
  totalExamMarks: number;
  mcqAnswers: Record<string, number>;
  shortAnswers: Record<string, string>;
  recordingIds: string[];
  voiceScores: Record<string, number>;
  status: 'submitted' | 'graded';
  reviewedBy: string;
  submittedAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}

export interface LevelExamRecording {
  id: string;
  submissionId: string;
  studentId: string;
  studentName: string;
  stageId: StageId;
  levelNumber: number;
  questionId: string;
  questionKind: 'sarf_sagheer' | 'sarf_kabeer';
  questionPrompt: string;
  maxMarks: 5 | 2;
  teacherScore: number; // -1 when ungraded, 0..maxMarks when graded
  graded: boolean;
  reviewedBy: string;
  storageType: 'storage' | 'firestore';
  storagePath: string;
  downloadUrl: string;
  audioDataUrl: string;
  mimeType: string;
  durationSec: number;
  sizeBytes: number;
  dateKey: string;
  createdAt?: { seconds: number; nanoseconds: number } | null;
  updatedAt?: { seconds: number; nanoseconds: number } | null;
}
