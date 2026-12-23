import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
const DashboardHero = React.lazy(() =>
  import('../components/DashboardHero').then((module) => ({ default: module.DashboardHero })),
);
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  Lock,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  AcademicYear,
  AppRoute,
  CurriculumLesson,
  EducationStage,
  EducationTrack,
  Language,
  LessonProgress,
  QuizAttempt,
  StudyPlanItem,
  SubjectId,
  UserProfile,
} from '../types/fahhemny';
import {
  SUBJECT_META,
  formatAcademicYear,
  formatGradeLabel,
  formatStageLabel,
  formatVerificationLabel,
  getApplicableSubjects,
} from '../lib/i18n';
import { VERIFIED_LESSON_VIDEOS } from '../data/verifiedVideos';
import { OFFICIAL_MINISTRY_SOURCES, PROGRAMMING_PATHS } from '../data/sampleCurriculum';
import { useEncourage } from '../components/EncouragementToast';
import STUDENT_HUB_BANNER from '../assets/images/student_hub_banner_1795787223878.jpg';

// ─── 6. Student Dashboard View ────────────────────────────────────────────────
interface DashboardViewProps {
  language: Language;
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList: LessonProgress[];
  quizAttempts: QuizAttempt[];
  bookmarkedIds?: string[];
  reducedMotion?: boolean;
  onToggleReducedMotion?: () => void;
  onSelectLesson: (lessonId: string, targetRoute?: AppRoute) => void;
  onOpenSubject?: (subject: SubjectId) => void;
  onNavigate: (r: AppRoute) => void;
  onSaveProfile: (input: Partial<UserProfile>) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  language,
  profile,
  lessons,
  progressList,
  quizAttempts,
  bookmarkedIds = [],
  reducedMotion = false,
  onToggleReducedMotion,
  onSelectLesson,
  onOpenSubject,
  onNavigate,
  onSaveProfile,
}) => {
  const { encourage } = useEncourage();
  const grade = profile?.grade || 4;
  const academicYear = profile?.academicYear || '2026-2027';
  const applicableSubjects = getApplicableSubjects(grade);
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  const [newPlanTitle, setNewPlanTitle] = useState('');
  const [newPlanSubject, setNewPlanSubject] = useState<SubjectId>(applicableSubjects[0] || 'science');

  const continueLesson = useMemo(() => {
    const activeProg = progressList.find((p) => p.status === 'started') || progressList[0];
    if (activeProg) {
      return lessons.find((l) => l.id === activeProg.lessonId) || lessons[0];
    }
    return lessons.find((l) => l.academicYear === academicYear && l.grade === grade) || lessons[0];
  }, [lessons, progressList, academicYear, grade]);

  const studyPlan = profile?.studyPlan || [];

  const handleAddPlanItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanTitle.trim()) return;
    const nextItem: StudyPlanItem = {
      id: `sp_${Date.now()}`,
      title: newPlanTitle.trim().slice(0, 100),
      subject: newPlanSubject,
      done: false,
    };
    await onSaveProfile({ studyPlan: [...studyPlan, nextItem].slice(0, 10) });
    setNewPlanTitle('');
    encourage(
      language === 'ar' ? 'خطوة ذكية! أُضيفت إلى خطتك بنجاح.' : 'Smart step added to your plan!',
      'info',
    );
  };

  const togglePlanItem = async (id: string) => {
    const target = studyPlan.find((item) => item.id === id);
    const updated = studyPlan.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
    await onSaveProfile({ studyPlan: updated });
    if (target && !target.done) {
      encourage(
        language === 'ar' ? 'عاش يا بطل! أنجزت خطوة من خطتك!' : 'Well done! Plan step completed!',
        'success',
      );
    }
  };

  const removePlanItem = async (id: string) => {
    await onSaveProfile({ studyPlan: studyPlan.filter((item) => item.id !== id) });
  };

  const selectedPathInfo = PROGRAMMING_PATHS.find((p) => p.id === profile?.selectedProgrammingPath);
  const enrolledPaths = profile?.enrolledProgrammingPaths || [];
  const hasCompletedSchoolLesson = progressList.some((p) => p.status === 'completed');
  const completedLessonsCount = progressList.filter((p) => p.status === 'completed').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formatGradeLabel(grade, language)} · {formatAcademicYear(academicYear, language)} ·{' '}
            {profile?.track === 'languages'
              ? language === 'ar'
                ? 'مدرسة لغات'
                : 'Language School'
              : language === 'ar'
                ? 'مدرسة عربي'
                : 'Arabic School'}
            {profile?.isDemo && (
              <>
                {' · '}
                {language === 'ar' ? 'الوضع التجريبي' : 'Demo Mode'}
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ar'
              ? `أهلاً بك يا ${profile?.displayName || 'طالبنا العزيز'}`
              : `Welcome back, ${profile?.displayName || 'Student'}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('tutor')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{language === 'ar' ? 'اسأل فهمني' : 'Ask Fahhemny'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('homework')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            <span>{language === 'ar' ? 'مراجعة الواجب' : 'Homework Review'}</span>
          </button>
        </div>
      </div>

      {/* Quick One-Tap Shortcuts */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'study' as AppRoute, ar: 'مكتبة كتب الوزارة', en: 'Ministry Books' },
          { id: 'subjects' as AppRoute, ar: 'تصفح كل الدروس', en: 'All Lessons' },
          { id: 'exams' as AppRoute, ar: 'الامتحانات التجريبية', en: 'Mock Exams' },
          { id: 'homework' as AppRoute, ar: 'مراجعة الواجب', en: 'Homework' },
          { id: 'progress' as AppRoute, ar: 'التقدم والشهادات', en: 'Progress & Certificates' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-600 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
          >
            {language === 'ar' ? item.ar : item.en}
          </button>
        ))}
      </div>

      {/* 3D Student & AI Guide Hero Stage */}
      <React.Suspense
        fallback={
          <div
            className="min-h-[360px] w-full animate-pulse rounded-3xl bg-gradient-to-br from-slate-100 to-teal-50 dark:from-slate-900 dark:to-teal-950"
            role="status"
            aria-label={language === 'ar' ? 'جارٍ تحميل لوحة الطالب' : 'Loading student dashboard'}
          />
        }
      >
        <DashboardHero
          language={language}
          studentName={profile?.displayName}
          lessonTitle={
            continueLesson
              ? language === 'ar'
                ? continueLesson.titleAr
                : continueLesson.titleEn
              : undefined
          }
          reducedMotion={reducedMotion}
          onToggleReducedMotion={onToggleReducedMotion}
          onAskTutor={() => onNavigate('tutor')}
          onOpenLesson={continueLesson ? () => onSelectLesson(continueLesson.id, 'lesson') : undefined}
        />
      </React.Suspense>

      {/* Editorial Study Sanctuary Banner + Continue Learning */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {continueLesson && (
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 relative min-h-[210px] bg-gradient-to-br from-slate-900 to-teal-950">
              <img
                src={STUDENT_HUB_BANNER}
                alt={language === 'ar' ? 'مكتب التعلم الهادئ' : 'Calm student learning desk'}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="text-xs text-teal-700 dark:text-teal-300 font-bold">
                  {language === 'ar' ? 'واصل التعلّم بهدوء' : 'Continue Learning'} ·{' '}
                  {language === 'ar'
                    ? SUBJECT_META[continueLesson.subject].nameAr
                    : SUBJECT_META[continueLesson.subject].nameEn}
                </div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white [text-wrap:balance]">
                  {language === 'ar' ? continueLesson.titleAr : continueLesson.titleEn}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'ar' ? continueLesson.overviewAr : continueLesson.overviewEn}
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                  {formatVerificationLabel(continueLesson.verificationStatus, language)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectLesson(continueLesson.id, 'lesson')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-sm font-bold transition-colors"
                >
                  <span>{language === 'ar' ? 'افتح شرح الدرس' : 'Open Lesson'}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectLesson(continueLesson.id, 'study-sheet')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  {language === 'ar' ? 'ورقة المذاكرة للطباعة' : 'Printable Study Sheet'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Private Learning Snapshot */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'ملخصك الشخصي الخاص' : 'Your Private Learning Snapshot'}
            </h2>
            <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl py-4 text-center bg-slate-50/70 dark:bg-slate-950/70">
              <div className="px-2">
                <div className="text-2xl font-extrabold text-teal-700 dark:text-teal-300 tabular-nums">
                  {progressList.length}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {language === 'ar' ? 'بدأتَها' : 'Started'}
                </div>
              </div>
              <div className="px-2">
                <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {completedLessonsCount}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {language === 'ar' ? 'مكتملة' : 'Completed'}
                </div>
              </div>
              <div className="px-2">
                <div className="text-2xl font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">
                  {quizAttempts.length}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {language === 'ar' ? 'اختبارات' : 'Quizzes'}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {language === 'ar'
                ? 'تقدمك محفوظ لك وحدك؛ لا نعرض درجاتك لأي طالب آخر.'
                : 'Your scores and progress are completely private to you.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="self-start text-xs font-bold text-teal-700 dark:text-teal-300 hover:underline inline-flex items-center gap-1"
          >
            <span>{language === 'ar' ? 'عرض صفحة التقدم والأهداف والشهادات' : 'View Progress, Goals & Certificates'}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>

      {/* Subject Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {language === 'ar' ? 'المواد المتاحة لصفك الدراسي' : 'Subjects for Your Grade'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-xs font-bold text-teal-700 dark:text-teal-300 hover:underline"
          >
            {language === 'ar' ? 'تصفح كل الصفوف والسنوات' : 'Browse All Grades & Years'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {applicableSubjects.map((subId) => {
            const meta = SUBJECT_META[subId];
            const studentTrack = profile?.track || 'arabic';
            const studentTerm =
              profile?.term === 2 &&
              lessons.some((l) => l.grade === grade && l.term === 2 && l.subject === subId)
                ? 2
                : 1;
            const subLessons = lessons.filter(
              (l) =>
                l.subject === subId &&
                l.academicYear === academicYear &&
                l.grade === grade &&
                l.term === studentTerm &&
                l.verificationStatus !== 'draft' &&
                l.verificationStatus !== 'archived' &&
                (l.track === 'both' || l.track === studentTrack),
            );
            return (
              <button
                key={subId}
                type="button"
                onClick={() => (onOpenSubject ? onOpenSubject(subId) : onNavigate('subjects'))}
                className="text-start p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-600 transition-transform duration-150 hover:-translate-y-0.5 space-y-2.5"
              >
                <div className={`text-xs font-bold tabular-nums ${meta.accent}`}>
                  {subLessons.length} {language === 'ar' ? 'درس متاح' : 'lessons'}
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {language === 'ar' ? meta.nameAr : meta.nameEn}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar' ? 'افتح واختر درسك' : 'Open & pick lesson'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved / Bookmarked Lessons Quick Review Strip */}
      {bookmarkedIds.length > 0 && (() => {
        const saved = bookmarkedIds
          .map((id) => lessons.find((l) => l.id === id))
          .filter((l): l is CurriculumLesson => Boolean(l))
          .slice(0, 6);
        if (saved.length === 0) return null;
        return (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
                <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{language === 'ar' ? 'دروسك المحفوظة للمراجعة السريعة' : 'Saved Lessons for Quick Review'}</span>
              </h2>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {saved.length} {language === 'ar' ? 'درس' : 'saved'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {saved.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectLesson(item.id, 'lesson')}
                  className="text-start p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/70 hover:border-amber-500 transition-colors space-y-1.5"
                >
                  <div className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                    {language === 'ar' ? SUBJECT_META[item.subject].nameAr : SUBJECT_META[item.subject].nameEn} ·{' '}
                    {formatGradeLabel(item.grade, language)}
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-2">
                    {language === 'ar' ? item.titleAr : item.titleEn}
                  </div>
                </button>
              ))}
            </div>
          </section>
        );
      })()}

      {/* Study Plan + Optional Programming Path */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Optional Editable Study Plan */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'خطة مذاكرة مرنة (اختيارية وقابلة للتعديل)' : 'Flexible Study Plan (Optional & Editable)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'ar'
                ? 'رتّب خطواتك بهدوء دون ضغط أو مواعيد إجبارية.'
                : 'Organize calm study steps without pressure or penalties.'}
            </p>
          </div>

          <form onSubmit={handleAddPlanItem} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newPlanTitle}
              onChange={(e) => setNewPlanTitle(e.target.value)}
              placeholder={language === 'ar' ? 'أضف خطوة قصيرة مثل: مراجعة الكسور...' : 'Add a short study step...'}
              className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <select
              value={newPlanSubject}
              onChange={(e) => setNewPlanSubject(e.target.value as SubjectId)}
              className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              {applicableSubjects.map((s) => (
                <option key={s} value={s}>
                  {language === 'ar' ? SUBJECT_META[s].nameAr : SUBJECT_META[s].nameEn}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'إضافة' : 'Add'}</span>
            </button>
          </form>

          <div className="space-y-2">
            {studyPlan.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                {language === 'ar' ? 'لا توجد خطوات مضافة بعد.' : 'No study steps added yet.'}
              </p>
            ) : (
              studyPlan.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() => togglePlanItem(item.id)}
                    className="flex items-center gap-2.5 text-start flex-1"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        item.done
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {item.done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        item.done
                          ? 'line-through text-slate-400'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removePlanItem(item.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    aria-label="Remove plan item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Optional Programming Path Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300">
                <Code2 className="w-4 h-4" />
                <span>{language === 'ar' ? 'مسار وكورسات البرمجة' : 'Programming Courses'}</span>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold ${
                  hasCompletedSchoolLesson
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-800 dark:text-amber-300'
                }`}
              >
                {hasCompletedSchoolLesson ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>
                  {hasCompletedSchoolLesson
                    ? language === 'ar'
                      ? 'مفتوحة'
                      : 'Unlocked'
                    : language === 'ar'
                      ? 'تفتح بعد درس مدرسي'
                      : 'Locked (1 lesson)'}
                </span>
              </span>
            </div>

            {enrolledPaths.length > 0 ? (
              <>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {language === 'ar' ? 'كورسات البرمجة المشترك بها:' : 'Subscribed Coding Courses:'}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {enrolledPaths.map((pid) => {
                    const pInfo = PROGRAMMING_PATHS.find((p) => p.id === pid);
                    if (!pInfo) return null;
                    return (
                      <span
                        key={pid}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-900 dark:text-teal-200"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {language === 'ar' ? pInfo.nameAr : pInfo.nameEn}
                      </span>
                    );
                  })}
                </div>
              </>
            ) : selectedPathInfo ? (
              <>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {language === 'ar' ? selectedPathInfo.nameAr : selectedPathInfo.nameEn}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'ar' ? selectedPathInfo.purposeAr : selectedPathInfo.purposeEn}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {language === 'ar' ? 'هل تود استكشاف البرمجة؟' : 'Want to Explore Coding?'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'ar'
                    ? 'اختر بين Scratch وPython وJavaScript وHTML/CSS بعد إتمام درس مدرسي واحد.'
                    : 'Choose from Scratch, Python, JavaScript, or HTML & CSS after completing 1 school lesson.'}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('welcome')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {language === 'ar' ? 'لوحة الترحيب 3D والكورسات' : 'Open 3D Panel & Courses'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

// ─── 7. Curriculum & Lesson Browser View ──────────────────────────────────────
interface SubjectsBrowserProps {
  language: Language;
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList?: LessonProgress[];
  bookmarkedIds?: string[];
  initialSubject?: SubjectId | 'all';
  onToggleBookmark?: (lessonId: string) => void;
  academicYears: string[];
  onSelectLesson: (lessonId: string, targetRoute?: AppRoute) => void;
  onNavigate: (r: AppRoute) => void;
}

export const SubjectsBrowserView: React.FC<SubjectsBrowserProps> = ({
  language,
  profile,
  lessons,
  progressList = [],
  bookmarkedIds = [],
  initialSubject = 'all',
  onToggleBookmark,
  academicYears,
  onSelectLesson,
  onNavigate,
}) => {
  const [stage, setStage] = useState<EducationStage>(profile?.stage || 'primary');
  const [grade, setGrade] = useState<number>(profile?.grade || 4);
  const [academicYear, setAcademicYear] = useState<AcademicYear>(profile?.academicYear || academicYears[0] || '2026-2027');
  const [track, setTrack] = useState<EducationTrack>(profile?.track || 'arabic');
  const [term, setTerm] = useState<1 | 2>(1);
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>(initialSubject);
  const [onlySaved, setOnlySaved] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [currentReachedInput, setCurrentReachedInput] = useState('');

  useEffect(() => {
    setSubjectFilter(initialSubject);
  }, [initialSubject]);

  useEffect(() => {
    if (!profile) return;
    if (profile.stage) setStage(profile.stage);
    if (profile.grade) setGrade(profile.grade);
    if (profile.academicYear) setAcademicYear(profile.academicYear);
    if (profile.track) setTrack(profile.track);
  }, [profile]);

  const completedIds = useMemo(
    () => new Set(progressList.filter((p) => p.status === 'completed').map((p) => p.lessonId)),
    [progressList],
  );
  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  const gradeOptions = stage === 'primary' ? [1, 2, 3, 4, 5, 6] : [7, 8, 9];
  const applicableSubjects = getApplicableSubjects(grade);

  const handleStage = (s: EducationStage) => {
    setStage(s);
    setGrade(s === 'primary' ? 4 : 7);
    setSubjectFilter('all');
  };

  // Filtered lessons strictly separated by academicYear (never mixing years silently)
  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (l.verificationStatus === 'draft' || l.verificationStatus === 'archived') return false;
      if (l.academicYear !== academicYear) return false;
      if (onlySaved && !bookmarkSet.has(l.id)) return false;
      if (subjectFilter !== 'all' && l.subject !== subjectFilter) return false;
      if (!applicableSubjects.includes(l.subject)) return false;
      if (l.track !== 'both' && l.track !== track) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const hay = `${l.titleAr} ${l.titleEn} ${l.unitTitleAr} ${l.unitTitleEn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [lessons, academicYear, onlySaved, bookmarkSet, subjectFilter, applicableSubjects, track, searchText]);

  const exactGradeMatches = filteredLessons.filter((l) => l.grade === grade && l.term === term);
  const yearStageMatches = filteredLessons.filter((l) => !(l.grade === grade && l.term === term));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          {language === 'ar' ? 'متصفح المناهج والدروس' : 'Curriculum & Lesson Browser'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {language === 'ar'
            ? 'اختر المرحلة والصف والعام الدراسي ونوع المدرسة والترم، ثم افتح الدرس الذي وصلت إليه.'
            : 'Choose your stage, grade, academic year, school type, and term, then pick the lesson you have reached.'}
        </p>
      </div>

      {/* Explicit Ministry Sources & Verification Transparency Banner */}
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
        <div className="text-xs font-bold text-amber-950 dark:text-amber-200">
          {language === 'ar'
            ? 'الشفافية المنهجية: يتم فصل محتوى كل عام دراسي بوضوح. الدروس التمهيدية معروضة كمحتوى تجريبي حتى تتم مراجعتها وتوثيقها من المصادر الرسمية:'
            : 'Curriculum Transparency: Academic years are strictly separated. Starter lessons remain unverified samples until checked against official sources:'}
        </div>
        <div className="flex flex-wrap gap-4 text-xs">
          {OFFICIAL_MINISTRY_SOURCES.map((src) => (
            <a
              key={src.id}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-300 font-semibold hover:underline"
            >
              <span>{language === 'ar' ? src.titleAr : src.titleEn}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </div>

      {/* Multi-step Curriculum Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {language === 'ar' ? '١. المرحلة' : '1. Stage'}
            </label>
            <select
              value={stage}
              onChange={(e) => handleStage(e.target.value as EducationStage)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              <option value="primary">{formatStageLabel('primary', language)}</option>
              <option value="preparatory">{formatStageLabel('preparatory', language)}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {language === 'ar' ? '٢. الصف' : '2. Grade'}
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              {gradeOptions.map((g) => (
                <option key={g} value={g}>
                  {formatGradeLabel(g, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {language === 'ar' ? '٣. العام الدراسي' : '3. Academic Year'}
            </label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              {academicYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {language === 'ar' ? '٤. نوع المدرسة' : '4. School Type'}
            </label>
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as EducationTrack)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              <option value="arabic">{language === 'ar' ? 'مدرسة عربي' : 'Arabic School'}</option>
              <option value="languages">{language === 'ar' ? 'مدرسة لغات' : 'Language School'}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {language === 'ar' ? '٥. الفصل الدراسي' : '5. Term'}
            </label>
            <select
              value={term}
              onChange={(e) => setTerm(Number(e.target.value) === 2 ? 2 : 1)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              <option value={1}>{language === 'ar' ? 'الترم الأول (متاح الآن)' : 'Term 1 (Available)'}</option>
              <option value={2}>{language === 'ar' ? 'الترم الثاني (قريباً)' : 'Term 2 (Coming Soon)'}</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {language === 'ar' ? '٦. المادة' : '6. Subject'}
            </label>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              <option value="all">{language === 'ar' ? 'كل المواد المتاحة' : 'All Applicable Subjects'}</option>
              {applicableSubjects.map((s) => (
                <option key={s} value={s}>
                  {language === 'ar' ? SUBJECT_META[s].nameAr : SUBJECT_META[s].nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* "What lesson have you reached?" + Search */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-2.5 start-3" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={language === 'ar' ? 'ابحث باسم الوحدة أو الدرس...' : 'Search by unit or lesson title...'}
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div className="relative">
            <Sparkles className="w-4 h-4 text-teal-600 absolute top-2.5 start-3" />
            <input
              type="text"
              value={currentReachedInput}
              onChange={(e) => {
                setCurrentReachedInput(e.target.value);
                setSearchText(e.target.value);
              }}
              placeholder={
                language === 'ar'
                  ? 'ما الدرس الذي وصلت إليه في المدرسة؟ اكتب اسمه هنا...'
                  : 'Which lesson have you reached in class? Type its name...'
              }
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
        </div>

        {/* One-click Subject Cards/Tabs with exact live counts */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          {(() => {
            const countFor = (sub: SubjectId | 'all') =>
              lessons.filter((l) => {
                if (l.verificationStatus === 'draft' || l.verificationStatus === 'archived') return false;
                if (l.academicYear !== academicYear) return false;
                if (l.grade !== grade || l.term !== term) return false;
                if (l.track !== 'both' && l.track !== track) return false;
                if (!applicableSubjects.includes(l.subject)) return false;
                return sub === 'all' ? true : l.subject === sub;
              }).length;
            const allCount = countFor('all');
            return (
              <>
                <button
                  type="button"
                  onClick={() => setSubjectFilter('all')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    subjectFilter === 'all'
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                  }`}
                >
                  {language === 'ar' ? `الكل (${allCount})` : `All (${allCount})`}
                </button>
                {applicableSubjects.map((sub) => {
                  const c = countFor(sub);
                  const active = subjectFilter === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubjectFilter(sub)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                      }`}
                    >
                      {language === 'ar' ? SUBJECT_META[sub].nameAr : SUBJECT_META[sub].nameEn}{' '}
                      <span className="tabular-nums opacity-85">({c})</span>
                    </button>
                  );
                })}
              </>
            );
          })()}
        </div>

        {/* Saved Lessons Quick Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOnlySaved((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              onlySaved
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>
              {language === 'ar'
                ? `المحفوظة للمراجعة (${bookmarkedIds.length})`
                : `Saved for Review (${bookmarkedIds.length})`}
            </span>
          </button>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            {exactGradeMatches.length} {language === 'ar' ? 'درس مطابق' : 'matching'}
          </span>
        </div>
      </div>

      {/* Term 2 Coming Soon Banner */}
      {term === 2 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/30 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-sm font-extrabold text-amber-900 dark:text-amber-200">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                {language === 'ar'
                  ? 'الترم الثاني (2026/2027) — قريباً'
                  : 'Term 2 (2026/2027) — Coming Soon'}
              </span>
            </div>
            <p className="text-xs text-amber-900/90 dark:text-amber-100/90 leading-relaxed">
              {language === 'ar'
                ? 'يتم حالياً تجهيز كتب وشروحات الفصل الدراسي الثاني فور إصدارها رسمياً من وزارة التربية والتعليم. المسودات المعروضة أدناه (إن وجدت) استرشادية لحين النشر الكامل.'
                : 'Term 2 textbooks and full explanations are being prepared ahead of official Ministry publication. Any entries shown below are preview outlines.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTerm(1)}
            className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold whitespace-nowrap"
          >
            {language === 'ar' ? 'العودة للترم الأول' : 'Switch to Term 1'}
          </button>
        </div>
      )}

      {/* Exact Grade + Term Results */}
      <section className="space-y-4">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          {language === 'ar'
            ? `الدروس المطابقة لاختيارك (${formatGradeLabel(grade, 'ar')} · ${academicYear})`
            : `Matching Lessons (${formatGradeLabel(grade, 'en')} · ${academicYear})`}
        </h2>

        {exactGradeMatches.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>
              {language === 'ar'
                ? `لا توجد دروس محفوظة بعد لهذا الصف والترم في عام ${academicYear}. يمكنك تصفح الدروس الاسترشادية بالأسفل أو سؤال المعلم المساعد عن أي درس تدرسه حالياً.`
                : `No starter lessons are saved yet for this exact grade and term in ${academicYear}. Explore sample lessons below or ask the AI Tutor.`}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>
                {currentReachedInput.trim()
                  ? language === 'ar'
                    ? `اسأل فهمني عن «${currentReachedInput.trim()}»`
                    : `Ask Fahhemny about "${currentReachedInput.trim()}"`
                  : language === 'ar'
                    ? 'افتح المعلم المساعد لشرح درسك'
                    : 'Open AI Tutor for Any Lesson'}
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {exactGradeMatches.map((lesson) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                language={language}
                completed={completedIds.has(lesson.id)}
                bookmarked={bookmarkSet.has(lesson.id)}
                onToggleBookmark={onToggleBookmark}
                onSelect={onSelectLesson}
              />
            ))}
          </div>
        )}
      </section>

      {/* Other Available Lessons in Selected Academic Year */}
      {yearStageMatches.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {language === 'ar'
              ? `دروس أخرى في نفس العام الدراسي (${academicYear})`
              : `Other Lessons in ${academicYear}`}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {yearStageMatches.map((lesson) => (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                language={language}
                completed={completedIds.has(lesson.id)}
                bookmarked={bookmarkSet.has(lesson.id)}
                onToggleBookmark={onToggleBookmark}
                onSelect={onSelectLesson}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

const LessonCard: React.FC<{
  lesson: CurriculumLesson;
  language: Language;
  completed?: boolean;
  bookmarked?: boolean;
  onToggleBookmark?: (lessonId: string) => void;
  onSelect: (id: string, route?: AppRoute) => void;
}> = ({ lesson, language, completed = false, bookmarked = false, onToggleBookmark, onSelect }) => (
  <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-teal-600/60 transition-colors">
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn} ·{' '}
          {formatGradeLabel(lesson.grade, language)} · {lesson.academicYear}
        </span>
        <div className="flex items-center gap-2">
          {completed && (
            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'مكتمل' : 'Done'}</span>
            </span>
          )}
          <span className="font-semibold">
            {lesson.track === 'languages'
              ? language === 'ar'
                ? 'لغات'
                : 'Languages'
              : lesson.track === 'arabic'
                ? language === 'ar'
                  ? 'عربي'
                  : 'Arabic'
                : language === 'ar'
                  ? 'عربي ولغات'
                  : 'Arabic & Languages'}
          </span>
          {onToggleBookmark && (
            <button
              type="button"
              onClick={() => onToggleBookmark(lesson.id)}
              aria-label={bookmarked ? (language === 'ar' ? 'إزالة من المحفوظة' : 'Remove bookmark') : (language === 'ar' ? 'حفظ الدرس للمراجعة' : 'Bookmark lesson')}
              className={`p-1 rounded-lg transition-colors ${
                bookmarked
                  ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                  : 'text-slate-400 hover:text-amber-600 dark:hover:text-amber-400'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>
      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
        {language === 'ar' ? lesson.titleAr : lesson.titleEn}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {language === 'ar' ? lesson.unitTitleAr : lesson.unitTitleEn}
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {language === 'ar' ? lesson.overviewAr : lesson.overviewEn}
      </p>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <div
          className={`flex items-center gap-1.5 text-xs font-bold ${
            lesson.verificationStatus === 'verified'
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-amber-800 dark:text-amber-300'
          }`}
        >
          {lesson.verificationStatus === 'verified' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          <span>
            {lesson.verificationStatus === 'verified'
              ? language === 'ar'
                ? 'منهج موثّق'
                : 'Verified Curriculum'
              : formatVerificationLabel(lesson.verificationStatus, language)}
          </span>
          {lesson.checkedAt && (
            <span className="font-normal opacity-80 tabular-nums">
              · {lesson.checkedAt}
            </span>
          )}
        </div>
        {(lesson.youtubeId || VERIFIED_LESSON_VIDEOS[lesson.id]) && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-2 py-0.5 rounded-full">
            <BadgeCheck className="w-3 h-3 shrink-0" />
            <span>
              {VERIFIED_LESSON_VIDEOS[lesson.id]?.trustedLabel ||
                (language === 'ar' ? 'فيديو موثّق' : 'Verified video')}
            </span>
          </span>
        )}
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
      <button
        type="button"
        onClick={() => onSelect(lesson.id, 'lesson')}
        className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>{language === 'ar' ? 'ابدأ الشرح' : 'Start Lesson'}</span>
      </button>
      <button
        type="button"
        onClick={() => onSelect(lesson.id, 'quiz')}
        className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
      >
        {language === 'ar' ? 'اختبار قصير' : 'Quiz'}
      </button>
      <button
        type="button"
        onClick={() => onSelect(lesson.id, 'study-sheet')}
        className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
      >
        {language === 'ar' ? 'ملخص PDF' : 'Study Sheet'}
      </button>
    </div>
  </article>
);
