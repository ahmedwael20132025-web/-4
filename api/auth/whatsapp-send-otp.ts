import crypto from 'node:crypto';
import { getOtpFirestore } from '../_lib/firebaseAdmin.js';
import {
  createAuthenticationTemplatePayload,
  discardWhatsAppOtp,
  getWhatsAppSessionSecret,
  normalizeWhatsAppPhone,
  reserveWhatsAppOtp,
  WhatsAppOtpStoreError,
  WHATSAPP_OTP_TTL_MS,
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
  if (!phone) {
    return res.status(400).json({
      error: 'أدخل رقم هاتف مصرياً صحيحاً يبدأ بـ +20.',
      errorEn: 'Enter a valid Egyptian phone number starting with +20.',
    });
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME?.trim();
  const language = process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE?.trim() || 'en_US';
  if (!accessToken || !phoneNumberId || !templateName || templateName.toLowerCase() === 'hello_world') {
    return res.status(503).json({
      error: 'اضبط بيانات واتساب واسم قالب Authentication معتمد. قالب hello_world لا يدعم OTP.',
      errorEn: 'Configure WhatsApp credentials and an approved Authentication template. hello_world does not support OTP.',
    });
  }

  let secret: string;
  let db: Awaited<ReturnType<typeof getOtpFirestore>>;
  try {
    secret = getWhatsAppSessionSecret();
    db = await getOtpFirestore();
  } catch (error) {
    console.error('WhatsApp OTP configuration error:', error instanceof Error ? error.message : 'unknown error');
    return res.status(503).json({
      error: 'تخزين التحقق الآمن غير مضبوط. أضف إعدادات Firebase Admin وSESSION_SECRET.',
      errorEn: 'Secure OTP storage is not configured. Set Firebase Admin credentials and SESSION_SECRET.',
    });
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  const challengeId = crypto.randomBytes(32).toString('base64url');
  const forwardedFor = req.headers?.['x-forwarded-for'];
  const ipAddress = typeof forwardedFor === 'string'
    ? forwardedFor.split(',')[0].trim()
    : typeof req.socket?.remoteAddress === 'string'
      ? req.socket.remoteAddress
      : 'unknown';
  try {
    await reserveWhatsAppOtp(db, phone, ipAddress, challengeId, code, secret);
  } catch (error) {
    if (error instanceof WhatsAppOtpStoreError) {
      return res.status(error.statusCode).json({ error: error.message, errorEn: error.errorEn });
    }
    console.error('WhatsApp OTP reservation failed:', error instanceof Error ? error.message : 'unknown error');
    return res.status(503).json({
      error: 'تعذر حفظ رمز التحقق بأمان. حاول لاحقاً.',
      errorEn: 'Could not securely store the verification code. Try again later.',
    });
  }

  try {
    const waResponse = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(createAuthenticationTemplatePayload(phone, templateName, language, code)),
    });
    if (!waResponse.ok) {
      const detail = await waResponse.json().catch(() => ({})) as {
        error?: { message?: string; code?: number; error_subcode?: number; fbtrace_id?: string };
      };
      const metaMessage = detail.error?.message?.slice(0, 300);
      console.error('WhatsApp OTP send rejected:', {
        status: waResponse.status,
        code: detail.error?.code,
        subcode: detail.error?.error_subcode,
        traceId: detail.error?.fbtrace_id,
        message: metaMessage,
      });
      await discardWhatsAppOtp(db, challengeId);
      return res.status(502).json({
        error: metaMessage
          ? `رفضت Meta رسالة التحقق: ${metaMessage}`
          : 'رفضت Meta رسالة التحقق. تحقق من القالب ورقم الإرسال والمستلم.',
        errorEn: metaMessage
          ? `Meta rejected the OTP: ${metaMessage}`
          : 'Meta rejected the OTP. Check the template, sender, and recipient.',
      });
    }

    const result = await waResponse.json() as { messages?: Array<{ id?: string }> };
    const messageId = result.messages?.[0]?.id;
    if (!messageId) {
      console.error('WhatsApp OTP send returned no message ID.');
      await discardWhatsAppOtp(db, challengeId);
      return res.status(502).json({
        error: 'لم تؤكد Meta قبول رسالة التحقق.',
        errorEn: 'Meta did not confirm acceptance of the verification message.',
      });
    }

    return res.status(200).json({
      ok: true,
      phone,
      challengeId,
      messageId,
      expiresInSeconds: WHATSAPP_OTP_TTL_MS / 1000,
    });
  } catch (error) {
    try {
      await discardWhatsAppOtp(db, challengeId);
    } catch (cleanupError) {
      console.error('Could not discard failed WhatsApp OTP:', cleanupError instanceof Error ? cleanupError.message : 'unknown error');
    }
    console.error('WhatsApp OTP request failed:', error instanceof Error ? error.message : 'network error');
    return res.status(502).json({
      error: 'تعذر الاتصال بخدمة واتساب.',
      errorEn: 'Could not reach WhatsApp.',
    });
  }
}
