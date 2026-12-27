import {
  initResumableBookUpload,
  verifyTeacherAuth,
} from '../../_lib/gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await verifyTeacherAuth(req.headers?.authorization);
  if (!auth.ok) {
    res.status(auth.status ?? 403).json({ error: auth.message });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'درخواست کا فارمیٹ درست نہیں ہے۔' });
      return;
    }
  }

  const result = await initResumableBookUpload({
    fileName: body?.fileName,
    fileSize: body?.fileSize,
    mimeType: body?.mimeType,
    book: body?.book,
    teacherUid: auth.uid,
  });

  res.status(result.status).json(result.payload);
}
