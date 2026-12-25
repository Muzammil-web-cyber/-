import { SARF_QUIZ_BANK, type SarfQuizQuestion } from '../data/quizBank';
import type { DailyQuizAttempt } from '../types/sarf';

export const DAILY_QUESTIONS_COUNT = 5;
export const DAILY_CORRECT_COINS = 5;
export const DAILY_WRONG_PENALTY = 1;

export interface DailyQuestionsDraft {
  dateKey: string;
  answers: Record<string, number>; // questionId -> selectedOptionIndex
  currentIndex: number;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeeklyCutoffDateKey(days: number = 7, now: Date = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - (days - 1));
  return getLocalDateKey(d);
}

/**
 * Deterministic shuffle order over the full SARF_QUIZ_BANK so each calendar
 * day gets 5 fresh questions without repeating until the full bank cycles.
 */
function buildStableOrder(total: number): number[] {
  const indices = Array.from({ length: total }, (_, i) => i);
  // Deterministic Fisher-Yates using fixed LCG seed
  let seed = 20261225;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let i = total - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

const STABLE_POOL_ORDER = buildStableOrder(SARF_QUIZ_BANK.length);

export function getDailyQuestionsForDate(date: Date = new Date()): SarfQuizQuestion[] {
  const total = SARF_QUIZ_BANK.length;
  if (total <= DAILY_QUESTIONS_COUNT) return [...SARF_QUIZ_BANK];

  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
  const startOffset = (dayNumber * DAILY_QUESTIONS_COUNT) % total;
  const picked: SarfQuizQuestion[] = [];
  for (let i = 0; i < DAILY_QUESTIONS_COUNT; i += 1) {
    const poolIdx = STABLE_POOL_ORDER[(startOffset + i) % total];
    picked.push(SARF_QUIZ_BANK[poolIdx]);
  }
  return picked;
}

export function computeDailyCoins(correctCount: number, wrongCount: number): number {
  return correctCount * DAILY_CORRECT_COINS - wrongCount * DAILY_WRONG_PENALTY;
}

function draftKey(uid: string | undefined, dateKey: string): string {
  return `maktab_daily_q_draft_${uid || 'guest'}_${dateKey}`;
}

function doneKey(uid: string | undefined, dateKey: string): string {
  return `maktab_daily_q_done_${uid || 'guest'}_${dateKey}`;
}

function hidePopupKey(uid: string | undefined, dateKey: string): string {
  return `maktab_daily_q_hide_${uid || 'guest'}_${dateKey}`;
}

export function loadDailyDraft(
  uid: string | undefined,
  dateKey: string
): DailyQuestionsDraft {
  try {
    const raw = localStorage.getItem(draftKey(uid, dateKey));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuestionsDraft>;
      if (parsed.dateKey === dateKey && parsed.answers && typeof parsed.answers === 'object') {
        return {
          dateKey,
          answers: parsed.answers,
          currentIndex:
            typeof parsed.currentIndex === 'number'
              ? Math.max(0, Math.min(DAILY_QUESTIONS_COUNT - 1, parsed.currentIndex))
              : 0,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { dateKey, answers: {}, currentIndex: 0 };
}

export function saveDailyDraft(
  uid: string | undefined,
  draft: DailyQuestionsDraft
): void {
  try {
    localStorage.setItem(draftKey(uid, draft.dateKey), JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export function clearDailyDraft(uid: string | undefined, dateKey: string): void {
  try {
    localStorage.removeItem(draftKey(uid, dateKey));
  } catch {
    // ignore storage errors
  }
}

export function loadLocalDailyAttempt(
  uid: string | undefined,
  dateKey: string
): DailyQuizAttempt | null {
  try {
    const raw = localStorage.getItem(doneKey(uid, dateKey));
    if (raw) {
      return JSON.parse(raw) as DailyQuizAttempt;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveLocalDailyAttempt(
  uid: string | undefined,
  attempt: DailyQuizAttempt
): void {
  try {
    localStorage.setItem(doneKey(uid, attempt.dateKey), JSON.stringify(attempt));
    window.dispatchEvent(new Event('maktab-daily-questions-updated'));
  } catch {
    // ignore storage errors
  }
}

export function isDailyPopupHiddenToday(
  uid: string | undefined,
  dateKey: string
): boolean {
  try {
    return localStorage.getItem(hidePopupKey(uid, dateKey)) === '1';
  } catch {
    return false;
  }
}

export function hideDailyPopupToday(uid: string | undefined, dateKey: string): void {
  try {
    localStorage.setItem(hidePopupKey(uid, dateKey), '1');
  } catch {
    // ignore storage errors
  }
}

export function formatUrduDateLabel(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ur-PK', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return getLocalDateKey(date);
  }
}
