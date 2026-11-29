import assert from 'node:assert/strict';
import handler from '../api/auth/whatsapp-send-otp';
import verifyHandler from '../api/auth/whatsapp-verify-otp';

const originalFetch = globalThis.fetch;
process.env.WHATSAPP_ACCESS_TOKEN = 'test-token';
process.env.WHATSAPP_PHONE_NUMBER_ID = 'test-phone-number-id';
process.env.WHATSAPP_OTP_TEMPLATE_NAME = 'hello_world';
process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE = 'ar';

let sentBody: Record<string, unknown> | undefined;
globalThis.fetch = async (_input, init) => {
  sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
  return new Response(JSON.stringify({ messages: [{ id: 'wamid.test' }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

let statusCode = 0;
let responseBody: Record<string, unknown> | undefined;
const response = {
  status(code: number) {
    statusCode = code;
    return this;
  },
  json(body: Record<string, unknown>) {
    responseBody = body;
    return this;
  },
};

try {
  await handler({ method: 'POST', body: { phone: '+201012345678' } }, response);

  assert.equal(statusCode, 200);
  assert.equal(responseBody?.ok, true);
  assert.equal(responseBody?.testMessage, true);
  assert.equal(responseBody?.messageId, 'wamid.test');
  assert.equal('challenge' in (responseBody ?? {}), false);
  assert.deepEqual((sentBody?.template as Record<string, unknown>), {
    name: 'hello_world',
    language: { code: 'en_US' },
  });
  statusCode = 0;
  responseBody = undefined;
  await verifyHandler({ method: 'POST', body: { code: '123456' } }, response);
  assert.equal(statusCode, 410);
  assert.equal('verified' in (responseBody ?? {}), false);
  console.log('WhatsApp hello_world template payload checks passed.');
} finally {
  globalThis.fetch = originalFetch;
}
