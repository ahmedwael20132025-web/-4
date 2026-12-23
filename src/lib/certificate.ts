export interface CertificateData {
  studentName: string;
  gradeLabel: string;
  title: string;
  detail: string;
  date: string;
  certId: string;
  language?: 'ar' | 'en';
  score?: number;
  totalQuestions?: number;
  percent?: number;
  appreciation?: string;
  subjectLabel?: string;
}

export function getAppreciationLabel(percent: number, language: 'ar' | 'en' = 'ar'): string {
  const safe = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  if (language === 'en') {
    if (safe >= 90) return 'Excellent with Honors';
    if (safe >= 75) return 'Very Good';
    if (safe >= 60) return 'Good';
    return 'Participation & Effort';
  }
  if (safe >= 90) return 'ممتاز مع مرتبة الشرف';
  if (safe >= 75) return 'جيد جداً';
  if (safe >= 60) return 'جيد';
  return 'مشاركة ومثابرة';
}

const esc = (v: string): string =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c),
  );

const CERT_CSS = `
@page { size: A4 landscape; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #ffffff; }
body {
  font-family: 'Cairo', 'Plus Jakarta Sans', Tahoma, Arial, sans-serif;
  color: #0f172a;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.page {
  width: 297mm;
  height: 210mm;
  padding: 9mm;
  background: #ffffff;
}
.outer-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border: 3px solid #0f766e;
  border-radius: 6px;
  padding: 4mm;
  background: linear-gradient(135deg, #f0fdfa 0%, #ffffff 35%, #ffffff 65%, #fffbeb 100%);
}
.inner-frame {
  position: relative;
  width: 100%;
  height: 100%;
  border: 1.5px solid #b45309;
  border-radius: 4px;
  padding: 9mm 14mm 7mm;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
  overflow: hidden;
}
.corner {
  position: absolute;
  width: 16mm;
  height: 16mm;
  pointer-events: none;
}
.corner.tl { top: 2.5mm; left: 2.5mm; }
.corner.tr { top: 2.5mm; right: 2.5mm; transform: scaleX(-1); }
.corner.bl { bottom: 2.5mm; left: 2.5mm; transform: scaleY(-1); }
.corner.br { bottom: 2.5mm; right: 2.5mm; transform: scale(-1, -1); }
.watermark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.04;
  pointer-events: none;
}
.header {
  position: relative;
  z-index: 1;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.brand-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 800;
  color: #0f766e;
  letter-spacing: 0.04em;
  padding-bottom: 2mm;
  border-bottom: 1px solid #d1fae5;
}
.brand-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #b45309;
  display: inline-block;
}
.cert-title {
  margin: 4mm 0 1mm;
  font-size: 31px;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.25;
}
.cert-sub {
  font-size: 12.5px;
  font-weight: 600;
  color: #475569;
}
.body-section {
  position: relative;
  z-index: 1;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2.5mm;
}
.presented-to {
  font-size: 12.5px;
  font-weight: 600;
  color: #64748b;
}
.student-name {
  min-width: 56%;
  font-size: 32px;
  font-weight: 800;
  color: #0f766e;
  padding: 0 10mm 2mm;
  border-bottom: 2px solid #d97706;
  line-height: 1.25;
}
.meta-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  font-weight: 700;
  color: #334155;
  margin-top: 1mm;
}
.detail-text {
  font-size: 15px;
  line-height: 1.75;
  color: #1e293b;
  max-width: 82%;
  margin: 1mm 0 0;
}
.score-strip {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-top: 2.5mm;
  padding: 2.2mm 7mm;
  border-radius: 999px;
  background: #f0fdfa;
  border: 1px solid #99f6e4;
  font-size: 13px;
  font-weight: 700;
  color: #115e59;
}
.score-strip .sep {
  width: 1px;
  height: 14px;
  background: #99f6e4;
}
.appreciation-tag {
  color: #92400e;
  font-weight: 800;
}
.footer {
  position: relative;
  z-index: 1;
  width: 100%;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: end;
  gap: 12px;
  padding-top: 3mm;
}
.footer-col {
  font-size: 11.5px;
  line-height: 1.7;
  color: #334155;
}
.footer-col.start { text-align: start; }
.footer-col.end { text-align: end; }
.sig-line {
  display: inline-block;
  min-width: 48mm;
  border-top: 1px solid #94a3b8;
  padding-top: 1.5mm;
  font-weight: 700;
  color: #0f172a;
}
.mono-ref {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10.5px;
  color: #0f766e;
  font-weight: 600;
  direction: ltr;
  unicode-bidi: isolate;
}
.seal-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.disclaimer {
  position: relative;
  z-index: 1;
  width: 100%;
  margin-top: 2mm;
  padding-top: 2mm;
  border-top: 1px dashed #cbd5e1;
  font-size: 9.5px;
  font-weight: 600;
  color: #64748b;
}
`;

