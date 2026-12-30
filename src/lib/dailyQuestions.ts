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
 * Parse YYYY-MM-DD in local calendar time to avoid UTC offset shifts.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number(n));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

/**
 * Competition week runs Monday 00:00:00 through Sunday 23:59:59 (local time).
 * Returns the YYYY-MM-DD key of that week's Monday.
 */
export function getWeekStartDateKey(date: Date = new Date()): string {
  const day = date.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - diffToMonday);
  return getLocalDateKey(monday);
}

/**
 * Weekly Top 3 positions are shown every Saturday from 23:55 (11:55 PM)
 * through Sunday 23:59:59 (ending Sunday night at 12:00 AM midnight).
 */
export function isLeaderBoardRevealWindow(now: Date = new Date()): boolean {
  const day = now.getDay(); // 0=Sun, 6=Sat
  if (day === 0) return true;
  if (day === 6) {
    return now.getHours() * 60 + now.getMinutes() >= 23 * 60 + 55;
  }
  return false;
}

export function getNextRevealCountdown(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const day = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysUntilSaturday = (6 - day + 7) % 7;
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilSaturday,
    23,
    55,
    0,
    0
  );
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 7);
  }
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

/**
 * Live time remaining until next Monday 00:00:00 Pakistan time (Asia/Karachi).
 * Always counts strictly forward to the upcoming Monday midnight in PKT.
 */
export function getNextMondayKarachiCountdown(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Karachi',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const year = Number(get('year'));
    const month = Number(get('month'));
    const day = Number(get('day'));
    const rawHour = Number(get('hour'));
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number(get('minute'));
    const second = Number(get('second'));
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dayOfWeek = weekdayMap[get('weekday')] ?? 0;
    const daysUntilNextMonday = dayOfWeek === 1 ? 7 : (8 - dayOfWeek) % 7;

    const karachiNowPseudoUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    const karachiNextMondayPseudoUtc = Date.UTC(
      year,
      month - 1,
      day + daysUntilNextMonday,
      0,
      0,
      0
    );
    const totalSec = Math.max(
      0,
      Math.floor((karachiNextMondayPseudoUtc - karachiNowPseudoUtc) / 1000)
    );
    return {
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    };
  } catch {
    // Fallback fixed UTC+5 (Asia/Karachi has no DST)
    const offsetMs = 5 * 3600 * 1000;
    const pkt = new Date(now.getTime() + offsetMs);
    const dayOfWeek = pkt.getUTCDay();
    const daysUntilNextMonday = dayOfWeek === 1 ? 7 : (8 - dayOfWeek) % 7;
    const targetUtc = Date.UTC(
      pkt.getUTCFullYear(),
      pkt.getUTCMonth(),
      pkt.getUTCDate() + daysUntilNextMonday,
      0,
      0,
      0
    );
    const totalSec = Math.max(0, Math.floor((targetUtc - pkt.getTime()) / 1000));
    return {
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    };
  }
}

/**
 * Live time remaining until the next Saturday 23:55:00 Pakistan time (Asia/Karachi).
 * Matches the weekly position announcement schedule (Sat 11:55 PM PKT).
 */
export function getNextSaturdayAnnouncementCountdown(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Karachi',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const year = Number(get('year'));
    const month = Number(get('month'));
    const day = Number(get('day'));
    const rawHour = Number(get('hour'));
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number(get('minute'));
    const second = Number(get('second'));
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dayOfWeek = weekdayMap[get('weekday')] ?? 0;
    let daysUntilSaturday = (6 - dayOfWeek + 7) % 7;

    const karachiNowPseudoUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    let karachiTargetPseudoUtc = Date.UTC(
      year,
      month - 1,
      day + daysUntilSaturday,
      23,
      55,
      0
    );
    if (karachiTargetPseudoUtc <= karachiNowPseudoUtc) {
      daysUntilSaturday += 7;
      karachiTargetPseudoUtc = Date.UTC(
        year,
        month - 1,
        day + daysUntilSaturday,
        23,
        55,
        0
      );
    }

    const totalSec = Math.max(
      0,
      Math.floor((karachiTargetPseudoUtc - karachiNowPseudoUtc) / 1000)
    );
    return {
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    };
  } catch {
    // Fallback fixed UTC+5 (Asia/Karachi has no DST)
    const offsetMs = 5 * 3600 * 1000;
    const pkt = new Date(now.getTime() + offsetMs);
    const dayOfWeek = pkt.getUTCDay();
    let daysUntilSaturday = (6 - dayOfWeek + 7) % 7;
    let targetUtc = Date.UTC(
      pkt.getUTCFullYear(),
      pkt.getUTCMonth(),
      pkt.getUTCDate() + daysUntilSaturday,
      23,
      55,
      0
    );
    if (targetUtc <= pkt.getTime()) {
      daysUntilSaturday += 7;
      targetUtc = Date.UTC(
        pkt.getUTCFullYear(),
        pkt.getUTCMonth(),
        pkt.getUTCDate() + daysUntilSaturday,
        23,
        55,
        0
      );
    }
    const totalSec = Math.max(0, Math.floor((targetUtc - pkt.getTime()) / 1000));
    return {
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    };
  }
}

