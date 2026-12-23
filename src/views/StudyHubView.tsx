import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  Layers,
  Library,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import {
  AppRoute,
  CurriculumLesson,
  Language,
  LessonProgress,
  SubjectId,
  UserProfile,
} from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel, getApplicableSubjects } from '../lib/i18n';
import { MINISTRY_BOOKS, MinistryBook } from '../data/ministryBooks';
import { getBookLessons } from '../data/bookLessons';
import { VERIFIED_LESSON_VIDEOS } from '../data/verifiedVideos';
import { LessonVideo } from '../components/LessonVideo';
import { MinistryBookReader } from '../components/MinistryBookReader';
import { useMinistryBooks } from '../hooks/useMinistryBooks';

export interface StudyBook {
  id: string;
  subject: SubjectId;
  grade: number;
  term: 1 | 2;
  titleAr: string;
  titleEn: string;
  pdfUrl?: string;
  lessons: CurriculumLesson[];
}

function toMoeBookKey(subject: SubjectId, grade: number, term: 1 | 2): string {
  return `moe_${subject}_g${grade}_t${term}`;
}

function normalizeTitleKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function buildSubjectBooks(
  lessons: CurriculumLesson[],
  subject: SubjectId,
  ministryBooks: MinistryBook[] = MINISTRY_BOOKS,
): StudyBook[] {
  const books = new Map<string, StudyBook>();

  ministryBooks
    .filter((b) => b.subject === subject)
    .forEach((book) => {
      const key = `${subject}-${book.grade}-${book.term}`;
      books.set(key, {
        id: key,
        subject,
        grade: book.grade,
        term: book.term,
        titleAr: book.titleAr,
        titleEn: book.titleEn,
        pdfUrl: book.url,
        lessons: [],
      });
    });

  lessons
    .filter((l) => l.subject === subject && l.verificationStatus !== 'archived' && l.verificationStatus !== 'draft')
    .forEach((lesson) => {
      const key = `${subject}-${lesson.grade}-${lesson.term}`;
      const existing = books.get(key);
      if (existing) {
        existing.lessons.push(lesson);
        return;
      }
      books.set(key, {
        id: key,
        subject,
        grade: lesson.grade,
        term: lesson.term,
        titleAr: `كتاب ${(SUBJECT_META[subject] || SUBJECT_META.science).nameAr} — ${formatGradeLabel(lesson.grade, 'ar')} — الفصل الدراسي ${
          lesson.term === 1 ? 'الأول' : 'الثاني'
        }`,
        titleEn: `${(SUBJECT_META[subject] || SUBJECT_META.science).nameEn} Book — ${formatGradeLabel(lesson.grade, 'en')} — Term ${lesson.term}`,
        lessons: [lesson],
      });
    });

  return Array.from(books.values()).sort((a, b) => a.grade - b.grade || a.term - b.term);
}

interface StudyHubViewProps {
  language: Language;
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList: LessonProgress[];
  onSelectLesson: (lessonId: string, targetRoute?: AppRoute) => void;
  onNavigate: (r: AppRoute) => void;
}

