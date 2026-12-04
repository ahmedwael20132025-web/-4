import assert from 'node:assert/strict';
import aiChatHandler from '../api/ai/chat';

const originalApiKey = process.env.GEMINI_API_KEY;
const originalFetch = globalThis.fetch;
process.env.GEMINI_API_KEY = 'test-gemini-key';

let requestedUrl = '';
let requestBody: Record<string, unknown> | undefined;
globalThis.fetch = async (input, init) => {
  requestedUrl = String(input);
  requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
  assert.ok(init?.signal instanceof AbortSignal, 'AI requests should have a timeout');
  return new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: 'الإجابة ٤.' }] } }],
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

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
  assert.match(requestedUrl, /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.deepEqual(requestBody?.generationConfig, {
    maxOutputTokens: 1024,
    thinkingConfig: { thinkingLevel: 'low' },
  });
  console.log('AI chat model and response checks passed.');
} finally {
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalApiKey;
}
