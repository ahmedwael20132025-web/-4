import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Code2,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  Printer,
  RotateCcw,
  Unlock,
} from 'lucide-react';
import {
  AppRoute,
  CurriculumLesson,
  Language,
  LessonProgress,
  QuizAttempt,
  QuizQuestion,
  SystemHealth,
  UserProfile,
} from '../types/fahhemny';
import {
  SUBJECT_META,
  UI_COPY,
  formatAcademicYear,
  formatGradeLabel,
  formatVerificationLabel,
} from '../lib/i18n';
import { InteractiveDiagram } from '../components/InteractiveDiagram';
import { LessonVideo } from '../components/LessonVideo';
import { getAppreciationLabel, printCompletionCertificate } from '../lib/certificate';
import { MinistryBookReader } from '../components/MinistryBookReader';
import { StudyTimer } from '../components/StudyTimer';
import { getQuizCheer, useEncourage } from '../components/EncouragementToast';

// ─── 8. Interactive Lesson Explanation View ───────────────────────────────────
interface LessonViewProps {
  lesson: CurriculumLesson;
  lessons?: CurriculumLesson[];
  language: Language;
  profile: UserProfile | null;
  progress: LessonProgress | undefined;
  systemHealth: SystemHealth;
  bookmarked?: boolean;
  onToggleBookmark?: (lessonId: string) => void;
  onSelectLesson?: (lessonId: string, targetRoute?: AppRoute) => void;
  onMarkSection: (lesson: CurriculumLesson, sectionId: string, completeLesson?: boolean) => Promise<void>;
  onNavigate: (r: AppRoute) => void;
}

