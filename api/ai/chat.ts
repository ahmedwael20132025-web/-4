async function readBody(req: any): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body;
  const MAX_BYTES = 7 * 1024 * 1024;
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;
    const finish = (value: Record<string, unknown>) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    req.on('data', (chunk: unknown) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      totalBytes += buf.length;
      if (totalBytes > MAX_BYTES) {
        chunks.length = 0;
        finish({});
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      try {
        finish(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        finish({});
      }
    });
    req.on('error', () => finish({}));
  });
}

// Lightweight in-memory rate limit for the serverless handler.
// Vercel calls this function directly, so it does not pass through Express.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;
const MAX_BUCKET_KEYS = 500;
const rateBuckets = new Map<string, number[]>();

function getClientKey(req: any): string {
  const forwarded = req?.headers?.['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : typeof forwarded === 'string' ? forwarded.split(',')[0] : '';
  return (raw || req?.socket?.remoteAddress || 'unknown').toString().trim();
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > MAX_BUCKET_KEYS) {
    for (const [k, list] of rateBuckets.entries()) {
      const active = list.filter((t) => now - t < RATE_WINDOW_MS);
      if (active.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, active);
    }
  }
  const stamps = (rateBuckets.get(clientKey) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (stamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(clientKey, stamps);
    return true;
  }
  stamps.push(now);
  rateBuckets.set(clientKey, stamps);
  return false;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (isRateLimited(getClientKey(req))) {
    return res.status(429).json({
      error: 'تم تجاوز الحد المسموح به للطلبات مؤقتاً. يرجى الانتظار بضع دقائق والمحاولة مجدداً.',
      errorEn: 'Rate limit reached temporarily. Please wait a few minutes and try again.',
    });
  }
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
  const reliabilityRule = language === 'ar'
    ? 'إذا كانت المعلومة غير مؤكدة أو خارج نطاق الدرس، قل ذلك بصراحة في جملة قصيرة واطلب من الطالب مراجعة الكتاب المدرسي أو سؤال معلمه.'
    : 'If information is uncertain or outside the lesson, say so in one short sentence and ask the student to check the school book or teacher.';
  const systemInstruction = language === 'ar'
    ? [
        'أنت معلم مصري هادئ وواضح لطلاب الصفوف 1 إلى 9.',
        'أجب مباشرة وبأسلوب طبيعي، بلا تحية محفوظة أو تكرار لعبارات مثل «يا بطل» أو مدح غير مطلوب.',
        'اجعل الرد قصيراً ومناسباً للسؤال؛ اشرح بخطوات بسيطة فقط عندما يحتاج السؤال لذلك.',
        'لا تكرر السؤال ولا تضف خاتمة نمطية. إذا لم تعرف الإجابة، قل ذلك بوضوح ولا تخترع.',
        'لا تدّعِ أنك إنسان أو أن الشرح معتمد رسمياً.',
        reliabilityRule,
        lessonContext ? `سياق الدرس: ${lessonContext}.` : '',
      ].filter(Boolean).join(' ')
    : [
        'You are a calm, clear tutor for students in grades 1–9.',
        'Answer directly and naturally. Avoid canned greetings, repetitive praise, and calling the student “champ”.',
        'Keep replies concise and explain in simple steps only when useful.',
        'Do not restate the question or add a canned closing. If unsure, say so instead of guessing.',
        'Do not claim to be human or officially endorsed.',
        reliabilityRule,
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
      if (reply) {
        return res.status(200).json({
          reply,
          reliability: 'ai_unverified',
          notice: language === 'ar'
            ? 'الإجابة من مساعد ذكي وقد تحتاج مراجعة. راجع الكتاب المدرسي أو اسأل معلمك.'
            : 'This answer comes from an AI assistant and may need checking. Check your school book or ask your teacher.',
        });
      }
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
    error: failureStatus === 504
      ? 'استغرق الرد وقتاً أطول من المتوقع. حاول مرة أخرى.'
      : 'تعذر الرد من الذكاء الاصطناعي حالياً. حاول مرة أخرى بعد قليل.',
    errorEn: failureStatus === 504
      ? 'The answer took too long. Please try again.'
      : 'The AI service could not respond right now. Please try again shortly.',
  });
}
