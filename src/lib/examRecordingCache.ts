import type { LevelExamSubmissionRecord } from '../types/levels';

const DB_NAME = 'maktab_sarf_exam_cache';
const STORE_NAME = 'pending_exams';
const DB_VERSION = 1;
const LS_FALLBACK_PREFIX = 'maktab_v2_pending_exam_';

function pendingKey(userId: string | undefined, stageId: string): string {
  return `${userId || 'guest'}__${stageId}`;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function savePendingExamCache(
  userId: string | undefined,
  record: LevelExamSubmissionRecord
): Promise<void> {
  const key = pendingKey(userId, record.stageId);
  const db = await openCacheDb();
  if (db) {
    const saved = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    db.close();
    if (saved) return;
  }

  // Fallback to localStorage if IndexedDB is unavailable
  try {
    window.localStorage.setItem(`${LS_FALLBACK_PREFIX}${key}`, JSON.stringify(record));
  } catch {
    // ignore quota errors on fallback
  }
}

export async function loadPendingExamCache(
  userId: string | undefined,
  stageId: string
): Promise<LevelExamSubmissionRecord | null> {
  const key = pendingKey(userId, stageId);
  const db = await openCacheDb();
  if (db) {
    const item = await new Promise<LevelExamSubmissionRecord | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve((req.result as LevelExamSubmissionRecord) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    db.close();
    if (item) return item;
  }

  try {
    const raw = window.localStorage.getItem(`${LS_FALLBACK_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as LevelExamSubmissionRecord;
  } catch {
    return null;
  }
}

export async function clearPendingExamCache(
  userId: string | undefined,
  stageId: string
): Promise<void> {
  const key = pendingKey(userId, stageId);
  const db = await openCacheDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }

  try {
    window.localStorage.removeItem(`${LS_FALLBACK_PREFIX}${key}`);
  } catch {
    // ignore
  }
}
