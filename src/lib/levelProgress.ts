import type { LevelExamSubmissionRecord } from '../types/levels';
import type { StageId } from '../types/sarf';

const LESSONS_KEY_PREFIX = 'maktab_v2_lessons_';
const EXAMS_KEY_PREFIX = 'maktab_v2_exams_';

function lessonsKey(userId?: string | null): string {
  return `${LESSONS_KEY_PREFIX}${userId || 'guest'}`;
}

function examsKey(userId?: string | null): string {
  return `${EXAMS_KEY_PREFIX}${userId || 'guest'}`;
}

export function loadCompletedLessonIds(userId?: string | null): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(lessonsKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveCompletedLessonIds(userId: string | null | undefined, ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids));
    window.localStorage.setItem(lessonsKey(userId), JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

export function markLessonCompleted(userId: string | null | undefined, lessonId: string): string[] {
  const current = loadCompletedLessonIds(userId);
  if (current.includes(lessonId)) return current;
  const next = [...current, lessonId];
  saveCompletedLessonIds(userId, next);
  return next;
}

export function loadLevelExamSubmissions(
  userId?: string | null
): Record<string, LevelExamSubmissionRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(examsKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, LevelExamSubmissionRecord>) : {};
  } catch {
    return {};
  }
}

export function saveLevelExamSubmissionLocal(
  userId: string | null | undefined,
  record: LevelExamSubmissionRecord
): void {
  if (typeof window === 'undefined') return;
  try {
    const all = loadLevelExamSubmissions(userId);
    // Keep lightweight metadata in localStorage (avoid exceeding quota with large audio dataUrls)
    const strippedVoice: LevelExamSubmissionRecord['voiceRecordings'] = {};
    for (const [qId, meta] of Object.entries(record.voiceRecordings)) {
      strippedVoice[qId] = {
        mimeType: meta.mimeType,
        durationSec: meta.durationSec,
        sizeBytes: meta.sizeBytes,
        sent: meta.sent,
      };
    }
    all[record.stageId] = {
      ...record,
      voiceRecordings: strippedVoice,
    };
    window.localStorage.setItem(examsKey(userId), JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
}

export const STAGE_COMPLETION_MARKERS: Record<StageId, string> = {
  foundation: 'lvl-1-done',
  core: 'lvl-2-done',
  abwab: 'lvl-3-done',
  rules: 'rules-complete',
  advanced: 'lvl-5-done',
};
