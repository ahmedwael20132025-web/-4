import assert from 'node:assert/strict';
import aiChatHandler from '../api/ai/chat';

const originalApiKey = process.env.GEMINI_API_KEY;
const originalFetch = globalThis.fetch;
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;
process.env.GEMINI_API_KEY = 'test-gemini-key';

const requestedUrls: string[] = [];
let queuedResponses: Response[] = [];
let requestBody: Record<string, unknown> | undefined;
globalThis.fetch = async (input, init) => {
  requestedUrls.push(String(input));
  requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
  assert.ok(init?.signal instanceof AbortSignal, 'AI requests should have a timeout');
  return queuedResponses.shift() ?? new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: 'الإجابة ٤.' }] } }],
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
console.warn = () => {};
console.error = () => {};

const response = {
  statusCode: 0,
  body: undefined as Record<string, unknown> | undefined,
  status(code: number) {
    this.statusCode = code;
    return this;
  },
  json(body: Record<string, unknown>) {
    this.body = body;
    return this;
  },
};

try {
  await aiChatHandler({
    method: 'POST',
    body: {
      message: 'كم ناتج ٢ + ٢؟',
      history: [
        { role: 'user', content: 'أنا أذاكر الجمع.' },
        { role: 'assistant', content: 'سنحل مسألة بسيطة.' },
      ],
      image: { mimeType: 'image/png', data: 'AQID' },
      lessonTitle: 'الجمع',
      subject: 'رياضيات',
      grade: 4,
      language: 'ar',
    },
  }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body?.reply, 'الإجابة ٤.');
  assert.match(requestedUrls[0], /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.deepEqual(requestBody?.generationConfig, {
    maxOutputTokens: 512,
    thinkingConfig: { thinkingLevel: 'low' },
  });
  assert.deepEqual(requestBody?.contents, [
    { role: 'user', parts: [{ text: 'أنا أذاكر الجمع.' }] },
    { role: 'model', parts: [{ text: 'سنحل مسألة بسيطة.' }] },
    {
      role: 'user',
      parts: [
        { inlineData: { mimeType: 'image/png', data: 'AQID' } },
        { text: 'كم ناتج ٢ + ٢؟' },
      ],
    },
  ]);
  const systemInstruction = requestBody?.systemInstruction as { parts: Array<{ text: string }> };
  assert.match(systemInstruction.parts[0].text, /بلا تحية محفوظة/);
  assert.match(systemInstruction.parts[0].text, /سياق الدرس: الجمع · رياضيات · Grade 4/);

  requestedUrls.length = 0;
  response.statusCode = 0;
  response.body = undefined;
  queuedResponses = [
    new Response(JSON.stringify({ error: { message: 'This model is currently experiencing high demand.' } }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    }),
    new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: 'الإجابة ٤.' }] } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  ];
  await aiChatHandler({ method: 'POST', body: { message: 'كم ناتج ٢ + ٢؟' } }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(requestedUrls.length, 2, 'retry with the fallback model after overload');
  assert.match(requestedUrls[0], /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.match(requestedUrls[1], /models\/gemini-3\.8-flash:generateContent$/);

  requestedUrls.length = 0;
  response.statusCode = 0;
  response.body = undefined;
  queuedResponses = [
    new Response(JSON.stringify({ error: { message: 'High demand.' } }), { status: 503 }),
    new Response(JSON.stringify({ error: { message: 'High demand.' } }), { status: 503 }),
  ];
  await aiChatHandler({ method: 'POST', body: { message: 'كم ناتج ٢ + ٢؟' } }, response);
  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, {
    error: 'المعلم المساعد مشغول حالياً. انتظر لحظات ثم أرسل سؤالك مرة أخرى.',
    errorEn: 'The tutor is temporarily busy. Wait a moment, then try again.',
  });
  assert.equal(requestedUrls.length, 2);

  requestedUrls.length = 0;
  response.statusCode = 0;
  response.body = undefined;
  queuedResponses = [new Response(JSON.stringify({ error: { message: 'Invalid API key.' } }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  })];
  await aiChatHandler({ method: 'POST', body: { message: 'كم ناتج ٢ + ٢؟' } }, response);
  assert.equal(response.statusCode, 502);
  assert.equal(requestedUrls.length, 1, 'do not retry non-capacity errors');
  console.log('AI chat model and response checks passed.');
} finally {
  globalThis.fetch = originalFetch;
  console.warn = originalConsoleWarn;
  console.error = originalConsoleError;
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalApiKey;
}