const DIACRITICS_AND_MARKS_RE = /[\u064B-\u065F\u0670\u0640«»()[\]؟،۔:\s/·—\-]/g;
const HAS_TASHKEEL_RE = /[\u064B-\u065F\u0670]/;
const ATAYNA_MNEMONIC_RE = /اتين|انيت/;

function normalizeQuizText(value: string): string {
  return String(value || '')
    .replace(DIACRITICS_AND_MARKS_RE, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ىیيئ]/g, 'ي')
    .trim();
}

function normalizeWords(value: string, keepTashkeel = false): string[] {
  const withoutMarks = String(value || '').replace(
    keepTashkeel ? /\u0640/g : /[\u064B-\u065F\u0670\u0640]/g,
    ''
  );
  return withoutMarks
    .replace(/[«»()[\]؟،۔:\s/·—\-]+/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ىیيئ]/g, 'ي')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
}

function wordMatchesAnswer(source: string, correctAns: string): boolean {
  const ansWords = normalizeWords(correctAns, false);
  if (ansWords.length !== 1) return false;
  const bothVocalized = HAS_TASHKEEL_RE.test(source) && HAS_TASHKEEL_RE.test(correctAns);
  if (bothVocalized) {
    const srcVoc = normalizeWords(source, true);
    const ansVoc = normalizeWords(correctAns, true);
    return ansVoc.length === 1 && srcVoc.includes(ansVoc[0]);
  }
  const srcPlain = normalizeWords(source, false);
  return ansWords[0].length >= 1 && srcPlain.includes(ansWords[0]);
}

function containsCompactSequenceLeak(surface: string, correctAns: string): boolean {
  const normAns = normalizeQuizText(correctAns);
  if (normAns.length < 4) return false;

  const bothVocalized = HAS_TASHKEEL_RE.test(surface) && HAS_TASHKEEL_RE.test(correctAns);
  if (bothVocalized) {
    // Check word-level vocalized match or exact vocalized sequence
    const srcWordsVoc = normalizeWords(surface, true);
    const ansWordsVoc = normalizeWords(correctAns, true);
    if (ansWordsVoc.length === 1 && srcWordsVoc.includes(ansWordsVoc[0])) {
      return true;
    }
    if (ansWordsVoc.length >= 2 && srcWordsVoc.join(' ').includes(ansWordsVoc.join(' '))) {
      return true;
    }
    // Check if an unvocalized stem word still matches compact answer sequence
    const unvocalizedTokens = String(surface || '')
      .replace(/[«»()[\]؟،۔:\s/·—\-]+/g, ' ')
      .split(/\s+/)
      .filter((tok) => tok && !HAS_TASHKEEL_RE.test(tok));
    return unvocalizedTokens.some((tok) => normalizeQuizText(tok).includes(normAns));
  }

  const normSurf = normalizeQuizText(surface);
  return normSurf.includes(normAns);
}

/**
 * Checks whether a question stem, topic, or Arabic display prompt leaks its
 * correct answer (including mnemonic words like اتین / أنيت whose letters spell the answer)
 * before the student responds.
 */
export function hasDailyQuestionAnswerLeak(q: SarfQuizQuestion): boolean {
  const correctAns = q.options?.[q.correctIndex] ?? '';
  const normAns = normalizeQuizText(correctAns);
  if (!normAns) return true;

  // 0) Reject mnemonic اتین / أنيت anywhere in pre-answer surfaces (stem, topic, arabic)
  const preAnswerText = `${q.topic || ''} ${q.arabic || ''} ${q.question || ''}`;
  if (ATAYNA_MNEMONIC_RE.test(normalizeQuizText(preAnswerText))) {
    return true;
  }

  // 1) Check topic and Arabic display prompt
  if (q.topic && containsCompactSequenceLeak(q.topic, correctAns)) {
    return true;
  }
  if (q.arabic) {
    const bothVocalized = HAS_TASHKEEL_RE.test(q.arabic) && HAS_TASHKEEL_RE.test(correctAns);
    if (bothVocalized) {
      const arVoc = normalizeWords(q.arabic, true).join(' ');
      const ansVoc = normalizeWords(correctAns, true).join(' ');
      if (arVoc === ansVoc || wordMatchesAnswer(q.arabic, correctAns)) return true;
    } else {
      const normAr = normalizeQuizText(q.arabic);
      if (normAr === normAns || wordMatchesAnswer(q.arabic, correctAns)) return true;
    }
  }

  // 2) Check question stem for parenthetical leaks like "(أ، ت، ي، ن)" matching the answer
  const parenMatches = q.question.match(/\(([^)]+)\)/g) || [];
  for (const seg of parenMatches) {
    const normSeg = normalizeQuizText(seg);
    if (normSeg && (normSeg === normAns || (normAns.length >= 3 && normSeg.includes(normAns)))) {
      return true;
    }
  }

  // 3) Check if stem contains compact answer sequence / exact answer word or phrase
  if (containsCompactSequenceLeak(q.question, correctAns)) {
    return true;
  }

  const ansWords = normalizeWords(correctAns, false);
  if (ansWords.length >= 2) {
    const joinedStem = normalizeWords(q.question, false).join(' ');
    const joinedAns = ansWords.join(' ');
    if (joinedAns.length >= 4 && joinedStem.includes(joinedAns)) {
      return true;
    }
  } else if (ansWords.length === 1 && ansWords[0].length >= 4 && wordMatchesAnswer(q.question, correctAns)) {
    return true;
  }

  return false;
}

