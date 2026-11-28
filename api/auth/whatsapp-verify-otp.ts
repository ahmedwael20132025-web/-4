import crypto from 'node:crypto';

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
  const challenge = typeof body.challenge === 'string' ? body.challenge : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!/^\d{6}$/.test(code) || !challenge.includes('.')) return res.status(400).json({ error: 'أدخل الرمز المكوّن من 6 أرقام.', errorEn: 'Enter the 6-digit code.' });
  const secret = process.env.SESSION_SECRET?.trim() || process.env.WHATSAPP_ACCESS_TOKEN?.trim() || '';
  const [payload, signature] = challenge.split('.');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigA = Buffer.from(signature);
  const sigB = Buffer.from(expected);
  if (!secret || !payload || sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) return res.status(400).json({ error: 'طلب التحقق غير صالح.', errorEn: 'Invalid verification request.' });
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { phone?: string; code?: string; expiresAt?: number };
    if (!parsed.phone || !parsed.code || !parsed.expiresAt || parsed.expiresAt < Date.now()) return res.status(400).json({ error: 'انتهت صلاحية الرمز.', errorEn: 'Verification code expired.' });
    const codeA = Buffer.from(parsed.code);
    const codeB = Buffer.from(code);
    if (codeA.length !== codeB.length || !crypto.timingSafeEqual(codeA, codeB)) return res.status(400).json({ error: 'رمز التحقق غير صحيح.', errorEn: 'Incorrect verification code.' });
    const virtualEmail = `${parsed.phone}@whatsapp.fahimny.local`;
    const sessionPayload = Buffer.from(JSON.stringify({ email: virtualEmail, iat: Date.now() })).toString('base64url');
    const sessionSignature = crypto.createHmac('sha256', secret).update(sessionPayload).digest('base64url');
    return res.status(200).json({ ok: true, verified: true, email: virtualEmail, sessionToken: `${sessionPayload}.${sessionSignature}`, firebasePassword: crypto.createHmac('sha256', secret).update(`firebase:${virtualEmail}`).digest('hex') });
  } catch {
    return res.status(400).json({ error: 'طلب التحقق غير صالح.', errorEn: 'Invalid verification request.' });
  }
}
