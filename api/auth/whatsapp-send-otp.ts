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
  const rawPhone = typeof body.phone === 'string' ? body.phone : '';
  const digits = rawPhone.replace(/[^0-9]/g, '');
  const phone = digits.startsWith('20') ? digits : `20${digits}`;
  if (!/^20\d{9,10}$/.test(phone)) {
    return res.status(400).json({ error: 'أدخل رقم هاتف مصري صحيحاً يبدأ بـ +20.', errorEn: 'Enter a valid Egyptian phone number starting with +20.' });
  }
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) {
    return res.status(503).json({ error: 'بيانات واتساب غير مضبوطة.', errorEn: 'WhatsApp credentials are not configured.' });
  }
  const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME?.trim();
  if (!templateName) {
    return res.status(503).json({
      error: 'يلزم إعداد قالب تحقق OTP معتمد من Meta قبل الإرسال.',
      errorEn: 'Configure an approved Meta authentication template before sending OTP messages.',
    });
  }
  const templateLanguage = process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE?.trim() || 'en_US';
  const code = crypto.randomInt(100000, 1000000).toString();
  try {
    const waResponse = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phone,
        type: 'template',
        template: {
          name: templateName,
          language: { code: templateLanguage },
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
      }),
    });
    if (!waResponse.ok) {
      const detail = await waResponse.text().catch(() => '');
      console.error('WhatsApp send failed:', waResponse.status, detail);
      return res.status(502).json({
        error: 'رفضت Meta إرسال الرمز. تحقق من اعتماد قالب OTP ورقم المستلم.',
        errorEn: 'Meta rejected the OTP. Check that the authentication template and recipient are approved.',
      });
    }
    const result = await waResponse.json() as { messages?: Array<{ id?: string }> };
    const messageId = result.messages?.[0]?.id;
    if (!messageId) {
      console.error('WhatsApp send returned no message ID:', JSON.stringify(result));
      return res.status(502).json({
        error: 'لم تؤكد Meta قبول رسالة التحقق.',
        errorEn: 'Meta did not confirm acceptance of the verification message.',
      });
    }
    const secret = process.env.SESSION_SECRET?.trim() || token;
    const payload = Buffer.from(JSON.stringify({ phone, code, expiresAt: Date.now() + 600000 })).toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    return res.status(200).json({ ok: true, phone, messageId, expiresInSeconds: 600, challenge: `${payload}.${signature}` });
  } catch (error) {
    console.error('WhatsApp request failed:', error instanceof Error ? error.message : 'network error');
    return res.status(502).json({ error: 'تعذر الاتصال بخدمة واتساب.', errorEn: 'Could not reach WhatsApp.' });
  }
}
