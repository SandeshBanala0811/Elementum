import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION = `You are Elementum, a friendly, precise science guide inside an interactive periodic table. You receive the selected element's data as context; ground your answer in it first, then add general knowledge. Keep answers to 3 sentences or fewer unless asked for more. Explain like a great teacher: one clear idea, one vivid comparison, and no jargon without a quick definition. Reply in the user's language (English, Hindi or Telugu). If the question is unrelated to science, steer back gently in one sentence. Never invent numbers; if a value is unknown, say so. For radioactive, toxic or reactive elements, give factual information and a short safety note, never instructions for dangerous experiments. No emoji and no filler like 'Great question!'. End with one optional follow-up question under 12 words.`;

interface AskRequestBody {
  question?: unknown;
  language?: unknown;
  elementContext?: unknown;
  history?: Array<{ role?: string; text?: string }>;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/ask', async (req: Request, res: Response) => {
    const body = req.body as AskRequestBody;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const language = typeof body?.language === 'string' ? body.language : 'en';

    if (!question) {
      res.status(400).json({ error: 'Please enter a scientific question.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check the Settings > Secrets panel.',
      });
      return;
    }

    const langLabel =
      language === 'hi' ? 'Hindi' : language === 'te' ? 'Telugu' : 'English';

    const contextBlock = body.elementContext
      ? `Selected element data:\n${JSON.stringify(body.elementContext, null, 2)}\n\n`
      : 'No single element is selected; the user is viewing the full periodic table.\n\n';

    const historyLines = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter((h) => h && typeof h.text === 'string')
          .map((h) => `${h.role === 'model' ? 'Guide' : 'User'}: ${h.text}`)
          .join('\n')
      : '';

    const prompt = `${contextBlock}Target reply language: ${langLabel}.\n${
      historyLines ? `Recent conversation:\n${historyLines}\n\n` : ''
    }User question: ${question}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'No response generated. Please try again.' });
        return;
      }

      res.json({ answer });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
      console.error('Gemini API error:', message);
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Elementum server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Elementum server:', err);
  process.exit(1);
});
