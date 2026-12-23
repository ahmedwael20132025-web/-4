import { CurriculumLesson, SubjectId } from '../types/fahhemny';

export interface ExamQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function extractExamQuestions(pool: CurriculumLesson[], seenIds: Set<string>, seenText: Set<string>): ExamQuestion[] {
  const out: ExamQuestion[] = [];
  pool.forEach((lesson) => {
    (lesson.quizBank || []).forEach((q) => {
      if (!q.id || seenIds.has(q.id)) return;
      const norm = (q.questionAr || '').trim().replace(/\s+/g, ' ');
      if (!norm || seenText.has(norm)) return;

      if (
        q.type === 'mcq' &&
        q.optionsAr &&
        q.optionsAr.length >= 2 &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.optionsAr.length
      ) {
        seenIds.add(q.id);
        seenText.add(norm);
        out.push({
          id: q.id,
          topic: q.topicAr || lesson.titleAr,
          question: q.questionAr,
          options: q.optionsAr,
          correctIndex: q.correctIndex,
          explanation: q.explanationAr || '',
        });
      } else if (q.type === 'tf' && typeof q.correctBoolean === 'boolean') {
        seenIds.add(q.id);
        seenText.add(norm);
        out.push({
          id: q.id,
          topic: q.topicAr || lesson.titleAr,
          question: q.questionAr,
          options: ['صح', 'خطأ'],
          correctIndex: q.correctBoolean ? 0 : 1,
          explanation: q.explanationAr || '',
        });
      }
    });
  });
  return out;
}

export function buildExamQuestions(
  lessons: CurriculumLesson[],
  grade: number,
  subject: SubjectId,
  limit = 15,
): ExamQuestion[] {
  const seenIds = new Set<string>();
  const seenText = new Set<string>();
  const exactPool = lessons.filter((l) => l.grade === grade && l.subject === subject);
  let out = shuffle(extractExamQuestions(exactPool, seenIds, seenText));

  const minTarget = Math.min(5, limit);
  if (out.length < minTarget) {
    const otherGrades = lessons
      .filter((l) => l.subject === subject && l.grade !== grade)
      .sort((a, b) => Math.abs(a.grade - grade) - Math.abs(b.grade - grade));
    const extra = shuffle(extractExamQuestions(otherGrades, seenIds, seenText));
    out = [...out, ...extra];
  }

  return out.slice(0, limit);
}
