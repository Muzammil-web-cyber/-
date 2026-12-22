export type MistakeSource = 'chapter' | 'rules' | 'conjugator';

export interface MistakeEntry {
  id: string;
  source: MistakeSource;
  sourceTitle: string;
  question: string;
  arabicPrompt?: string;
  yourAnswer: string;
  correctAnswer: string;
  explanation?: string;
  options?: string[];
  correctOptionIndex?: number;
  createdAt: number;
  reviewCount: number;
}

function storageKey(userId?: string | null): string {
  return `maktab-sarf-mistakes:${userId || 'guest'}`;
}

export function loadMistakes(userId?: string | null): MistakeEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMistakes(userId: string | null | undefined, items: MistakeEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(items.slice(0, 120)));
    window.dispatchEvent(new CustomEvent('maktab-mistakes-updated'));
  } catch {
    // Ignore storage quota errors
  }
}

export function addMistake(
  userId: string | null | undefined,
  entry: Omit<MistakeEntry, 'createdAt' | 'reviewCount'>,
): void {
  const list = loadMistakes(userId);
  const existingIdx = list.findIndex((item) => item.id === entry.id);
  const updated: MistakeEntry = {
    ...entry,
    createdAt: Date.now(),
    reviewCount: existingIdx >= 0 ? list[existingIdx].reviewCount : 0,
  };
  if (existingIdx >= 0) {
    list.splice(existingIdx, 1);
  }
  list.unshift(updated);
  saveMistakes(userId, list);
}

export function removeMistake(userId: string | null | undefined, id: string): MistakeEntry[] {
  const next = loadMistakes(userId).filter((item) => item.id !== id);
  saveMistakes(userId, next);
  return next;
}

export function incrementMistakeReview(
  userId: string | null | undefined,
  id: string,
): MistakeEntry[] {
  const next = loadMistakes(userId).map((item) =>
    item.id === id ? { ...item, reviewCount: item.reviewCount + 1 } : item,
  );
  saveMistakes(userId, next);
  return next;
}

export function clearMistakes(userId?: string | null): void {
  saveMistakes(userId, []);
}
