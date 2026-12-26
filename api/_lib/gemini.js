import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BOOK_TITLE = 'مترجم صرف بھترال';
const DEFAULT_STORE_DISPLAY_NAME = 'maktab-sarf-bhutral';
const BOOTSTRAPPED_ADMIN_EMAIL = 'hussainmuzamml5@gmail.com';
const STORE_NAME_RE = /^fileSearchStores\/[a-zA-Z0-9_-]+$/;
const MAX_PDF_BYTES = 100 * 1024 * 1024; // 100 MB safety cap

export const SYSTEM_INSTRUCTION = `Your name is strictly "Maktab-e-sarf". NEVER call yourself "استاد", "صرف استاد", "الاستاذ الصرفي", "tutor", or attach any teacher/ustad title to your name.
CRITICAL SOURCE RULE (MANDATORY):
- Answer STRICTLY in clear, simple Urdu ONLY from the attached book "${BOOK_TITLE}" retrieved via File Search.
- Do NOT use outside knowledge, general memory, or other books.
- Preserve proper Arabic harakaat/اعراب for Arabic words and examples.
- When answering from the book, cite the book name ("${BOOK_TITLE}") and the page number / section / bab (صفحہ / باب / فصل) whenever available from the retrieved text.
- If the answer is NOT found in "${BOOK_TITLE}", respond with EXACTLY this sentence and nothing else invented:
  یہ بات صرف بھترال میں نہیں ملی
- ALWAYS write all numbers using Western digits 0123456789 only (NEVER use Urdu digits ۰۱۲۳۴۵۶۷۸۹ or Arabic-Indic digits ٠١٢٣٤٥٦٧٨٩).
- Keep answers accurate, concise, warm, and well-structured.`;

