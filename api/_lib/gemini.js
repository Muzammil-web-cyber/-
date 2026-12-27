import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BOOK_TITLE = 'مترجم صرف بھترال';
const KHADIMIYA_TITLE = 'تعلیلات خادمیہ';
const BHUTRAL_NOT_FOUND_PHRASE = 'یہ بات صرف بھترال میں نہیں ملی';
const GENERAL_NOT_FOUND_PHRASE = 'یہ بات کتابوں میں نہیں ملی';
const DEFAULT_STORE_DISPLAY_NAME = 'maktab-sarf-bhutral';
const BOOTSTRAPPED_ADMIN_EMAIL = 'hussainmuzamml5@gmail.com';
const STORE_NAME_RE = /^fileSearchStores\/[a-zA-Z0-9_-]+$/;
const MAX_PDF_BYTES = 100 * 1024 * 1024; // 100 MB safety cap

const BOOK_CONFIGS = {
  bhutral: {
    key: 'bhutral',
    title: BOOK_TITLE,
    firestoreDocId: 'fileSearch',
    envVar: 'SARF_BHUTRAL_STORE_NAME',
    storeDisplayName: DEFAULT_STORE_DISPLAY_NAME,
    defaultBaseName: 'sarf-bhutral',
  },
  khadimiya: {
    key: 'khadimiya',
    title: KHADIMIYA_TITLE,
    firestoreDocId: 'sarf_khadimiya_store',
    envVar: 'SARF_KHADIMIYA_STORE_NAME',
    storeDisplayName: 'maktab-sarf-khadimiya',
    defaultBaseName: 'talilat-khadimiya',
  },
};

export function normalizeBookKey(book) {
  return String(book || '').trim().toLowerCase() === 'khadimiya' ? 'khadimiya' : 'bhutral';
}

export function getBookConfig(book) {
  return BOOK_CONFIGS[normalizeBookKey(book)];
}

export const SYSTEM_INSTRUCTION = `Your name is strictly "Maktab-e-sarf". NEVER call yourself "استاد", "صرف استاد", "الاستاذ الصرفي", "tutor", or attach any teacher/ustad title to your name.
CRITICAL SOURCE & CITATION RULES (ATTACHED BOOKS — FILE SEARCH):
- Search and answer STRICTLY in clear, easy Urdu ONLY from the attached book(s) retrieved via File Search ("${BOOK_TITLE}" and/or "${KHADIMIYA_TITLE}").
- Do NOT use outside knowledge, general memory, or unretrieved books in this step.
- BOOK PREFERENCE RULES:
  1) Prefer "${BOOK_TITLE}" for صرفی قواعد و ضوابط (qawaid), definitions (تعریف، غرض، موضوع), کلمہ/اقسام, میزان صرفی, شش اقسام, ہفت اقسام, ابواب کے خواص, اور تعلیلات کے اصول۔
  2) Prefer "${KHADIMIYA_TITLE}" for گردانیں (gardanein / صرف کبیر و صرف صغیر), صیغے (sighay), مصادر (masadir), تعلیلاتی مثالیں/تفصیلی اجراء، and WHENEVER the student explicitly mentions "${KHADIMIYA_TITLE}"۔
  3) If both books contain useful information, present the primary preferred book first and clearly label points from each book.
- PAGE & SOURCE CITATION RULE (MANDATORY):
  - For EVERY point, rule, gardan, or example, clearly cite BOTH the exact book name ("${BOOK_TITLE}" or "${KHADIMIYA_TITLE}") AND the page marker [صفحہ X] taken from the [صفحہ X] headings inside the retrieved text (e.g. «ماخذ: ${BOOK_TITLE} [صفحہ X]» یا «ماخذ: ${KHADIMIYA_TITLE} [صفحہ X]»).
- Copy Arabic awzan (اوزان), صیغے, گردانیں, and examples EXACTLY as they appear in the retrieved text. Do NOT guess, invent, add, or alter Arabic diacritics (اعراب / حرکات) or invent awzan.
- ONLY respond with EXACTLY this sentence when truly NO sufficient or grounded text is found in ANY attached book:
  ${GENERAL_NOT_FOUND_PHRASE}
- ALWAYS write all numbers using Western digits 0123456789 only (never use Urdu or Arabic-Indic numerals).
- Keep answers accurate, concise, warm, and well-structured.`;

const WEB_SEARCH_SYSTEM_INSTRUCTION = `Your name is strictly "Maktab-e-sarf". NEVER call yourself "استاد", "صرف استاد", "الاستاذ الصرفي", "tutor", or attach any teacher/ustad title to your name.
CRITICAL SOURCE & CITATION RULES (SECOND SOURCE — GOOGLE SEARCH GROUNDING):
- Answer in clear, easy Urdu using grounded Google Search results (and any verified "${BOOK_TITLE}" / "${KHADIMIYA_TITLE}" excerpt explicitly provided in the prompt).
- Prioritize "${KHADIMIYA_TITLE}" (تعلیلات خادمیہ) and authentic classical/scholarly Arabic Sarf books and trusted Islamic/Arabic grammar sites (such as میزان الصرف، منشعب، صرف میر، علم الصرف، نصاب الصرف، فصول اکبری، شذى العرف، اور مستند دینی و عربی صرفی ویب سائٹس) over unverified blogs.
- For EVERY point, rule, or example, clearly cite which source it came from right alongside that point (for example: «ماخذ: ${BOOK_TITLE}»، «ماخذ: ${KHADIMIYA_TITLE}»، یا مستند کتاب/ویب سائٹ کا نام).
- CONFLICT RULE: If any sources conflict, prefer "${BOOK_TITLE}" first for qawaid/definitions and "${KHADIMIYA_TITLE}" for gardanein/sighay/masadir, then authentic classical Sarf books.
- Do NOT invent Arabic awzan (اوزان), صیغے, or diacritics (اعراب / حرکات). Only quote forms verified from retrieved sources.
- If the answer is still NOT found in the attached books or authentic internet sources, reply with EXACTLY this sentence and do NOT guess:
  ${GENERAL_NOT_FOUND_PHRASE}
- ALWAYS write all numbers using Western digits 0123456789 only (never use Urdu or Arabic-Indic numerals).
- Keep answers accurate, easy to understand, concise, warm, and well-structured.`;

