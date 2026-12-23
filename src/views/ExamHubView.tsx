import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Printer, Sparkles, XCircle } from 'lucide-react';
import { CurriculumLesson, LessonProgress, QuizAttempt, SubjectId, UserProfile } from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel, getApplicableSubjects } from '../lib/i18n';
import { getAppreciationLabel, printCompletionCertificate } from '../lib/certificate';
import { ExamQuestion, buildExamQuestions, formatClock } from '../lib/examBuilder';
import { getQuizCheer, useEncourage } from '../components/EncouragementToast';

const EXAM_SECONDS = 15 * 60;
const QUESTION_LIMIT = 15;

interface ExamHubViewProps {
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList?: LessonProgress[];
  onRecordAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => Promise<QuizAttempt>;
}

export const ExamHubView: React.FC<ExamHubViewProps> = ({ profile, lessons, progressList = [], onRecordAttempt }) => {
  const { encourage } = useEncourage();
  const grade = profile?.grade || 4;
  const subjects = getApplicableSubjects(grade);
  const [subject, setSubject] = useState<SubjectId>(subjects[0] || 'science');
  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');

  useEffect(() => {
    if (phase === 'setup' && !subjects.includes(subject)) {
      setSubject(subjects[0] || 'arabic');
    }
  }, [grade, phase, subject, subjects]);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(EXAM_SECONDS);
  const [score, setScore] = useState(0);
  const [certId, setCertId] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const finishExam = () => {
    const correct = questions.reduce((acc, q, i) => acc + ((answers[i] ?? -1) === q.correctIndex ? 1 : 0), 0);
    setScore(correct);
    setPhase('result');
    const ref = `EXAM-${Date.now().toString(36).toUpperCase()}`;
    setCertId(ref);
    const weakTopics = Array.from(
      new Set(questions.filter((q, i) => (answers[i] ?? -1) !== q.correctIndex).map((q) => q.topic)),
    ).slice(0, 8);
    if (questions.length > 0) {
      const pct = Math.round((correct / questions.length) * 100);
      encourage(getQuizCheer(pct, 'ar'), pct >= 60 ? 'success' : 'cheer');
      void onRecordAttempt({
        lessonId: `mock-exam-${subject}`,
        lessonTitle: `امتحان تجريبي — ${SUBJECT_META[subject].nameAr}`,
        subject,
        grade,
        score: correct,
        totalQuestions: questions.length,
        weakTopics,
        certificateRef: ref,
      });
    }
  };

  useEffect(() => {
    if (phase !== 'running') return undefined;
    if (secondsLeft <= 0) {
      finishExam();
      return undefined;
    }
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const startExam = () => {
    const built = buildExamQuestions(lessons, grade, subject, QUESTION_LIMIT);
    if (built.length === 0) {
      setNotice('لا توجد أسئلة جاهزة لهذه المادة بعد. جرّب مادة أخرى.');
      return;
    }
    setNotice(null);
    setQuestions(built);
    setAnswers(Array(built.length).fill(null));
    setIndex(0);
    setSecondsLeft(EXAM_SECONDS);
    setPhase('running');
  };

  const choose = (choice: number) => {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[index] = choice;
      return copy;
    });
  };

  const reset = () => {
    setPhase('setup');
    setQuestions([]);
    setAnswers([]);
    setIndex(0);
    setScore(0);
    setCertId('');
  };

  const completedIds = new Set(progressList.filter((p) => p.status === 'completed').map((p) => p.lessonId));
  const certStats = subjects.map((s) => {
    const list = lessons.filter((l) => l.grade === grade && l.subject === s);
    return { id: s, total: list.length, done: list.filter((l) => completedIds.has(l.id)).length };
  });

  const printSubjectCertificate = (subjectId: SubjectId, done: number, total: number) => {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    printCompletionCertificate({
      studentName: profile?.displayName || 'طالب فهمني',
      gradeLabel: formatGradeLabel(grade, 'ar'),
      subjectLabel: SUBJECT_META[subjectId].nameAr,
      title: `شهادة تقدير وإتمام مادة ${SUBJECT_META[subjectId].nameAr}`,
      detail: `أتم الطالب/ة بنجاح ${done} من أصل ${total} درساً في مادة ${SUBJECT_META[subjectId].nameAr} عبر منصة فهمني التعليمية.`,
      date: new Date().toLocaleDateString('ar-EG'),
      certId: `FAH-${subjectId.toUpperCase()}-${new Date().getFullYear()}-${(profile?.uid || 'GUEST').slice(-4).toUpperCase()}`,
      language: 'ar',
      percent: pct,
      appreciation: pct === 100 ? 'إتمام كامل للمنهج' : getAppreciationLabel(pct, 'ar'),
    });
  };

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            <span>الامتحانات التجريبية</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            امتحان قصير بنمط الامتحان المدرسي: أسئلة متنوعة، مؤقت زمني، ونتيجة مع شرح لكل سؤال.
          </p>
        </div>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{formatGradeLabel(grade, 'ar')}</div>
          <label className="block text-sm font-bold text-slate-900 dark:text-white">
            اختر المادة
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value as SubjectId)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>{SUBJECT_META[s].nameAr}</option>
              ))}
            </select>
          </label>
          <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Clock className="h-4 w-4" />
            <span>حتى {QUESTION_LIMIT} سؤالاً · المدة {EXAM_SECONDS / 60} دقيقة · لا توجد درجات رسمية</span>
          </p>
          {notice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{notice}</div>
          )}
          <button type="button" onClick={startExam} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800">
            <BookOpen className="h-4 w-4" />
            <span>ابدأ الامتحان</span>
          </button>
        </div>
        {certStats.some((s) => s.done > 0) && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Award className="h-4 w-4 text-teal-700 dark:text-teal-300" />
              <span>شهادات إتمام المواد</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">احفظ شهادة PDF لكل مادة أتممت دروسها.</p>
            <div className="flex flex-wrap gap-2">
              {certStats.filter((s) => s.done > 0).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => printSubjectCertificate(s.id, s.done, s.total)}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                >
                  <Printer className="h-4 w-4" />
                  <span>شهادة {SUBJECT_META[s.id].nameAr} PDF ({s.done}/{s.total})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'running') {
    const current = questions[index];
    if (!current) return null;
    const chosen = answers[index];
    return (
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm font-bold text-slate-900 dark:text-white">{SUBJECT_META[subject].nameAr} — سؤال {index + 1} من {questions.length}</div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-mono-code text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
            <Clock className="h-4 w-4" />
            <span className="tabular-nums">{formatClock(secondsLeft)}</span>
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">{current.topic}</div>
          <h2 className="text-lg font-bold leading-relaxed text-slate-900 dark:text-white">{current.question}</h2>
          <div className="space-y-2">
            {current.options.map((option, i) => (
              <button
                key={i}
                type="button"
                onClick={() => choose(i)}
                className={`block w-full rounded-xl border px-4 py-3 text-start text-sm font-semibold ${chosen === i ? 'border-teal-700 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-100' : 'border-slate-200 bg-white text-slate-800 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-700">
            السابق
          </button>
          <div className="flex flex-wrap gap-2">
            {index < questions.length - 1 && (
              <button type="button" onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))} className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white dark:bg-teal-600">
                التالي
              </button>
            )}
            <button type="button" onClick={finishExam} className="rounded-xl bg-amber-600 px-5 py-2 text-sm font-bold text-white hover:bg-amber-700">
              إنهاء الامتحان
            </button>
          </div>
        </div>
      </div>
    );
  }

  const percent = questions.length ? Math.round((score / questions.length) * 100) : 0;
  const appreciation = getAppreciationLabel(percent, 'ar');
  const printExamCertificate = () => {
    printCompletionCertificate({
      studentName: profile?.displayName || 'طالب فهمني',
      gradeLabel: formatGradeLabel(grade, 'ar'),
      subjectLabel: SUBJECT_META[subject].nameAr,
      title: `شهادة تقدير — امتحان ${SUBJECT_META[subject].nameAr}`,
      detail: `أتم الطالب/ة الامتحان التجريبي لمادة ${SUBJECT_META[subject].nameAr} بتقدير «${appreciation}»، ويُمنح هذه الشهادة تشجيعاً لتقدمه الدراسي.`,
      date: new Date().toLocaleDateString('ar-EG'),
      certId: certId || `EXAM-${Date.now().toString(36).toUpperCase()}`,
      language: 'ar',
      score,
      totalQuestions: questions.length,
      percent,
      appreciation,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="text-sm font-bold text-teal-700 dark:text-teal-300">نتيجة الامتحان التجريبي — {SUBJECT_META[subject].nameAr}</div>
        <div className="text-5xl font-extrabold tabular-nums text-slate-900 dark:text-white">{score}/{questions.length}</div>
        <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
          <span>النسبة {percent}%</span>
          <span aria-hidden="true">•</span>
          <span className="font-bold text-amber-700 dark:text-amber-300">التقدير: {appreciation}</span>
        </div>
        <div className="no-print flex flex-wrap justify-center gap-2">
          <button type="button" onClick={printExamCertificate} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800">
            <Printer className="h-4 w-4" />
            <span>حفظ شهادة PDF</span>
          </button>
          <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold dark:border-slate-700">
            <Award className="h-4 w-4" />
            <span>امتحان جديد</span>
          </button>
        </div>
      </div>
      <div className="space-y-3">
        {questions.map((q, i) => {
          const picked = answers[i] ?? -1;
          const ok = picked === q.correctIndex;
          return (
            <div key={`${q.id}-${i}`} className={`space-y-2 rounded-2xl border p-4 ${ok ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20' : 'border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/20'}`}>
              <div className="flex items-start gap-2 text-sm font-bold text-slate-900 dark:text-white">
                {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
                <span>{i + 1}. {q.question}</span>
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200">
                <div>إجابتك: {picked >= 0 ? q.options[picked] : 'لم تُجب'}</div>
                {!ok && <div className="font-semibold text-emerald-800 dark:text-emerald-300">الإجابة الصحيحة: {q.options[q.correctIndex]}</div>}
              </div>
              {q.explanation && (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300"><span className="font-bold">الشرح: </span>{q.explanation}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