const CORNER_SVG = `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 4H46M4 4V46" stroke="#b45309" stroke-width="2.2"/>
  <path d="M12 12H36M12 12V36" stroke="#0f766e" stroke-width="1.3"/>
  <circle cx="12" cy="12" r="2.8" fill="#b45309"/>
  <path d="M4 22L22 4" stroke="#d97706" stroke-width="1" opacity="0.65"/>
</svg>`;

const SEAL_SVG = (isEn: boolean) => `<svg width="92" height="92" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Platform seal">
  <circle cx="50" cy="50" r="46" fill="#fffbeb" stroke="#b45309" stroke-width="2.2" stroke-dasharray="3 2"/>
  <circle cx="50" cy="50" r="39" fill="#0f766e" stroke="#b45309" stroke-width="1.4"/>
  <circle cx="50" cy="50" r="33" fill="none" stroke="#fef3c7" stroke-width="1"/>
  <path d="M50 20L52.6 25.5L58.7 26.2L54.2 30.3L55.4 36.3L50 33.4L44.6 36.3L45.8 30.3L41.3 26.2L47.4 25.5Z" fill="#fcd34d"/>
  <text x="50" y="53" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800" font-family="Cairo, Arial, sans-serif">${isEn ? 'FAHHEMNY' : 'فهمني'}</text>
  <text x="50" y="67" text-anchor="middle" fill="#fef3c7" font-size="7.5" font-weight="700" font-family="Cairo, Arial, sans-serif">${isEn ? 'LEARNING SEAL' : 'ختم الإنجاز'}</text>
</svg>`;

const WATERMARK_SVG = `<svg width="260" height="260" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="50" r="44" fill="none" stroke="#0f766e" stroke-width="2"/>
  <circle cx="50" cy="50" r="34" fill="none" stroke="#b45309" stroke-width="1.5"/>
  <text x="50" y="57" text-anchor="middle" fill="#0f766e" font-size="18" font-weight="800" font-family="Cairo, Arial, sans-serif">فهمني</text>
</svg>`;

