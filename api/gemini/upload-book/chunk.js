import {
  readRawChunkBuffer,
  uploadResumableBookChunk,
  verifyTeacherAuth,
} from '../../_lib/gemini.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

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

  try {
    const sessionToken = req.headers?.['x-upload-session'];
    const offsetHeader = req.headers?.['x-chunk-offset'];
    const isFinalHeader = req.headers?.['x-is-final'];
    const buffer = await readRawChunkBuffer(req);

    const result = await uploadResumableBookChunk({
      sessionToken: typeof sessionToken === 'string' ? sessionToken : '',
      offset: offsetHeader,
      isFinal: isFinalHeader === '1' || isFinalHeader === 'true',
      buffer,
      teacherUid: auth.uid,
    });

    res.status(result.status).json(result.payload);
  } catch (err) {
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'فائل کا حصہ اپلوڈ کرنے میں مسئلہ پیش آیا۔';
    res.status(status).json({ error: message });
  }
}