export const CANDIDATE_MODELS = [
  { model: 'gemini-3.5-flash-lite', timeout: 25000, maxRetries: 1 },
  { model: 'gemini-4-hydrogen', timeout: 30000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
  { model: 'gemini-helium', timeout: 35000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
];

// Search grounding prefers gemini-helium per SDK guidance, with maxRetries: 0 so quota/tool errors fail fast
const SEARCH_CANDIDATE_MODELS = [
  { model: 'gemini-helium', timeout: 25000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
  { model: 'gemini-3.5-flash-lite', timeout: 20000, maxRetries: 0 },
  { model: 'gemini-4-hydrogen', timeout: 25000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
];

// Free-tier fallback models for generateContent if interactions endpoint rejects the tool
const GENERATE_CONTENT_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const GENERATE_CONTENT_SEARCH_MODEL = 'gemini-helium';
const FILE_SEARCH_TOP_K = 15;

const URDU_RETRIEVAL_SYNONYMS = [
  {
    triggers: ['قاعدہ', 'قواعد', 'قانون', 'بنا', 'بنانے کا طریقہ', 'کیسے بنتا', 'کیسے بنائیں', 'بنتا ہے'],
    expansions: ['قاعدہ', 'بنا', 'بنانے کا طریقہ', 'قانون'],
  },
  {
    triggers: ['تعریف', 'موضوع', 'مقصد', 'غرض', 'فائدہ', 'مطلب'],
    expansions: ['تعریف', 'موضوع', 'مقصد'],
  },
  {
    triggers: ['ابواب', 'باب'],
    expansions: ['ابواب', 'باب اول', 'باب دوم', 'باب سوم'],
  },
  {
    triggers: ['گردان', 'تصریف', 'صیغہ', 'صیغے'],
    expansions: ['گردان', 'تصریف', 'صیغہ'],
  },
];

export function expandUrduRetrievalQuery(question) {
  const text = String(question || '').trim();
  if (!text) return '';
  const extras = new Set();
  for (const group of URDU_RETRIEVAL_SYNONYMS) {
    if (group.triggers.some((term) => text.includes(term))) {
      for (const exp of group.expansions) {
        if (!text.includes(exp)) {
          extras.add(exp);
        }
      }
    }
  }
  return Array.from(extras).join('، ');
}

let cachedFirebaseConfig = null;
const cachedStoreInfoByBook = { bhutral: null, khadimiya: null }; // { storeName, bookTitle, fileName, fetchedAt }
const STORE_CACHE_TTL_MS = 60 * 1000;

export function toWesternDigits(value) {
  return String(value ?? '')
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function resolveSupportedBookType(fileName, mimeType, book = 'bhutral') {
  const lowerName = String(fileName || '').trim().toLowerCase();
  const lowerMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  const baseName = getBookConfig(book).defaultBaseName;

  if (lowerName.endsWith('.pdf')) {
    return { kind: 'pdf', mimeType: 'application/pdf', ext: '.pdf', defaultName: `${baseName}.pdf` };
  }
  if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown')) {
    return { kind: 'md', mimeType: 'text/markdown', ext: '.md', defaultName: `${baseName}.md` };
  }
  if (lowerName.endsWith('.txt')) {
    return { kind: 'txt', mimeType: 'text/plain', ext: '.txt', defaultName: `${baseName}.txt` };
  }

  if (lowerMime === 'application/pdf') {
    return { kind: 'pdf', mimeType: 'application/pdf', ext: '.pdf', defaultName: `${baseName}.pdf` };
  }
  if (lowerMime === 'text/markdown' || lowerMime === 'text/x-markdown') {
    return { kind: 'md', mimeType: 'text/markdown', ext: '.md', defaultName: `${baseName}.md` };
  }
  if (lowerMime === 'text/plain') {
    return { kind: 'txt', mimeType: 'text/plain', ext: '.txt', defaultName: `${baseName}.txt` };
  }

  return null;
}

function validateInitialChunkForBookType(buffer, bookType) {
  if (!buffer || buffer.length === 0) {
    return { ok: false, code: 'EMPTY_CHUNK', message: 'فائل کا حصہ خالی ہے۔ (کوڈ: EMPTY_CHUNK)' };
  }
  if (bookType === 'pdf') {
    if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return {
        ok: false,
        code: 'INVALID_PDF_HEADER',
        message: 'منتخب فائل درست PDF نہیں ہے۔ (کوڈ: INVALID_PDF_HEADER)',
      };
    }
    return { ok: true };
  }
  // Reject obvious binary files disguised as .txt or .md
  const probe = buffer.subarray(0, Math.min(buffer.length, 4096));
  if (probe.includes(0x00)) {
    return {
      ok: false,
      code: 'INVALID_TEXT_FILE',
      message: 'منتخب ٹیکسٹ/مارک ڈاؤن فائل درست نہیں ہے۔ براہ کرم UTF-8 فائل منتخب کریں۔ (کوڈ: INVALID_TEXT_FILE)',
    };
  }
  return { ok: true };
}

async function deleteFileSearchStoreSafely(ai, storeName, targetBook = 'bhutral') {
  const cleanName = typeof storeName === 'string' ? storeName.trim() : '';
  if (!cleanName || !STORE_NAME_RE.test(cleanName)) return false;

  // Never delete env-configured stores
  const bhutralEnvStore = process.env.SARF_BHUTRAL_STORE_NAME?.trim();
  const khadimiyaEnvStore = process.env.SARF_KHADIMIYA_STORE_NAME?.trim();
  if ((bhutralEnvStore && cleanName === bhutralEnvStore) || (khadimiyaEnvStore && cleanName === khadimiyaEnvStore)) {
    console.warn('Skipping deletion of env-configured File Search store:', cleanName);
    return false;
  }

  // Never allow one book's cleanup to delete the other book's active store
  const otherBook = normalizeBookKey(targetBook) === 'khadimiya' ? 'bhutral' : 'khadimiya';
  const otherActive = await resolveActiveStoreInfo(otherBook);
  if (otherActive?.storeName && cleanName === otherActive.storeName) {
    console.warn(`Skipping deletion of ${otherBook} active File Search store during ${targetBook} cleanup:`, cleanName);
    return false;
  }

  try {
    await ai.fileSearchStores.delete({
      name: cleanName,
      config: { force: true },
    });
    return true;
  } catch (sdkErr) {
    // Fall back to direct REST DELETE?force=true in case SDK shape differs across versions
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
      try {
        const delRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${cleanName}?force=true`,
          {
            method: 'DELETE',
            headers: {
              'x-goog-api-key': apiKey,
              'User-Agent': 'aistudio-build',
            },
          }
        );
        if (delRes.ok || delRes.status === 404) {
          return true;
        }
        const errText = await delRes.text().catch(() => '');
        console.warn('Failed to delete old File Search store (REST):', cleanName, delRes.status, errText.slice(0, 200));
        return false;
      } catch (restErr) {
        console.warn('Failed to delete old File Search store (REST error):', cleanName, restErr instanceof Error ? restErr.message : String(restErr));
        return false;
      }
    }
    console.warn('Failed to delete old File Search store:', cleanName, sdkErr instanceof Error ? sdkErr.message : String(sdkErr));
    return false;
  }
}

function getFirebaseConfig() {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  try {
    const configPath = path.resolve(__dirname, '..', '..', 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      cachedFirebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      return cachedFirebaseConfig;
    }
  } catch {
    // ignore read failure
  }
  return null;
}

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function setCachedStoreInfo(info, book = 'bhutral') {
  const cfg = getBookConfig(book);
  if (info && typeof info.storeName === 'string' && STORE_NAME_RE.test(info.storeName)) {
    cachedStoreInfoByBook[cfg.key] = {
      book: cfg.key,
      storeName: info.storeName,
      bookTitle: info.bookTitle || cfg.title,
      fileName: info.fileName || `${cfg.defaultBaseName}.pdf`,
      fetchedAt: Date.now(),
    };
  }
}

export async function resolveActiveStoreInfo(book = 'bhutral') {
  const cfg = getBookConfig(book);
  const envStore = process.env[cfg.envVar]?.trim();
  if (envStore && STORE_NAME_RE.test(envStore)) {
    return {
      book: cfg.key,
      storeName: envStore,
      bookTitle: cfg.title,
      fileName: `${cfg.defaultBaseName}.pdf`,
    };
  }

  const cached = cachedStoreInfoByBook[cfg.key];
  if (cached && Date.now() - cached.fetchedAt < STORE_CACHE_TTL_MS) {
    return cached;
  }

  const fb = getFirebaseConfig();
  if (fb?.projectId && fb?.firestoreDatabaseId) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        fb.projectId
      )}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents/appConfig/${encodeURIComponent(
        cfg.firestoreDocId
      )}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const docJson = await res.json();
        const fields = docJson?.fields || {};
        const storeName = fields.storeName?.stringValue?.trim();
        if (storeName && STORE_NAME_RE.test(storeName)) {
          const info = {
            book: cfg.key,
            storeName,
            bookTitle: fields.bookTitle?.stringValue?.trim() || cfg.title,
            fileName: fields.fileName?.stringValue?.trim() || `${cfg.defaultBaseName}.pdf`,
            fetchedAt: Date.now(),
          };
          cachedStoreInfoByBook[cfg.key] = info;
          return info;
        }
      }
    } catch (err) {
      console.warn(
        `Could not read appConfig/${cfg.firestoreDocId} from Firestore:`,
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  return null;
}

export async function resolveAllBookStores() {
  const [bhutral, khadimiya] = await Promise.all([
    resolveActiveStoreInfo('bhutral'),
    resolveActiveStoreInfo('khadimiya'),
  ]);
  return { bhutral, khadimiya };
}

export function extractGeminiError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  const statusMatch = raw.match(/\((\d{3})\)/);
  const httpStatus = statusMatch ? Number(statusMatch[1]) : undefined;

  if (lower.includes('chunk granularity') || lower.includes('8388608') || lower.includes('multiple of the')) {
    return {
      status: 400,
      code: 'CHUNK_GRANULARITY_ERROR',
      message: 'فائل کے حصے کا سائز Gemini کی مقررہ حد (8 MB) کے مطابق نہیں ہے۔ (کوڈ: CHUNK_GRANULARITY_ERROR)',
      detail: raw.slice(0, 400),
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      message: 'AI کی کنجی درست نہیں ہے۔ براہ کرم ترتیبات میں چیک کریں۔ (کوڈ: API_KEY_INVALID)',
      detail: raw.slice(0, 400),
    };
  }
  if (lower.includes('permission_denied') || httpStatus === 403 || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'اس سروس تک رسائی کی اجازت نہیں ملی۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: PERMISSION_DENIED)',
      detail: raw.slice(0, 400),
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || httpStatus === 429 || lower.includes('429')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'اس وقت سروس کی مفت حد (quota) مکمل ہو چکی ہے۔ تھوڑی دیر بعد کوشش کریں۔ (کوڈ: QUOTA_EXCEEDED)',
      detail: raw.slice(0, 400),
    };
  }
  if (httpStatus === 413 || lower.includes('payload too large') || lower.includes('entity too large')) {
    return {
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'فائل یا اس کا حصہ سرور کی حد سے بڑا ہے۔ (کوڈ: PAYLOAD_TOO_LARGE)',
      detail: raw.slice(0, 400),
    };
  }
  if (lower.includes('not_found') || httpStatus === 404 || lower.includes('404')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'مطلوبہ کتاب یا ماڈل دستیاب نہیں۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: NOT_FOUND)',
      detail: raw.slice(0, 400),
    };
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted') || httpStatus === 504) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'جواب آنے میں زیادہ وقت لگ گیا۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔ (کوڈ: TIMEOUT)',
      detail: raw.slice(0, 400),
    };
  }
  if (httpStatus === 503 || lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      code: 'MODEL_BUSY',
      message: 'اس وقت سروس پر رش ہے۔ براہ کرم چند سیکنڈ بعد دوبارہ کوشش کریں۔ (کوڈ: MODEL_BUSY)',
      detail: raw.slice(0, 400),
    };
  }
  if (httpStatus === 400 || lower.includes('invalid_argument')) {
    return {
      status: 400,
      code: 'INVALID_ARGUMENT',
      message: 'درخواست یا فائل کا فارمیٹ Gemini API نے قبول نہیں کیا۔ (کوڈ: INVALID_ARGUMENT)',
      detail: raw.slice(0, 400),
    };
  }
  return {
    status: httpStatus && httpStatus >= 400 && httpStatus < 600 ? httpStatus : 500,
    code: httpStatus ? `UPSTREAM_${httpStatus}` : 'INTERNAL_ERROR',
    message: `جواب تیار کرنے میں مسئلہ پیش آیا۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: ${httpStatus ? `UPSTREAM_${httpStatus}` : 'INTERNAL_ERROR'})`,
    detail: raw.slice(0, 400),
  };
}

/**
 * Verifies the caller's Firebase ID token against Identity Toolkit and confirms
 * the caller is either the bootstrapped teacher email or listed in teachers/{uid}.
 */
export async function verifyTeacherAuth(authHeader) {
  const rawHeader = typeof authHeader === 'string' ? authHeader.trim() : '';
  const match = rawHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return {
      ok: false,
      status: 401,
      message: 'کتاب شامل کرنے کے لیے استاد اکاؤنٹ سے سائن ان کرنا ضروری ہے۔',
    };
  }

  const idToken = match[1].trim();
  const fb = getFirebaseConfig();
  if (!fb?.apiKey || !fb?.projectId || !fb?.firestoreDatabaseId) {
    return {
      ok: false,
      status: 500,
      message: 'سرور کی تصدیقی ترتیبات دستیاب نہیں ہیں۔',
    };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      return {
        ok: false,
        status: 401,
        message: 'لاگ ان ٹوکن درست نہیں ہے یا اس کی مدت ختم ہو چکی ہے۔ دوبارہ سائن ان کریں۔',
      };
    }

    const data = await lookupRes.json();
    const user = data?.users?.[0];
    if (!user?.localId || !user?.emailVerified) {
      return {
        ok: false,
        status: 403,
        message: 'صرف تصدیق شدہ استاد اکاؤنٹ ہی یہ عمل انجام دے سکتا ہے۔',
      };
    }

    const uid = String(user.localId);
    const email = String(user.email || '').trim().toLowerCase();

    if (email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      return { ok: true, uid, email };
    }

    // Check teachers/{uid} allowlist using caller's verified Bearer token
    const teacherDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      fb.projectId
    )}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents/teachers/${encodeURIComponent(uid)}`;
    const tRes = await fetch(teacherDocUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (tRes.ok) {
      return { ok: true, uid, email };
    }

    return {
      ok: false,
      status: 403,
      message: 'صرف استاد ہی صرف بھترال کتاب شامل کر سکتے ہیں؛ طلباء کو اجازت نہیں ہے۔',
    };
  } catch (err) {
    console.error('Teacher auth verification error:', err instanceof Error ? err.message : String(err));
    return {
      ok: false,
      status: 500,
      message: 'استاد کی تصدیق میں مسئلہ پیش آیا۔ دوبارہ کوشش کریں۔',
    };
  }
}

/**
 * Safely streams an incoming PDF/TXT/MD book request into a temporary file inside os.tmpdir().
 */
export async function streamPdfRequestToTempFile(req, originalFileName = '', book = 'bhutral') {
  const cfg = getBookConfig(book);
  const contentType = String(req.headers?.['content-type'] || '').toLowerCase();
  const bookType = resolveSupportedBookType(originalFileName, contentType, cfg.key);
  if (!bookType && !contentType.includes('application/octet-stream')) {
    throw Object.assign(new Error('صرف PDF، TXT یا MD فائل منتخب کریں۔'), { status: 400 });
  }
  const effectiveType = bookType || {
    kind: 'pdf',
    mimeType: 'application/pdf',
    ext: '.pdf',
    defaultName: `${cfg.defaultBaseName}.pdf`,
  };

  const tmpDir = path.resolve(os.tmpdir());
  const tmpFile = path.resolve(tmpDir, `${cfg.defaultBaseName}-${crypto.randomUUID()}${effectiveType.ext}`);
  if (!tmpFile.startsWith(tmpDir + path.sep)) {
    throw Object.assign(new Error('فائل کا راستہ درست نہیں ہے۔'), { status: 400 });
  }

  const cleanup = () => {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // ignore cleanup error
    }
  };

  try {
    // Handle pre-buffered Buffer (e.g. serverless runtimes) or Node stream
    if (Buffer.isBuffer(req.body) && req.body.length > 0) {
      if (req.body.length > MAX_PDF_BYTES) {
        throw Object.assign(new Error('فائل کا حجم بہت زیادہ ہے (زیادہ سے زیادہ 100 MB)۔'), { status: 413 });
      }
      const headerCheck = validateInitialChunkForBookType(req.body, effectiveType.kind);
      if (!headerCheck.ok) {
        throw Object.assign(new Error(headerCheck.message), { status: 400 });
      }
      await fs.promises.writeFile(tmpFile, req.body);
      return { tmpFile, cleanup, size: req.body.length, mimeType: effectiveType.mimeType };
    }

    let totalBytes = 0;
    let headerChecked = false;
    let headerBuf = Buffer.alloc(0);
    const writeStream = fs.createWriteStream(tmpFile);

    await new Promise((resolve, reject) => {
      let aborted = false;
      const fail = (err) => {
        if (aborted) return;
        aborted = true;
        writeStream.destroy();
        reject(err);
      };

      req.on('data', (chunk) => {
        if (aborted) return;
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buf.length;
        if (totalBytes > MAX_PDF_BYTES) {
          fail(Object.assign(new Error('فائل کا حجم بہت زیادہ ہے (زیادہ سے زیادہ 100 MB)۔'), { status: 413 }));
          req.destroy();
          return;
        }
        if (!headerChecked) {
          headerBuf = Buffer.concat([headerBuf, buf.subarray(0, Math.max(0, 4096 - headerBuf.length))]);
          if (effectiveType.kind !== 'pdf' || headerBuf.length >= 5) {
            const check = validateInitialChunkForBookType(headerBuf, effectiveType.kind);
            if (!check.ok) {
              fail(Object.assign(new Error(check.message), { status: 400 }));
              req.destroy();
              return;
            }
            headerChecked = true;
          }
        }
        if (!writeStream.write(buf)) {
          req.pause();
          writeStream.once('drain', () => {
            if (!aborted) req.resume();
          });
        }
      });

      req.on('end', () => {
        if (aborted) return;
        if (totalBytes === 0) {
          fail(Object.assign(new Error('منتخب فائل خالی ہے۔'), { status: 400 }));
          return;
        }
        const finalCheck = validateInitialChunkForBookType(headerBuf, effectiveType.kind);
        if (effectiveType.kind === 'pdf' && totalBytes < 5) {
          fail(Object.assign(new Error('منتخب فائل درست PDF نہیں ہے یا خالی ہے۔'), { status: 400 }));
          return;
        }
        if (!finalCheck.ok) {
          fail(Object.assign(new Error(finalCheck.message), { status: 400 }));
          return;
        }
        writeStream.end(() => resolve());
      });

      req.on('error', (err) => fail(err));
      writeStream.on('error', (err) => fail(err));
    });

    return { tmpFile, cleanup, size: totalBytes, mimeType: effectiveType.mimeType };
  } catch (err) {
    cleanup();
    throw err;
  }
}

export async function uploadBookToFileSearch({ filePath, originalFileName, mimeType, book = 'bhutral' }) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      payload: { error: 'سرور پر AI سروس ابھی فعال نہیں ہے۔' },
    };
  }

  const cfg = getBookConfig(book);
  const bookType = resolveSupportedBookType(originalFileName, mimeType, cfg.key);
  if (!bookType) {
    return {
      status: 400,
      payload: { error: 'صرف PDF، TXT یا MD فائل منتخب کریں۔ (کوڈ: INVALID_FILE_TYPE)', code: 'INVALID_FILE_TYPE' },
    };
  }

  const safeFileName =
    String(originalFileName || bookType.defaultName)
      .replace(/[\r\n]/g, '')
      .trim()
      .slice(0, 180) || bookType.defaultName;

  try {
    // Capture ONLY this book's previous store so it can be replaced cleanly without affecting the other book
    const existingInfo = await resolveActiveStoreInfo(cfg.key);
    const previousStoreName =
      existingInfo?.storeName && STORE_NAME_RE.test(existingInfo.storeName)
        ? existingInfo.storeName
        : '';

    // Lazily create a fresh isolated store for this book
    const created = await ai.fileSearchStores.create({
      config: { displayName: cfg.storeDisplayName },
    });
    const storeName = created?.name;

    if (!storeName || !STORE_NAME_RE.test(storeName)) {
      throw new Error('File Search store creation failed.');
    }

    let operation = await ai.fileSearchStores.uploadToFileSearchStore({
      file: filePath,
      fileSearchStoreName: storeName,
      config: {
        displayName: cfg.title,
        mimeType: bookType.mimeType,
      },
    });

    // Wait for server-side chunking/indexing (up to ~4 minutes)
    const maxPolls = 80;
    for (let i = 0; i < maxPolls && operation && !operation.done; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      operation = await ai.operations.get({ operation });
    }

    if (!operation?.done) {
      return {
        status: 504,
        payload: {
          error: 'کتاب اپلوڈ ہو گئی ہے لیکن انڈیکسنگ میں زیادہ وقت لگ رہا ہے۔ چند منٹ بعد دوبارہ چیک کریں۔',
          storeName,
          book: cfg.key,
        },
      };
    }

    if (operation.error) {
      console.error('File Search indexing error:', operation.error);
      await deleteFileSearchStoreSafely(ai, storeName, cfg.key);
      return {
        status: 500,
        payload: {
          error: 'کتاب کی انڈیکسنگ مکمل نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں۔',
        },
      };
    }

    setCachedStoreInfo({ storeName, bookTitle: cfg.title, fileName: safeFileName }, cfg.key);

    if (previousStoreName && previousStoreName !== storeName) {
      await deleteFileSearchStoreSafely(ai, previousStoreName, cfg.key);
    }

    return {
      status: 200,
      payload: {
        ok: true,
        book: cfg.key,
        storeName,
        bookTitle: cfg.title,
        fileName: safeFileName,
        replacedPrevious: Boolean(previousStoreName && previousStoreName !== storeName),
      },
    };
  } catch (err) {
    const info = extractGeminiError(err);
    console.error('File Search upload error:', info.code, err instanceof Error ? err.message : String(err));
    return {
      status: info.status,
      payload: {
        error: info.message,
        code: info.code,
      },
    };
  }
}

