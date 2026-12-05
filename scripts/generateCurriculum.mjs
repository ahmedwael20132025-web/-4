import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'bookLessons.ts');
const OUT = path.join(ROOT, 'src', 'data', 'generatedCurriculum.ts');

const text = fs.readFileSync(SRC, 'utf8');

// Parse BOOK_LESSONS object: keys + lesson arrays
const map = {};
const keyRe = /"(moe_[a-z_]+_g\d+_t\d+)": \[\n([\s\S]*?)\n  \],/g;
let m;
while ((m = keyRe.exec(text))) {
  const id = m[1];
  const body = m[2];
  const lessons = [];
  const lessonRe = /\{ id: "([^"]+)", titleAr: "((?:[^"\\]|\\.)*)", unitTitleAr: "((?:[^"\\]|\\.)*)" \}/g;
  let lm;
  while ((lm = lessonRe.exec(body))) {
    lessons.push({ id: lm[1], titleAr: JSON.parse(`"${lm[2]}"`), unitTitleAr: JSON.parse(`"${lm[3]}"`) });
  }
  if (lessons.length) map[id] = lessons;
}

function subjectOf(bookId) {
  if (bookId.includes('social_studies') || bookId.includes('social')) return 'social_studies';
  if (bookId.includes('arabic')) return 'arabic';
  if (bookId.includes('english')) return 'english';
  if (bookId.includes('math')) return 'math';
  if (bookId.includes('science')) return 'science';
  return 'arabic';
}
function gradeOf(bookId) {
  return Number(bookId.match(/_g(\d+)_/)[1]);
}
function termOf(bookId) {
  return Number(bookId.match(/_t(\d+)$/)[1]);
}
function stageOf(g) {
  return g <= 6 ? 'primary' : 'preparatory';
}

const SUBJECT_EN = {
  arabic: 'Arabic',
  english: 'English',
  math: 'Mathematics',
  science: 'Science',
  social_studies: 'Social Studies',
};
const SUBJECT_AR = {
  arabic: 'اللغة العربية',
  english: 'اللغة الإنجليزية',
  math: 'الرياضيات',
  science: 'العلوم',
  social_studies: 'الدراسات الاجتماعية',
};

const lines = [];
lines.push(`// Auto-generated from src/data/bookLessons.ts (official Egyptian MOE lessons).`);
lines.push(`// Re-run: node scripts/generateCurriculum.mjs`);
lines.push(`import type { CurriculumLesson } from '../types/fahhemny';`);
lines.push(``);
lines.push(`export const GENERATED_CURRICULUM_LESSONS: CurriculumLesson[] = [`);

let count = 0;
for (const [bookId, lessons] of Object.entries(map)) {
  const subject = subjectOf(bookId);
  const grade = gradeOf(bookId);
  const term = termOf(bookId);
  const stage = stageOf(grade);
  const track = subject === 'english' ? 'languages' : 'arabic';
  for (const L of lessons) {
    const title = L.titleAr;
    const unit = L.unitTitleAr || 'الوحدة';
    lines.push(`  {`);
    lines.push(`    id: ${JSON.stringify(L.id)},`);
    lines.push(`    academicYear: '2026-2027',`);
    lines.push(`    stage: '${stage}',`);
    lines.push(`    grade: ${grade},`);
    lines.push(`    track: '${track}',`);
    lines.push(`    term: ${term},`);
    lines.push(`    subject: '${subject}',`);
    lines.push(`    unitTitleAr: ${JSON.stringify(unit)},`);
    lines.push(`    unitTitleEn: ${JSON.stringify(unit)},`);
    lines.push(`    titleAr: ${JSON.stringify(title)},`);
    lines.push(`    titleEn: ${JSON.stringify(title)},`);
    lines.push(`    overviewAr: ${JSON.stringify(`درس: ${title} — ${unit}`)},`);
    lines.push(`    overviewEn: ${JSON.stringify(`Lesson: ${title}`)},`);
    lines.push(`    objectivesAr: [${JSON.stringify(`فهم درس ${title}`)}],`);
    lines.push(`    objectivesEn: [${JSON.stringify(`Understand the lesson: ${title}`)}],`);
    lines.push(`    sections: [`);
    lines.push(`      {`);
    lines.push(`        id: 's1',`);
    lines.push(`        titleAr: ${JSON.stringify(title)},`);
    lines.push(`        titleEn: ${JSON.stringify(title)},`);
    lines.push(`        explanationAr: ${JSON.stringify(`شرح مختصر: يتناول هذا الدرس موضوع «${title}» ضمن وحدة «${unit}». راجع الفيديو (YouTube) أعلاه وكتاب الوزارة PDF لتفاصيل الدرس والتمارين. يمكن سؤال المعلم (AI) لأي توضيح إضافي.`)},`);
    lines.push(`        explanationEn: ${JSON.stringify(`Short explanation: this lesson covers "${title}" within the unit "${unit}". Review the YouTube video above and the ministry PDF for details and exercises. Ask the AI tutor for further clarification.`)},`);
    lines.push(`        exampleAr: '',`);
    lines.push(`        exampleEn: '',`);
    lines.push(`      },`);
    lines.push(`    ],`);
    lines.push(`    vocabulary: [],`);
    lines.push(`    workedExamples: [],`);
    lines.push(`    homeworkQuestions: [`);
    lines.push(`      {`);
    lines.push(`        promptAr: ${JSON.stringify(`راجع درس «${title}» في كتاب الوزارة وأجب عن أسئلة التدريب.`)},`);
    lines.push(`        promptEn: ${JSON.stringify(`Review lesson "${title}" in the ministry textbook and answer the practice questions.`)},`);
    lines.push(`        hintAr: ${JSON.stringify(`استخدم الفيديو أعلاه وكتاب الوزارة PDF.`)},`);
    lines.push(`        hintEn: ${JSON.stringify(`Use the video above and the ministry PDF.`)},`);
    lines.push(`      },`);
    lines.push(`    ],`);
    lines.push(`    quizBank: [`);
    lines.push(`      {`);
    lines.push(`        id: ${JSON.stringify(`${L.id}_q1`)},`);
    lines.push(`        setIndex: 1,`);
    lines.push(`        type: 'short',`);
    lines.push(`        topicAr: ${JSON.stringify(title)},`);
    lines.push(`        topicEn: ${JSON.stringify(title)},`);
    lines.push(`        sectionId: 's1',`);
    lines.push(`        questionAr: ${JSON.stringify(`ما هو موضوع درس «${title}»؟`)},`);
    lines.push(`        questionEn: ${JSON.stringify(`What is the topic of the lesson "${title}"?`)},`);
    lines.push(`        acceptedKeywordsAr: [${JSON.stringify(title)}],`);
    lines.push(`        acceptedKeywordsEn: [${JSON.stringify(title)}],`);
    lines.push(`        explanationAr: ${JSON.stringify(`موضوع الدرس: ${title} (ضمن وحدة ${unit}).`)},`);
    lines.push(`        explanationEn: ${JSON.stringify(`Lesson topic: ${title} (within unit ${unit}).`)},`);
    lines.push(`      },`);
    lines.push(`    ],`);
    lines.push(`    sourceTitle: ${JSON.stringify(`${SUBJECT_AR[subject]} — ${stage === 'primary' ? 'الابتدائي' : 'الإعدادي'} ${grade} — الترم ${term}`)},`);
    lines.push(`    sourceUrl: '',`);
    lines.push(`    verificationStatus: 'needs_verification',`);
    lines.push(`  },`);
    count++;
  }
}
lines.push(`];`);
lines.push(``);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log(`Wrote ${count} lessons to ${OUT}`);