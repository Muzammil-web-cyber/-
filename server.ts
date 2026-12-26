import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  CANDIDATE_MODELS,
  checkBookUploadOperationStatus,
  getGeminiClient,
  initResumableBookUpload,
  readRawChunkBuffer,
  resolveActiveStoreInfo,
  runGeminiChat,
  streamPdfRequestToTempFile,
  uploadBookToFileSearch,
  uploadResumableBookChunk,
  verifyTeacherAuth,
} from './api/_lib/gemini.js';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const jsonParser = express.json({ limit: '1mb' });

app.get('/api/gemini/health', (_req, res) => {
  const configured = Boolean(getGeminiClient());
  res.json({ ok: configured, model: CANDIDATE_MODELS[0].model });
});

app.get('/api/gemini/book-status', async (_req, res) => {
  try {
    const info = await resolveActiveStoreInfo();
    res.json({
      configured: Boolean(info?.storeName),
      bookTitle: info?.bookTitle || 'مترجم صرف بھترال',
      fileName: info?.fileName || '',
    });
  } catch {
    res.json({ configured: false, bookTitle: 'مترجم صرف بھترال', fileName: '' });
  }
});

app.post('/api/gemini/upload-book', async (req, res) => {
  const auth = await verifyTeacherAuth(req.headers.authorization);
  if (!auth.ok) {
    res.status(auth.status ?? 403).json({ error: auth.message });
    return;
  }

  let temp: { tmpFile: string; cleanup: () => void; size: number; mimeType: string } | null = null;
  try {
    const rawFileName = req.headers['x-file-name'];
    let decodedName = 'sarf-bhutral.pdf';
    if (typeof rawFileName === 'string' && rawFileName.trim()) {
      try {
        decodedName = decodeURIComponent(rawFileName);
      } catch {
        decodedName = rawFileName;
      }
    }

    temp = await streamPdfRequestToTempFile(req, decodedName);
    const result = await uploadBookToFileSearch({
      filePath: temp.tmpFile,
      originalFileName: decodedName,
      mimeType: temp.mimeType,
    });
    res.status(result.status).json(result.payload);
  } catch (err: unknown) {
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'کتاب اپلوڈ کرنے میں مسئلہ پیش آیا۔';
    res.status(status).json({ error: message });
  } finally {
    temp?.cleanup();
  }
});

app.post('/api/gemini/upload-book/init', jsonParser, async (req, res) => {
  const auth = await verifyTeacherAuth(req.headers.authorization);
  if (!auth.ok) {
    res.status(auth.status ?? 403).json({ error: auth.message });
    return;
  }

  const result = await initResumableBookUpload({
    fileName: req.body?.fileName,
    fileSize: req.body?.fileSize,
    mimeType: req.body?.mimeType,
    teacherUid: auth.uid,
  });
  res.status(result.status).json(result.payload);
});

app.post('/api/gemini/upload-book/chunk', async (req, res) => {
  const auth = await verifyTeacherAuth(req.headers.authorization);
  if (!auth.ok) {
    res.status(auth.status ?? 403).json({ error: auth.message });
    return;
  }

  try {
    const sessionToken = req.headers['x-upload-session'];
    const offsetHeader = req.headers['x-chunk-offset'];
    const isFinalHeader = req.headers['x-is-final'];
    const buffer = await readRawChunkBuffer(req);

    const result = await uploadResumableBookChunk({
      sessionToken: typeof sessionToken === 'string' ? sessionToken : '',
      offset: offsetHeader,
      isFinal: isFinalHeader === '1' || isFinalHeader === 'true',
      buffer,
      teacherUid: auth.uid,
    });
    res.status(result.status).json(result.payload);
  } catch (err: unknown) {
    const status =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'فائل کا حصہ اپلوڈ کرنے میں مسئلہ پیش آیا۔';
    res.status(status).json({ error: message });
  }
});

app.post('/api/gemini/upload-book/status', jsonParser, async (req, res) => {
  const auth = await verifyTeacherAuth(req.headers.authorization);
  if (!auth.ok) {
    res.status(auth.status ?? 403).json({ error: auth.message });
    return;
  }

  const result = await checkBookUploadOperationStatus({
    operationName: req.body?.operationName,
    storeName: req.body?.storeName,
    fileName: req.body?.fileName,
    sessionToken: req.body?.sessionToken,
    cleanupPrevious: Boolean(req.body?.cleanupPrevious),
    teacherUid: auth.uid,
  });
  res.status(result.status).json(result.payload);
});

app.post('/api/gemini/chat', jsonParser, async (req, res) => {
  const result = await runGeminiChat(req.body);
  res.status(result.status).json(result.payload);
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (isProduction && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