function extractCitationsFromInteraction(interaction) {
  const cites = new Set();
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            const title = ann?.title || ann?.file_name || ann?.document_name;
            if (typeof title === 'string' && title.trim()) {
              cites.add(title.trim());
            }
          }
        }
      }
    }
  }
  return Array.from(cites);
}

function extractCitationsFromGenerateContent(response) {
  const cites = new Set();
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    const title = chunk?.retrievedContext?.title;
    if (typeof title === 'string' && title.trim()) {
      cites.add(title.trim());
    }
  }
  return Array.from(cites);
}

function formatWebSourceLabel(title, url) {
  const cleanTitle = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : '';
  if (cleanTitle && !cleanTitle.toLowerCase().includes('vertexaisearch.cloud.google.com')) {
    return cleanTitle.slice(0, 90);
  }
  if (typeof url === 'string' && url.trim()) {
    try {
      const hostname = new URL(url.trim()).hostname.replace(/^www\./i, '');
      if (hostname && !hostname.toLowerCase().includes('vertexaisearch.cloud.google.com')) {
        return hostname.slice(0, 90);
      }
    } catch {
      // Ignore malformed redirect URLs
    }
  }
  return '';
}

function extractWebSourcesFromInteraction(interaction) {
  const byLabel = new Map();
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url.trim()) {
              const label = formatWebSourceLabel(ann.title, ann.url);
              if (label && !byLabel.has(label)) {
                byLabel.set(label, { title: label, url: ann.url.trim() });
              }
            }
          }
        }
      }
    } else if (step?.type === 'google_search_result') {
      const results = Array.isArray(step.result) ? step.result : [];
      for (const item of results) {
        if (typeof item?.url === 'string' && item.url.trim()) {
          const label = formatWebSourceLabel(item.title, item.url);
          if (label && !byLabel.has(label)) {
            byLabel.set(label, { title: label, url: item.url.trim() });
          }
        }
      }
    }
  }
  return Array.from(byLabel.values());
}

