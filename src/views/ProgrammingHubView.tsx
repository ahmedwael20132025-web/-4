import React, { useState } from 'react';
import { BookOpen, Code2, ExternalLink, PlayCircle } from 'lucide-react';
import { AppRoute, CurriculumLesson, Language } from '../types/fahhemny';
import { PROGRAMMING_COURSE_META } from '../data/programmingLessons';
import { LessonVideo } from '../components/LessonVideo';

interface ProgrammingHubViewProps {
  language: Language;
  lessons: CurriculumLesson[];
  onSelectLesson: (lessonId: string, targetRoute?: AppRoute) => void;
  onNavigate: (r: any) => void;
}

export const ProgrammingHubView: React.FC<ProgrammingHubViewProps> = ({
  language,
  lessons,
  onSelectLesson,
  onNavigate,
}) => {
  const [activeCourse, setActiveCourse] = useState<string | null>(null);

  const isAr = language === 'ar';
  const courseLessons = (ids: string[]) =>
    ids.map((id) => lessons.find((l) => l.id === id)).filter(Boolean) as CurriculumLesson[];

  if (!activeCourse) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {isAr ? 'قسم البرمجة' : 'Programming Section'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {isAr
              ? 'اختر لغة برمجة، ثم ابدأ بالدروس (شرح + فيديو + أسئلة).'
              : 'Pick a programming language, then start the lessons (explanation + video + questions).'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROGRAMMING_COURSE_META.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCourse(c.id)}
              className="group text-start rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 hover:border-violet-400 dark:hover:border-violet-500 transition-colors scene-tilt"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-violet-50 dark:bg-violet-950/40 flex items-center justify-center">
                  <Code2 className="w-6 h-6 text-violet-700 dark:text-violet-300" />
                </div>
                <div>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {isAr ? c.nameAr : c.nameEn}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {c.lessonIds.length} {isAr ? 'درس' : 'lessons'}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {isAr
                  ? 'شرح مكتوب + فيديو YouTube + سؤال مراجعة + واجب.'
                  : 'Written explanation + YouTube video + review question + homework.'}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const course = PROGRAMMING_COURSE_META.find((c) => c.id === activeCourse)!;
  const cls = courseLessons(course.lessonIds);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setActiveCourse(null)}
            className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline"
          >
            {isAr ? '← جميع اللغات' : '← All languages'}
          </button>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {isAr ? course.nameAr : course.nameEn}
          </h2>
        </div>
      </div>

      <div className="space-y-5">
        {cls.map((lesson) => {
          const title = isAr ? lesson.titleAr : lesson.titleEn;
          const unit = isAr ? lesson.unitTitleAr : lesson.unitTitleEn;
          const section = lesson.sections?.[0];
          const expl = isAr ? section?.explanationAr : section?.explanationEn;
          const hw = lesson.homeworkQuestions?.[0];
          const hwText = isAr ? hw?.promptAr : hw?.promptEn;
          return (
            <article
              key={lesson.id}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 scene-rise"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    {title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{unit}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectLesson(lesson.id, 'lesson')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-violet-600 hover:bg-slate-800 dark:hover:bg-violet-500 text-white text-xs font-bold"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{isAr ? 'شرح + اختبار' : 'Explain + quiz'}</span>
                </button>
              </div>

              <LessonVideo lesson={lesson} language={language} />

              {expl && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-4">
                  <div className="text-xs font-bold text-violet-700 dark:text-violet-300 mb-1">
                    {isAr ? 'شرح الدرس' : 'Lesson explanation'}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{expl}</p>
                </div>
              )}

              {hwText && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 p-4">
                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300 mb-1">
                    {isAr ? 'واجب' : 'Homework'}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{hwText}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
