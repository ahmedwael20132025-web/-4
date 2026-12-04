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
  const model = 'gemini-3.5-flash-lite';
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: 'أنت فهمني، معلم مصري لطيف ومفيد لطلاب الصفوف 1 إلى 9. اشرح بالهدوء وبالعربية الواضحة وخطوات قصيرة، ولا تدّعِ موافقة المنهج الرسمي.' }],
          },
          contents: [{ role: 'user', parts: [{ text: message }] }],
          generationConfig: {
            maxOutputTokens: 1024,
            thinkingConfig: { thinkingLevel: 'low' },
          },
        }),
      },
    );
    const data = await response.json().catch(() => ({})) as {
      error?: { message?: string; status?: string };
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    if (!response.ok) {
      const error = data.error?.message || `Gemini returned HTTP ${response.status}`;
      console.error('AI chat failed:', error);
      return res.status(502).json({
        error: `تعذر الرد من الذكاء الاصطناعي: ${error}`,
        errorEn: `AI service could not respond: ${error}`,
      });
    }

    const reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (reply) return res.status(200).json({ reply });

    console.error('AI chat failed: Gemini returned no text');
    return res.status(502).json({
      error: 'لم تُرجع خدمة الذكاء الاصطناعي إجابة. حاول مرة أخرى.',
      errorEn: 'The AI service returned no answer. Please try again.',
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    const detail = error instanceof Error ? error.message : 'Network error';
    console.error('AI chat failed:', detail);
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut
        ? 'استغرق الرد وقتاً طويلاً. حاول مرة أخرى.'
        : `تعذر الاتصال بخدمة الذكاء الاصطناعي: ${detail}`,
      errorEn: timedOut
        ? 'The AI response took too long. Please try again.'
        : `Could not connect to the AI service: ${detail}`,
    });
  }
}
