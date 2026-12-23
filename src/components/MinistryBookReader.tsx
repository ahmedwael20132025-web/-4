import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Sparkles,
} from 'lucide-react';
import { CurriculumLesson, Language, SubjectId, SystemHealth, UserProfile } from '../types/fahhemny';
import { MinistryBook } from '../data/ministryBooks';
import { useMinistryBooks } from '../hooks/useMinistryBooks';
import { SUBJECT_META } from '../lib/i18n';

interface ResolvedBook {
  url: string;
  titleAr: string;
  titleEn: string;
  matchedTerm: 1 | 2;
  isTermFallback: boolean;
  isExternalSource: boolean;
}

export function resolveMinistryBook(
  books: MinistryBook[],
  subject: SubjectId,
  grade: number,
  term: 1 | 2,
  fallbackUrl?: string,
  fallbackTitle?: string,
): ResolvedBook | null {
  const exact = books.find((b) => b.subject === subject && b.grade === grade && b.term === term);
  if (exact && exact.url.startsWith('https://')) {
    return {
      url: exact.url,
      titleAr: exact.titleAr,
      titleEn: exact.titleEn,
      matchedTerm: exact.term,
      isTermFallback: false,
      isExternalSource: false,
    };
  }

  const sameGrade = books.find((b) => b.subject === subject && b.grade === grade);
  if (sameGrade && sameGrade.url.startsWith('https://')) {
    return {
      url: sameGrade.url,
      titleAr: sameGrade.titleAr,
      titleEn: sameGrade.titleEn,
      matchedTerm: sameGrade.term,
      isTermFallback: sameGrade.term !== term,
      isExternalSource: false,
    };
  }

  if (fallbackUrl && fallbackUrl.startsWith('https://')) {
    const isPdf = /\.pdf(\?|$)/i.test(fallbackUrl);
    return {
      url: fallbackUrl,
      titleAr: fallbackTitle || 'مرجع كتاب الوزارة',
      titleEn: fallbackTitle || 'Ministry Textbook Reference',
      matchedTerm: term,
      isTermFallback: false,
      isExternalSource: !isPdf,
    };
  }

  return null;
}

interface MinistryBookReaderProps {
  lesson?: CurriculumLesson;
  book?: {
    url: string;
    titleAr: string;
    titleEn: string;
    grade: number;
    subject: SubjectId;
    term: 1 | 2;
  };
  language: Language;
  profile?: UserProfile | null;
  systemHealth?: SystemHealth;
  defaultOpen?: boolean;
  compact?: boolean;
  onClose?: () => void;
}

