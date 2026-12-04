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
  if (body.image !== undefined && body.image !== null) {
    const image = body.image as { mimeType?: unknown; data?: unknown };
    if (
      typeof image !== 'object' ||
      Array.isArray(image) ||
      typeof image.mimeType !== 'string' ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(image.mimeType) ||
      typeof image.data !== 'string' ||
      image.data.length === 0 ||
      image.data.length > 5_600_000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)
    ) {
      return res.status(400).json({
        error: 'الصورة غير صالحة. استخدم صورة PNG أو JPG أو WebP بحجم أقل من 4 ميجابايت.',
        errorEn: 'Invalid image. Use a PNG, JPG, or WebP image smaller than 4 MB.',
      });
    }
  }

  const image = body.image as { mimeType: string; data: string } | undefined;
  const history = Array.isArray(body.history)
    ? body.history
        .slice(-8)
        .flatMap((item: unknown) => {
          if (!item || typeof item !== 'object') return [];
          const entry = item as { role?: unknown; content?: unknown };
          if (
            (entry.role !== 'user' && entry.role !== 'assistant') ||
            typeof entry.content !== 'string' ||
            !entry.content.trim()
          ) return [];
          return [{
            role: entry.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: entry.content.slice(0, 500) }],
          }];
        })
    : [];
  const language = body.language === 'en' ? 'en' : 'ar';
  const lessonTitle = typeof body.lessonTitle === 'string' ? body.lessonTitle.trim().slice(0, 200) : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 100) : '';
  const grade = Number.isInteger(body.grade) && Number(body.grade) >= 1 && Number(body.grade) <= 9
    ? `Grade ${body.grade}`
    : '';
  const lessonContext = [lessonTitle, subject, grade].filter(Boolean).join(' · ');
  const systemInstruction = language === 'ar'
    ? [
        'أنت معلم مصري هادئ وواضح لطلاب الصفوف 1 إلى 9.',
        'أجب مباشرة وبأسلوب طبيعي، بلا تحية محفوظة أو تكرار لعبارات مثل «يا بطل» أو مدح غير مطلوب.',
        'اجعل الرد قصيراً ومناسباً للسؤال؛ اشرح بخطوات بسيطة فقط عندما يحتاج السؤال لذلك.',
        'لا تكرر السؤال ولا تضف خاتمة نمطية. إذا لم تعرف الإجابة، قل ذلك بوضوح ولا تخترع.',
        'لا تدّعِ أنك إنسان أو أن الشرح معتمد رسمياً.',
        lessonContext ? `سياق الدرس: ${lessonContext}.` : '',
      ].filter(Boolean).join(' ')
    : [
        'You are a calm, clear tutor for students in grades 1–9.',
        'Answer directly and naturally. Avoid canned greetings, repetitive praise, and calling the student “champ”.',
        'Keep replies concise and explain in simple steps only when useful.',
        'Do not restate the question or add a canned closing. If unsure, say so instead of guessing.',
        'Do not claim to be human or officially endorsed.',
        lessonContext ? `Lesson context: ${lessonContext}.` : '',
      ].filter(Boolean).join(' ');
  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  let lastError = 'Unknown Gemini API error';
  let failureStatus = 502;
  let capacityExhausted = false;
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
          signal: AbortSignal.timeout(15_000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [
              ...history,
              {
                role: 'user',
                parts: [
                  ...(image ? [{ inlineData: { mimeType: image.mimeType, data: image.data } }] : []),
                  { text: message },
                ],
              },
            ],
            generationConfig: {
              maxOutputTokens: 512,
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
        capacityExhausted = [429, 503].includes(response.status);
        if (capacityExhausted && index < models.length - 1) {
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
      capacityExhausted = false;
      if (index < models.length - 1) {
        console.warn(`AI model ${model} failed; trying fallback model.`);
        continue;
      }
    }
  }

  console.error('AI chat failed:', lastError);
  if (capacityExhausted) {
    return res.status(503).json({
      error: 'المعلم المساعد مشغول حالياً. انتظر لحظات ثم أرسل سؤالك مرة أخرى.',
      errorEn: 'The tutor is temporarily busy. Wait a moment, then try again.',
    });
  }
  return res.status(failureStatus).json({
    error: `تعذر الرد من الذكاء الاصطناعي: ${lastError}`,
    errorEn: `AI service could not respond: ${lastError}`,
  });
}
