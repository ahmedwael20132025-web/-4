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
  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  let lastError = 'Unknown Gemini API error';
  let failureStatus = 502;
  for (let index = 0; index < models.length; index++) {
    const model = models[index];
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
        lastError = data.error?.message || `Gemini returned HTTP ${response.status}`;
        if ([429, 503].includes(response.status) && index < models.length - 1) {
          console.warn(`AI model ${model} is busy; trying fallback model.`);
          continue;
        }
        break;
      }

      const reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
      if (reply) return res.status(200).json({ reply });
      lastError = 'Gemini returned no text';
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Network error';
      failureStatus = error instanceof Error && error.name === 'TimeoutError' ? 504 : 502;
      if (index < models.length - 1) {
        console.warn(`AI model ${model} failed; trying fallback model.`);
        continue;
      }
    }
  }

  console.error('AI chat failed:', lastError);
  return res.status(failureStatus).json({
    error: `تعذر الرد من الذكاء الاصطناعي: ${lastError}`,
    errorEn: `AI service could not respond: ${lastError}`,
  });
}
