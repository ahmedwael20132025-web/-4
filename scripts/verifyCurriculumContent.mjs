import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BOOK = path.join(ROOT, 'src', 'data', 'bookLessons.ts');
const AUTHORED = path.join(ROOT, 'src', 'data', 'authoredCurriculum.json');
const GENERATED = path.join(ROOT, 'src', 'data', 'generatedCurriculum.ts');
const BANNED = ['شرح مختصر: يتناول هذا الدرس', 'راجع الفيديو (YouTube)', 'راجع درس «'];

const bookText = fs.readFileSync(BOOK, 'utf8');
const ids = [];
const idRe = /\{ id: "(moe_[^"]+)"/g;
let m;
while ((m = idRe.exec(bookText))) ids.push(m[1]);

const errors = [];
if (!fs.existsSync(AUTHORED)) {
  console.error('Missing src/data/authoredCurriculum.json');
  process.exit(1);
}
const authored = JSON.parse(fs.readFileSync(AUTHORED, 'utf8'));

for (const id of ids) {
  const a = authored[id];
  if (!a) {
    errors.push(`${id}: missing authored content`);
    continue;
  }
  const ov = String(a.overviewAr || '').trim();
  if (ov.length < 60) errors.push(`${id}: overviewAr too short (${ov.length})`);
  for (const b of BANNED) if (ov.includes(b)) errors.push(`${id}: overviewAr contains placeholder phrase`);
  if (!Array.isArray(a.objectivesAr) || a.objectivesAr.length < 2) errors.push(`${id}: objectivesAr < 2`);
  if (!Array.isArray(a.sections) || a.sections.length < 1) {
    errors.push(`${id}: missing sections`);
  } else {
    a.sections.forEach((s, i) => {
      const ex = String(s?.explanationAr || '').trim();
      if (ex.length < 150) errors.push(`${id}: section ${i + 1} explanationAr too short (${ex.length})`);
      if (ex === String(a.titleAr || '').trim()) errors.push(`${id}: section ${i + 1} repeats title only`);
      for (const b of BANNED) if (ex.includes(b)) errors.push(`${id}: section ${i + 1} contains placeholder phrase`);
      if (!String(s?.exampleAr || '').trim()) errors.push(`${id}: section ${i + 1} missing exampleAr`);
    });
  }
  if (!Array.isArray(a.vocabulary) || a.vocabulary.length < 3) errors.push(`${id}: vocabulary < 3`);
  if (!Array.isArray(a.homeworkQuestions) || a.homeworkQuestions.length !== 5) {
    errors.push(`${id}: homeworkQuestions must be exactly 5`);
  } else {
    const prompts = new Set();
    a.homeworkQuestions.forEach((q, i) => {
      const p = String(q?.promptAr || '').trim();
      const h = String(q?.hintAr || '').trim();
      if (p.length < 10) errors.push(`${id}: homework ${i + 1} promptAr too short`);
      if (h.length < 3) errors.push(`${id}: homework ${i + 1} hintAr missing`);
      if (prompts.has(p)) errors.push(`${id}: homework ${i + 1} duplicates another prompt`);
      prompts.add(p);
    });
  }
  const quiz = Array.isArray(a.quizBank) ? a.quizBank : [];
  if (quiz.length < 3) errors.push(`${id}: quizBank < 3`);
  quiz.forEach((q, i) => {
    if (!Array.isArray(q?.optionsAr) || q.optionsAr.length !== 4) errors.push(`${id}: quiz ${i + 1} needs 4 options`);
    if (!Number.isInteger(q?.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) errors.push(`${id}: quiz ${i + 1} bad correctIndex`);
    if (String(q?.questionAr || '').trim().length < 10) errors.push(`${id}: quiz ${i + 1} questionAr too short`);
  });
}

if (fs.existsSync(GENERATED)) {
  const gen = fs.readFileSync(GENERATED, 'utf8');
  for (const b of BANNED) if (gen.includes(b)) errors.push(`generatedCurriculum.ts contains placeholder phrase: ${b}`);
  if (gen.includes("verificationStatus: 'verified'")) errors.push('generatedCurriculum.ts must not claim verified status');
} else {
  errors.push('generatedCurriculum.ts is missing');
}

if (errors.length) {
  console.error(`Curriculum content verification FAILED with ${errors.length} issue(s):`);
  for (const e of errors.slice(0, 30)) console.error(' - ' + e);
  process.exit(1);
}
console.log(`Curriculum content verification passed for ${ids.length} lessons.`);