function extractWebSourcesFromGenerateContent(response) {
  const byLabel = new Map();
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (typeof uri === 'string' && uri.trim()) {
      const label = formatWebSourceLabel(title, uri);
      if (label && !byLabel.has(label)) {
        byLabel.set(label, { title: label, url: uri.trim() });
      }
    }
  }
  return Array.from(byLabel.values());
}

function evaluateBookSearchReply(reply, citations) {
  const text = String(reply || '').trim();
  if (!text) {
    return { sufficient: false, isPureNotFound: true, hasPartialContext: false };
  }

  const hasExplicitNotFound =
    text.includes(BHUTRAL_NOT_FOUND_PHRASE) ||
    text.includes(GENERAL_NOT_FOUND_PHRASE) ||
    text.includes('دستیاب کتابوں میں نہیں') ||
    text.includes('کتابوں میں نہیں') ||
    text.includes('صرف بھترال میں نہیں') ||
    text.includes('صرف بھترال میں موجود نہیں') ||
    text.includes('تعلیلات خادمیہ میں نہیں') ||
    text.includes('تعلیلات خادمیہ میں موجود نہیں') ||
    text.includes('اس کتاب میں نہیں') ||
    text.includes('کتاب میں درج نہیں');

  const hasPageOrBookMarker = /\[صفحہ\s*[\d\u06F0-\u06F9\u0660-\u0669]+\]|صفحہ\s*[\d\u06F0-\u06F9\u0660-\u0669]+|صرف بھترال|تعلیلات خادمیہ/u.test(
    text
  );
  const isGrounded = citations.length > 0 || hasPageOrBookMarker;

  // Sufficient when File Search grounded an answer and did not declare missing information
  if (!hasExplicitNotFound && isGrounded && text.length >= 15) {
    return { sufficient: true, isPureNotFound: false, hasPartialContext: false };
  }

  // Partial context when File Search cited content (>= 60 chars) yet flagged a gap for part of the query
  const hasPartialContext =
    isGrounded &&
    citations.length > 0 &&
    text.length >= 60 &&
    !text.startsWith(BHUTRAL_NOT_FOUND_PHRASE) &&
    !text.startsWith(GENERAL_NOT_FOUND_PHRASE);

  return {
    sufficient: false,
    isPureNotFound: !hasPartialContext,
    hasPartialContext,
  };
}

async function runSingleFileSearchCall({ ai, storeNames, promptInput }) {
  let lastErr;
  let rawReply = '';
  let usedModel = CANDIDATE_MODELS[0].model;
  let citations = [];
  let shouldTryGenerateContent = false;
  const topK = storeNames.length > 1 ? 20 : FILE_SEARCH_TOP_K;

  for (const candidate of CANDIDATE_MODELS) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: candidate.model,
          input: promptInput,
          system_instruction: SYSTEM_INSTRUCTION,
          tools: [
            {
              type: 'file_search',
              file_search_store_names: storeNames,
              top_k: topK,
            },
          ],
          ...(candidate.generation_config ? { generation_config: candidate.generation_config } : {}),
          store: false,
        },
        {
          timeout: candidate.timeout,
          maxRetries: candidate.maxRetries,
        }
      );
      usedModel = candidate.model;
      rawReply = interaction?.output_text?.trim() || '';
      citations = extractCitationsFromInteraction(interaction);
      break;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      const info = extractGeminiError(err);
      console.warn(`Gemini File Search attempt failed on ${candidate.model}:`, info.code, msg);
      if (info.code === 'API_KEY_INVALID' || info.code === 'PERMISSION_DENIED') {
        throw err;
      }
      if (
        lower.includes('file_search') ||
        lower.includes('invalid_argument') ||
        lower.includes('unsupported') ||
        lower.includes('tool')
      ) {
        shouldTryGenerateContent = true;
      }
    }
  }

  // Compatibility fallback via generateContent File Search (free-tier model)
  if (!rawReply && (shouldTryGenerateContent || lastErr)) {
    try {
      const response = await ai.models.generateContent({
        model: GENERATE_CONTENT_FALLBACK_MODEL,
        contents: promptInput,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [
            {
              fileSearch: {
                fileSearchStoreNames: storeNames,
                topK,
              },
            },
          ],
        },
      });
      usedModel = GENERATE_CONTENT_FALLBACK_MODEL;
      rawReply = response?.text?.trim() || '';
      citations = extractCitationsFromGenerateContent(response);
    } catch (fallbackErr) {
      console.error(
        'Gemini generateContent File Search fallback failed:',
        fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr)
      );
      throw lastErr || fallbackErr;
    }
  }

  return { reply: rawReply, model: usedModel, citations };
}

function detectBookPreferenceOrder(question, stores) {
  const q = String(question || '');
  const prefersKhadimiya = /تعلیلات\s*خادمیہ|خادمیہ|گردان|تصریف|صرف\s*صغیر|صرف\s*کبیر|صیغ[ہہیے]|مصدر|مصادر|تعلیل|اعلال/u.test(
    q
  );
  const prefersBhutral = /بھترال|صرف\s*بھترال/u.test(q);

  if (prefersKhadimiya && !prefersBhutral) {
    return [stores.khadimiya, stores.bhutral].filter(Boolean);
  }
  return [stores.bhutral, stores.khadimiya].filter(Boolean);
}

