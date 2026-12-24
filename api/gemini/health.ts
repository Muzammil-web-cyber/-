import { CANDIDATE_MODELS, getGeminiClient } from '../_lib/gemini.ts';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(data: unknown): void;
  setHeader?(name: string, value: string): void;
}

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader?.('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const configured = Boolean(getGeminiClient());
  res.status(200).json({ ok: configured, model: CANDIDATE_MODELS[0].model });
}
