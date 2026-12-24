import { GoogleGenAI } from '@google/genai';

export const SYSTEM_INSTRUCTION = `You are "Help by AI" (الاستاذ الصرفي), an expert, warm, and encouraging Arabic Morphology (علم الصرف) tutor for the academy "مکتبِ صرف" (Maktab-e-Sarf).
You help students master Arabic verb conjugation (گردانیں), abwab (ثلاثی مجرد، مزید فیہ، رباعی), shash aqsam, haft aqsam, seegha identification (صیغہ، بر وزن، بحث، حروف اصلیہ، معلل/غیر معلل), ta'leel (تعلیل), and sarfi qawanin.
Be strictly accurate about the 6 Abwab of Thulathi Mujarrad (ثلاثی مجرد):
- باب نَصَرَ يَنْصُرُ (فَعَلَ يَفْعُلُ) e.g. نَصَرَ، کَتَبَ، خَلَقَ
- باب ضَرَبَ يَضْرِبُ (فَعَلَ يَفْعِلُ) e.g. ضَرَبَ، جَلَسَ، غَفَرَ
- باب فَتَحَ يَفْتَحُ (فَعَلَ يَفْعَلُ) e.g. فَتَحَ، ذَهَبَ، قَرَأَ
- باب سَمِعَ يَسْمَعُ (فَعِلَ يَفْعَلُ) e.g. سَمِعَ، عَلِمَ، حَمِدَ
- باب كَرُمَ يَكْرُمُ (فَعُلَ يَفْعُلُ) e.g. كَرُمَ، حَسُنَ، عَظُمَ
- باب حَسِبَ يَحْسِبُ (فَعِلَ يَفْعِلُ) e.g. حَسِبَ، وَرِثَ
Respond in clear, simple Urdu (with proper Arabic harakaat/اعراب for Arabic words and examples). If the student writes in English, reply in English while preserving Arabic diacritics.
Keep answers concise, accurate, well-structured, and encouraging.`;

export const CANDIDATE_MODELS: Array<{
  model: string;
  timeout: number;
  maxRetries: number;
  generation_config?: { thinking_level: 'low' | 'minimal' };
}> = [
  { model: 'gemini-3.5-flash-lite', timeout: 12000, maxRetries: 1 },
  { model: 'gemini-4-hydrogen', timeout: 12000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
  { model: 'gemini-helium', timeout: 15000, maxRetries: 0, generation_config: { thinking_level: 'low' } },
];

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function extractGeminiError(err: unknown): { status: number; message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      message: 'GEMINI_API_KEY درست نہیں ہے۔ براہ کرم Settings > Secrets یا Vercel Environment Variables میں چیک کریں۔',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Gemini تک رسائی کی اجازت نہیں ملی۔ براہ کرم API key کی اجازت چیک کریں۔',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('429')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'اس وقت Gemini کی حد (quota) مکمل ہو چکی ہے۔ تھوڑی دیر بعد کوشش کریں۔',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'منتخب AI ماڈل دستیاب نہیں۔ براہ کرم دوبارہ کوشش کریں۔',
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
      message: 'اس وقت AI سروس پر رش ہے۔ براہ کرم چند سیکنڈ بعد دوبارہ کوشش کریں۔',
    };
  }
  return {
    status: 500,
    code: 'INTERNAL_ERROR',
    message: raw || 'AI جواب تیار کرنے میں مسئلہ پیش آیا۔',
  };
}

export async function runGeminiChat(body: unknown): Promise<{
  status: number;
  payload: Record<string, unknown>;
}> {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 503,
        payload: {
          error: 'Gemini ابھی کنیکٹ نہیں ہے۔ براہ کرم Settings > Secrets یا Vercel Environment Variables میں GEMINI_API_KEY شامل کریں۔',
          code: 'MISSING_API_KEY',
        },
      };
    }

    const parsedBody = (typeof body === 'object' && body !== null ? body : {}) as {
      messages?: unknown;
      lang?: string;
    };
    const { messages, lang = 'ur' } = parsedBody;

    if (!Array.isArray(messages) || messages.length === 0) {
      return {
        status: 400,
        payload: { error: 'Messages array is required.' },
      };
    }

    const sanitized = messages
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
          typeof m === 'object' &&
          m !== null &&
          'role' in m &&
          ((m as { role: unknown }).role === 'user' || (m as { role: unknown }).role === 'assistant') &&
          'content' in m &&
          typeof (m as { content: unknown }).content === 'string' &&
          (m as { content: string }).content.trim().length > 0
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
          error: lang === 'ur' ? 'براہ کرم اپنا سوال لکھیں۔' : 'Please enter a valid question.',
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
              m.role === 'user' ? `Student: ${m.content}` : `Tutor: ${m.content}`
            ),
            '',
            `Student's latest question: ${latestUserMessage}`,
          ].join('\n')
        : latestUserMessage;

    let lastErr: unknown;
    let interaction: Awaited<ReturnType<typeof ai.interactions.create>> | null = null;
    let usedModel = CANDIDATE_MODELS[0].model;

    for (const candidate of CANDIDATE_MODELS) {
      try {
        interaction = await ai.interactions.create(
          {
            model: candidate.model,
            input: promptInput,
            system_instruction: SYSTEM_INSTRUCTION,
            ...(candidate.generation_config ? { generation_config: candidate.generation_config } : {}),
            store: false,
          },
          {
            timeout: candidate.timeout,
            maxRetries: candidate.maxRetries,
          }
        );
        usedModel = candidate.model;
        break;
      } catch (err: unknown) {
        lastErr = err;
        const info = extractGeminiError(err);
        console.warn(
          `Gemini attempt failed on ${candidate.model}:`,
          info.code,
          err instanceof Error ? err.message : String(err)
        );
        if (info.code === 'API_KEY_INVALID' || info.code === 'PERMISSION_DENIED') {
          throw err;
        }
      }
    }

    if (!interaction) {
      throw lastErr || new Error('All Gemini model attempts failed.');
    }

    const reply =
      interaction.output_text?.trim() ||
      (lang === 'ur'
        ? 'معذرت، اس سوال کا واضح جواب تیار نہیں ہو سکا۔ براہ کرم دوبارہ پوچھیں۔'
        : 'Sorry, could not generate a clear reply. Please try again.');

    return {
      status: 200,
      payload: { reply, model: usedModel },
    };
  } catch (err: unknown) {
    const info = extractGeminiError(err);
    console.error('Gemini chat error:', info.code, err instanceof Error ? err.message : String(err));
    return {
      status: info.status,
      payload: { error: info.message, code: info.code },
    };
  }
}