export const StudyHubView: React.FC<StudyHubViewProps> = ({
  language,
  profile,
  lessons,
  progressList,
  onSelectLesson,
  onNavigate,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<number>(profile?.grade || 4);
  const selectedTerm = profile?.term || 1;
  const track = profile?.track || 'arabic';
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;
  const BackIcon = language === 'ar' ? ArrowRight : ArrowLeft;

  const { books: ministryBooks, updatedAt, live } = useMinistryBooks();

  // Default directly to subjects (1 click to subject -> immediately see PDF + all lessons).
  const [stage, setStage] = useState<'subjects' | 'lessons'>('subjects');
  const [subject, setSubject] = useState<SubjectId | null>(null);
  const [termFilter, setTermFilter] = useState<1 | 2>(1);
  const [openVideoLessonId, setOpenVideoLessonId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.grade) {
      setSelectedGrade(profile.grade);
    }
  }, [profile?.grade]);

  useEffect(() => {
    const hasTerm2Books = ministryBooks.some((b) => b.grade === selectedGrade && b.term === 2);
    setTermFilter(selectedTerm === 2 && hasTerm2Books ? 2 : 1);
  }, [selectedTerm, selectedGrade, ministryBooks]);

  const subjects = useMemo(() => {
    const applicable = getApplicableSubjects(selectedGrade);
    return applicable;
  }, [selectedGrade]);

  const completedIds = useMemo(
    () => new Set(progressList.filter((p) => p.status === 'completed').map((p) => p.lessonId)),
    [progressList],
  );

  // Full interactive lessons for the currently selected subject + grade + term.
  const activeBook = useMemo(() => {
    if (!subject) return null;
    const allForSubject = buildSubjectBooks(lessons, subject, ministryBooks).filter(
      (b) => b.grade === selectedGrade,
    );
    return allForSubject.find((b) => b.term === termFilter) || null;
  }, [lessons, subject, ministryBooks, selectedGrade, termFilter]);

  const hasOfficialTerm2 = useMemo(
    () =>
      subject
        ? ministryBooks.some((b) => b.subject === subject && b.grade === selectedGrade && b.term === 2)
        : false,
    [ministryBooks, subject, selectedGrade],
  );

  const interactiveLessons = useMemo(() => {
    if (!subject) return [];
    return lessons.filter(
      (l) =>
        l.subject === subject &&
        l.grade === selectedGrade &&
        l.term === termFilter &&
        l.verificationStatus !== 'archived' &&
        l.verificationStatus !== 'draft' &&
        (l.track === 'both' || l.track === track),
    );
  }, [lessons, subject, selectedGrade, termFilter, track]);

  // Deduplicate official MOE BOOK_LESSONS titles against interactive lessons using the fixed moe_* key.
  const extraMinistryLessons = useMemo(() => {
    if (!subject) return [];
    const key = toMoeBookKey(subject, selectedGrade, termFilter);
    const official = getBookLessons(key);
    const coveredTitles = new Set(interactiveLessons.map((l) => normalizeTitleKey(l.titleAr)));
    return official.filter((m) => !coveredTitles.has(normalizeTitleKey(m.titleAr)));
  }, [subject, selectedGrade, termFilter, interactiveLessons]);

  const interactiveByUnit = useMemo(() => {
    const groups = new Map<string, CurriculumLesson[]>();
    interactiveLessons.forEach((l) => {
      const key =
        language === 'ar'
          ? l.unitTitleAr || 'دروس المنهج'
          : l.unitTitleEn || l.unitTitleAr || 'Curriculum Lessons';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(l);
    });
    const unitRank = (label: string): number => {
      const enMatch = label.match(/\bunit\s*(\d+)/i);
      if (enMatch) return Number(enMatch[1]);
      const arOrdinals: Array<[RegExp, number]> = [
        [/الأولى|الاولى|الأول|الاول/, 1],
        [/الثانية|الثانيه|الثاني/, 2],
        [/الثالثة|الثالثه|الثالث/, 3],
        [/الرابعة|الرابعه|الرابع/, 4],
        [/الخامسة|الخامسه|الخامس/, 5],
        [/السادسة|السادسه|السادس/, 6],
        [/السابعة|السابعه|السابع/, 7],
        [/الثامنة|الثامنه|الثامن/, 8],
        [/التاسعة|التاسعه|التاسع/, 9],
      ];
      for (const [re, rank] of arOrdinals) {
        if (re.test(label)) return rank;
      }
      return 999;
    };
    return Array.from(groups.entries()).sort(([a], [b]) => unitRank(a) - unitRank(b));
  }, [interactiveLessons, language]);

  const extraMinistryByUnit = useMemo(() => {
    const groups = new Map<string, typeof extraMinistryLessons>();
    extraMinistryLessons.forEach((l) => {
      const key = l.unitTitleAr || (language === 'ar' ? 'دروس إضافية من الكتاب' : 'Additional Book Lessons');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(l);
    });
    return Array.from(groups.entries());
  }, [extraMinistryLessons, language]);

  const openSubject = (sub: SubjectId) => {
    setSubject(sub);
    setOpenVideoLessonId(null);
    setStage('lessons');
  };

  const handleGradeChange = (nextGrade: number) => {
    setSelectedGrade(nextGrade);
    setOpenVideoLessonId(null);
    if (subject && !getApplicableSubjects(nextGrade).includes(subject)) {
      setSubject(null);
      setStage('subjects');
    }
  };

  const activeSubjectMeta = subject ? SUBJECT_META[subject] || SUBJECT_META.science : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
            {stage === 'subjects'
              ? language === 'ar'
                ? 'اختر المادة لعرض كل دروسها فوراً'
                : 'Pick a subject to open all its lessons immediately'
              : activeSubjectMeta
                ? language === 'ar'
                  ? `${activeSubjectMeta.nameAr} · ${formatGradeLabel(selectedGrade, 'ar')}`
                  : `${activeSubjectMeta.nameEn} · ${formatGradeLabel(selectedGrade, 'en')}`
                : ''}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ar' ? 'المواد الدراسية والدروس' : 'Subjects & Lessons'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'ar'
              ? 'كل صفوف المنهج من الأول الابتدائي حتى الثالث الإعدادي — اضغط على أي مادة لتفتح الكتاب الرسمي وكل الدروس والفيديوهات الموثّقة مباشرة.'
              : 'All grades from Primary 1 to Prep 3 — tap any subject to open the official PDF and all lessons with verified videos right away.'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {live
              ? language === 'ar'
                ? `منهج وزارة التربية والتعليم — متزامن${updatedAt ? ` · آخر تحديث ${new Date(updatedAt).toLocaleDateString('ar-EG')}` : ''}`
                : `Ministry curriculum — synced${updatedAt ? ` · updated ${new Date(updatedAt).toLocaleDateString('en-GB')}` : ''}`
              : language === 'ar'
                ? 'منهج وزارة التربية والتعليم — بنك كتب ودروس محفوظ داخل المشروع'
                : 'Ministry curriculum — bundled book & lesson catalogue'}
          </p>
        </div>

        {/* Section switch + Grade selector */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setStage('subjects')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold"
            >
              <Library className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'مذاكرة' : 'Study'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('programming')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'برمجة' : 'Coding'}</span>
            </button>
          </div>

          <select
            aria-label={language === 'ar' ? 'اختر الصف الدراسي' : 'Select grade'}
            value={selectedGrade}
            onChange={(e) => handleGradeChange(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <option key={g} value={g}>
                {formatGradeLabel(g, language)}
              </option>
            ))}
          </select>

          {stage === 'lessons' && (
            <button
              type="button"
              onClick={() => {
                setSubject(null);
                setStage('subjects');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <BackIcon className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'كل المواد' : 'All subjects'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Term Toggle (always visible & honest about Term 2) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          {language === 'ar' ? 'الفصل الدراسي:' : 'Term:'}
        </span>
        {([1, 2] as const).map((t) => {
          const isTerm2 = t === 2;
          const term2Available = subject
            ? hasOfficialTerm2
            : ministryBooks.some((b) => b.grade === selectedGrade && b.term === 2);
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTermFilter(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                termFilter === t
                  ? isTerm2 && !term2Available
                    ? 'bg-amber-600 text-white'
                    : 'bg-teal-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {language === 'ar' ? `الترم ${t === 1 ? 'الأول' : 'الثاني'}` : `Term ${t}`}
              {isTerm2 && !term2Available ? (
                <span className="ms-1.5 text-[10px] opacity-90">
                  {language === 'ar' ? '(قريباً)' : '(Soon)'}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Stage 1: Subject Cards (1 click straight into lessons) */}
      {stage === 'subjects' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((sub, idx) => {
            const meta = SUBJECT_META[sub] || SUBJECT_META.science;
            const fullCount = lessons.filter(
              (l) =>
                l.subject === sub &&
                l.grade === selectedGrade &&
                l.term === termFilter &&
                l.verificationStatus !== 'archived' &&
                l.verificationStatus !== 'draft' &&
                (l.track === 'both' || l.track === track),
            ).length;
            const officialCount = getBookLessons(toMoeBookKey(sub, selectedGrade, termFilter)).length;
            const verifiedVideoCount = lessons.filter(
              (l) =>
                l.subject === sub &&
                l.grade === selectedGrade &&
                l.term === termFilter &&
                (l.youtubeId || VERIFIED_LESSON_VIDEOS[l.id]),
            ).length;
            const hasPdf = ministryBooks.some(
              (b) => b.subject === sub && b.grade === selectedGrade && b.term === termFilter,
            );
            return (
              <button
                key={sub}
                type="button"
                onClick={() => openSubject(sub)}
                className={`scene-rise ${idx % 3 === 1 ? 'scene-rise-delay' : ''} scene-tilt text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 hover:border-teal-600 transition-colors`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${meta.softBg}`}>
                    <BookOpen className={`w-5 h-5 ${meta.accent}`} />
                  </span>
                  {hasPdf && (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                      {language === 'ar' ? 'كتاب PDF متاح' : 'PDF ready'}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {language === 'ar' ? meta.nameAr : meta.nameEn}
                </h2>
                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <div>
                    {termFilter === 2 && !hasPdf
                      ? language === 'ar'
                        ? 'الترم الثاني قريباً فور نشر كتب الوزارة'
                        : 'Term 2 coming soon'
                      : language === 'ar'
                        ? `${fullCount} درس تفاعلي بالشرح والاختبار${officialCount > fullCount ? ` + ${officialCount - fullCount} عنوان من الكتاب` : ''}`
                        : `${fullCount} full lesson(s)${officialCount > fullCount ? ` + ${officialCount - fullCount} book topic(s)` : ''}`}
                  </div>
                  {verifiedVideoCount > 0 && (
                    <div className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-bold">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>
                        {language === 'ar'
                          ? `${verifiedVideoCount} فيديو شرح موثّق`
                          : `${verifiedVideoCount} verified video(s)`}
                      </span>
                    </div>
                  )}
                </div>
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold pt-1 ${meta.accent}`}>
                  {language === 'ar' ? 'افتح كل الدروس الآن' : 'Open all lessons'}
                  <ArrowIcon className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Stage 2: Subject PDF + ALL lessons immediately */}
      {stage === 'lessons' && subject && (
        <div className="space-y-6">
          {/* Quick subject switcher pills */}
          <div className="flex flex-wrap items-center gap-2">
            {subjects.map((sub) => {
              const meta = SUBJECT_META[sub] || SUBJECT_META.science;
              const active = sub === subject;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => openSubject(sub)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors border ${
                    active
                      ? 'bg-slate-900 dark:bg-teal-600 text-white border-slate-900 dark:border-teal-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-600'
                  }`}
                >
                  {language === 'ar' ? meta.nameAr : meta.nameEn}
                </button>
              );
            })}
          </div>

          {/* Term 2 Coming Soon Notice */}
          {termFilter === 2 && !hasOfficialTerm2 && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/30 p-6 space-y-3">
              <div className="inline-flex items-center gap-2 text-sm font-extrabold text-amber-900 dark:text-amber-200">
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'ar'
                    ? 'الترم الثاني (2026/2027) — قريباً'
                    : 'Term 2 (2026/2027) — Coming Soon'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-100/90 leading-relaxed max-w-2xl">
                {language === 'ar'
                  ? 'نجهّز حالياً كتب وشروحات الفصل الدراسي الثاني فور نشرها على مكتبة وزارة التربية والتعليم للعام الدراسي 2026/2027. يمكنك حالياً المذاكرة الكاملة من كتب ودروس الترم الأول.'
                  : 'We are preparing Term 2 textbooks and lessons as soon as they are published by the Ministry of Education for 2026/2027. You can study all Term 1 books and lessons right now.'}
              </p>
              <button
                type="button"
                onClick={() => setTermFilter(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'العودة إلى دروس الترم الأول' : 'Switch to Term 1 Lessons'}</span>
              </button>
            </div>
          )}

          {/* Official Ministry Textbook Reader */}
          {activeBook?.pdfUrl && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800">
                <div className="flex items-center gap-2 text-sm font-bold text-teal-900 dark:text-teal-200">
                  <BookMarked className="w-4 h-4 shrink-0" />
                  <span>{language === 'ar' ? activeBook.titleAr : activeBook.titleEn}</span>
                </div>
                <a
                  href={activeBook.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
                >
                  <span>{language === 'ar' ? 'فتح PDF كامل' : 'Open full PDF'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <MinistryBookReader
                book={{
                  url: activeBook.pdfUrl,
                  titleAr: activeBook.titleAr,
                  titleEn: activeBook.titleEn,
                  grade: activeBook.grade,
                  subject: activeBook.subject,
                  term: activeBook.term,
                }}
                language={language}
                compact
              />
            </div>
          )}

          {/* Full Interactive Curriculum Lessons grouped by unit */}
          {interactiveByUnit.length > 0 && (
            <div className="space-y-6">
              {interactiveByUnit.map(([unit, unitLessons]) => (
                <section key={unit} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{unit}</h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({unitLessons.length} {language === 'ar' ? 'درس' : 'lesson(s)'})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {unitLessons.map((lesson) => {
                      const done = completedIds.has(lesson.id);
                      const verifiedMeta = VERIFIED_LESSON_VIDEOS[lesson.id];
                      const hasVerifiedVideo = Boolean(verifiedMeta || lesson.youtubeId);
                      const videoExpanded = openVideoLessonId === lesson.id;
                      return (
                        <article
                          key={lesson.id}
                          className="scene-rise bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4 hover:border-teal-600/60 transition-colors"
                        >
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              {hasVerifiedVideo ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 font-bold text-[11px]">
                                  <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {verifiedMeta?.trustedLabel ||
                                      (language === 'ar' ? 'فيديو موثّق' : 'Verified video')}
                                  </span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold text-[11px]">
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'شرح + فيديو' : 'Lesson + video'}</span>
                                </span>
                              )}
                              {done && (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'مكتمل' : 'Done'}</span>
                                </span>
                              )}
                            </div>
                            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                              {language === 'ar' ? lesson.titleAr : lesson.titleEn}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {language === 'ar' ? lesson.overviewAr : lesson.overviewEn}
                            </p>
                          </div>

                          {videoExpanded && (
                            <div className="pt-1">
                              <LessonVideo lesson={lesson} language={language} />
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => onSelectLesson(lesson.id, 'lesson')}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>{language === 'ar' ? 'ابدأ الشرح' : 'Start lesson'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenVideoLessonId((prev) => (prev === lesson.id ? null : lesson.id))
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-bold"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>
                                {videoExpanded
                                  ? language === 'ar'
                                    ? 'إخفاء الفيديو'
                                    : 'Hide video'
                                  : language === 'ar'
                                    ? 'شاهد الفيديو'
                                    : 'Watch video'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectLesson(lesson.id, 'quiz')}
                              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              {language === 'ar' ? 'اختبار قصير' : 'Quiz'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectLesson(lesson.id, 'study-sheet')}
                              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              {language === 'ar' ? 'ملخص PDF' : 'Study sheet'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Extra official Ministry book titles (not already in interactiveLessons) */}
          {extraMinistryByUnit.length > 0 && (
            <div className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                {language === 'ar'
                  ? 'عناوين إضافية من كتاب الوزارة مع فيديو الشرح'
                  : 'Additional Ministry Textbook Topics with Video'}
              </div>
              {extraMinistryByUnit.map(([unit, unitLessons]) => (
                <section key={unit} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-slate-500" />
                    <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{unit}</h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({unitLessons.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {unitLessons.map((lesson, idx) => {
                      const videoKey = `${lesson.id}`;
                      const videoOpen = openVideoLessonId === videoKey;
                      return (
                        <article
                          key={lesson.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="font-bold text-teal-700 dark:text-teal-300">
                              {language === 'ar' ? 'موضوع من كتاب الوزارة' : 'Ministry book topic'}
                            </span>
                            <span className="tabular-nums">{idx + 1}</span>
                          </div>
                          <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {lesson.titleAr}
                          </h4>
                          {videoOpen && (
                            <LessonVideo
                              lesson={{
                                id: lesson.id,
                                academicYear: '2026-2027',
                                stage: selectedGrade <= 6 ? 'primary' : 'preparatory',
                                grade: selectedGrade,
                                track: 'both',
                                term: termFilter,
                                subject,
                                unitTitleAr: lesson.unitTitleAr,
                                unitTitleEn: lesson.unitTitleAr,
                                titleAr: lesson.titleAr,
                                titleEn: lesson.titleAr,
                                overviewAr: '',
                                overviewEn: '',
                                objectivesAr: [],
                                objectivesEn: [],
                                sections: [],
                                vocabulary: [],
                                workedExamples: [],
                                homeworkQuestions: [],
                                quizBank: [],
                                sourceTitle: activeBook?.titleAr || '',
                                sourceUrl: activeBook?.pdfUrl ?? '',
                                verificationStatus: 'needs_verification',
                              }}
                              language={language}
                            />
                          )}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenVideoLessonId((prev) => (prev === videoKey ? null : videoKey))
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>
                                {videoOpen
                                  ? language === 'ar'
                                    ? 'إخفاء الفيديو'
                                    : 'Hide video'
                                  : language === 'ar'
                                    ? 'شاهد فيديو الشرح'
                                    : 'Watch explanation'}
                              </span>
                            </button>
                            {activeBook?.pdfUrl && (
                              <a
                                href={activeBook.pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                              >
                                <span>{language === 'ar' ? 'كتاب الوزارة PDF' : 'Ministry PDF'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {interactiveByUnit.length === 0 && extraMinistryByUnit.length === 0 && termFilter === 1 && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
              {language === 'ar'
                ? 'لا توجد دروس مطابقة لهذا التحديد حالياً — جرّب متصفح المناهج الكامل.'
                : 'No lessons match this filter yet — try the full curriculum browser.'}
            </div>
          )}
        </div>
      )}

      {/* Full curriculum browser shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Sparkles className="w-4 h-4 text-teal-600" />
          <span>
            {language === 'ar'
              ? 'عايز تبحث في كل الأعوام الدراسية أو المحفوظات؟ استخدم متصفح المناهج الكامل.'
              : 'Want to search across all academic years or saved lessons? Use the full curriculum browser.'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <span>{language === 'ar' ? 'متصفح المناهج الكامل' : 'Full curriculum browser'}</span>
          <ArrowIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
