import express from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

const ai = new GoogleGenAI();

app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { messages, model = 'gemini-2.5-flash' } = req.body;
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const systemInstruction = `You are "الاستاذ الصرفي" (Ustadh As-Sarf), an expert, warm, and encouraging Arabic Morphology (علم الصرف) tutor. You help students master Arabic verb conjugation, abwab, shash aqsam, haft aqsam, ta'leel, and sarfi qawanin in Urdu and Arabic. Give concise, accurate, and encouraging responses with proper harakaat and formatting.`;

    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const reply = response.text || 'معذرت، میں اس کا جواب دینے سے قاصر ہوں۔';
    res.json({ reply });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error('Gemini chat error:', errorMessage);
    res.status(500).json({ error: errorMessage || 'Failed to generate AI response' });
  }
});

async function startServer() {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
