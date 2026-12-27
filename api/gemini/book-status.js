import { resolveAllBookStores } from '../_lib/gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader?.('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { bhutral, khadimiya } = await resolveAllBookStores();
    res.status(200).json({
      configured: Boolean(bhutral?.storeName),
      bookTitle: bhutral?.bookTitle || 'مترجم صرف بھترال',
      fileName: bhutral?.fileName || '',
      books: {
        bhutral: {
          configured: Boolean(bhutral?.storeName),
          bookTitle: bhutral?.bookTitle || 'مترجم صرف بھترال',
          fileName: bhutral?.fileName || '',
        },
        khadimiya: {
          configured: Boolean(khadimiya?.storeName),
          bookTitle: khadimiya?.bookTitle || 'تعلیلات خادمیہ',
          fileName: khadimiya?.fileName || '',
        },
      },
    });
  } catch {
    res.status(200).json({
      configured: false,
      bookTitle: 'مترجم صرف بھترال',
      fileName: '',
      books: {
        bhutral: { configured: false, bookTitle: 'مترجم صرف بھترال', fileName: '' },
        khadimiya: { configured: false, bookTitle: 'تعلیلات خادمیہ', fileName: '' },
      },
    });
  }
}
