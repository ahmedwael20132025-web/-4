# الاختبارات والجودة

## أوامر محلية

```bash
npm run lint   # tsc --noEmit
npm test       # firestore.rules.test.ts + tests/*.test.ts
npm run build  # vite build
```

## ماذا تغطي الاختبارات

- `tests/fahhemny.test.ts`: صلاحية الصفوف والمواد، حالة `needs_verification`، سلامة البيانات، منع `window.alert` و`window.open`، ومنع أي أسرار حرفية.
- `tests/ai-chat.test.ts`: مسار النجاح، النموذج البديل عند الزحام، 503 عند امتلاء النماذج، وعدم إعادة المحاولة على أخطاء غير الزحام.
- `tests/platform-ux.test.ts`: مسارات البرمجة.
- `firestore.rules.test.ts`: اختبارات قواعد Firestore.

## GitHub Actions

`.github/workflows/ci.yml` يشغل على كل Pull Request إلى `main` وعلى كل دفعة إلى فروع التطوير:

1. تثبيت Node 24.
2. `npm ci`.
3. `npm run lint`.
4. `npm test`.
5. `npm run build`.

## ملاحظة صدق

الاختبارات تحتاج تثبيت الحزم. لم تُشغَّل محلياً في بيئة غير متصلة، والنتيجة الأدق تظهر في صفحة Actions بعد فتح طلب الدمج.