async function runFileSearchQuery({ ai, stores, question, promptInput }) {
  const orderedStores = detectBookPreferenceOrder(question, stores);
  if (orderedStores.length === 0) {
    return { reply: '', model: CANDIDATE_MODELS[0].model, citations: [] };
  }

  const allStoreNames = orderedStores.map((s) => s.storeName);

  // Primary path: query all active File Search stores in one call (file_search_store_names)
  try {
    const combinedResult = await runSingleFileSearchCall({
      ai,
      storeNames: allStoreNames,
      promptInput,
    });
    const combinedEval = evaluateBookSearchReply(combinedResult.reply, combinedResult.citations);

    // If single store or combined query succeeded sufficiently, return immediately
    if (orderedStores.length === 1 || combinedEval.sufficient) {
      return combinedResult;
    }

    // Safety net when 2 stores are present and combined search found nothing: query each store sequentially and merge
    const hits = [];
    let lastModel = combinedResult.model;
    const allCites = new Set(combinedResult.citations);

    for (const store of orderedStores) {
      try {
        const singleRes = await runSingleFileSearchCall({
          ai,
          storeNames: [store.storeName],
          promptInput: `${promptInput}\nFocus book: ${store.bookTitle}`,
        });
        lastModel = singleRes.model;
        for (const c of singleRes.citations) allCites.add(c);
        const singleEval = evaluateBookSearchReply(singleRes.reply, singleRes.citations);
        if (singleEval.sufficient || singleEval.hasPartialContext) {
          hits.push({
            bookTitle: store.bookTitle,
            reply: singleRes.reply,
            citations: singleRes.citations,
            sufficient: singleEval.sufficient,
          });
        }
      } catch (seqErr) {
        console.warn(`Sequential File Search failed for ${store.bookTitle}:`, seqErr instanceof Error ? seqErr.message : String(seqErr));
      }
    }

    if (hits.length > 0) {
      const mergedText = hits
        .map((h) => (h.reply.includes(h.bookTitle) ? h.reply : `ماخذ: ${h.bookTitle}\n${h.reply}`))
        .join('\n\n');
      return {
        reply: mergedText,
        model: lastModel,
        citations: Array.from(allCites),
      };
    }

    return combinedResult;
  } catch (multiErr) {
    if (orderedStores.length === 1) {
      throw multiErr;
    }

    // Multi-store tool array fallback: query each store sequentially and merge
    console.warn(
      'Multi-store File Search failed; querying book stores sequentially:',
      multiErr instanceof Error ? multiErr.message : String(multiErr)
    );
    const hits = [];
    const allCites = new Set();
    let lastModel = CANDIDATE_MODELS[0].model;
    let firstErr = null;

    for (const store of orderedStores) {
      try {
        const singleRes = await runSingleFileSearchCall({
          ai,
          storeNames: [store.storeName],
          promptInput: `${promptInput}\nFocus book: ${store.bookTitle}`,
        });
        lastModel = singleRes.model;
        for (const c of singleRes.citations) allCites.add(c);
        const singleEval = evaluateBookSearchReply(singleRes.reply, singleRes.citations);
        if (singleEval.sufficient || singleEval.hasPartialContext) {
          hits.push({ bookTitle: store.bookTitle, reply: singleRes.reply });
        }
      } catch (err) {
        if (!firstErr) firstErr = err;
      }
    }

    if (hits.length > 0) {
      return {
        reply: hits.map((h) => (h.reply.includes(h.bookTitle) ? h.reply : `ماخذ: ${h.bookTitle}\n${h.reply}`)).join('\n\n'),
        model: lastModel,
        citations: Array.from(allCites),
      };
    }

    if (firstErr) {
      throw firstErr;
    }
    return { reply: GENERAL_NOT_FOUND_PHRASE, model: lastModel, citations: [] };
  }
}

/*
 * Gemini API does not permit combining file_search and google_search tools in a single
 * request (returns 400 INVALID_ARGUMENT), so Google Search grounding runs sequentially
 * as the second source ONLY when مترجم صرف بھترال File Search yields no grounded or
 * insufficient answer. Note: Google Search grounding requires Gemini API quota (on free-tier
 * keys without Search Grounding quota enabled, Gemini returns 429 RESOURCE_EXHAUSTED).
 */
async function runGoogleSearchQuery({ ai, promptInput }) {
  let lastErr;
  let rawReply = '';
  let usedModel = SEARCH_CANDIDATE_MODELS[0].model;
  let webSources = [];
  let shouldTryGenerateContent = false;
  let allQuotaExceeded = true;

  for (const candidate of SEARCH_CANDIDATE_MODELS) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: candidate.model,
          input: promptInput,
          system_instruction: WEB_SEARCH_SYSTEM_INSTRUCTION,
          tools: [{ type: 'google_search' }],
          ...(candidate.generation_config ? { generation_config: candidate.generation_config } : {}),
          store: false,
        },
        {
          timeout: candidate.timeout,
          maxRetries: candidate.maxRetries,
        }
      );
      usedModel = candidate.model;
      rawReply = interaction?.output_text?.trim() || '';
      webSources = extractWebSourcesFromInteraction(interaction);
      allQuotaExceeded = false;
      break;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      const info = extractGeminiError(err);
      console.warn(`Gemini Google Search attempt failed on ${candidate.model}:`, info.code, msg);
      if (info.code === 'API_KEY_INVALID' || info.code === 'PERMISSION_DENIED') {
        throw err;
      }
      if (info.code !== 'QUOTA_EXCEEDED') {
        allQuotaExceeded = false;
      }
      if (
        lower.includes('google_search') ||
        lower.includes('invalid_argument') ||
        lower.includes('unsupported') ||
        lower.includes('tool')
      ) {
        shouldTryGenerateContent = true;
      }
    }
  }

  // Compatibility fallback via generateContent ({ tools: [{ googleSearch: {} }] }) when Interactions fails for non-quota reasons,
  // or one fast direct check with abort timeout when interactions failed
  if (!rawReply && (shouldTryGenerateContent || (lastErr && !allQuotaExceeded))) {
    try {
      const response = await ai.models.generateContent({
        model: GENERATE_CONTENT_SEARCH_MODEL,
        contents: promptInput,
        config: {
          systemInstruction: WEB_SEARCH_SYSTEM_INSTRUCTION,
          tools: [{ googleSearch: {} }],
          abortSignal: AbortSignal.timeout(15000),
        },
      });
      usedModel = GENERATE_CONTENT_SEARCH_MODEL;
      rawReply = response?.text?.trim() || '';
      webSources = extractWebSourcesFromGenerateContent(response);
    } catch (fallbackErr) {
      console.warn(
        'Gemini generateContent Google Search fallback failed:',
        fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr)
      );
      throw lastErr || fallbackErr;
    }
  } else if (!rawReply && lastErr) {
    throw lastErr;
  }

  return { reply: rawReply, model: usedModel, webSources };
}

