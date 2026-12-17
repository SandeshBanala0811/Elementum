import type { Express } from 'express';
import { ELEMENT_BY_NUMBER } from './src/data/elements.ts';

const SYSTEM_INSTRUCTION = `You are Elementum, a friendly, precise science guide inside an interactive periodic table. You receive the selected element's data as context; ground your answer in it first, then add general knowledge. Keep answers to 3 sentences or fewer unless asked for more. Explain like a great teacher: one clear idea, one vivid comparison, and no jargon without a quick definition. Reply in the user's language (English, Hindi or Telugu). If the question is unrelated to science, steer back gently in one sentence. Never invent numbers; if a value is unknown, say so. For radioactive, toxic or reactive elements, give factual information and a short safety note, never instructions for dangerous experiments. No emoji and no filler like 'Great question!'. End with one optional follow-up question under 12 words.`;

export function registerGuide(app: Express) {
  const counts = new Map<string, number>();
  let minute = 0, day = 0, used = 0, busy = false;
  app.post('/api/ask', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const { question, language, element, history } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim() || question.length > 400) {
      res.status(400).json({error: 'Enter a question of up to 400 characters.'});
      return;
    }
    const url = process.env.AI_API_URL;
    const key = process.env.AI_API_KEY;
    if (!key || !url || !/^https:\/\/[a-z0-9-]+\.hf\.space\/ask$/.test(url)) {
      res.status(503).json({error: 'The cloud guide is not configured yet.'});
      return;
    }
    const now = Date.now();
    if (minute !== Math.floor(now / 60000)) { counts.clear(); minute = Math.floor(now / 60000); }
    if (day !== Math.floor(now / 86400000)) { day = Math.floor(now / 86400000); used = 0; }
    const ip = req.ip || 'unknown';
    const count = counts.get(ip) || 0;
    if (busy || count >= 10 || used >= 500) {
      res.status(429).json({error: used >= 500 ? 'Daily question limit reached.' : 'The guide is busy. Please retry shortly.'});
      return;
    }
    counts.set(ip, count + 1);
    used++;
    busy = true;
    try {
      const lang = language === 'hi' ? 'Hindi' : language === 'te' ? 'Telugu' : 'English';
      const selected = Number.isInteger(element) ? ELEMENT_BY_NUMBER[element] : null;
      const messages = [
        {role: 'system', content: SYSTEM_INSTRUCTION + ' Reply in ' + lang + '. Element: ' + JSON.stringify(selected ?? null).slice(0,1400)},
        ...(Array.isArray(history) ? history.slice(-4).filter(h => typeof h?.text === 'string').map(h => ({
          role: h.role === 'model' ? 'assistant' : 'user', content: h.text.slice(0,300)
        })) : []),
        {role: 'user', content: question.trim()}
      ];
      const response = await fetch(url, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(90000),
        headers: {'Content-Type':'application/json', Authorization: 'Bearer ' + key},
        body: JSON.stringify({messages})
      });
      if (!response.ok) throw new Error('upstream');
      const data = await response.json();
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('empty');
      res.json({answer:data.answer.trim()});
    } catch {
      res.status(502).json({error:'The AI service may be starting up. Try again in a minute.'});
    } finally { busy = false; }
  });
}

