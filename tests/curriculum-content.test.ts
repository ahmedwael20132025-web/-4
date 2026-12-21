import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GENERATED_CURRICULUM_LESSONS } from '../src/data/generatedCurriculum';

console.log('Running curriculum content integrity tests...');

const BANNED = ['شرح مختصر: يتناول هذا الدرس', 'راجع الفيديو (YouTube)', 'راجع درس «'];
assert.ok(
  GENERATED_CURRICULUM_LESSONS.length >= 639,
  'All Egyptian MOE book lessons must be present in the generated curriculum',
);

for (const lesson of GENERATED_CURRICULUM_LESSONS) {
  assert.notEqual(
    lesson.verificationStatus,
    'verified',
    `Lesson ${lesson.id} must not claim verified status before human review`,
  );
  assert.ok(lesson.sourceUrl.startsWith('https://'), `Lesson ${lesson.id} must have an https sourceUrl`);
  assert.ok(lesson.sections.length >= 1, `Lesson ${lesson.id} must have at least one section`);
  assert.ok(lesson.overviewAr.trim().length >= 40, `Lesson ${lesson.id} must have a real overview`);

  for (const sec of lesson.sections) {
    const explanation = sec.explanationAr.trim();
    assert.ok(
      explanation.length >= 150,
      `Lesson ${lesson.id} section ${sec.id} must contain a real explanation (not a short placeholder)`,
    );
    assert.ok(exclamationCheck(explanation), `Lesson ${lesson.id} section ${sec.id} explanation is invalid`);
    for (const phrase of BANNED) {
      assert.ok(
        !explanation.includes(phrase),
        `Lesson ${lesson.id} section ${sec.id} must not contain placeholder text: ${phrase}`,
      );
    }
    assert.notEqual(explanation, lesson.titleAr.trim(), `Lesson ${lesson.id} section ${sec.id} repeats the title only`);
    assert.ok(sec.exampleAr.trim().length >= 10, `Lesson ${lesson.id} section ${sec.id} must include an example`);
  }

  assert.equal(
    lesson.homeworkQuestions.length,
    5,
    `Lesson ${lesson.id} must have exactly 5 homework questions`,
  );
  const prompts = new Set<string>();
  for (const hq of lesson.homeworkQuestions) {
    assert.ok(hq.promptAr.trim().length >= 10, `Lesson ${lesson.id} homework prompt is too short`);
    assert.ok(hq.hintAr.trim().length >= 3, `Lesson ${lesson.id} homework hint is missing`);
    assert.ok(!prompts.has(hq.promptAr.trim()), `Lesson ${lesson.id} has duplicate homework questions`);
    prompts.add(hq.promptAr.trim());
  }

  const mcqs = lesson.quizBank.filter((q) => q.type === 'mcq');
  assert.ok(mcqs.length >= 3, `Lesson ${lesson.id} must have at least 3 MCQ practice questions`);
  for (const q of mcqs) {
    assert.ok(Array.isArray(q.optionsAr) && q.optionsAr.length === 4, `Lesson ${lesson.id} MCQ must have 4 options`);
    assert.ok(
      typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < 4,
      `Lesson ${lesson.id} MCQ correctIndex is out of range`,
    );
  }
}

const generatedSource = fs.readFileSync('src/data/generatedCurriculum.ts', 'utf8');
for (const phrase of BANNED) {
  assert.ok(!generatedSource.includes(phrase), `generatedCurriculum.ts must not contain placeholder text: ${phrase}`);
}
assert.ok(
  !generatedSource.includes("verificationStatus: 'verified'"),
  'generatedCurriculum.ts must not claim verified status',
);

function exclamationCheck(text: string): boolean {
  return text.replace(/[\s\p{P}]/gu, '').length >= 100;
}

console.log(`Curriculum content tests passed for ${GENERATED_CURRICULUM_LESSONS.length} lessons.`);
