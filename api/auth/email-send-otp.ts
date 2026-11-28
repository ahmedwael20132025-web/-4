import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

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
  if (!body.email) {
    body = await readJsonBody(req);
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.', errorEn: 'Please enter a valid email address.' });
    return;
  }
  const gmailUser = process.env.GMAIL_SMTP_USER?.trim();
  const gmailPassword = process.env.GMAIL_SMTP_APP_PASSWORD?.trim();
  if (!gmailUser || !gmailPassword) {
    res.status(503).json({ error: 'مزود البريد غير مضبوط.', errorEn: 'Email provider is not configured.' });
    return;
  }
  const code = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const secret = process.env.SESSION_SECRET?.trim() || gmailPassword;
  const payload = Buffer.from(JSON.stringify({ email, code, expiresAt })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const challenge = `${payload}.${signature}`;
  const lang = body.language === 'en' ? 'en' : 'ar';
  try {
    const smtp = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailPassword.replace(/\s/g, '') },
    });
    await smtp.sendMail({
      from: `فهمني — Fahhemny <${gmailUser}>`,
      to: email,
      subject: lang === 'ar' ? 'رمز التحقق للدخول إلى فهمني' : 'Your Fahhemny Verification Code',
      text: lang === 'ar'
        ? `رمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق.`
        : `Your verification code is: ${code}\nValid for 10 minutes.`,
      html: `<div dir="rtl" style="font-family:sans-serif"><h2>فهمني — Fahhemny</h2><div style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</div><p>صالح لمدة 10 دقائق.</p></div>`,
    });
    res.status(200).json({ ok: true, email, expiresInSeconds: 600, challenge });
  } catch (error) {
    console.error('Gmail OTP delivery failed:', error instanceof Error ? error.message : 'unknown error');
    res.status(502).json({
      error: 'تعذر إرسال رمز التحقق عبر Gmail الآن.',
      errorEn: 'Could not send the verification code through Gmail.',
    });
  }
}
