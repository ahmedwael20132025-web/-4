export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  return res.status(410).json({
    error: 'تسجيل الدخول عبر واتساب معطّل. هذا المسار مخصص لاختبار إرسال hello_world فقط.',
    errorEn: 'WhatsApp sign-in is disabled. This integration only tests hello_world message delivery.',
  });
}
