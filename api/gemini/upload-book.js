import {
  normalizeBookKey,
  streamPdfRequestToTempFile,
  uploadBookToFileSearch,
  verifyTeacherAuth,
} from '../_lib/gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await verifyTeacherAuth(req.headers?.authorization);
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.message });
    return;
  }

  let temp = null;
  try {
    const bookKey = normalizeBookKey(req.headers?.['x-book-key'] || req.query?.book);
    const rawFileName = req.headers?.['x-file-name'];
    let decodedName = bookKey === 'khadimiya' ? 'talilat-khadimiya.pdf' : 'sarf-bhutral.pdf';
    if (typeof rawFileName === 'string' && rawFileName.trim()) {
      try {
        decodedName = decodeURIComponent(rawFileName);
      } catch {
        decodedName = rawFileName;
      }
    }

    temp = await streamPdfRequestToTempFile(req, decodedName, bookKey);
    const result = await uploadBookToFileSearch({
      filePath: temp.tmpFile,
      originalFileName: decodedName,
      mimeType: temp.mimeType,
      book: bookKey,
    });
    res.status(result.status).json(result.payload);
  } catch (err) {
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'کتاب اپلوڈ کرنے میں مسئلہ پیش آیا۔';
    res.status(status).json({ error: message });
  } finally {
    temp?.cleanup?.();
  }
}
