import assert from 'node:assert/strict';
import sendOtpHandler from '../api/auth/whatsapp-send-otp';
import verifyOtpHandler from '../api/auth/whatsapp-verify-otp';
import {
  createAuthenticationTemplatePayload,
  normalizeWhatsAppPhone,
} from '../api/_lib/whatsappOtp';

const envKeys = [
  'WHATSAPP_ACCESS_TOKEN',
  'WHATSAPP_PHONE_NUMBER_ID',
  'WHATSAPP_OTP_TEMPLATE_NAME',
  'WHATSAPP_OTP_TEMPLATE_LANGUAGE',
  'SESSION_SECRET',
  'FIREBASE_SERVICE_ACCOUNT_JSON',
] as const;
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;

for (const key of envKeys) delete process.env[key];
process.env.WHATSAPP_ACCESS_TOKEN = 'test-token';
process.env.WHATSAPP_PHONE_NUMBER_ID = 'test-phone-number-id';
process.env.WHATSAPP_OTP_TEMPLATE_NAME = 'approved_authentication_template';
process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE = 'en_US';
process.env.SESSION_SECRET = 'test-session-secret-with-at-least-32-characters';

let fetchCalled = false;
globalThis.fetch = async () => {
  fetchCalled = true;
  return new Response('{}', { status: 200 });
};
console.error = () => {};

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
  assert.equal(normalizeWhatsAppPhone('+20 10 1234 5678'), '201012345678');
  assert.equal(normalizeWhatsAppPhone('01012345678'), '201012345678');
  assert.equal(normalizeWhatsAppPhone('not-a-phone'), null);
  assert.deepEqual(createAuthenticationTemplatePayload(
    '201012345678',
    'approved_authentication_template',
    'en_US',
    '123456',
  ), {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: '201012345678',
    type: 'template',
    template: {
      name: 'approved_authentication_template',
      language: { code: 'en_US' },
      components: [
        { type: 'body', parameters: [{ type: 'text', text: '123456' }] },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: '123456' }],
        },
      ],
    },
  });

  process.env.WHATSAPP_OTP_TEMPLATE_NAME = 'hello_world';
  await sendOtpHandler({ method: 'POST', body: { phone: '+201012345678' } }, response);
  assert.equal(statusCode, 503);
  assert.match(String(responseBody?.errorEn), /hello_world/);

  statusCode = 0;
  responseBody = undefined;
  process.env.WHATSAPP_OTP_TEMPLATE_NAME = 'approved_authentication_template';
  await sendOtpHandler({ method: 'POST', body: { phone: '+201012345678' } }, response);
  assert.equal(statusCode, 503);
  assert.equal(fetchCalled, false, 'Do not send an OTP without durable Firebase storage');

  statusCode = 0;
  responseBody = undefined;
  await verifyOtpHandler({
    method: 'POST',
    body: { phone: '+201012345678', code: '123456', challengeId: 'A'.repeat(43) },
  }, response);
  assert.equal(statusCode, 503);
  assert.equal('verified' in (responseBody ?? {}), false);
  console.log('WhatsApp Authentication template and secure-storage checks passed.');
} finally {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
  for (const key of envKeys) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
