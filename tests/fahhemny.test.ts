import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getApplicableSubjects, formatGradeLabel, formatVerificationLabel } from '../src/lib/i18n';
import {
  SAMPLE_CURRICULUM_LESSONS,
  OFFICIAL_MINISTRY_SOURCES,
  PROGRAMMING_PATHS,
} from '../src/data/sampleCurriculum';

console.log('Running Fahhemny core unit & curriculum integrity tests...');

// 1. Egyptian Primary Grades 1-3 exclude Science & Social Studies (introduced in Grade 4)
assert.deepEqual(
  getApplicableSubjects(1),
  ['arabic', 'math', 'english'],
  'Grade 1 must show Arabic, Math, English only',
);
assert.deepEqual(
  getApplicableSubjects(3),
  ['arabic', 'math', 'english'],
  'Grade 3 must show Arabic, Math, English only',
);
assert.deepEqual(
  getApplicableSubjects(4),
  ['science', 'math', 'arabic', 'english', 'social_studies'],
  'Grade 4 must include Science and Social Studies',
);
assert.deepEqual(
  getApplicableSubjects(9),
  ['science', 'math', 'arabic', 'english', 'social_studies'],
  'Preparatory Grade 3 (G9) must include Science and Social Studies',
);

// 2. Bilingual grade labels
assert.ok(formatGradeLabel(4, 'ar').includes('الرابع الابتدائي'));
assert.ok(formatGradeLabel(7, 'en').includes('Preparatory'));

// 3. Truthful curriculum separation & unverified status defaults
const years = new Set(SAMPLE_CURRICULUM_LESSONS.map((l) => l.academicYear));
assert.ok(years.has('2026-2027'), 'Must include 2026-2027 lessons');
assert.ok(years.has('2025-2026'), 'Must include 2025-2026 lessons');

for (const lesson of SAMPLE_CURRICULUM_LESSONS) {
  assert.equal(
    lesson.verificationStatus,
    'needs_verification',
    `Starter lesson ${lesson.id} must NOT claim verified status before human review`,
  );
  assert.ok(lesson.sections.length >= 1, `Lesson ${lesson.id} must have at least one section`);
  assert.ok(lesson.quizBank.length >= 1, `Lesson ${lesson.id} must have at least one practice question`);
  assert.ok(lesson.sourceUrl.startsWith('https://'), `Lesson ${lesson.id} must reference sourceUrl`);
}

const flagship = SAMPLE_CURRICULUM_LESSONS[0];
const types = new Set(flagship.quizBank.map((q) => q.type));
assert.ok(types.has('mcq') && types.has('tf') && types.has('short') && types.has('match'), 'Flagship lesson must cover all 4 quiz question types');
assert.ok(flagship.quizBank.some((q) => q.setIndex === 2), 'Flagship lesson must provide Set 2 retry questions');

assert.ok(
  formatVerificationLabel('needs_verification', 'ar').includes('غير موثّق'),
  'Arabic verification label must explicitly note unverified sample status',
);
assert.ok(
  OFFICIAL_MINISTRY_SOURCES.some((s) => s.url === 'https://studentbooks.moe.gov.eg/'),
  'Official Egyptian studentbooks portal must be listed',
);

// 4. Programming paths honesty check (HTML/CSS clearly flagged as markup/styling, not a full programming language)
const htmlCssPath = PROGRAMMING_PATHS.find((p) => p.id === 'html_css');
assert.ok(htmlCssPath && htmlCssPath.isMarkupOnly === true, 'HTML & CSS path must be marked as markup/styling');

// 5. Security hygiene: no hardcoded keys, no window.alert / window.open in client src/
const srcFiles = [
  'server.ts',
  'src/App.tsx',
  'src/components/DashboardHero.tsx',
  'src/hooks/useFahhemnyStore.ts',
  'src/lib/firebase.ts',
  'src/views/LandingAndAuthViews.tsx',
  'src/views/DashboardAndBrowserViews.tsx',
  'src/views/LessonAndQuizViews.tsx',
  'src/views/TutorHomeworkProgressViews.tsx',
  'src/views/SettingsAdminPrivacyViews.tsx',
];
for (const file of srcFiles) {
  const code = fs.readFileSync(file, 'utf8');
  if (file !== 'server.ts') {
    assert.ok(!code.includes('window.alert('), `${file} must not call window.alert`);
    assert.ok(!code.includes('window.open('), `${file} must not call window.open`);
  }
  assert.ok(!code.includes('AIzaSy') || file === 'src/lib/firebase.ts', `Unexpected key literal in ${file}`);
  assert.ok(!/\bre_[A-Za-z0-9_]{12,}/.test(code), `Unexpected Resend secret literal in ${file}`);
  assert.ok(!code.includes('332727'), `Hardcoded admin passcode literal forbidden in ${file}`);
  assert.ok(!code.includes('adminSessionToken') || !code.includes('localStorage.setItem'), `Must not persist adminSessionToken in localStorage in ${file}`);
}

const envExample = fs.readFileSync('.env.example', 'utf8');
assert.ok(!envExample.includes('332727'), '.env.example must not contain literal admin passcode');
assert.ok(envExample.includes('ADMIN_PASSCODE'), '.env.example must document ADMIN_PASSCODE');

// 6. Academic year validation pattern & school track separation
const yearPattern = /^20[2-3][0-9]-20[2-3][0-9]$/;
for (const lesson of SAMPLE_CURRICULUM_LESSONS) {
  assert.ok(yearPattern.test(lesson.academicYear), `Invalid academicYear format on ${lesson.id}`);
  assert.ok(['arabic', 'languages', 'both'].includes(lesson.track), `Invalid track on ${lesson.id}`);
}
assert.ok(yearPattern.test('2027-2028'), 'Custom academic year 2027-2028 must pass regex');
assert.ok(!yearPattern.test('2027'), 'Malformed year must fail regex');

console.log('All Fahhemny unit & curriculum integrity assertions passed.');
