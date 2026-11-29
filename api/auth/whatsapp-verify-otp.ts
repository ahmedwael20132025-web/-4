import { getOtpFirestore } from '../_lib/firebaseAdmin.js';
import {
  createVerifiedWhatsAppSession,
  getWhatsAppSessionSecret,
  normalizeWhatsAppPhone,
  verifyWhatsAppOtp,
} from '../_lib/whatsappOtp.js';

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
  const body = await readBody(req);
  const phone = normalizeWhatsAppPhone(body.phone);
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const challengeId = typeof body.challengeId === 'string' ? body.challengeId : '';
  if (!phone || !/^\d{6}$/.test(code) || !/^[A-Za-z0-9_-]{43}$/.test(challengeId)) {
    return res.status(400).json({
      error: 'أدخل رقم الهاتف ورمز التحقق الصحيحين.',
      errorEn: 'Enter the phone number and a valid verification code.',
    });
  }

  try {
    const secret = getWhatsAppSessionSecret();
    const result = await verifyWhatsAppOtp(await getOtpFirestore(), phone, challengeId, code, secret);
    if (result !== 'verified') {
      const responses = {
        incorrect: {
          status: 400,
          error: 'رمز التحقق غير صحيح.',
          errorEn: 'Incorrect verification code.',
        },
        expired: {
          status: 400,
          error: 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.',
          errorEn: 'Verification code expired. Request a new one.',
        },
        locked: {
          status: 429,
          error: 'تم استنفاد المحاولات. اطلب رمزاً جديداً.',
          errorEn: 'Too many attempts. Request a new code.',
        },
        missing: {
          status: 400,
          error: 'طلب التحقق غير صالح أو انتهت صلاحيته.',
          errorEn: 'Verification request is invalid or expired.',
        },
      } as const;
      const response = responses[result];
      return res.status(response.status).json({ error: response.error, errorEn: response.errorEn });
    }

    return res.status(200).json({
      ok: true,
      verified: true,
      ...await createVerifiedWhatsAppSession(phone),
    });
  } catch (error) {
    console.error('WhatsApp OTP verification failed:', error instanceof Error ? error.message : 'unknown error');
    return res.status(503).json({
      error: 'تعذر التحقق الآن. تأكد من إعدادات الخادم وحاول لاحقاً.',
      errorEn: 'Could not verify the code. Check server configuration and try again.',
    });
  }
}
