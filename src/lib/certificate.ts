export interface CertificateData {
  studentName: string;
  gradeLabel: string;
  title: string;
  detail: string;
  date: string;
  certId: string;
}

const esc = (v: string): string =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

const CERT_CSS = `@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Cairo,Tahoma,sans-serif;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}.p{width:297mm;height:210mm;padding:12mm}.f{width:100%;height:100%;border:8px double #0f766e;border-radius:18px;padding:9mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;background:linear-gradient(135deg,#f0fdfa,#fff 45%,#f0fdfa)}.b{font-size:15px;font-weight:700;color:#0f766e}.t{font-size:32px;font-weight:800;margin-top:2mm}.s{font-size:13px;color:#475569}.n{font-size:30px;font-weight:800;color:#0f766e;border-bottom:2px dashed #99f6e4;padding-bottom:2mm;margin-top:3mm}.g{font-size:15px;color:#334155;margin-top:2mm}.d{font-size:16px;line-height:1.8;margin-top:3mm;max-width:85%}.ft{width:100%;display:flex;justify-content:space-between;align-items:flex-end;font-size:12px;color:#475569}.sl{width:26mm;height:26mm;border-radius:50%;border:3px solid #0f766e;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:10px;color:#0f766e}.nt{font-size:10px;color:#64748b}`;

export function printCompletionCertificate(data: CertificateData): void {
  if (typeof document === 'undefined') return;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>شهادة — ${esc(data.title)}</title><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" rel="stylesheet"/><style>${CERT_CSS}</style></head><body><div class="p"><div class="f"><div><div class="b">فهمني — Fahhemny</div><div class="t">${esc(data.title)}</div><div class="s">منصة تعليمية مصرية لطلاب المرحلة الابتدائية والإعدادية</div></div><div style="width:100%"><div class="n">${esc(data.studentName || 'طالب فهمني')}</div><div class="g">${esc(data.gradeLabel)}</div><div class="d">${esc(data.detail)}</div></div><div class="ft"><div style="text-align:start"><div>تاريخ الإصدار: ${esc(data.date)}</div><div>رقم الشهادة: ${esc(data.certId)}</div></div><div class="sl"><span>فهمني</span><span>إنجاز تعليمي</span></div><div style="text-align:end"><div>مشروع الطالب أحمد</div><div>fahimni-pi.vercel.app</div></div></div><div class="nt">شهادة إنجاز تعليمي غير رسمية من منصة فهمني وليست شهادة مدرسية أو حكومية.</div></div></div></body></html>`;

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