export const LessonView: React.FC<LessonViewProps> = ({
  lesson,
  lessons = [],
  language,
  profile,
  progress,
  systemHealth,
  bookmarked = false,
  onToggleBookmark,
  onSelectLesson,
  onMarkSection,
  onNavigate,
}) => {
  const t = UI_COPY[language];
  const [aiBoxBySection, setAiBoxBySection] = useState<Record<string, { loading: boolean; text?: string; error?: string }>>({});
  const [checkFeedback, setCheckFeedback] = useState<Record<string, string>>({});
  const completedSet = new Set(progress?.completedSections || []);
  const pct = lesson.sections.length > 0 ? Math.round((completedSet.size / lesson.sections.length) * 100) : 0;
  const lessonCompleted = progress?.status === 'completed';

  const { prevLesson, nextLesson } = useMemo(() => {
    const siblings = lessons.filter(
      (l) =>
        l.subject === lesson.subject &&
        l.grade === lesson.grade &&
        l.term === lesson.term &&
        l.academicYear === lesson.academicYear &&
        l.verificationStatus !== 'draft' &&
        l.verificationStatus !== 'archived',
    );
    const idx = siblings.findIndex((l) => l.id === lesson.id);
    return {
      prevLesson: idx > 0 ? siblings[idx - 1] : null,
      nextLesson: idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null,
    };
  }, [lessons, lesson]);

  const handleCompleteLesson = async () => {
    const lastSecId = lesson.sections[lesson.sections.length - 1]?.id || 'sec_1';
    await onMarkSection(lesson, lastSecId, true);
  };

  const requestAiAction = async (
    sectionId: string,
    sectionTitle: string,
    sectionContent: string,
    action: 'simpler' | 'example' | 'summarize' | 'another_way',
  ) => {
    setAiBoxBySection((prev) => ({ ...prev, [sectionId]: { loading: true } }));
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          sectionTitle,
          sectionContent,
          lessonTitle: language === 'ar' ? lesson.titleAr : lesson.titleEn,
          subject: language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn,
          grade: lesson.grade,
          stage: lesson.stage,
          language,
          track: profile?.track || 'arabic',
          objectives: language === 'ar' ? lesson.objectivesAr : lesson.objectivesEn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiBoxBySection((prev) => ({
          ...prev,
          [sectionId]: {
            loading: false,
            error: language === 'ar' ? data.error : data.errorEn || data.error,
          },
        }));
      } else {
        setAiBoxBySection((prev) => ({
          ...prev,
          [sectionId]: { loading: false, text: data.text },
        }));
      }
    } catch {
      setAiBoxBySection((prev) => ({
        ...prev,
        [sectionId]: {
          loading: false,
          error:
            language === 'ar'
              ? 'تعذر الاتصال بخدمة الشرح حالياً. تحقق من الشبكة أو راجع كتابك المدرسي.'
              : 'Network error reaching explanation service. Please try again.',
        },
      }));
    }
  };

  const handleCheckIn = async (
    sectionId: string,
    sectionTitle: string,
    sectionContent: string,
    level: 'yes' | 'little' | 'another_way',
  ) => {
    if (level === 'yes') {
      await onMarkSection(lesson, sectionId);
      setCheckFeedback((prev) => ({
        ...prev,
        [sectionId]:
          language === 'ar'
            ? 'رائع! تم تسجيل فهمك لهذا الجزء بهدوء. يمكنك الانتقال للجزء التالي.'
            : 'Great! Marked this part as understood. Feel free to continue calmly.',
      }));
    } else if (level === 'little') {
      setCheckFeedback((prev) => ({
        ...prev,
        [sectionId]:
          language === 'ar'
            ? 'لا بأس إطلاقاً! يمكنك قراءة المثال اليومي أو طلب تبسيط إضافي أدناه.'
            : 'Totally fine! Take your time with the example or try a simpler explanation below.',
      }));
      if (systemHealth.aiConfigured) {
        requestAiAction(sectionId, sectionTitle, sectionContent, 'simpler');
      }
    } else {
      setCheckFeedback((prev) => ({
        ...prev,
        [sectionId]:
          language === 'ar'
            ? 'حسناً، سنشرح هذه الفكرة بزاوية وتشبيه مختلف تماماً لمساعدتك.'
            : 'Let’s approach this idea from a completely fresh angle.',
      }));
      if (systemHealth.aiConfigured) {
        requestAiAction(sectionId, sectionTitle, sectionContent, 'another_way');
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Breadcrumb + Verification Notice */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
          >
            {language === 'ar' ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
            <span>{language === 'ar' ? 'العودة لقائمة الدروس' : 'Back to Lessons'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn} ·{' '}
              {lesson.subject === 'programming' ? (language === 'ar' ? 'برمجة' : 'Programming') : formatGradeLabel(lesson.grade, language)} · {lesson.academicYear}
            </div>
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(lesson.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  bookmarked
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                <span>
                  {bookmarked
                    ? language === 'ar'
                      ? 'محفوظ للمراجعة'
                      : 'Saved'
                    : language === 'ar'
                      ? 'احفظ للمراجعة'
                      : 'Save Lesson'}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="text-xs font-medium text-amber-800 dark:text-amber-300">
            {formatVerificationLabel(lesson.verificationStatus, language)}
            {lesson.checkedAt && ` · ${language === 'ar' ? 'آخر فحص' : 'Last checked'}: ${lesson.checkedAt}`}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? lesson.titleAr : lesson.titleEn}
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {language === 'ar' ? lesson.overviewAr : lesson.overviewEn}
          </p>

          {/* Lesson explanation video from YouTube */}
          <div className="space-y-3 pt-2">
            <LessonVideo lesson={lesson} language={language} />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {lessonCompleted ? (
              <button
                type="button"
                onClick={() => onNavigate('programming')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'تم الإتمام ✓ — افتح دروس البرمجة' : 'Completed ✓ — Open Coding'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCompleteLesson}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'تم فهم الدرس — افتح البرمجة' : 'Mark understood & unlock coding'}</span>
              </button>
            )}
          </div>

          {/* Learning Objectives */}
          <div className="pt-2 space-y-1.5">
            <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {language === 'ar' ? 'أهداف الدرس:' : 'Learning Objectives:'}
            </h2>
            <ul className="list-disc list-inside text-sm text-slate-700 dark:text-slate-200 space-y-1">
              {(language === 'ar' ? lesson.objectivesAr : lesson.objectivesEn).map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </div>

          {/* Gentle Non-Pressuring Progress Bar */}
          <div className="pt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{language === 'ar' ? 'تقدمك الهادئ في هذا الدرس' : 'Calm lesson progress'}</span>
              <span className="tabular-nums font-semibold">
                {completedSet.size}/{lesson.sections.length} ({pct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-teal-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <StudyTimer language={language} />
        </div>

        {/* Official Ministry of Education Textbook PDF Reader */}
        <MinistryBookReader
          lesson={lesson}
          language={language}
          profile={profile}
          systemHealth={systemHealth}
        />
      </div>

      {/* Step-by-step Sections */}
      <div className="space-y-6">
        {lesson.sections.map((sec) => {
          const secTitle = language === 'ar' ? sec.titleAr : sec.titleEn;
          const secExp = language === 'ar' ? sec.explanationAr : sec.explanationEn;
          const secEx = language === 'ar' ? sec.exampleAr : sec.exampleEn;
          const aiState = aiBoxBySection[sec.id];
          const understood = completedSet.has(sec.id);

          return (
            <section
              key={sec.id}
              id={sec.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{secTitle}</h2>
                {understood && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{language === 'ar' ? 'تم الفهم' : 'Understood'}</span>
                  </span>
                )}
              </div>

              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-loose">
                {secExp}
              </p>

              <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-900 text-sm text-slate-800 dark:text-slate-100">
                {secEx}
              </div>

              {sec.diagramType && (
                <InteractiveDiagram
                  type={sec.diagramType}
                  language={language}
                  captionAr={sec.diagramCaptionAr}
                  captionEn={sec.diagramCaptionEn}
                />
              )}

              {/* AI Explanation Action Buttons */}
              <div className="pt-2 flex flex-wrap gap-2">
                {!systemHealth.aiConfigured ? (
                  <div className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    {language === 'ar'
                      ? 'أزرار الشرح بالذكاء الاصطناعي غير متاحة في العرض التجريبي دون ضبط GEMINI_API_KEY على الخادم، ويمكنك قراءة كل أجزاء الدرس والرسوم التفاعلية والاختبارات بشكل كامل.'
                      : 'AI explanation actions are unavailable until GEMINI_API_KEY is configured on the server. All lesson text, diagrams, and quizzes remain available.'}
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => requestAiAction(sec.id, secTitle, secExp, 'simpler')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {language === 'ar' ? 'اشرح لي أبسط' : 'Explain more simply'}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestAiAction(sec.id, secTitle, secExp, 'example')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {language === 'ar' ? 'أعطني مثالاً آخر' : 'Give me another example'}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestAiAction(sec.id, secTitle, secExp, 'summarize')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {language === 'ar' ? 'لخّص هذا الجزء' : 'Summarize this part'}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestAiAction(sec.id, secTitle, secExp, 'another_way')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {language === 'ar' ? 'اشرح هذه النقطة بطريقة مختلفة' : 'Explain another way'}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('tutor')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 text-xs font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'اسأل سؤالاً' : 'Ask a question'}</span>
                </button>
              </div>

              {/* AI Response Box */}
              {aiState && (
                <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                  {aiState.loading
                    ? language === 'ar'
                      ? 'يفكر فهمني في طريقة أوضح لشرح هذا الجزء...'
                      : 'Fahhemny is preparing a clearer explanation...'
                    : aiState.error
                      ? aiState.error
                      : aiState.text}
                </div>
              )}

              {/* Section Comprehension Check */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
                  <span>{language === 'ar' ? 'هل وضحت هذه الفكرة؟' : 'Did this make sense?'}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCheckIn(sec.id, secTitle, secExp, 'yes')}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                  >
                    {language === 'ar' ? 'نعم، فهمت' : 'Yes, I understand'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckIn(sec.id, secTitle, secExp, 'little')}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    {language === 'ar' ? 'قليلاً' : 'A little'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckIn(sec.id, secTitle, secExp, 'another_way')}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    {language === 'ar' ? 'اشرح لي بطريقة أخرى' : 'Please explain another way'}
                  </button>
                </div>
                {checkFeedback[sec.id] && (
                  <p className="text-xs text-teal-800 dark:text-teal-300">{checkFeedback[sec.id]}</p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Vocabulary & Worked Examples */}
      {lesson.vocabulary.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'مصطلحات الدرس الأساسية' : 'Key Vocabulary'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lesson.vocabulary.map((v, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {language === 'ar' ? v.termAr : v.termEn}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {language === 'ar' ? v.meaningAr : v.meaningEn}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer Actions: Quiz, Study Sheet, Textbook Reminder */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-teal-700 dark:text-teal-300" />
              <span>
                {lessonCompleted
                  ? language === 'ar'
                    ? 'تم تسجيل إتمام هذا الدرس وفتح مسارات وكورسات البرمجة لك!'
                    : 'Lesson completed! Your programming courses are now unlocked.'
                  : language === 'ar'
                    ? 'خلصت مذاكرة الدرس؟ سجّل إتمام الدرس لفتح كورسات البرمجة.'
                    : 'Finished studying? Mark this lesson complete to unlock programming courses.'}
              </span>
            </div>
          </div>
          {lessonCompleted ? (
            <button
              type="button"
              onClick={() => onNavigate('programming')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'انتقل لكورسات البرمجة المفتوحة' : 'Go to Unlocked Coding'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompleteLesson}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'تم فهم الدرس بالكامل' : 'Mark Lesson Completed'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'الخطوة التالية بعد الفهم' : 'Next Steps'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">{t.checkTextbookNote}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold"
            >
              {language === 'ar' ? 'تدرب باختبار الدرس' : 'Take Optional Quiz'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('study-sheet')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {language === 'ar' ? 'ورقة المذاكرة والواجب (PDF)' : 'Printable Study Sheet'}
            </button>
          </div>
        </div>
        {lesson.sourceUrl && lesson.sourceUrl.startsWith('https://') && (
          <a
            href={lesson.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
          >
            <span>{lesson.sourceTitle}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
        {profile?.displayName && <span className="sr-only">{profile.displayName}</span>}
      </div>

      {/* Previous / Next Lesson Navigation */}
      {onSelectLesson && (prevLesson || nextLesson) && (
        <nav
          aria-label={language === 'ar' ? 'التنقل بين الدروس' : 'Lesson navigation'}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {prevLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id, 'lesson')}
              className="text-start rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-teal-600 transition-colors space-y-1"
            >
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {language === 'ar' ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                <span>{language === 'ar' ? 'الدرس السابق' : 'Previous Lesson'}</span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                {language === 'ar' ? prevLesson.titleAr : prevLesson.titleEn}
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id, 'lesson')}
              className="text-end rounded-2xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/30 p-4 hover:border-teal-600 transition-colors space-y-1"
            >
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                <span>{language === 'ar' ? 'الدرس التالي' : 'Next Lesson'}</span>
                {language === 'ar' ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                {language === 'ar' ? nextLesson.titleAr : nextLesson.titleEn}
              </div>
            </button>
          )}
        </nav>
      )}
    </div>
  );
};

// ─── 9. Quiz & Completion Certificate View ────────────────────────────────────
interface QuizViewProps {
  lesson: CurriculumLesson;
  language: Language;
  profile: UserProfile | null;
  systemHealth: SystemHealth;
  onRecordAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => Promise<QuizAttempt>;
  onNavigate: (r: AppRoute) => void;
}

interface AiPracticeItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QuizView: React.FC<QuizViewProps> = ({
  lesson,
  language,
  profile,
  systemHealth,
  onRecordAttempt,
  onNavigate,
}) => {
  const { encourage } = useEncourage();
  const [questionSet, setQuestionSet] = useState<1 | 2>(1);
  const activeQuestions = useMemo(() => {
    const matching = lesson.quizBank.filter((q) => q.setIndex === questionSet);
    return matching.length > 0 ? matching : lesson.quizBank;
  }, [lesson.quizBank, questionSet]);

  const [answers, setAnswers] = useState<Record<string, string | number | boolean | Record<number, number>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
  const [aiPractice, setAiPractice] = useState<AiPracticeItem[]>([]);
  const [aiPracticeAnswers, setAiPracticeAnswers] = useState<Record<number, number>>({});
  const [aiPracticeBusy, setAiPracticeBusy] = useState(false);
  const [aiPracticeError, setAiPracticeError] = useState<string | null>(null);

  useEffect(() => {
    setQuestionSet(1);
    setAnswers({});
    setSubmitted(false);
    setLastAttempt(null);
    setAiPractice([]);
    setAiPracticeAnswers({});
    setAiPracticeError(null);
  }, [lesson.id]);

  const answeredCount = useMemo(
    () =>
      activeQuestions.filter((q) => {
        const val = answers[q.id];
        if (val === undefined || val === null) return false;
        if (typeof val === 'string') return val.trim().length > 0;
        if (q.type === 'match' && q.matchPairs) {
          const mapVal = val as Record<number, number>;
          return Object.keys(mapVal).length > 0;
        }
        return true;
      }).length,
    [activeQuestions, answers],
  );

  const generateExtraPractice = async () => {
    if (!systemHealth.aiConfigured || aiPracticeBusy) return;
    setAiPracticeBusy(true);
    setAiPracticeError(null);
    try {
      const res = await fetch('/api/ai/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonTitle: language === 'ar' ? lesson.titleAr : lesson.titleEn,
          subject: language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn,
          grade: lesson.grade,
          stage: lesson.stage,
          language,
          track: profile?.track || 'arabic',
          summary: language === 'ar' ? lesson.overviewAr : lesson.overviewEn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiPracticeError(language === 'ar' ? data.error : data.errorEn || data.error);
      } else if (Array.isArray(data.questions)) {
        setAiPractice(data.questions);
        setAiPracticeAnswers({});
      }
    } catch {
      setAiPracticeError(
        language === 'ar'
          ? 'تعذر توليد أسئلة إضافية الآن. حاول مجدداً بعد قليل.'
          : 'Could not generate extra questions right now.',
      );
    } finally {
      setAiPracticeBusy(false);
    }
  };

  const evaluateQuestion = (q: QuizQuestion): boolean => {
    const val = answers[q.id];
    if (q.type === 'mcq') return val === q.correctIndex;
    if (q.type === 'tf') return val === q.correctBoolean;
    if (q.type === 'short') {
      const txt = String(val || '').trim().toLowerCase();
      const keywords = language === 'ar' ? q.acceptedKeywordsAr || [] : q.acceptedKeywordsEn || [];
      return keywords.some((kw) => txt.includes(kw.toLowerCase()));
    }
    if (q.type === 'match' && q.matchPairs) {
      const mapVal = (val as Record<number, number>) || {};
      return q.matchPairs.every((_, idx) => mapVal[idx] === idx);
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let correctCount = 0;
    const weakTopicsSet = new Set<string>();
    activeQuestions.forEach((q) => {
      if (evaluateQuestion(q)) {
        correctCount += 1;
      } else {
        weakTopicsSet.add(language === 'ar' ? q.topicAr : q.topicEn);
      }
    });

    const certRef =
      correctCount >= Math.ceil(activeQuestions.length * 0.6)
        ? `FH-${lesson.grade}-${Date.now().toString().slice(-6)}`
        : '';

    const attempt = await onRecordAttempt({
      lessonId: lesson.id,
      lessonTitle: language === 'ar' ? lesson.titleAr : lesson.titleEn,
      subject: lesson.subject,
      grade: lesson.grade,
      score: correctCount,
      totalQuestions: activeQuestions.length,
      weakTopics: Array.from(weakTopicsSet),
      certificateRef: certRef,
    });
    setLastAttempt(attempt);
    setSubmitted(true);
    const pct = activeQuestions.length > 0 ? Math.round((correctCount / activeQuestions.length) * 100) : 0;
    encourage(getQuizCheer(pct, language), pct >= 60 ? 'success' : 'cheer');
  };

  const handleRetrySet = () => {
    setQuestionSet((prev) => (prev === 1 ? 2 : 1));
    setAnswers({});
    setSubmitted(false);
    setLastAttempt(null);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="no-print flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('lesson')}
          className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
        >
          {language === 'ar' ? 'العودة للدرس' : 'Back to Lesson'}
        </button>
        <div className="text-xs text-slate-500">
          {language === 'ar' ? `المجموعة التدريبية ${questionSet}` : `Practice Set ${questionSet}`}
        </div>
      </div>

      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? `تدريب: ${lesson.titleAr}` : `Practice Quiz: ${lesson.titleEn}`}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {language === 'ar'
            ? 'هذا تدريب لمساعدتك على التأكد من فهمك، وليس درجة مدرسية رسمية. لن تظهر الإجابات إلا بعد الإرسال.'
            : 'This practice check helps reinforce understanding and is not an official school grade. Answers appear after submission.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="no-print space-y-5">
        {activeQuestions.map((q, idx) => {
          const isCorrect = submitted ? evaluateQuestion(q) : null;
          return (
            <div
              key={q.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'ar' ? `سؤال ${idx + 1} · ${q.topicAr}` : `Question ${idx + 1} · ${q.topicEn}`}
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {language === 'ar' ? q.questionAr : q.questionEn}
              </h2>

              {q.type === 'mcq' && (
                <div className="space-y-2">
                  {(language === 'ar' ? q.optionsAr || [] : q.optionsEn || []).map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-sm cursor-pointer transition-colors ${
                        answers[q.id] === optIdx
                          ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        disabled={submitted}
                        checked={answers[q.id] === optIdx}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className="accent-teal-700"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'tf' && (
                <div className="flex gap-3">
                  {[
                    { val: true, ar: 'صحيح', en: 'True' },
                    { val: false, ar: 'خطأ', en: 'False' },
                  ].map((opt) => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.val }))}
                      className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold ${
                        answers[q.id] === opt.val
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {language === 'ar' ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              )}

              {q.type === 'short' && (
                <input
                  type="text"
                  disabled={submitted}
                  value={String(answers[q.id] || '')}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder={language === 'ar' ? 'اكتب إجابتك القصيرة هنا...' : 'Type your short answer...'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              )}

              {q.type === 'match' && q.matchPairs && (
                <div className="space-y-2.5">
                  {q.matchPairs.map((pair, pairIdx) => {
                    const currentMap = (answers[q.id] as Record<number, number>) || {};
                    return (
                      <div key={pairIdx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
                          {language === 'ar' ? pair.leftAr : pair.leftEn}
                        </div>
                        <select
                          disabled={submitted}
                          value={currentMap[pairIdx] ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setAnswers((prev) => {
                              const nextMap = { ...currentMap };
                              if (raw === '') {
                                delete nextMap[pairIdx];
                              } else {
                                nextMap[pairIdx] = Number(raw);
                              }
                              return { ...prev, [q.id]: nextMap };
                            });
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        >
                          <option value="">{language === 'ar' ? 'اختر المطابق...' : 'Select match...'}</option>
                          {q.matchPairs!.map((target, tIdx) => (
                            <option key={tIdx} value={tIdx}>
                              {language === 'ar' ? target.rightAr : target.rightEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}

              {submitted && (
                <div
                  className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
                    isCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                  }`}
                >
                  <div className="font-bold">
                    {isCorrect
                      ? language === 'ar'
                        ? 'إجابة موفّقة!'
                        : 'Well done!'
                      : language === 'ar'
                        ? 'تحتاج مراجعة سريعة:'
                        : 'Let’s review this together:'}
                  </div>
                  <p>{language === 'ar' ? q.explanationAr : q.explanationEn}</p>
                  {!isCorrect && (
                    <button
                      type="button"
                      onClick={() => onNavigate('lesson')}
                      className="font-bold underline"
                    >
                      {language === 'ar' ? 'راجع الجزء المرتبط في الدرس' : 'Review related lesson section'}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!submitted ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>
                {language === 'ar'
                  ? `تمت الإجابة عن ${answeredCount} من ${activeQuestions.length} سؤال`
                  : `Answered ${answeredCount} of ${activeQuestions.length} questions`}
              </span>
              {answeredCount < activeQuestions.length && (
                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                  {language === 'ar' ? 'يمكنك استكمال الباقي قبل الإرسال' : 'You can answer the rest before submitting'}
                </span>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm"
            >
              {language === 'ar' ? 'إرسال الإجابات وعرض التوضيح' : 'Submit & View Explanations'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRetrySet}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-teal-700 text-white text-sm font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{language === 'ar' ? 'أعد التدريب بمجموعة أسئلة أخرى' : 'Retry with Another Question Set'}</span>
            </button>
          </div>
        )}
      </form>

      {/* Live AI Extra Practice Generator */}
      {systemHealth.aiConfigured && (
        <section className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {language === 'ar' ? 'تدريب إضافي بالذكاء الاصطناعي' : 'Extra AI Practice Questions'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'ولّد سؤالين جديدين حول هذا الدرس للتدرّب بهدوء وقتما تشاء.'
                  : 'Generate two fresh practice questions on this lesson whenever you like.'}
              </p>
            </div>
            <button
              type="button"
              disabled={aiPracticeBusy}
              onClick={generateExtraPractice}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold"
            >
              {aiPracticeBusy
                ? language === 'ar'
                  ? 'جاري تجهيز الأسئلة...'
                  : 'Generating...'
                : language === 'ar'
                  ? 'توليد سؤالين بالذكاء الاصطناعي'
                  : 'Generate 2 AI Questions'}
            </button>
          </div>

          {aiPracticeError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
              {aiPracticeError}
            </div>
          )}

          {aiPractice.map((item, idx) => {
            const chosen = aiPracticeAnswers[idx];
            const answered = chosen !== undefined;
            const correct = chosen === item.correctIndex;
            return (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {idx + 1}. {item.question}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {item.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setAiPracticeAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                      className={`text-start p-2.5 rounded-lg border text-xs transition-colors ${
                        chosen === oIdx
                          ? oIdx === item.correctIndex
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                            : 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {answered && (
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    <strong>
                      {correct
                        ? language === 'ar'
                          ? 'أحسنت! '
                          : 'Great! '
                        : language === 'ar'
                          ? 'توضيح: '
                          : 'Explanation: '}
                    </strong>
                    {item.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Informal Completion Certificate */}
      {submitted && lastAttempt && lastAttempt.certificateRef && (() => {
        const certPct = lastAttempt.totalQuestions > 0
          ? Math.round((lastAttempt.score / lastAttempt.totalQuestions) * 100)
          : 0;
        const certTier = getAppreciationLabel(certPct, language);
        const subjectName = language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn;
        const lessonTitle = language === 'ar' ? lesson.titleAr : lesson.titleEn;
        const handlePrintCert = () => {
          printCompletionCertificate({
            studentName: profile?.displayName || (language === 'ar' ? 'طالب فهمني' : 'Fahhemny Learner'),
            gradeLabel:
              lesson.subject === 'programming'
                ? language === 'ar'
                  ? 'مسار البرمجة'
                  : 'Programming Track'
                : formatGradeLabel(lesson.grade, language),
            subjectLabel: subjectName,
            title:
              language === 'ar'
                ? `شهادة تقدير وإتمام تدريب — ${lessonTitle}`
                : `Certificate of Appreciation — ${lessonTitle}`,
            detail:
              language === 'ar'
                ? `أتم الطالب/ة تدريب درس «${lessonTitle}» في مادة ${subjectName} بتقدير «${certTier}».`
                : `Completed the practice quiz for "${lessonTitle}" in ${subjectName} with tier "${certTier}".`,
            date: new Date().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US'),
            certId: lastAttempt.certificateRef || '',
            language,
            score: lastAttempt.score,
            totalQuestions: lastAttempt.totalQuestions,
            percent: certPct,
            appreciation: certTier,
          });
        };
        return (
          <section className="print-only-sheet bg-white dark:bg-slate-900 border-2 border-teal-700 rounded-2xl p-8 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
              {language === 'ar' ? 'منصة فهمني — Fahhemny' : 'Fahhemny Learning Companion'}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {language === 'ar' ? 'شهادة تقدير وإتمام تدريب تعليمي' : 'Learning Achievement Certificate'}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-200">
              {language === 'ar'
                ? `يُشيد تطبيق فهمني بجهد الطالب/ة: ${profile?.displayName || 'طالب فهمني'}`
                : `Awarded for completing practice in: ${profile?.displayName || 'Fahhemny Learner'}`}
            </p>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {subjectName} — {lessonTitle}
            </div>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 px-4 py-2 text-xs font-bold text-teal-900 dark:text-teal-100">
              <span className="tabular-nums">
                {language === 'ar' ? 'الدرجة:' : 'Score:'} {lastAttempt.score}/{lastAttempt.totalQuestions}
              </span>
              <span aria-hidden="true">•</span>
              <span className="tabular-nums">{certPct}%</span>
              <span aria-hidden="true">•</span>
              <span className="text-amber-800 dark:text-amber-300">{certTier}</span>
            </div>
            <div className="text-xs text-slate-500 font-mono-code tabular-nums">
              {new Date().toISOString().slice(0, 10)} · Ref: {lastAttempt.certificateRef}
            </div>
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 pt-2 border-t border-slate-200 dark:border-slate-800">
              {language === 'ar'
                ? 'إنجاز تعلّم غير رسمي من فهمني. هذه ليست شهادة مدرسية أو حكومية رسمية.'
                : 'Informal learning achievement from Fahhemny. Not an official school or government certificate.'}
            </p>
            <button
              type="button"
              onClick={handlePrintCert}
              className="no-print inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
            >
              <Printer className="w-4 h-4" />
              <span>{language === 'ar' ? 'طباعة الشهادة أو حفظها كـ PDF' : 'Print / Save Certificate PDF'}</span>
            </button>
          </section>
        );
      })()}
    </div>
  );
};

// ─── 10. Printable A4 Study Sheet & Homework View ─────────────────────────────
interface StudySheetViewProps {
  lesson: CurriculumLesson;
  language: Language;
  onMarkDownloaded: (lesson: CurriculumLesson) => Promise<void>;
  onNavigate: (r: AppRoute) => void;
}

export const StudySheetView: React.FC<StudySheetViewProps> = ({
  lesson,
  language,
  onMarkDownloaded,
  onNavigate,
}) => {
  const handlePrint = async () => {
    await onMarkDownloaded(lesson);
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('lesson')}
          className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
        >
          {language === 'ar' ? 'العودة للدرس' : 'Back to Lesson'}
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold"
        >
          <Printer className="w-4 h-4" />
          <span>{UI_COPY[language].printSheet}</span>
        </button>
      </div>

      {/* A4 Clean Printable Sheet */}
      <article className="print-only-sheet bg-white text-slate-900 border border-slate-300 rounded-2xl p-8 sm:p-10 space-y-6 shadow-sm">
        <header className="border-b border-slate-300 pb-4 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-teal-800">فهمني — Fahhemny</div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {language === 'ar' ? lesson.titleAr : lesson.titleEn}
            </h1>
            <div className="text-xs text-slate-600">
              {language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn} ·{' '}
              {lesson.subject === 'programming' ? (language === 'ar' ? 'برمجة' : 'Programming') : formatGradeLabel(lesson.grade, language)} · {formatAcademicYear(lesson.academicYear, language)} ·{' '}
              {language === 'ar' ? `الترم ${lesson.term}` : `Term ${lesson.term}`}
            </div>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">{new Date().toISOString().slice(0, 10)}</div>
        </header>

        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
          {formatVerificationLabel(lesson.verificationStatus, language)}
        </div>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">
            {language === 'ar' ? '١. أهداف التعلم' : '1. Learning Objectives'}
          </h2>
          <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
            {(language === 'ar' ? lesson.objectivesAr : lesson.objectivesEn).map((obj, idx) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-900">
            {language === 'ar' ? '٢. ملخص الدرس المركز' : '2. Concise Summary'}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {language === 'ar' ? lesson.overviewAr : lesson.overviewEn}
          </p>
          <div className="space-y-2 pt-1">
            {lesson.sections.map((sec) => (
              <div key={sec.id} className="text-sm text-slate-700 leading-relaxed">
                <strong className="text-slate-900">{language === 'ar' ? sec.titleAr : sec.titleEn}: </strong>
                {language === 'ar' ? sec.explanationAr : sec.explanationEn}
              </div>
            ))}
          </div>
        </section>

        {lesson.vocabulary.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              {language === 'ar' ? '٣. المفردات والقواعد الأساسية' : '3. Key Vocabulary & Rules'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {lesson.vocabulary.map((v, i) => (
                <div key={i} className="p-3 rounded-lg border border-slate-200 text-xs">
                  <div className="font-bold text-slate-900">{language === 'ar' ? v.termAr : v.termEn}</div>
                  <div className="text-slate-600 mt-0.5">{language === 'ar' ? v.meaningAr : v.meaningEn}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {lesson.workedExamples.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900">
              {language === 'ar' ? '٤. مثال محلول خطوة بخطوة' : '4. Worked Example'}
            </h2>
            {lesson.workedExamples.map((ex, i) => (
              <div key={i} className="p-4 rounded-lg border border-slate-200 text-sm space-y-1.5">
                <div className="font-bold">{language === 'ar' ? ex.problemAr : ex.problemEn}</div>
                <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                  {(language === 'ar' ? ex.stepsAr : ex.stepsEn).map((st, sIdx) => (
                    <li key={sIdx}>{st}</li>
                  ))}
                </ul>
                <div className="text-xs font-bold text-teal-800">
                  {language === 'ar' ? ex.answerAr : ex.answerEn}
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            {language === 'ar' ? '٥. أسئلة الواجب المنزلي (اترك مساحة للإجابة)' : '5. Homework Questions'}
          </h2>
          {lesson.homeworkQuestions.map((hq, idx) => (
            <div key={idx} className="space-y-3">
              <div className="text-sm font-semibold text-slate-900">
                {idx + 1}. {language === 'ar' ? hq.promptAr : hq.promptEn}
              </div>
              <div className="space-y-4 pt-1">
                <div className="border-b border-dashed border-slate-300 h-6" />
                <div className="border-b border-dashed border-slate-300 h-6" />
              </div>
            </div>
          ))}
        </section>

        <footer className="pt-4 border-t border-slate-300 text-[11px] text-slate-500 flex flex-wrap justify-between gap-2">
          <span>
            {language === 'ar'
              ? 'مادة مساعدة للدراسة من منصة فهمني (مشروع الطالب أحمد) — لا تغني عن الكتاب المدرسي.'
              : 'Fahhemny Study Aid (Created by Student Ahmed) — Always cross-check with your school textbook.'}
          </span>
          {lesson.sourceUrl && lesson.sourceUrl.startsWith('https://') && (
            <a
              href={lesson.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 hover:underline break-all"
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              <span>{language === 'ar' ? 'رابط كتاب الوزارة PDF' : 'Ministry Textbook PDF'}</span>
            </a>
          )}
        </footer>
      </article>
    </div>
  );
};
