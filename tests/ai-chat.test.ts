import assert from 'node:assert/strict';
import aiChatHandler from '../api/ai/chat';

const originalApiKey = process.env.GEMINI_API_KEY;
const originalFetch = globalThis.fetch;
const originalConsoleWarn = console.warn;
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
  await aiChatHandler({ method: 'POST', body: { message: 'كم ناتج ٢ + ٢؟' } }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body?.reply, 'الإجابة ٤.');
  assert.match(requestedUrls[0], /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.deepEqual(requestBody?.generationConfig, {
    maxOutputTokens: 1024,
    thinkingConfig: { thinkingLevel: 'low' },
  });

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
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalApiKey;
}
