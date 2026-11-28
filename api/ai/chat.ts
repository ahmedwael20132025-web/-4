import { GoogleGenAI } from '@google/genai';

async function readBody(req: any): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body;
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: unknown) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))));
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { resolve({}); }
    });
  });
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return res.status(503).json({ error: 'مفتاح الذكاء الاصطناعي غير مضبوط.', errorEn: 'AI API key is not configured.' });
  const body = await readBody(req);
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
  if (!message) return res.status(400).json({ error: 'اكتب رسالتك أولاً.', errorEn: 'Enter a message first.' });
  try {
    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: message,
      config: {
        systemInstruction: 'أنت فهمني، معلم مصري لطيف ومفيد لطلاب الصفوف 1 إلى 9. اشرح بالهدوء وبالعربية الواضحة وخطوات قصيرة، ولا تدّعِ موافقة المنهج الرسمي.',
      },
    });
    return res.status(200).json({ reply: response.text || '' });
  } catch (error) {
    console.error('AI chat failed:', error instanceof Error ? error.message : 'unknown error');
    return res.status(502).json({ error: 'تعذر الرد من الذكاء الاصطناعي حالياً.', errorEn: 'AI service could not respond.' });
  }
}
