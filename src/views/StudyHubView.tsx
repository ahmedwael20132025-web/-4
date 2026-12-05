import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  ExternalLink,
  GraduationCap,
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
import { LessonVideo } from '../components/LessonVideo';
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
  const grade = profile?.grade || 4;
  const selectedTerm = profile?.term || 1;
  const track = profile?.track || 'arabic';
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;
  const BackIcon = language === 'ar' ? ArrowRight : ArrowLeft;

  const { books: ministryBooks, updatedAt, live } = useMinistryBooks();

  const [stage, setStage] = useState<'hub' | 'subjects' | 'books' | 'lessons'>('hub');
  const [subject, setSubject] = useState<SubjectId | null>(null);
  const [bookId, setBookId] = useState<string | null>(null);
  const [termFilter, setTermFilter] = useState<1 | 2>(selectedTerm);
  // Keep the term filter in sync with the student's selected term at onboarding.
  useEffect(() => {
    setTermFilter(selectedTerm);
  }, [selectedTerm]);

  const subjects = useMemo(() => {
    const applicable = getApplicableSubjects(grade);
    // Only subjects that belong to the student's own grade/track curriculum.
    const withContent = applicable.filter((s) =>
      ministryBooks.some((b) => b && b.subject === s && b.grade === grade) ||
      lessons.some((l) => l && l.subject === s && l.grade === grade && (l.track === 'both' || l.track === track)),
    );
    return withContent.length > 0 ? withContent : applicable;
  }, [grade, track, lessons, ministryBooks]);

  const allBooks = useMemo(() => {
    const list = subject ? buildSubjectBooks(lessons, subject, ministryBooks).filter((b) => b.grade === grade) : [];
    return list;
  }, [lessons, subject, ministryBooks, grade]);

  const books = useMemo(() => {
    return allBooks
      .filter((b) => b.term === termFilter)
      .sort((a, b) => Number(b.grade === grade) - Number(a.grade === grade) || a.grade - b.grade);
  }, [allBooks, termFilter, grade]);

  const otherTermBooks = useMemo(() => allBooks.filter((b) => b.term !== termFilter), [allBooks, termFilter]);

  const activeBook = books.find((b) => b.id === bookId) || books[0] || allBooks[0];
  const ministryLessons = activeBook ? getBookLessons(activeBook.id) : [];
  const completedIds = new Set(progressList.filter((p) => p.status === 'completed').map((p) => p.lessonId));

  // Group ministry lessons by unit
  const lessonsByUnit = useMemo(() => {
    const groups = new Map<string, typeof ministryLessons>();
    ministryLessons.forEach((l) => {
      const key = l.unitTitleAr || (language === 'ar' ? 'دروس' : 'Lessons');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(l);
    });
    return Array.from(groups.entries());
  }, [ministryLessons, language]);

  const openSubject = (sub: SubjectId) => {
    setSubject(sub);
    setBookId(null);
    setStage('books');
  };

  const openBook = (id: string) => {
    setBookId(id);
    setStage('lessons');
  };

  const backTo = () => {
    if (stage === 'lessons') setStage('books');
    else if (stage === 'books') {
      setSubject(null);
      setStage('subjects');
    } else if (stage === 'subjects') setStage('hub');
  };

  const breadcrumb =
    stage === 'hub'
      ? language === 'ar' ? 'اختر قسمك' : 'Choose your section'
      : stage === 'subjects'
        ? language === 'ar' ? 'اختر المادة' : 'Choose a subject'
        : stage === 'books'
          ? language === 'ar' ? 'اختر الكتاب' : 'Choose a book'
          : language === 'ar' ? 'اختر الدرس' : 'Choose a lesson';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-teal-700 dark:text-teal-300">{breadcrumb}</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ar' ? 'قسم الطالب: مذاكرة وبرمجة' : 'Student Sections: Study & Coding'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'ar'
              ? 'اختار «قسم مذاكرة» تلاقي موادك وكتبها ودروسها بالفيديو، أو «قسم برمجة» تكمل مسارك في الكود.'
              : 'Pick the Study section to reach your subjects, textbooks and video lessons, or the Coding section to continue your code path.'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {live
              ? language === 'ar'
                ? `منهج وزارة التربية والتعليم — متزامن${updatedAt ? ` · آخر تحديث ${new Date(updatedAt).toLocaleDateString('ar-EG')}` : ''}`
                : `Ministry curriculum — synced${updatedAt ? ` · updated ${new Date(updatedAt).toLocaleDateString('en-GB')}` : ''}`
              : language === 'ar'
                ? 'منهج وزارة التربية والتعليم — بنك كتب محفوظ داخل المشروع'
                : 'Ministry curriculum — bundled book catalogue'}
          </p>
        </div>
        {stage !== 'hub' && (
          <button
            type="button"
            onClick={backTo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <BackIcon className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'رجوع' : 'Back'}</span>
          </button>
        )}
      </div>

      {/* Stage 1: the two sections */}
      {stage === 'hub' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => setStage('subjects')}
            className="scene-rise scene-tilt text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 space-y-4 hover:border-teal-600 transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
              <Library className="w-4 h-4" />
              <span>{language === 'ar' ? 'قسم مذاكرة' : 'Study Section'}</span>
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {language === 'ar' ? 'موادك الدراسية وكتبها' : 'Your Subjects & Textbooks'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'اختار المادة، شوف كتبها، وبعدها تظهر لك أسماء الدروس وتفتح الدرس بشرحه وفيديوه.'
                : 'Pick a subject, open its textbook, then see the lesson list and start each lesson with its video.'}
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 pt-1">
              <span>{language === 'ar' ? `مواد ${formatGradeLabel(grade, 'ar')}` : formatGradeLabel(grade, 'en')}</span>
              <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-200">
                {language === 'ar' ? `الترم ${selectedTerm}` : `Term ${selectedTerm}`}
              </span>
              <ArrowIcon className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('programming')}
            className="scene-rise scene-rise-delay scene-tilt text-start bg-slate-900 text-white border border-slate-800 rounded-3xl p-7 space-y-4 hover:border-teal-400 transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold text-teal-300">
              <Code2 className="w-4 h-4" />
              <span>{language === 'ar' ? 'قسم برمجة' : 'Coding Section'}</span>
            </span>
            <h2 className="text-xl font-extrabold">
              {language === 'ar' ? 'مسارات البرمجة للمبتدئين' : 'Beginner Coding Paths'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'Scratch وPython وJavaScript وHTML/CSS — أمثلة عملية ومخرجات تشوفها بنفسك.'
                : 'Scratch, Python, JavaScript and HTML/CSS with hands-on examples and visible outputs.'}
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-teal-200 pt-1">
              <span>{language === 'ar' ? 'افتح دروس البرمجة' : 'Open coding lessons'}</span>
              <ArrowIcon className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Stage 2: subjects */}
      {stage === 'subjects' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((sub, idx) => {
            const meta = SUBJECT_META[sub] || SUBJECT_META.science;
            const count = lessons.filter((l) => l && l.subject === sub && l.grade === grade).length + ministryBooks.filter((b) => b && b.subject === sub && b.grade === grade).length;
            const bookCount = buildSubjectBooks(lessons, sub, ministryBooks).filter((b) => b.grade === grade && b.term === termFilter).length;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => openSubject(sub)}
                className={`scene-rise ${idx % 3 === 1 ? 'scene-rise-delay' : ''} scene-tilt text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 hover:border-teal-600 transition-colors`}
              >
                <span className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${meta.softBg}`}>
                  <BookOpen className={`w-5 h-5 ${meta.accent}`} />
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {language === 'ar' ? meta.nameAr : meta.nameEn}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar'
                    ? `${bookCount} كتاب · ${count} درس متاح (الترم ${termFilter})`
                    : `${bookCount} book(s) · ${count} lesson(s) (Term ${termFilter})`}
                </p>
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${meta.accent}`}>
                  {language === 'ar' ? 'افتح الكتب والدروس' : 'Open books & lessons'}
                  <ArrowIcon className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Stage 3: books of the subject */}
      {stage === 'books' && subject && (
        <div className="space-y-5">
          {/* Term toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {language === 'ar' ? 'الترم:' : 'Term:'}
            </span>
            {[1, 2].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTermFilter(t as 1 | 2)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  termFilter === t
                    ? 'bg-teal-700 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {language === 'ar' ? `الترم ${t === 1 ? 'الأول' : 'الثاني'}` : `Term ${t}`}
                {t === selectedTerm && (
                  <span className="ms-1.5 text-[10px] opacity-80">
                    {language === 'ar' ? '(محدّد)' : '(selected)'}
                  </span>
                )}
              </button>
            ))}
          </div>

          {books.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
              {language === 'ar'
                ? 'لسه مفيش كتب أو دروس محفوظة للمادة دي في هذا الترم. جرّب الترم الآخر أو متصفح المناهج الكامل.'
                : 'No books or lessons saved for this subject in this term. Try the other term or the full curriculum browser.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {books.map((book) => (
                <article
                  key={book.id}
                  className="scene-rise bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="h-24 bg-gradient-to-br from-slate-900 via-teal-900 to-slate-800 flex items-center justify-between px-5 text-white">
                    <BookMarked className="w-7 h-7 text-teal-300" />
                    <span className="text-xs font-bold text-teal-200">
                      {book.pdfUrl
                        ? language === 'ar' ? 'كتاب وزارة ٢٠٢٦/٢٠٢٧' : 'Ministry book 2026/27'
                        : language === 'ar' ? 'كتاب مدرسي' : 'Textbook'}
                    </span>
                  </div>
                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {language === 'ar' ? book.titleAr : book.titleEn}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {book.lessons.length > 0
                          ? language === 'ar'
                            ? `${book.lessons.length} درس جوه الكتاب`
                            : `${book.lessons.length} lesson(s) in this book`
                          : language === 'ar'
                            ? 'كتاب الوزارة — الدروس بتتجهز تباعاً'
                            : 'Ministry book — lessons are being prepared'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {book.pdfUrl && (
                        <a
                          href={book.pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-xs font-bold"
                        >
                          <BookMarked className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'افتح كتاب الوزارة PDF' : 'Open ministry PDF'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {book.lessons.length > 0 && (
                        <button
                          type="button"
                          onClick={() => openBook(book.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'اعرض أسماء الدروس' : 'Show lesson names'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {otherTermBooks.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'ar'
                ? `في ${otherTermBooks.length} كتاب في الترم ${termFilter === 1 ? 'الثاني' : 'الأول'} — بدل الترم أعلاه لعرضها.`
                : `${otherTermBooks.length} book(s) in Term ${termFilter === 1 ? 2 : 1} — switch term above to view.`}
            </p>
          )}
        </div>
      )}

      {/* Stage 4: lessons inside the chosen book */}
      {stage === 'lessons' && activeBook && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800">
            <div className="flex items-center gap-2 text-sm font-bold text-teal-900 dark:text-teal-200">
              <GraduationCap className="w-4 h-4" />
              <span>{language === 'ar' ? activeBook.titleAr : activeBook.titleEn}</span>
              <span className="px-2 py-0.5 rounded-full bg-white/60 dark:bg-slate-900/60 text-xs">
                {language === 'ar' ? `الترم ${activeBook.term}` : `Term ${activeBook.term}`}
              </span>
              {activeBook.pdfUrl && (
                <a
                  href={activeBook.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-xs font-bold text-teal-900 dark:text-teal-200"
                >
                  <span>{language === 'ar' ? 'كتاب الوزارة PDF' : 'Ministry PDF'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {books
                .filter((b) => b.id !== activeBook.id)
                .map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => openBook(b.id)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-700 text-xs font-semibold text-teal-900 dark:text-teal-200"
                  >
                    {formatGradeLabel(b.grade, language)} · {language === 'ar' ? `الترم ${b.term}` : `Term ${b.term}`}
                  </button>
                ))}
            </div>
          </div>

          {ministryLessons.length > 0 ? (
            <div className="space-y-6">
              {lessonsByUnit.map(([unit, unitLessons]) => (
                <section key={unit} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{unit}</h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({unitLessons.length} {language === 'ar' ? 'درس' : 'lesson(s)'})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {unitLessons.map((lesson, idx) => (
                      <article
                        key={lesson.id}
                        className="scene-rise bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-bold">
                              <PlayCircle className="w-3.5 h-3.5" />
                              {language === 'ar' ? 'فيديو شرح' : 'Video lesson'}
                            </span>
                            <span className="tabular-nums">{idx + 1}</span>
                          </div>
                          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                            {lesson.titleAr}
                          </h3>
                        </div>
                        <LessonVideo
                          lesson={{
                            id: lesson.id,
                            academicYear: '2026-2027',
                            stage: activeBook.grade <= 6 ? 'primary' : 'preparatory',
                            grade: activeBook.grade,
                            track: 'both',
                            term: activeBook.term,
                            subject: activeBook.subject,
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
                            sourceTitle: activeBook.titleAr,
                            sourceUrl: activeBook.pdfUrl ?? '',
                            verificationStatus: 'verified',
                          }}
                          language={language}
                        />
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          {activeBook.pdfUrl && (
                            <a
                              href={activeBook.pdfUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <span>{language === 'ar' ? 'كتاب الوزارة PDF' : 'Ministry PDF'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : activeBook.lessons.length === 0 ? (
            <div className="md:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
              {language === 'ar'
                ? 'الكتاب متاح من الوزارة كملف PDF، وأسماء دروسه هتظهر هنا أول ما نضيفها. تقدر تفتح الكتاب من الزر اللي فوق أو تسأل المعلم المساعد في أي درس.'
                : 'The ministry PDF is available above; lesson names will appear here once added. Open the book or ask the AI tutor about any lesson.'}
            </div>
          ) : null}
          {ministryLessons.length === 0 && activeBook.lessons.map((lesson) => {
            const done = completedIds.has(lesson.id);
            return (
              <article
                key={lesson.id}
                className="scene-rise bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{language === 'ar' ? lesson.unitTitleAr : lesson.unitTitleEn}</span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {language === 'ar' ? 'تم' : 'Done'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {language === 'ar' ? lesson.titleAr : lesson.titleEn}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {language === 'ar' ? lesson.overviewAr : lesson.overviewEn}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300">
                    <PlayCircle className="w-3.5 h-3.5" />
                    {language === 'ar' ? 'فيديو شرح من يوتيوب جوه الدرس' : 'YouTube video inside the lesson'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSelectLesson(lesson.id, 'lesson')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white text-xs font-bold"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'ابدأ المذاكرة' : 'Start studying'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectLesson(lesson.id, 'quiz')}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {language === 'ar' ? 'اختبار قصير' : 'Quiz'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectLesson(lesson.id, 'study-sheet')}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {language === 'ar' ? 'ملخص PDF' : 'Study sheet'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full curriculum browser shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Sparkles className="w-4 h-4 text-teal-600" />
          <span>
            {language === 'ar'
              ? 'عايز تفلتر بالمرحلة والصف والعام الدراسي والترم؟ استخدم متصفح المناهج الكامل.'
              : 'Want to filter by stage, grade, academic year and term? Use the full curriculum browser.'}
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
