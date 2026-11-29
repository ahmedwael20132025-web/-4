import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { getOtpFirebaseApp } from './firebaseAdmin.js';

export const WHATSAPP_OTP_TTL_MS = 10 * 60 * 1000;
const PHONE_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

export class WhatsAppOtpStoreError extends Error {
  constructor(
    message: string,
    readonly errorEn: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export function normalizeWhatsAppPhone(rawPhone: unknown): string | null {
  if (typeof rawPhone !== 'string') return null;
  let digits = rawPhone.replace(/[^0-9]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!digits.startsWith('20')) {
    if (digits.startsWith('0')) digits = digits.slice(1);
    digits = `20${digits}`;
  }
  return /^20(?:10|11|12|15)\d{8}$/.test(digits) ? digits : null;
}

export function getWhatsAppSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters.');
  }
  return secret;
}

export function createAuthenticationTemplatePayload(
  phone: string,
  templateName: string,
  language: string,
  code: string,
) {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: phone,
    type: 'template',
    template: {
      name: templateName,
      language: { code: language },
      components: [
        { type: 'body', parameters: [{ type: 'text', text: code }] },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: code }],
        },
      ],
    },
  };
}

function hmac(secret: string, value: string): string {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

function safeHashEquals(expectedHex: string, actualHex: string): boolean {
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = Buffer.from(actualHex, 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export async function reserveWhatsAppOtp(
  db: Firestore,
  phone: string,
  ipAddress: string,
  challengeId: string,
  code: string,
  secret: string,
  now = Date.now(),
): Promise<void> {
  const phoneHash = hmac(secret, `phone:${phone}`);
  const phoneLimitRef = db.collection('whatsappOtpRateLimits').doc(phoneHash);
  const ipHash = hmac(secret, `ip:${ipAddress}`);
  const ipLimitRef = db.collection('whatsappOtpIpLimits').doc(ipHash);
  const challengeRef = db.collection('whatsappOtpChallenges').doc(challengeId);

  await db.runTransaction(async (transaction) => {
    const [phoneLimitSnapshot, ipLimitSnapshot] = await Promise.all([
      transaction.get(phoneLimitRef),
      transaction.get(ipLimitRef),
    ]);
    const phoneLimit = phoneLimitSnapshot.data();
    const lastSentAt = phoneLimit?.lastSentAt;
    if (typeof lastSentAt === 'number' && now - lastSentAt < PHONE_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((PHONE_RESEND_COOLDOWN_MS - (now - lastSentAt)) / 1000);
      throw new WhatsAppOtpStoreError(
        `انتظر ${waitSeconds} ثانية قبل طلب رمز جديد.`,
        `Wait ${waitSeconds} seconds before requesting another code.`,
        429,
      );
    }

    const ipLimit = ipLimitSnapshot.data();
    const windowStartedAt = typeof ipLimit?.windowStartedAt === 'number' ? ipLimit.windowStartedAt : now;
    const withinWindow = now - windowStartedAt < 10 * 60 * 1000;
    const requestCount = withinWindow && typeof ipLimit?.requestCount === 'number'
      ? ipLimit.requestCount
      : 0;
    if (requestCount >= 8) {
      throw new WhatsAppOtpStoreError(
        'تم تجاوز عدد طلبات الرمز المسموح. انتظر قليلاً ثم حاول مجدداً.',
        'Too many OTP requests. Wait a few minutes and try again.',
        429,
      );
    }

    transaction.set(ipLimitRef, {
      windowStartedAt: withinWindow ? windowStartedAt : now,
      requestCount: requestCount + 1,
      expireAt: now + 24 * 60 * 60 * 1000,
    });
    if (typeof phoneLimit?.activeChallengeId === 'string') {
      transaction.delete(db.collection('whatsappOtpChallenges').doc(phoneLimit.activeChallengeId));
    }
    transaction.set(phoneLimitRef, {
      lastSentAt: now,
      activeChallengeId: challengeId,
      expireAt: now + 24 * 60 * 60 * 1000,
    });
    transaction.create(challengeRef, {
      phoneHash,
      codeHash: hmac(secret, `otp:${phone}:${code}`),
      createdAt: now,
      expiresAt: now + WHATSAPP_OTP_TTL_MS,
      expireAt: now + 24 * 60 * 60 * 1000,
      attempts: 0,
    });
  });
}

export async function discardWhatsAppOtp(db: Firestore, challengeId: string): Promise<void> {
  await db.collection('whatsappOtpChallenges').doc(challengeId).delete();
}

export async function verifyWhatsAppOtp(
  db: Firestore,
  phone: string,
  challengeId: string,
  code: string,
  secret: string,
  now = Date.now(),
): Promise<'verified' | 'incorrect' | 'expired' | 'locked' | 'missing'> {
  const phoneHash = hmac(secret, `phone:${phone}`);
  const challengeRef = db.collection('whatsappOtpChallenges').doc(challengeId);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(challengeRef);
    if (!snapshot.exists) return 'missing';
    const record = snapshot.data();
    if (!record || record.phoneHash !== phoneHash) return 'missing';
    if (typeof record.expiresAt !== 'number' || now >= record.expiresAt) {
      transaction.delete(challengeRef);
      return 'expired';
    }

    const attempts = typeof record.attempts === 'number' ? record.attempts : OTP_MAX_ATTEMPTS;
    if (attempts >= OTP_MAX_ATTEMPTS) {
      transaction.delete(challengeRef);
      return 'locked';
    }

    const matches = safeHashEquals(
      String(record.codeHash || ''),
      hmac(secret, `otp:${phone}:${code}`),
    );
    if (!matches) {
      if (attempts + 1 >= OTP_MAX_ATTEMPTS) {
        transaction.delete(challengeRef);
        return 'locked';
      }
      transaction.update(challengeRef, { attempts: attempts + 1 });
      return 'incorrect';
    }

    transaction.delete(challengeRef);
    return 'verified';
  });
}

export async function createVerifiedWhatsAppSession(phone: string) {
  const { getAuth } = await import('firebase-admin/auth');
  const uid = `wa_${phone}`;
  const firebaseCustomToken = await getAuth(await getOtpFirebaseApp()).createCustomToken(uid, {
    phone_verified: true,
  });
  return { firebaseCustomToken };
}