/**
 * Strips any leaked parenthetical answer hints, mnemonic اتین/أنيت words, or
 * answer-revealing Arabic prompts before rendering.
 */
export function sanitizeDailyQuestion(q: SarfQuizQuestion): SarfQuizQuestion {
  const correctAns = q.options?.[q.correctIndex] ?? '';
  const normAns = normalizeQuizText(correctAns);

  let cleanQuestion = q.question
    .replace(/\s*\(([^)]+)\)/g, (full, inner: string) => {
      const normInner = normalizeQuizText(inner);
      if (
        normInner &&
        ((normAns && (normInner === normAns || normInner.includes(normAns))) ||
          ATAYNA_MNEMONIC_RE.test(normInner))
      ) {
        return '';
      }
      return full;
    })
    .replace(/(?:حروفِ\s*)?(?:ا|أ|إ|آ)?[\u064B-\u065F]*ت[\u064B-\u065F]*(?:ی|ي|ئ)[\u064B-\u065F]*ن[\u064B-\u065F]*/gu, (m) =>
      ATAYNA_MNEMONIC_RE.test(normalizeQuizText(m)) ? '' : m
    )
    .replace(/أ[\u064B-\u065F]*ن[\u064B-\u065F]*(?:ی|ي|ئ)[\u064B-\u065F]*ت[\u064B-\u065F]*/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Strip trailing leaked "= answer" or ": answer" if accidentally embedded in stem
  if (normAns.length >= 3) {
    cleanQuestion = cleanQuestion.replace(/\s*[:=]\s*[^؟?]+([؟?]?)$/u, '$1').trim();
  }

  let cleanArabic = q.arabic;
  if (cleanArabic) {
    const bothVocalized = HAS_TASHKEEL_RE.test(cleanArabic) && HAS_TASHKEEL_RE.test(correctAns);
    const matches = bothVocalized
      ? normalizeWords(cleanArabic, true).join(' ') === normalizeWords(correctAns, true).join(' ') ||
        wordMatchesAnswer(cleanArabic, correctAns)
      : normalizeQuizText(cleanArabic) === normAns || wordMatchesAnswer(cleanArabic, correctAns);
    if (matches || ATAYNA_MNEMONIC_RE.test(normalizeQuizText(cleanArabic))) {
      cleanArabic = undefined;
    }
  }

  return {
    ...q,
    question: cleanQuestion,
    arabic: cleanArabic,
  };
}

export const SAFE_DAILY_QUIZ_BANK: SarfQuizQuestion[] = SARF_QUIZ_BANK
  .map(sanitizeDailyQuestion)
  .filter((q) => !hasDailyQuestionAnswerLeak(q));

/**
 * Deterministic shuffle order over the validated daily bank so each calendar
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

const STABLE_POOL_ORDER = buildStableOrder(SAFE_DAILY_QUIZ_BANK.length);

export function getDailyQuestionsForDate(date: Date = new Date()): SarfQuizQuestion[] {
  const pool = SAFE_DAILY_QUIZ_BANK;
  const total = pool.length;
  if (total <= DAILY_QUESTIONS_COUNT) return [...pool];

  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
  const startOffset = (dayNumber * DAILY_QUESTIONS_COUNT) % total;
  const picked: SarfQuizQuestion[] = [];
  for (let i = 0; i < DAILY_QUESTIONS_COUNT; i += 1) {
    const poolIdx = STABLE_POOL_ORDER[(startOffset + i) % total];
    picked.push(pool[poolIdx]);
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
        const cleanAnswers: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed.answers)) {
          if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3) {
            cleanAnswers[k] = v;
          }
        }
        return {
          dateKey,
          answers: cleanAnswers,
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
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return getLocalDateKey(date);
  }
}
