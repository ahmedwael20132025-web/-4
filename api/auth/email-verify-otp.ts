import crypto from 'node:crypto';

function readJsonBody(req: { on: (event: string, listener: (...args: unknown[]) => void) => unknown }): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: unknown) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>);
      } catch {
        resolve({});
      }
    });
  });
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed', errorEn: 'Method not allowed' });
    return;
  }
  let body: Record<string, unknown> = {};
  try {
    const parsedBody = req.body;
    if (parsedBody && typeof parsedBody === 'object') {
      body = parsedBody as Record<string, unknown>;
    }
  } catch {
    body = {};
  }
  if (!body.challenge && !body.code) {
    body = await readJsonBody(req);
  }
  const challenge = typeof body.challenge === 'string' ? body.challenge : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!/^\d{6}$/.test(code) || !challenge.includes('.')) {
    res.status(400).json({ error: 'أدخل رمز التحقق المكون من 6 أرقام.', errorEn: 'Enter the 6-digit code.' });
    return;
  }
  const secret = process.env.SESSION_SECRET?.trim() || process.env.GMAIL_SMTP_APP_PASSWORD?.trim() || '';
  const [payload, signature] = challenge.split('.');
  if (!payload || !signature || !secret) {
    res.status(400).json({ error: 'طلب التحقق غير صالح.', errorEn: 'Invalid verification request.' });
    return;
  }
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigA = Buffer.from(signature);
  const sigB = Buffer.from(expected);
  if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
    res.status(400).json({ error: 'رمز التحقق غير صالح.', errorEn: 'Invalid verification code.' });
    return;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      code?: string;
      expiresAt?: number;
    };
    if (!parsed.email || !parsed.code || !parsed.expiresAt || parsed.expiresAt < Date.now()) {
      res.status(400).json({ error: 'انتهت صلاحية الرمز.', errorEn: 'Verification code expired.' });
      return;
    }
    const codeA = Buffer.from(parsed.code);
    const codeB = Buffer.from(code);
    if (codeA.length !== codeB.length || !crypto.timingSafeEqual(codeA, codeB)) {
      res.status(400).json({ error: 'رمز التحقق غير صحيح.', errorEn: 'Incorrect verification code.' });
      return;
    }
    const sessionPayload = Buffer.from(JSON.stringify({ email: parsed.email, iat: Date.now() })).toString('base64url');
    const sessionSignature = crypto.createHmac('sha256', secret).update(sessionPayload).digest('base64url');
    res.status(200).json({
      ok: true,
      verified: true,
      email: parsed.email,
      sessionToken: `${sessionPayload}.${sessionSignature}`,
      firebasePassword: crypto.createHmac('sha256', secret).update(`firebase:${parsed.email}`).digest('hex'),
    });
  } catch {
    res.status(400).json({ error: 'طلب التحقق غير صالح.', errorEn: 'Invalid verification request.' });
  }
}
