import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'bookLessons.ts');
const AUTHORED_FILE = path.join(ROOT, 'src', 'data', 'authoredCurriculum.json');
const BOOKS_FILE = path.join(ROOT, 'src', 'data', 'ministryBooks.ts');
const OUT = path.join(ROOT, 'src', 'data', 'generatedCurriculum.ts');
const OFFICIAL_PORTAL = 'https://studentbooks.moe.gov.eg/';

const text = fs.readFileSync(SRC, 'utf8');
const map = {};
const keyRe = /"(moe_[a-z_]+_g\d+_t\d+)": \[\n([\s\S]*?)\n  \],/g;
let m;
while ((m = keyRe.exec(text))) {
  const id = m[1];
  const body = m[2];
  const lessons = [];
  const lessonRe = /\{ id: "([^"]+)", titleAr: "((?:[^"\\]|\\.)*)", unitTitleAr:\s*"((?:[^"\\]|\\.)*)" \}/g;
  let lm;
  while ((lm = lessonRe.exec(body))) {
    lessons.push({ id: lm[1], titleAr: JSON.parse(`"${lm[2]}"`), unitTitleAr: JSON.parse(`"${lm[3]}"`) });
  }
  if (lessons.length) map[id] = lessons;
}

let authored = {};
if (fs.existsSync(AUTHORED_FILE)) {
  try {
    authored = JSON.parse(fs.readFileSync(AUTHORED_FILE, 'utf8'));
  } catch {
    authored = {};
  }
}

