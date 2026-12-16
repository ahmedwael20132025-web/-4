import React, { useState } from 'react';
import { Award, BookOpen, Printer, Target, Users } from 'lucide-react';
import { AppRoute, CurriculumLesson, LessonProgress, QuizAttempt, SubjectId, UserProfile } from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel, getApplicableSubjects } from '../lib/i18n';
import { printCompletionCertificate } from '../lib/certificate';

interface ParentDashboardViewProps {
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList: LessonProgress[];
  quizAttempts: QuizAttempt[];
  onSelectLesson: (id: string, route?: AppRoute) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  profile,
  lessons,
  progressList,
  quizAttempts,
  onSelectLesson,
  onNavigate,
}) => {
  const grade = profile?.grade || 4;
  const subjects = getApplicableSubjects(grade);
  const completedIds = new Set(progressList.filter((p) => p.status === 'completed').map((p) => p.lessonId));
  const [certSubject, setCertSubject] = useState<SubjectId>(subjects[0] || 'science');

  const stats = subjects.map((s) => {
    const list = lessons.filter((l) => l.grade === grade && l.subject === s);
    const done = list.filter((l) => completedIds.has(l.id)).length;
    const attempts = quizAttempts.filter((q) => q.subject === s && q.totalQuestions > 0);
    const avg = attempts.length
      ? Math.round((attempts.reduce((acc, q) => acc + q.score / Math.max(1, q.totalQuestions), 0) / attempts.length) * 100)
      : null;
    return { id: s, total: list.length, done, percent: list.length ? Math.round((done / list.length) * 100) : 0, avg };
  });

  const totalCompleted = progressList.filter((p) => p.status === 'completed').length;
  const overallAvg = quizAttempts.length
    ? Math.round((quizAttempts.reduce((acc, q) => acc + q.score / Math.max(1, q.totalQuestions), 0) / quizAttempts.length) * 100)
    : null;
  const weakSubjects = stats.filter((s) => s.avg !== null && (s.avg as number) < 70);
  const nextLessons = lessons
    .filter((l) => l.grade === grade && subjects.includes(l.subject) && !completedIds.has(l.id))
    .slice(0, 4);
  const selected = stats.find((s) => s.id === certSubject);

  const printCertificate = () => {
    if (!selected || selected.done === 0) return;
    printCompletionCertificate({
      studentName: profile?.displayName || 'طالب فهمني',
      gradeLabel: formatGradeLabel(grade, 'ar'),
      title: `شهادة إتمام في مادة ${SUBJECT_META[selected.id].nameAr}`,
      detail: `أتم الطالب ${selected.done} من ${selected.total} درساً في مادة ${SUBJECT_META[selected.id].nameAr}${selected.avg !== null ? ` بمتوسط درجات ${selected.avg}%` : ''}.`,
      date: new Date().toLocaleDateString('ar-EG'),
      certId: `FAH-${selected.id.toUpperCase()}-${new Date().getFullYear()}-${(profile?.uid || 'GUEST').slice(-4).toUpperCase()}`,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-teal-700 dark:text-teal-300" />
            <span>لوحة ولي الأمر</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            متابعة هادئة لتقدم {profile?.displayName || 'الطالب'} — {formatGradeLabel(grade, 'ar')}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold dark:border-slate-700">
            <Printer className="h-4 w-4" />
            <span>طباعة التقرير</span>
          </button>
          <button type="button" onClick={() => onNavigate('exams')} className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800">
            امتحان تجريبي
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'دروس مكتملة', value: String(totalCompleted) },
          { label: 'متوسط التدريبات', value: overallAvg !== null ? `${overallAvg}%` : '—' },
          { label: 'مواد تحتاج مراجعة', value: String(weakSubjects.length) },
          { label: 'إجمالي التدريبات', value: String(quizAttempts.length) },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-3xl font-extrabold tabular-nums text-teal-700 dark:text-teal-300">{card.value}</div>
            <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">{card.label}</div>
          </div>
        ))}
      </div>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">نسبة الإنجاز في كل مادة</h2>
        {stats.map((s) => (
          <div key={s.id} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>{SUBJECT_META[s.id].nameAr}</span>
              <span className="tabular-nums">{s.done} / {s.total} ({s.percent}%){s.avg !== null ? ` · تدريبات ${s.avg}%` : ''}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-teal-600" style={{ width: `${s.percent}%` }} />
            </div>
          </div>
        ))}
      </section>

      {weakSubjects.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Target className="h-4 w-4" />
            <span>مواد يُنصح بمراجعتها بهدوء</span>
          </div>
          <p className="mt-1 leading-relaxed">
            {weakSubjects.map((s) => SUBJECT_META[s.id].nameAr).join(' · ')} — متوسط الدرجات أقل من 70%.
          </p>
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <BookOpen className="h-4 w-4" />
          <span>الدروس التالية المقترحة</span>
        </h2>
        {nextLessons.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">أتم الطالب كل دروس صفه الحالية. عمل رائع!</p>
        ) : (
          <div className="space-y-2">
            {nextLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onSelectLesson(lesson.id, 'lesson')}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-start text-xs font-semibold text-slate-800 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <span>{SUBJECT_META[lesson.subject].nameAr} — {lesson.titleAr}</span>
                <span className="text-teal-700 dark:text-teal-300">فتح الدرس</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Award className="h-4 w-4" />
          <span>شهادة إتمام PDF لكل كورس</span>
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          اختر المادة ثم احفظ الشهادة كـ PDF بعد إتمام دروس المادة.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={certSubject}
            onChange={(e) => setCertSubject(e.target.value as SubjectId)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {subjects.map((s) => (
              <option key={s} value={s}>{SUBJECT_META[s].nameAr}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={printCertificate}
            disabled={!selected || selected.done === 0}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-40"
          >
            حفظ الشهادة PDF
          </button>
        </div>
        {selected && selected.done === 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">أكمل درساً واحداً على الأقل في هذه المادة لتظهر الشهادة.</p>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">آخر التدريبات</h2>
        {quizAttempts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد تدريبات مسجلة بعد.</p>
        ) : (
          <div className="space-y-2">
            {quizAttempts.slice(0, 6).map((qa, i) => (
              <div key={qa.id || i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs dark:bg-slate-950">
                <span className="font-bold text-slate-800 dark:text-slate-100">{qa.lessonTitle}</span>
                <span className="font-mono-code font-bold tabular-nums text-teal-700 dark:text-teal-300">{qa.score}/{qa.totalQuestions}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