export const MinistryBookReader: React.FC<MinistryBookReaderProps> = ({
  lesson,
  book,
  language,
  profile,
  systemHealth,
  defaultOpen = false,
  compact = false,
  onClose,
}) => {
  const { books: ministryBooks } = useMinistryBooks();
  const [viewerOpen, setViewerOpen] = useState(defaultOpen);
  const [excerptOpen, setExcerptOpen] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [aiState, setAiState] = useState<{ loading: boolean; text?: string; error?: string } | null>(null);

  const targetSubject = book?.subject ?? lesson?.subject;
  const targetGrade = book?.grade ?? lesson?.grade ?? 4;
  const targetTerm = book?.term ?? lesson?.term ?? 1;

  const resolved = useMemo<ResolvedBook | null>(() => {
    if (book && book.url.startsWith('https://')) {
      return {
        url: book.url,
        titleAr: book.titleAr,
        titleEn: book.titleEn,
        matchedTerm: book.term,
        isTermFallback: false,
        isExternalSource: !/\.pdf(\?|$)/i.test(book.url),
      };
    }
    if (!targetSubject || targetSubject === 'programming') return null;
    return resolveMinistryBook(
      ministryBooks,
      targetSubject,
      targetGrade,
      targetTerm,
      lesson?.sourceUrl,
      lesson?.sourceTitle,
    );
  }, [book, lesson?.sourceTitle, lesson?.sourceUrl, ministryBooks, targetGrade, targetSubject, targetTerm]);

  if (!resolved || !targetSubject || targetSubject === 'programming') return null;

  const isPdf = !resolved.isExternalSource && /\.pdf(\?|$)/i.test(resolved.url);
  const subjectLabel =
    language === 'ar'
      ? (SUBJECT_META[targetSubject] || SUBJECT_META.science).nameAr
      : (SUBJECT_META[targetSubject] || SUBJECT_META.science).nameEn;

  const handleExplainExcerpt = async () => {
    const clean = excerpt.trim();
    if (!clean) return;
    setAiState({ loading: true });
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simpler',
          sectionTitle:
            language === 'ar'
              ? `فقرة من كتاب الوزارة — ${resolved.titleAr}`
              : `Ministry Textbook Excerpt — ${resolved.titleEn}`,
          sectionContent: clean.slice(0, 2800),
          lessonTitle: lesson
            ? language === 'ar'
              ? lesson.titleAr
              : lesson.titleEn
            : language === 'ar'
              ? resolved.titleAr
              : resolved.titleEn,
          subject: subjectLabel,
          grade: targetGrade,
          stage: targetGrade <= 6 ? 'primary' : 'preparatory',
          language,
          track: profile?.track || 'arabic',
          objectives: lesson
            ? language === 'ar'
              ? lesson.objectivesAr
              : lesson.objectivesEn
            : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; errorEn?: string; text?: string };
      if (!res.ok) {
        setAiState({
          loading: false,
          error:
            (language === 'ar' ? data.error : data.errorEn || data.error) ||
            (language === 'ar'
              ? 'تعذر الحصول على شرح إضافي حالياً. حاول مرة أخرى.'
              : 'Could not get an explanation right now. Please try again.'),
        });
      } else {
        setAiState({ loading: false, text: data.text });
      }
    } catch {
      setAiState({
        loading: false,
        error:
          language === 'ar'
            ? 'تعذر الاتصال بخدمة الشرح حالياً. حاول مرة أخرى بعد قليل.'
            : 'Could not reach the explanation service right now. Please try again shortly.',
      });
    }
  };

  return (
    <section
      aria-label={language === 'ar' ? 'كتاب وزارة التربية والتعليم' : 'Ministry of Education Textbook'}
      className={`rounded-2xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/50 dark:bg-teal-950/25 ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-800 dark:text-teal-300">
            <BookMarked className="w-4 h-4 shrink-0" />
            <span>
              {language === 'ar'
                ? 'كتاب الطالب الرسمي — وزارة التربية والتعليم (PDF)'
                : 'Official Student Book — Ministry of Education (PDF)'}
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
            {language === 'ar' ? resolved.titleAr : resolved.titleEn}
          </h2>
          {resolved.isTermFallback ? (
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
              {language === 'ar'
                ? 'ملحوظة: المتاح حالياً على خادم الوزارة هو كتاب الفصل الدراسي الأول للعام 2026/2027 (كتاب الترم الثاني لم يُنشر بعد).'
                : 'Note: Currently available from the Ministry server is the Term 1 book for 2026/2027 (Term 2 PDF is not yet published).'}
            </p>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'المصدر الرسمي المباشر من مكتبة الوزارة؛ الشرح المكتوب أدناه تبسيط مساعد للمذاكرة بجانب صفحات الكتاب.'
                : 'Direct official source from the Ministry library; the written explanation below is a study companion to read alongside the textbook.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isPdf && (
            <button
              type="button"
              onClick={() => {
                if (viewerOpen && onClose) {
                  onClose();
                } else {
                  setViewerOpen((prev) => !prev);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors"
            >
              {viewerOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {viewerOpen
                  ? language === 'ar'
                    ? 'إخفاء الكتاب'
                    : 'Hide PDF'
                  : language === 'ar'
                    ? 'عرض كتاب الوزارة هنا'
                    : 'Read PDF Here'}
              </span>
            </button>
          )}

          <a
            href={resolved.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-teal-900 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-slate-800 text-xs font-bold transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>
              {isPdf
                ? language === 'ar'
                  ? 'فتح / تحميل PDF'
                  : 'Open / Download PDF'
                : language === 'ar'
                  ? 'فتح بوابة كتب الوزارة'
                  : 'Open Ministry Portal'}
            </span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {viewerOpen && isPdf && (
        <div className="space-y-2">
          <div className="w-full overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
            <iframe
              src={resolved.url}
              title={language === 'ar' ? resolved.titleAr : resolved.titleEn}
              className="w-full h-[68vh] min-h-[460px] border-0"
              loading="lazy"
            />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            {language === 'ar'
              ? 'تلميح: إذا لم يُعرض ملف PDF داخل متصفح الهاتف أو استغرق التحميل وقتاً طويلاً لكبر حجم الكتاب، اضغط «فتح / تحميل PDF» أعلاه لعرضه مباشرة في قارئ جهازك.'
              : 'Tip: If the PDF does not render inside your mobile browser or takes long due to file size, tap "Open / Download PDF" above to view it in your device PDF reader.'}
          </p>
        </div>
      )}

      {lesson && (
        <div className="pt-2 border-t border-teal-200/70 dark:border-teal-800/60 space-y-2.5">
          <button
            type="button"
            onClick={() => setExcerptOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-300 hover:underline"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {language === 'ar'
                ? 'انسخ فقرة أو سؤالاً من كتاب الوزارة لأشرحه لك خطوة بخطوة'
                : 'Paste a paragraph or question from the Ministry book for a step-by-step explanation'}
            </span>
            {excerptOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {excerptOpen && (
            <div className="space-y-2.5">
              {!systemHealth?.aiConfigured ? (
                <p className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'ar'
                    ? 'الشرح التفاعلي للنصوص المنسوخة من الكتاب يحتاج ضبط مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) على الخادم. حالياً يمكنك قراءة كتاب الوزارة PDF مباشرة أعلاه مع الشرح المبسّط وأمثلة الدرس.'
                    : 'Interactive explanations for pasted textbook excerpts require GEMINI_API_KEY on the server. Meanwhile, you can read the official PDF above alongside the step-by-step lesson guide.'}
                </p>
              ) : (
                <>
                  <textarea
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    rows={3}
                    maxLength={2800}
                    placeholder={
                      language === 'ar'
                        ? 'الصق هنا الفقرة أو التعريف أو السؤال من صفحة كتاب الوزارة...'
                        : 'Paste the paragraph, definition, or question from the Ministry textbook page here...'
                    }
                    className="w-full rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-950 p-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={!excerpt.trim() || aiState?.loading}
                      onClick={handleExplainExcerpt}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {aiState?.loading
                          ? language === 'ar'
                            ? 'جاري الشرح...'
                            : 'Explaining...'
                          : language === 'ar'
                            ? 'اشرح هذه الفقرة'
                            : 'Explain This Excerpt'}
                      </span>
                    </button>
                    <span className="text-[11px] text-slate-500 tabular-nums">{excerpt.length}/2800</span>
                  </div>
                  {aiState && !aiState.loading && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                        aiState.error
                          ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                          : 'bg-white dark:bg-slate-900 border-teal-200 dark:border-teal-800 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {aiState.error || aiState.text}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