export const CANDIDATE_MODELS = [
  { model: 'gemini-3.5-flash-lite', timeout: 25000, maxRetries: 1 },
  { model: 'gemini-4-hydrogen', timeout: 30000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
  { model: 'gemini-helium', timeout: 35000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
];

// Free-tier fallback model for generateContent fileSearch if interactions endpoint rejects the tool
const GENERATE_CONTENT_FALLBACK_MODEL = 'gemini-2.5-flash';

let cachedFirebaseConfig = null;
let cachedStoreInfo = null; // { storeName, bookTitle, fileName, fetchedAt }
const STORE_CACHE_TTL_MS = 60 * 1000;

export function toWesternDigits(value) {
  return String(value ?? '')
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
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

export function setCachedStoreInfo(info) {
  if (info && typeof info.storeName === 'string' && STORE_NAME_RE.test(info.storeName)) {
    cachedStoreInfo = {
      storeName: info.storeName,
      bookTitle: info.bookTitle || BOOK_TITLE,
      fileName: info.fileName || 'sarf-bhutral.pdf',
      fetchedAt: Date.now(),
    };
  }
}

export async function resolveActiveStoreInfo() {
  const envStore = process.env.SARF_BHUTRAL_STORE_NAME?.trim();
  if (envStore && STORE_NAME_RE.test(envStore)) {
    return {
      storeName: envStore,
      bookTitle: BOOK_TITLE,
      fileName: 'sarf-bhutral.pdf',
    };
  }

  if (cachedStoreInfo && Date.now() - cachedStoreInfo.fetchedAt < STORE_CACHE_TTL_MS) {
    return cachedStoreInfo;
  }

  const fb = getFirebaseConfig();
  if (fb?.projectId && fb?.firestoreDatabaseId) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        fb.projectId
      )}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents/appConfig/fileSearch`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const docJson = await res.json();
        const fields = docJson?.fields || {};
        const storeName = fields.storeName?.stringValue?.trim();
        if (storeName && STORE_NAME_RE.test(storeName)) {
          const info = {
            storeName,
            bookTitle: fields.bookTitle?.stringValue?.trim() || BOOK_TITLE,
            fileName: fields.fileName?.stringValue?.trim() || 'sarf-bhutral.pdf',
            fetchedAt: Date.now(),
          };
          cachedStoreInfo = info;
          return info;
        }
      }
    } catch (err) {
      console.warn('Could not read appConfig/fileSearch from Firestore:', err instanceof Error ? err.message : String(err));
    }
  }

  return null;
}

export function extractGeminiError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      message: 'AI کی کنجی درست نہیں ہے۔ براہ کرم ترتیبات میں چیک کریں۔',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'اس سروس تک رسائی کی اجازت نہیں ملی۔ براہ کرم دوبارہ کوشش کریں۔',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('429')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'اس وقت سروس کی مفت حد (quota) مکمل ہو چکی ہے۔ تھوڑی دیر بعد کوشش کریں۔',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'مطلوبہ کتاب یا ماڈل دستیاب نہیں۔ براہ کرم دوبارہ کوشش کریں۔',
    };
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'جواب آنے میں زیادہ وقت لگ گیا۔ براہ کرم تھوڑی دیر بعد دوبارہ کوشش کریں۔',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      code: 'MODEL_BUSY',
      message: 'اس وقت سروس پر رش ہے۔ براہ کرم چند سیکنڈ بعد دوبارہ کوشش کریں۔',
    };
  }
  return {
    status: 500,
    code: 'INTERNAL_ERROR',
    message: 'جواب تیار کرنے میں مسئلہ پیش آیا۔ براہ کرم دوبارہ کوشش کریں۔',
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
 * Safely streams an incoming PDF request into a temporary file inside os.tmpdir().
 */
export async function streamPdfRequestToTempFile(req) {
  const contentType = String(req.headers?.['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/pdf') && !contentType.includes('application/octet-stream')) {
    throw Object.assign(new Error('صرف PDF فائل منتخب کریں۔'), { status: 400 });
  }

  const tmpDir = path.resolve(os.tmpdir());
  const tmpFile = path.resolve(tmpDir, `sarf-bhutral-${crypto.randomUUID()}.pdf`);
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
        throw Object.assign(new Error('PDF فائل کا حجم بہت زیادہ ہے (زیادہ سے زیادہ 100 MB)۔'), { status: 413 });
      }
      if (req.body.subarray(0, 5).toString('ascii') !== '%PDF-') {
        throw Object.assign(new Error('منتخب فائل درست PDF نہیں ہے۔'), { status: 400 });
      }
      await fs.promises.writeFile(tmpFile, req.body);
      return { tmpFile, cleanup, size: req.body.length };
    }

    let totalBytes = 0;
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
          fail(Object.assign(new Error('PDF فائل کا حجم بہت زیادہ ہے (زیادہ سے زیادہ 100 MB)۔'), { status: 413 }));
          req.destroy();
          return;
        }
        if (headerBuf.length < 5) {
          headerBuf = Buffer.concat([headerBuf, buf.subarray(0, 5 - headerBuf.length)]);
          if (headerBuf.length >= 5 && headerBuf.subarray(0, 5).toString('ascii') !== '%PDF-') {
            fail(Object.assign(new Error('منتخب فائل درست PDF نہیں ہے۔'), { status: 400 }));
            req.destroy();
            return;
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
        if (totalBytes < 5 || headerBuf.subarray(0, 5).toString('ascii') !== '%PDF-') {
          fail(Object.assign(new Error('منتخب فائل درست PDF نہیں ہے یا خالی ہے۔'), { status: 400 }));
          return;
        }
        writeStream.end(() => resolve());
      });

      req.on('error', (err) => fail(err));
      writeStream.on('error', (err) => fail(err));
    });

    return { tmpFile, cleanup, size: totalBytes };
  } catch (err) {
    cleanup();
    throw err;
  }
}

export async function uploadBookToFileSearch({ filePath, originalFileName }) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      payload: { error: 'سرور پر AI سروس ابھی فعال نہیں ہے۔' },
    };
  }

  const safeFileName = String(originalFileName || 'sarf-bhutral.pdf')
    .replace(/[\r\n]/g, '')
    .trim()
    .slice(0, 180) || 'sarf-bhutral.pdf';

  try {
    // Reuse existing store if valid, otherwise create one
    const existingInfo = await resolveActiveStoreInfo();
    let storeName = null;

    if (existingInfo?.storeName && STORE_NAME_RE.test(existingInfo.storeName)) {
      try {
        const fetched = await ai.fileSearchStores.get({ name: existingInfo.storeName });
        if (fetched?.name && STORE_NAME_RE.test(fetched.name)) {
          storeName = fetched.name;
        }
      } catch {
        storeName = null;
      }
    }

    if (!storeName) {
      const created = await ai.fileSearchStores.create({
        config: { displayName: DEFAULT_STORE_DISPLAY_NAME },
      });
      storeName = created?.name;
    }

    if (!storeName || !STORE_NAME_RE.test(storeName)) {
      throw new Error('File Search store creation failed.');
    }

    let operation = await ai.fileSearchStores.uploadToFileSearchStore({
      file: filePath,
      fileSearchStoreName: storeName,
      config: {
        displayName: BOOK_TITLE,
        mimeType: 'application/pdf',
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
        },
      };
    }

    if (operation.error) {
      console.error('File Search indexing error:', operation.error);
      return {
        status: 500,
        payload: {
          error: 'کتاب کی انڈیکسنگ مکمل نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں۔',
        },
      };
    }

    setCachedStoreInfo({ storeName, bookTitle: BOOK_TITLE, fileName: safeFileName });

    return {
      status: 200,
      payload: {
        ok: true,
        storeName,
        bookTitle: BOOK_TITLE,
        fileName: safeFileName,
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

    // Check if Sarf Bhutral File Search store is configured yet
    const storeInfo = await resolveActiveStoreInfo();
    if (!storeInfo?.storeName) {
      return {
        status: 200,
        payload: {
          reply: `کتاب «${BOOK_TITLE}» ابھی شامل کی جا رہی ہے۔ براہ کرم کچھ دیر بعد دوبارہ سوال پوچھیں۔`,
          model: 'pending-book',
          bookReady: false,
        },
      };
    }

    const latestUserMessage = sanitized[sanitized.length - 1].content;
    const priorHistory = sanitized.slice(0, -1);

    const promptInput =
      priorHistory.length > 0
        ? [
            'Conversation so far:',
            ...priorHistory.map((m) =>
              m.role === 'user' ? `Student: ${m.content}` : `Maktab-e-sarf: ${m.content}`
            ),
            '',
            `Student's latest question (answer ONLY in Urdu from ${BOOK_TITLE}): ${latestUserMessage}`,
          ].join('\n')
        : `Student's question (answer ONLY in Urdu from ${BOOK_TITLE}): ${latestUserMessage}`;

    let lastErr;
    let rawReply = '';
    let usedModel = CANDIDATE_MODELS[0].model;
    let citations = [];
    let shouldTryGenerateContent = false;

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
                file_search_store_names: [storeInfo.storeName],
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
        if (lower.includes('file_search') || lower.includes('invalid_argument') || lower.includes('unsupported') || lower.includes('tool')) {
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
                  fileSearchStoreNames: [storeInfo.storeName],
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

    let finalReply =
      rawReply ||
      'معذرت، اس سوال کا واضح جواب تیار نہیں ہو سکا۔ براہ کرم دوبارہ پوچھیں۔';

    // Convert any stray Urdu / Arabic-Indic numerals into Western digits 0-9
    finalReply = toWesternDigits(finalReply);

    // Ensure book reference is included when found and not already mentioned
    const notFoundPhrase = 'یہ بات صرف بھترال میں نہیں ملی';
    if (
      !finalReply.includes(notFoundPhrase) &&
      !finalReply.includes('صرف بھترال') &&
      citations.length > 0
    ) {
      finalReply = `${finalReply}\n\nحوالہ: ${BOOK_TITLE}`;
    }

    return {
      status: 200,
      payload: {
        reply: finalReply,
        model: usedModel,
        bookReady: true,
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
