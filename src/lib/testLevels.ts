import { ALL_CHAPTERS, CURRICULUM_STAGES, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import type { TestLevelId } from '../types/sarf';

export const TEST_LEVEL_OPTIONS: { id: TestLevelId; label: string; shortLabel: string }[] = [
  { id: 'all', label: 'تمام درجات (سب طلباء)', shortLabel: 'تمام درجات' },
  { id: 'stage-1', label: 'درجہ 1: بنیاد', shortLabel: 'درجہ 1' },
  { id: 'stage-2', label: 'درجہ 2: بنیادی افعال و مشتقات', shortLabel: 'درجہ 2' },
  { id: 'stage-3', label: 'درجہ 3: ابوابِ ثلاثی و رباعی', shortLabel: 'درجہ 3' },
  { id: 'stage-4', label: 'درجہ 4: صرفی قوانین', shortLabel: 'درجہ 4' },
  { id: 'stage-5', label: 'درجہ 5: تعلیلات و غیرِ صحیح', shortLabel: 'درجہ 5' },
];

export function getTestLevelLabel(level: string, short = false): string {
  const found = TEST_LEVEL_OPTIONS.find((l) => l.id === level);
  if (found) return short ? found.shortLabel : found.label;
  return level || 'تمام درجات';
}

export function getStudentLevelId(completedChapters: string[] = []): Exclude<TestLevelId, 'all'> {
  for (let i = 0; i < CURRICULUM_STAGES.length; i++) {
    const stage = CURRICULUM_STAGES[i];
    if (stage.isRulesLevel) {
      if (!completedChapters.includes(RULES_LEVEL_COMPLETE_ID)) {
        return `stage-${i + 1}` as Exclude<TestLevelId, 'all'>;
      }
    } else {
      const chs = ALL_CHAPTERS.filter((c) => c.stage === stage.id);
      if (chs.some((c) => !completedChapters.includes(c.id))) {
        return `stage-${i + 1}` as Exclude<TestLevelId, 'all'>;
      }
    }
  }
  return 'stage-5';
}

export function isStudentEligibleForTest(
  testLevel: string,
  completedChapters: string[] = []
): boolean {
  if (!testLevel || testLevel === 'all') return true;
  return getStudentLevelId(completedChapters) === testLevel;
}

export function formatDeadlineUrdu(deadlineIso: string): string {
  if (!deadlineIso) return '—';
  const d = new Date(deadlineIso);
  if (Number.isNaN(d.getTime())) return deadlineIso;
  try {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString('en-US');
  }
}

export function formatDateUrdu(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  try {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function isTestPastDeadline(deadlineIso: string): boolean {
  if (!deadlineIso) return false;
  const d = new Date(deadlineIso);
  if (Number.isNaN(d.getTime())) return false;
  return Date.now() > d.getTime();
}

export function getDefaultDeadlineInput(daysAhead = 3): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(23, 59, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getTodayInputDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toDatetimeLocalValue(iso: string): string {
  if (!iso) return getDefaultDeadlineInput(3);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return getDefaultDeadlineInput(3);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
