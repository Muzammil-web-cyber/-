import { resolveActiveStoreInfo } from '../_lib/gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader?.('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const info = await resolveActiveStoreInfo();
    res.status(200).json({
      configured: Boolean(info?.storeName),
      bookTitle: info?.bookTitle || 'مترجم صرف بھترال',
      fileName: info?.fileName || '',
    });
  } catch {
    res.status(200).json({
      configured: false,
      bookTitle: 'مترجم صرف بھترال',
      fileName: '',
    });
  }
}