export async function runGeminiChat(body) {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 503,
        payload: {
          error: 'AI سروس ابھی دستیاب نہیں ہے۔ براہ کرم کچھ دیر بعد کوشش کریں۔',
          code: 'MISSING_API_KEY',
        },
      };
    }

    const parsedBody = typeof body === 'object' && body !== null ? body : {};
    const { messages } = parsedBody;

    if (!Array.isArray(messages) || messages.length === 0) {
      return {
        status: 400,
        payload: { error: 'براہ کرم اپنا سوال لکھیں۔' },
      };
    }

    const sanitized = messages
      .filter(
        (m) =>
          typeof m === 'object' &&
          m !== null &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-16)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      return {
        status: 400,
        payload: {
          error: 'براہ کرم اپنا سوال لکھیں۔',
        },
      };
    }

    const latestUserMessage = sanitized[sanitized.length - 1].content;
    const priorHistory = sanitized.slice(0, -1);
    const expandedTerms = expandUrduRetrievalQuery(latestUserMessage);
    const retrievalHint = expandedTerms
      ? `\nRelated Urdu search terms (use when searching attached books): ${expandedTerms}`
      : '';

    const historyBlock =
      priorHistory.length > 0
        ? [
            'Conversation so far:',
            ...priorHistory.map((m) =>
              m.role === 'user' ? `Student: ${m.content}` : `Maktab-e-sarf: ${m.content}`
            ),
            '',
          ]
        : [];

    const stores = await resolveAllBookStores();
    const activeStores = [stores.bhutral, stores.khadimiya].filter(Boolean);
    const activeBookNames = activeStores.map((s) => `«${s.bookTitle}»`).join(' اور ') || `«${BOOK_TITLE}»`;

    const booksPrompt = [
      ...historyBlock,
      `Available attached books in File Search: ${activeStores.map((s) => s.bookTitle).join('، ') || BOOK_TITLE}`,
      `Student's question (answer ONLY in easy Urdu from the attached book(s); cite book name + [صفحہ X]): ${latestUserMessage}${retrievalHint}`,
    ].join('\n');

    // Step 1: Query attached book stores (مترجم صرف بھترال + تعلیلات خادمیہ) via File Search as FIRST priority
    let bookResult = { reply: '', model: CANDIDATE_MODELS[0].model, citations: [] };
    let bookErr = null;
    let bookEval = { sufficient: false, isPureNotFound: true, hasPartialContext: false };

    if (activeStores.length > 0) {
      try {
        bookResult = await runFileSearchQuery({
          ai,
          stores,
          question: latestUserMessage,
          promptInput: booksPrompt,
        });
        bookEval = evaluateBookSearchReply(bookResult.reply, bookResult.citations);
      } catch (err) {
        bookErr = err;
        const info = extractGeminiError(err);
        if (info.code === 'API_KEY_INVALID' || info.code === 'PERMISSION_DENIED') {
          throw err;
        }
        console.warn('Book File Search step failed; checking Google Search grounding:', info.code);
      }
    }

    // Return book File Search answer directly whenever grounded & sufficient
    if (bookEval.sufficient) {
      let finalReply = toWesternDigits(bookResult.reply);
      const citedMissingFromText = bookResult.citations.filter(
        (c) => (c === BOOK_TITLE || c === KHADIMIYA_TITLE) && !finalReply.includes(c)
      );
      if (citedMissingFromText.length > 0) {
        finalReply = `${finalReply}\n\nحوالہ: ${citedMissingFromText.join('، ')}`;
      }
      return {
        status: 200,
        payload: {
          reply: finalReply,
          model: bookResult.model,
          bookReady: true,
        },
      };
    }

    // Step 2: Attached books yielded no grounded/sufficient answer -> run Google Search grounding sequentially
    const searchPrompt = [
      ...historyBlock,
      `Student's question (answer in easy Urdu): ${latestUserMessage}`,
      `Search preference: Use Google Search prioritizing "${KHADIMIYA_TITLE}" (تعلیلات خادمیہ) and authentic Arabic Sarf (علم الصرف) books and reputable scholarly sites. Clearly label which source each point comes from (بھترال / تعلیلات خادمیہ / book or site name). Do NOT invent awzan or اعراب. If not found in authentic sources, reply: ${GENERAL_NOT_FOUND_PHRASE}.`,
      ...(bookEval.hasPartialContext
        ? [
            `Partial verified excerpt already found in attached books (retain and keep book + [صفحہ X] labels, and supplement only missing points from ${KHADIMIYA_TITLE} or authentic Sarf sources):`,
            bookResult.reply,
          ]
        : []),
    ].join('\n');

    let finalReply = '';
    let usedModel = SEARCH_CANDIDATE_MODELS[0].model;

    try {
      const searchResult = await runGoogleSearchQuery({ ai, promptInput: searchPrompt });
      usedModel = searchResult.model;
      finalReply = searchResult.reply || '';

      const isNotFound =
        !finalReply ||
        finalReply.includes(GENERAL_NOT_FOUND_PHRASE) ||
        finalReply.includes(BHUTRAL_NOT_FOUND_PHRASE);

      if (isNotFound && !bookEval.hasPartialContext) {
        // After BOTH attached book stores and Google Search ran and found nothing, show GENERAL_NOT_FOUND_PHRASE
        finalReply = GENERAL_NOT_FOUND_PHRASE;
      } else if (isNotFound && bookEval.hasPartialContext) {
        finalReply = `${bookResult.reply}\n\nنوٹ: ${activeBookNames} کے علاوہ باقی تفصیل معتبر کتابوں یا ویب ذرائع میں نہیں ملی۔`;
      } else {
        // Surface grounded citation source names in the answer when returned by Google Search
        const sourceLabels = [];
        if (bookEval.hasPartialContext) {
          for (const c of bookResult.citations) {
            if ((c === BOOK_TITLE || c === KHADIMIYA_TITLE) && !sourceLabels.includes(c)) {
              sourceLabels.push(c);
            }
          }
        }
        for (const src of searchResult.webSources) {
          if (src.title && !sourceLabels.includes(src.title)) {
            sourceLabels.push(src.title);
          }
          if (sourceLabels.length >= 4) break;
        }
        const missingFromReply = sourceLabels.filter((lbl) => !finalReply.includes(lbl));
        if (missingFromReply.length > 0) {
          finalReply = `${finalReply}\n\nحوالہ جات: ${missingFromReply.join('، ')}`;
        }
      }
    } catch (searchErr) {
      const searchErrInfo = extractGeminiError(searchErr);
      console.warn(
        'Google Search grounding failed:',
        searchErrInfo.code,
        searchErr instanceof Error ? searchErr.message : String(searchErr)
      );

      if (activeStores.length === 0) {
        return {
          status: 200,
          payload: {
            reply: `کتابیں (${BOOK_TITLE} / ${KHADIMIYA_TITLE}) ابھی شامل کی جا رہی ہیں۔ براہ کرم کچھ دیر بعد دوبارہ سوال پوچھیں۔`,
            model: 'pending-book',
            bookReady: false,
          },
        };
      }

      // Preserve verified partial book context when available
      if (bookEval.hasPartialContext && bookResult.reply) {
        finalReply = toWesternDigits(
          `${bookResult.reply}\n\nنوٹ: ${activeBookNames} میں موجود متعلقہ تفصیل اوپر درج ہے، تاہم مزید تفصیل کے لیے Google Search اس وقت دستیاب نہیں ہو سکی (${searchErrInfo.code})۔`
        );
        return {
          status: 200,
          payload: {
            reply: finalReply,
            model: bookResult.model,
            bookReady: true,
          },
        };
      }

      // Do NOT disguise Stage 2 failure as "یہ بات صرف بھترال میں نہیں ملی"
      if (searchErrInfo.code === 'API_KEY_INVALID' || searchErrInfo.code === 'PERMISSION_DENIED') {
        return {
          status: searchErrInfo.status,
          payload: { error: searchErrInfo.message, code: searchErrInfo.code },
        };
      }

      if (bookErr && !bookResult.reply && searchErrInfo.code !== 'QUOTA_EXCEEDED') {
        throw bookErr;
      }

      const stage2ErrorMessage =
        searchErrInfo.code === 'QUOTA_EXCEEDED'
          ? `یہ بات ${activeBookNames} میں نہیں ملی، اور اس وقت انٹرنیٹ سرچ (Google Search Grounding) API کوٹہ محدود ہونے کی وجہ سے دستیاب نہیں ہے (مفت Gemini API کی پر Google Search کا کوٹہ دستیاب نہیں)۔ (کوڈ: ${searchErrInfo.code})`
          : `یہ بات ${activeBookNames} میں نہیں ملی، اور انٹرنیٹ سرچ (Google Search) مکمل نہیں ہو سکی۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔ (کوڈ: ${searchErrInfo.code})`;

      return {
        status: searchErrInfo.status,
        payload: {
          error: stage2ErrorMessage,
          code: searchErrInfo.code,
          bookReady: activeStores.length > 0,
        },
      };
    }

    // Convert any stray Urdu / Arabic-Indic numerals into Western digits 0-9
    finalReply = toWesternDigits(finalReply);

    return {
      status: 200,
      payload: {
        reply: finalReply,
        model: usedModel,
        bookReady: activeStores.length > 0,
      },
    };
  } catch (err) {
    const info = extractGeminiError(err);
    console.error('Gemini chat error:', info.code, err instanceof Error ? err.message : String(err));
    return {
      status: info.status,
      payload: { error: info.message, code: info.code },
    };
  }
}

// ------------------------------------------------------------------
// Stateless Resumable Upload Helpers
// Google Gemini File Search requires 8 MB (8388608 byte) chunk granularity
// for every non-final chunk. Browser uploads directly to Google's single-use
// uploadUrl (no API key in URL) so large PDFs bypass serverless 4.5 MB limits.
// Server-side chunk proxy also enforces the exact 8 MB granularity.
// ------------------------------------------------------------------
export const RESUMABLE_CHUNK_SIZE = 8 * 1024 * 1024; // 8388608 bytes (Google File Search granularity)
const MAX_CHUNK_BYTES = 16 * 1024 * 1024; // Hard cap per chunk request on Node/server proxy
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

function getSessionSigningKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return crypto.createHash('sha256').update(`maktab-upload-v1:${apiKey}`).digest();
}