export function printCompletionCertificate(data: CertificateData): void {
  if (typeof document === 'undefined') return;
  const lang = data.language === 'en' ? 'en' : 'ar';
  const isEn = lang === 'en';
  const dir = isEn ? 'ltr' : 'rtl';
  const computedPercent =
    typeof data.percent === 'number'
      ? Math.round(data.percent)
      : typeof data.score === 'number' && typeof data.totalQuestions === 'number' && data.totalQuestions > 0
        ? Math.round((data.score / data.totalQuestions) * 100)
        : undefined;
  const appreciationText =
    data.appreciation || (typeof computedPercent === 'number' ? getAppreciationLabel(computedPercent, lang) : undefined);

  const hasScoreStrip =
    (typeof data.score === 'number' && typeof data.totalQuestions === 'number' && data.totalQuestions > 0) ||
    typeof computedPercent === 'number' ||
    Boolean(appreciationText);

  const scoreParts: string[] = [];
  if (typeof data.score === 'number' && typeof data.totalQuestions === 'number' && data.totalQuestions > 0) {
    scoreParts.push(
      `<span>${isEn ? 'Score:' : 'الدرجة:'} <b dir="ltr">${esc(String(data.score))}/${esc(String(data.totalQuestions))}</b></span>`,
    );
  }
  if (typeof computedPercent === 'number') {
    scoreParts.push(`<span>${isEn ? 'Percent:' : 'النسبة:'} <b dir="ltr">${esc(String(computedPercent))}%</b></span>`);
  }
  if (appreciationText) {
    scoreParts.push(
      `<span class="appreciation-tag">${isEn ? 'Tier:' : 'التقدير:'} ${esc(appreciationText)}</span>`,
    );
  }

  const scoreStripHtml = hasScoreStrip
    ? `<div class="score-strip">${scoreParts.join('<span class="sep"></span>')}</div>`
    : '';

  const html = `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8"/>
<title>${esc(isEn ? `Certificate — ${data.title}` : `شهادة — ${data.title}`)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800&family=IBM+Plex+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet"/>
<style>${CERT_CSS}</style>
</head>
<body>
  <div class="page">
    <div class="outer-frame">
      <div class="inner-frame">
        <div class="corner tl">${CORNER_SVG}</div>
        <div class="corner tr">${CORNER_SVG}</div>
        <div class="corner bl">${CORNER_SVG}</div>
        <div class="corner br">${CORNER_SVG}</div>
        <div class="watermark">${WATERMARK_SVG}</div>

        <header class="header">
          <div class="brand-row">
            <span class="brand-dot"></span>
            <span>${isEn ? 'FAHHEMNY EDUCATIONAL PLATFORM' : 'منصة فهمني التعليمية — Fahhemny'}</span>
            <span class="brand-dot"></span>
          </div>
          <div class="cert-title">${esc(data.title)}</div>
          <div class="cert-sub">${
            isEn
              ? 'Egyptian Learning Companion for Primary & Preparatory Students'
              : 'رفيق التعلّم الرقمي لطلاب المرحلة الابتدائية والإعدادية'
          }</div>
        </header>

        <main class="body-section">
          <div class="presented-to">${
            isEn ? 'This certificate of appreciation is proudly presented to' : 'تُمنح هذه الشهادة تقديراً لجهد ومثابرة الطالب/ة'
          }</div>
          <div class="student-name">${esc(data.studentName || (isEn ? 'Fahhemny Student' : 'طالب فهمني'))}</div>
          <div class="meta-row">
            <span>${esc(data.gradeLabel)}</span>
            ${data.subjectLabel ? `<span>•</span><span>${esc(data.subjectLabel)}</span>` : ''}
          </div>
          <p class="detail-text">${esc(data.detail)}</p>
          ${scoreStripHtml}
        </main>

        <footer class="footer">
          <div class="footer-col start">
            <div><b>${isEn ? 'Issue Date:' : 'تاريخ الإصدار:'}</b> ${esc(data.date)}</div>
            <div><b>${isEn ? 'Certificate ID:' : 'رقم التحقق:'}</b> <span class="mono-ref">${esc(data.certId)}</span></div>
          </div>
          <div class="seal-wrap">${SEAL_SVG(isEn)}</div>
          <div class="footer-col end">
            <div class="sig-line">${
              isEn ? 'Fahhemny Platform — Student Ahmed Project' : 'منصة فهمني التعليمية — مشروع الطالب أحمد'
            }</div>
            <div>fahmny.vercel.app</div>
          </div>
        </footer>

        <div class="disclaimer">${
          isEn
            ? 'This is an educational platform achievement certificate issued by Fahhemny to motivate learners. It is NOT an official school, Ministry, or government certificate.'
            : 'شهادة تقدير وإنجاز تعليمي تحفيزية صادرة من منصة فهمني التعليمية وليست شهادة مدرسية أو وزارية أو حكومية رسمية.'
        }</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  window.setTimeout(() => {
    try {
      win.focus();
      win.print();
    } catch {
      // Printing may be blocked by the browser.
    }
    window.setTimeout(() => frame.remove(), 2000);
  }, 700);
}