const bookUrls = {};
const booksText = fs.readFileSync(BOOKS_FILE, 'utf8');
const bRe = /id:\s*'([^']+)'[\s\S]*?url:\s*'([^']+)'/g;
let bm;
while ((bm = bRe.exec(booksText))) bookUrls[bm[1]] = bm[2];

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

const SUBJECT_AR = {
  arabic: 'اللغة العربية',
  english: 'اللغة الإنجليزية',
  math: 'الرياضيات',
  science: 'العلوم',
  social_studies: 'الدراسات الاجتماعية',
};

const lines = [];
lines.push('// Auto-generated from src/data/bookLessons.ts + src/data/authoredCurriculum.json.');
lines.push('// Re-run: node scripts/generateCurriculum.mjs');
lines.push("import type { CurriculumLesson } from '../types/fahhemny';");
lines.push('');
lines.push('export const GENERATED_CURRICULUM_LESSONS: CurriculumLesson[] = [');

const AUTH_REVIEW = 'شرح مولّد آلياً لكل درس وفق عنوانه ووحدته في منهج الوزارة — يحتاج مراجعة بشرية قبل اعتماده.';
const FALLBACK_REVIEW = 'لم يُكتب شرح تفصيلي لهذا الدرس بعد — يحتاج إعداداً ومراجعة بشرية.';
let count = 0;
let authoredCount = 0;

for (const [bookId, lessons] of Object.entries(map)) {
  const subject = subjectOf(bookId);
  const grade = gradeOf(bookId);
  const term = termOf(bookId);
  const stage = stageOf(grade);
  const track = subject === 'english' ? 'languages' : 'arabic';
  const sourceUrl = bookUrls[bookId] || OFFICIAL_PORTAL;
  const sourceTitle = `${SUBJECT_AR[subject]} — ${stage === 'primary' ? 'الابتدائي' : 'الإعدادي'} ${grade} — الترم ${term}`;

  for (const L of lessons) {
    const id = L.id;
    const title = L.titleAr;
    const unit = L.unitTitleAr || 'الوحدة';
    const A = authored[id];
    lines.push('  {');
    lines.push(`    id: ${JSON.stringify(id)},`);
    lines.push("    academicYear: '2026-2027',");
    lines.push(`    stage: '${stage}',`);
    lines.push(`    grade: ${grade},`);
    lines.push(`    track: '${track}',`);
    lines.push(`    term: ${term},`);
    lines.push(`    subject: '${subject}',`);
    lines.push(`    unitTitleAr: ${JSON.stringify(unit)},`);
    lines.push(`    unitTitleEn: ${JSON.stringify(unit)},`);
    lines.push(`    titleAr: ${JSON.stringify(title)},`);
    lines.push(`    titleEn: ${JSON.stringify(title)},`);

    if (A) {
      authoredCount++;
      const sections = (A.sections || []).map((s, i) => ({
        id: `s${i + 1}`,
        titleAr: s.titleAr,
        titleEn: s.titleEn,
        explanationAr: s.explanationAr,
        explanationEn: s.explanationEn,
        exampleAr: s.exampleAr,
        exampleEn: s.exampleEn,
      }));
      const quizBank = (A.quizBank || []).slice(0, 3).map((q, i) => ({
        id: `${id}_q${i + 1}`,
        setIndex: 1,
        type: 'mcq',
        topicAr: title,
        topicEn: title,
        sectionId: 's1',
        questionAr: q.questionAr,
        questionEn: q.questionEn || q.questionAr,
        optionsAr: q.optionsAr,
        optionsEn: q.optionsEn || q.optionsAr,
        correctIndex: q.correctIndex,
        explanationAr: q.explanationAr,
        explanationEn: q.explanationEn || q.explanationAr,
      }));
      lines.push(`    overviewAr: ${JSON.stringify(A.overviewAr)},`);
      lines.push(`    overviewEn: ${JSON.stringify(A.overviewEn)},`);
      lines.push(`    objectivesAr: ${JSON.stringify(A.objectivesAr)},`);
      lines.push(`    objectivesEn: ${JSON.stringify(A.objectivesEn)},`);
      lines.push(`    sections: ${JSON.stringify(sections)},`);
      lines.push(`    vocabulary: ${JSON.stringify(A.vocabulary || [])},`);
      lines.push('    workedExamples: [],');
      lines.push(`    homeworkQuestions: ${JSON.stringify((A.homeworkQuestions || []).slice(0, 5))},`);
      lines.push(`    quizBank: ${JSON.stringify(quizBank)},`);
    } else {
      const shortExpAr = `لم يُكتب بعد شرح تفصيلي لهذا الدرس. راجع كتاب الوزارة لوحدة «${unit}» والفيديو المرفق، واسأل المعلم المساعد لأي توضيح.`;
      const shortExpEn = `No detailed explanation has been written for this lesson yet. Review the ministry book for unit "${unit}" and the attached video, and ask the tutor for clarification.`;
      const fallbackSection = {
        id: 's1',
        titleAr: title,
        titleEn: title,
        explanationAr: shortExpAr,
        explanationEn: shortExpEn,
        exampleAr: '',
        exampleEn: '',
      };
      const fallbackHomework = [
        {
          promptAr: `اكتب في كراستك أهم فكرة فهمتها من درس «${title}» ثم راجعها مع معلمك.`,
          promptEn: `Write the main idea you learned from "${title}" and review it with your teacher.`,
          hintAr: 'استعن بكتاب الوزارة والفيديو المرفق.',
          hintEn: 'Use the ministry book and the attached video.',
        },
      ];
      const fallbackQuiz = [
        {
          id: `${id}_q1`,
          setIndex: 1,
          type: 'short',
          topicAr: title,
          topicEn: title,
          sectionId: 's1',
          questionAr: `اكتب أهم فكرة في درس «${title}».`,
          questionEn: `Write the main idea of the lesson "${title}".`,
          acceptedKeywordsAr: [title],
          acceptedKeywordsEn: [title],
          explanationAr: `موضوع الدرس: ${title} (ضمن وحدة ${unit}).`,
          explanationEn: `Lesson topic: ${title} (within unit ${unit}).`,
        },
      ];
      lines.push(`    overviewAr: ${JSON.stringify(`درس: ${title} — ${unit}`)},`);
      lines.push(`    overviewEn: ${JSON.stringify(`Lesson: ${title}`)},`);
      lines.push(`    objectivesAr: [${JSON.stringify(`فهم درس ${title}`)}],`);
      lines.push(`    objectivesEn: [${JSON.stringify(`Understand the lesson: ${title}`)}],`);
      lines.push(`    sections: ${JSON.stringify([fallbackSection])},`);
      lines.push('    vocabulary: [],');
      lines.push('    workedExamples: [],');
      lines.push(`    homeworkQuestions: ${JSON.stringify(fallbackHomework)},`);
      lines.push(`    quizBank: ${JSON.stringify(fallbackQuiz)},`);
    }

    lines.push(`    sourceTitle: ${JSON.stringify(sourceTitle)},`);
    lines.push(`    sourceUrl: ${JSON.stringify(sourceUrl)},`);
    lines.push("    verificationStatus: 'needs_verification',");
    lines.push(`    reviewNotes: ${JSON.stringify(A ? AUTH_REVIEW : FALLBACK_REVIEW)},`);
    lines.push('  },');
    count++;
  }
}
lines.push('];');
lines.push('');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log(`Wrote ${count} lessons to ${OUT} (authored content: ${authoredCount}, fallback: ${count - authoredCount})`);
