import { CANDIDATE_MODELS, getGeminiClient } from '../_lib/gemini.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader?.('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const configured = Boolean(getGeminiClient());
  res.status(200).json({ ok: configured, model: CANDIDATE_MODELS[0].model });
}