function signUploadSession(payload) {
  const key = getSessionSigningKey();
  if (!key) throw new Error('Signing key unavailable.');
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyUploadSession(token, expectedUid) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const key = getSessionSigningKey();
  if (!key) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', key).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (parsed.uid !== expectedUid) return null;
    if (
      typeof parsed.uploadUrl !== 'string' ||
      !parsed.uploadUrl.startsWith('https://generativelanguage.googleapis.com/')
    ) {
      return null;
    }
    if (typeof parsed.storeName !== 'string' || !STORE_NAME_RE.test(parsed.storeName)) {
      return null;
    }
    if (typeof parsed.totalSize !== 'number' || parsed.totalSize <= 0 || parsed.totalSize > MAX_PDF_BYTES) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function createFreshStoreName(ai, storeDisplayName = DEFAULT_STORE_DISPLAY_NAME) {
  const created = await ai.fileSearchStores.create({
    config: { displayName: storeDisplayName },
  });
  if (!created?.name || !STORE_NAME_RE.test(created.name)) {
    throw new Error('File Search store creation failed.');
  }
  return created.name;
}

export async function readRawChunkBuffer(req) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > MAX_CHUNK_BYTES) {
      throw Object.assign(new Error('فائل کا ٹکڑا مقررہ حد سے بڑا ہے۔'), { status: 413 });
    }
    return req.body;
  }
  const chunks = [];
  let total = 0;
  await new Promise((resolve, reject) => {
    let failed = false;
    req.on('data', (chunk) => {
      if (failed) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_CHUNK_BYTES) {
        failed = true;
        reject(Object.assign(new Error('فائل کا ٹکڑا مقررہ حد سے بڑا ہے۔'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (!failed) resolve();
    });
    req.on('error', (err) => {
      if (!failed) {
        failed = true;
        reject(err);
      }
    });
  });
  return Buffer.concat(chunks);
}

export async function initResumableBookUpload({ fileName, fileSize, mimeType, teacherUid, book = 'bhutral' }) {
  const ai = getGeminiClient();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!ai || !apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      status: 503,
      payload: { error: 'سرور پر AI سروس ابھی فعال نہیں ہے۔' },
    };
  }

  const cfg = getBookConfig(book);
  const size = Number(fileSize);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_PDF_BYTES) {
    return {
      status: 400,
      payload: { error: 'فائل کا حجم 1 byte سے 100 MB کے درمیان ہونا چاہیے۔ (کوڈ: FILE_TOO_LARGE)', code: 'FILE_TOO_LARGE' },
    };
  }

  const bookType = resolveSupportedBookType(fileName, mimeType, cfg.key);
  if (!bookType) {
    return {
      status: 400,
      payload: {
        error: 'صرف PDF، TXT یا MD فائل منتخب کریں۔ (کوڈ: INVALID_FILE_TYPE)',
        code: 'INVALID_FILE_TYPE',
      },
    };
  }

  const safeName =
    String(fileName || bookType.defaultName)
      .replace(/[\r\n]/g, '')
      .trim()
      .slice(0, 180) || bookType.defaultName;

  try {
    // Remember ONLY this book's current store so cleanup never touches the other book
    const existingInfo = await resolveActiveStoreInfo(cfg.key);
    const previousStoreName =
      existingInfo?.storeName && STORE_NAME_RE.test(existingInfo.storeName)
        ? existingInfo.storeName
        : '';

    // Lazily create a fresh isolated File Search store for this book
    const storeName = await createFreshStoreName(ai, cfg.storeDisplayName);

    const initUrl = `https://generativelanguage.googleapis.com/upload/v1beta/${storeName}:uploadToFileSearchStore`;
    const initRes = await fetch(initUrl, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(size),
        'X-Goog-Upload-Header-Content-Type': bookType.mimeType,
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify({
        displayName: cfg.title,
      }),
    });

    if (!initRes.ok) {
      const errText = await initRes.text().catch(() => '');
      throw new Error(`Resumable init failed (${initRes.status}): ${errText}`);
    }

    const uploadUrl = initRes.headers.get('x-goog-upload-url');
    if (!uploadUrl || !uploadUrl.startsWith('https://generativelanguage.googleapis.com/')) {
      throw new Error('Google did not return a valid resumable upload URL.');
    }

    const startedAtMs = Date.now();
    const sessionToken = signUploadSession({
      uploadUrl,
      book: cfg.key,
      bookTitle: cfg.title,
      storeName,
      previousStoreName,
      freshStore: true,
      fileName: safeName,
      mimeType: bookType.mimeType,
      bookKind: bookType.kind,
      totalSize: size,
      startedAtMs,
      uid: teacherUid,
      exp: startedAtMs + SESSION_TTL_MS,
    });

    return {
      status: 200,
      payload: {
        ok: true,
        book: cfg.key,
        uploadUrl,
        sessionToken,
        storeName,
        previousStoreName,
        mimeType: bookType.mimeType,
        bookTitle: cfg.title,
        fileName: safeName,
        chunkSize: RESUMABLE_CHUNK_SIZE,
      },
    };
  } catch (err) {
    const info = extractGeminiError(err);
    console.error('Resumable init error:', info.code, info.status, err instanceof Error ? err.message : String(err));
    return {
      status: info.status,
      payload: { error: info.message, code: info.code },
    };
  }
}

export async function uploadResumableBookChunk({ sessionToken, offset, isFinal, buffer, teacherUid }) {
  const session = verifyUploadSession(sessionToken, teacherUid);
  if (!session) {
    return {
      status: 400,
      payload: {
        error: 'اپلوڈ سیشن درست نہیں رہا یا اس کی مدت ختم ہو گئی ہے۔ دوبارہ کوشش کریں۔ (کوڈ: INVALID_SESSION)',
        code: 'INVALID_SESSION',
      },
    };
  }

  const byteOffset = Number(offset);
  if (!Number.isInteger(byteOffset) || byteOffset < 0 || byteOffset >= session.totalSize) {
    return {
      status: 400,
      payload: {
        error: 'فائل کے حصے کی ترتیب درست نہیں ہے۔ (کوڈ: INVALID_OFFSET)',
        code: 'INVALID_OFFSET',
      },
    };
  }

  if (!buffer || buffer.length === 0) {
    return {
      status: 400,
      payload: {
        error: 'فائل کا حصہ خالی ہے۔ (کوڈ: EMPTY_CHUNK)',
        code: 'EMPTY_CHUNK',
      },
    };
  }

  if (byteOffset === 0) {
    const kind = session.bookKind || (session.mimeType === 'application/pdf' ? 'pdf' : 'txt');
    const check = validateInitialChunkForBookType(buffer, kind);
    if (!check.ok) {
      return {
        status: 400,
        payload: {
          error: check.message,
          code: check.code,
        },
      };
    }
  }

  if (byteOffset + buffer.length > session.totalSize) {
    return {
      status: 400,
      payload: {
        error: 'فائل کا حجم مقررہ مقدار سے بڑھ گیا ہے۔ (کوڈ: CHUNK_OVERFLOW)',
        code: 'CHUNK_OVERFLOW',
      },
    };
  }

  const finalChunk = Boolean(isFinal) || byteOffset + buffer.length === session.totalSize;

  // Enforce Gemini File Search 8388608-byte (8 MB) granularity for non-final chunks
  if (!finalChunk && buffer.length % RESUMABLE_CHUNK_SIZE !== 0) {
    console.error(
      'Resumable chunk granularity mismatch:',
      `sent=${buffer.length}`,
      `requiredMultiple=${RESUMABLE_CHUNK_SIZE}`,
      `offset=${byteOffset}`,
      `totalSize=${session.totalSize}`
    );
    return {
      status: 400,
      payload: {
        error: 'فائل کے حصے کا سائز Gemini کی مقررہ حد (8 MB) کے مطابق نہیں ہے۔ (کوڈ: CHUNK_GRANULARITY_ERROR)',
        code: 'CHUNK_GRANULARITY_ERROR',
      },
    };
  }

  try {
    const endByte = byteOffset + buffer.length - 1;
    const uploadMimeType = session.mimeType || 'application/pdf';
    const uploadRes = await fetch(session.uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': uploadMimeType,
        'Content-Length': String(buffer.length),
        'Content-Range': `bytes ${byteOffset}-${endByte}/${session.totalSize}`,
        'X-Goog-Upload-Offset': String(byteOffset),
        'X-Goog-Upload-Command': finalChunk ? 'upload, finalize' : 'upload',
        'User-Agent': 'aistudio-build',
      },
      body: buffer,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      throw new Error(`Resumable chunk failed (${uploadRes.status}): ${errText}`);
    }

    const uploadStatus = (uploadRes.headers.get('x-goog-upload-status') || '').toLowerCase();

    if (!finalChunk && uploadStatus !== 'final') {
      return {
        status: 200,
        payload: {
          ok: true,
          status: 'active',
          nextOffset: byteOffset + buffer.length,
        },
      };
    }

    const data = await uploadRes.json().catch(() => ({}));
    const operationName = typeof data?.name === 'string' ? data.name : '';
    const isDone = Boolean(data?.done);

    if (data?.error) {
      console.error('File Search upload operation error:', JSON.stringify(data.error));
      return {
        status: 500,
        payload: {
          error: 'کتاب کی انڈیکسنگ مکمل نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: INDEXING_FAILED)',
          code: 'INDEXING_FAILED',
        },
      };
    }

    const sessionBookCfg = getBookConfig(session.book);
    if (isDone) {
      setCachedStoreInfo(
        {
          storeName: session.storeName,
          bookTitle: session.bookTitle || sessionBookCfg.title,
          fileName: session.fileName,
        },
        sessionBookCfg.key
      );
    }

    return {
      status: 200,
      payload: {
        ok: true,
        book: sessionBookCfg.key,
        status: 'final',
        done: isDone,
        operationName,
        storeName: session.storeName,
        bookTitle: session.bookTitle || sessionBookCfg.title,
        fileName: session.fileName,
      },
    };
  } catch (err) {
    const info = extractGeminiError(err);
    console.error('Resumable chunk error:', info.code, info.status, err instanceof Error ? err.message : String(err));
    return {
      status: info.status,
      payload: { error: info.message, code: info.code },
    };
  }
}

export async function checkBookUploadOperationStatus({
  operationName,
  storeName,
  fileName,
  sessionToken,
  cleanupPrevious,
  teacherUid,
  book = 'bhutral',
}) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      status: 503,
      payload: {
        error: 'سرور پر AI سروس ابھی فعال نہیں ہے۔ (کوڈ: MISSING_API_KEY)',
        code: 'MISSING_API_KEY',
      },
    };
  }

  const reqBookCfg = getBookConfig(book);
  const safeName =
    String(fileName || `${reqBookCfg.defaultBaseName}.pdf`)
      .replace(/[\r\n]/g, '')
      .trim()
      .slice(0, 180) || `${reqBookCfg.defaultBaseName}.pdf`;

  const opName = String(operationName || '').trim();
  const sName = String(storeName || '').trim();

  // Optional post-save cleanup step: delete ONLY this book's old File Search store
  // AFTER Firestore points to the fresh store (never touches the other book's store).
  if (cleanupPrevious) {
    const session = verifyUploadSession(sessionToken, teacherUid);
    if (!session || (sName && sName !== session.storeName)) {
      return {
        status: 400,
        payload: {
          error: 'اپلوڈ سیشن درست نہیں رہا یا اس کی مدت ختم ہو گئی ہے۔ (کوڈ: INVALID_SESSION)',
          code: 'INVALID_SESSION',
        },
      };
    }

    const sessionCfg = getBookConfig(session.book || reqBookCfg.key);
    setCachedStoreInfo(
      {
        storeName: session.storeName,
        bookTitle: session.bookTitle || sessionCfg.title,
        fileName: session.fileName || safeName,
      },
      sessionCfg.key
    );

    const prevStore =
      typeof session.previousStoreName === 'string' && STORE_NAME_RE.test(session.previousStoreName)
        ? session.previousStoreName
        : '';

    let deletedPrevious = false;
    if (prevStore && prevStore !== session.storeName) {
      const ai = getGeminiClient();
      if (ai) {
        deletedPrevious = await deleteFileSearchStoreSafely(ai, prevStore, sessionCfg.key);
      }
    }

    return {
      status: 200,
      payload: {
        ok: true,
        book: sessionCfg.key,
        cleanedUp: deletedPrevious,
        storeName: session.storeName,
        previousStoreName: prevStore,
      },
    };
  }

  // Path A: Poll explicit upload operation name when returned directly
  if (opName) {
    if (
      !STORE_NAME_RE.test(sName) ||
      !/^(fileSearchStores\/[a-zA-Z0-9_\-]+\/upload\/operations\/[a-zA-Z0-9_\-]+|fileSearchStores\/[a-zA-Z0-9_\-]+\/operations\/[a-zA-Z0-9_\-]+|operations\/[a-zA-Z0-9_\-]+)$/.test(opName)
    ) {
      return {
        status: 400,
        payload: {
          error: 'انڈیکسنگ آپریشن کا حوالہ درست نہیں ہے۔ (کوڈ: INVALID_OPERATION)',
          code: 'INVALID_OPERATION',
        },
      };
    }

    const pathASession = sessionToken ? verifyUploadSession(sessionToken, teacherUid) : null;
    const pathACfg = getBookConfig(pathASession?.book || reqBookCfg.key);

    try {
      const opRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${opName}`,
        {
          headers: {
            'x-goog-api-key': apiKey,
            'User-Agent': 'aistudio-build',
          },
        }
      );

      if (!opRes.ok) {
        const errText = await opRes.text().catch(() => '');
        throw new Error(`Operation status failed (${opRes.status}): ${errText}`);
      }

      const op = await opRes.json();
      if (op?.error) {
        console.error('File Search indexing operation error:', JSON.stringify(op.error));
        return {
          status: 500,
          payload: {
            error: 'کتاب کی انڈیکسنگ مکمل نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: INDEXING_FAILED)',
            code: 'INDEXING_FAILED',
          },
        };
      }

      if (op?.done) {
        setCachedStoreInfo(
          {
            storeName: sName,
            bookTitle: pathACfg.title,
            fileName: safeName,
          },
          pathACfg.key
        );
        return {
          status: 200,
          payload: {
            ok: true,
            book: pathACfg.key,
            done: true,
            storeName: sName,
            bookTitle: pathACfg.title,
            fileName: safeName,
          },
        };
      }

      return {
        status: 200,
        payload: {
          ok: true,
          done: false,
          uploadStatus: 'final',
        },
      };
    } catch (err) {
      const info = extractGeminiError(err);
      console.error('Operation status check error:', info.code, info.status, err instanceof Error ? err.message : String(err));
      return {
        status: info.status,
        payload: { error: info.message, code: info.code },
      };
    }
  }

  // Path B: Verify direct browser resumable upload status & document indexing via signed sessionToken
  // (Handles Google's UploadServer omitting ACAO on the final `upload, finalize` response)
  const session = verifyUploadSession(sessionToken, teacherUid);
  if (!session) {
    return {
      status: 400,
      payload: {
        error: 'اپلوڈ سیشن درست نہیں رہا یا اس کی مدت ختم ہو گئی ہے۔ دوبارہ کوشش کریں۔ (کوڈ: INVALID_SESSION)',
        code: 'INVALID_SESSION',
      },
    };
  }

  try {
    const queryRes = await fetch(session.uploadUrl, {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Command': 'query',
        'User-Agent': 'aistudio-build',
      },
    });

    if (!queryRes.ok) {
      const errText = await queryRes.text().catch(() => '');
      throw new Error(`Upload query failed (${queryRes.status}): ${errText}`);
    }

    const uploadStatus = (queryRes.headers.get('x-goog-upload-status') || '').toLowerCase();
    const receivedHeader = queryRes.headers.get('x-goog-upload-size-received');
    const bytesReceived = receivedHeader !== null ? Number(receivedHeader) : 0;

    if (uploadStatus === 'cancelled') {
      return {
        status: 400,
        payload: {
          error: 'فائل اپلوڈ منسوخ ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔ (کوڈ: UPLOAD_CANCELLED)',
          code: 'UPLOAD_CANCELLED',
          uploadStatus: 'cancelled',
          bytesReceived,
        },
      };
    }

    if (uploadStatus !== 'final') {
      return {
        status: 200,
        payload: {
          ok: true,
          done: false,
          uploadStatus: uploadStatus || 'active',
          bytesReceived: Number.isFinite(bytesReceived) ? bytesReceived : 0,
        },
      };
    }

    // Upload is finalized on Google's side — inspect documents inside the store to confirm indexing state
    const docsRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${session.storeName}/documents?pageSize=20`,
      {
        headers: {
          'x-goog-api-key': apiKey,
          'User-Agent': 'aistudio-build',
        },
      }
    );

    if (!docsRes.ok) {
      const errText = await docsRes.text().catch(() => '');
      throw new Error(`Store documents list failed (${docsRes.status}): ${errText}`);
    }

    const docsData = await docsRes.json().catch(() => ({}));
    const docs = Array.isArray(docsData?.documents) ? docsData.documents : [];
    const startedMs = typeof session.startedAtMs === 'number' ? session.startedAtMs : 0;
    const expectedSizeStr = String(session.totalSize);

    // Prefer documents created during this upload session matching expected size
    const candidates = docs
      .filter((d) => d && typeof d === 'object')
      .sort((a, b) => {
        const ta = Date.parse(a.updateTime || a.createTime || '') || 0;
        const tb = Date.parse(b.updateTime || b.createTime || '') || 0;
        return tb - ta;
      });

    const matchedDoc =
      candidates.find((d) => {
        const createdMs = Date.parse(d.createTime || '') || 0;
        return (
          (startedMs === 0 || createdMs >= startedMs - 30000) &&
          String(d.sizeBytes || '') === expectedSizeStr
        );
      }) ||
      candidates.find((d) => {
        const createdMs = Date.parse(d.createTime || '') || 0;
        return startedMs > 0 && createdMs >= startedMs - 30000;
      }) ||
      (session.freshStore && candidates.length > 0 ? candidates[0] : undefined);

    if (!matchedDoc) {
      return {
        status: 200,
        payload: {
          ok: true,
          done: false,
          uploadStatus: 'final',
          state: 'STATE_PENDING',
          bytesReceived: session.totalSize,
        },
      };
    }

    if (matchedDoc.state === 'STATE_FAILED') {
      console.error('File Search document indexing failed:', matchedDoc.name, matchedDoc.state);
      return {
        status: 500,
        payload: {
          error: 'کتاب کی انڈیکسنگ ناکام ہو گئی۔ براہ کرم فائل چیک کر کے دوبارہ کوشش کریں۔ (کوڈ: INDEXING_FAILED)',
          code: 'INDEXING_FAILED',
        },
      };
    }

    if (matchedDoc.state === 'STATE_ACTIVE') {
      const pathBCfg = getBookConfig(session.book);
      setCachedStoreInfo(
        {
          storeName: session.storeName,
          bookTitle: session.bookTitle || pathBCfg.title,
          fileName: session.fileName || safeName,
        },
        pathBCfg.key
      );
      return {
        status: 200,
        payload: {
          ok: true,
          book: pathBCfg.key,
          done: true,
          uploadStatus: 'final',
          state: 'STATE_ACTIVE',
          documentName: matchedDoc.name,
          storeName: session.storeName,
          bookTitle: session.bookTitle || pathBCfg.title,
          fileName: session.fileName || safeName,
        },
      };
    }

    return {
      status: 200,
      payload: {
        ok: true,
        done: false,
        uploadStatus: 'final',
        state: matchedDoc.state || 'STATE_PENDING',
        bytesReceived: session.totalSize,
      },
    };
  } catch (err) {
    const info = extractGeminiError(err);
    console.error('Session status check error:', info.code, info.status, err instanceof Error ? err.message : String(err));
    return {
      status: info.status,
      payload: { error: info.message, code: info.code },
    };
  }
}
