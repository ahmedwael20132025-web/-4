import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2, PlayCircle, RefreshCw } from 'lucide-react';
import { CurriculumLesson, Language } from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel } from '../lib/i18n';

interface LessonVideoProps {
  lesson: CurriculumLesson;
  language: Language;
}

interface ResolvedVideo {
  youtubeId: string;
  title: string;
  author?: string;
  publishedText?: string;
}

/**
 * فيديو شرح الدرس:
 * - لو الدرس عنده youtubeId محفوظ، بنعرضه فوراً.
 * - لو لأ، بنسأل الخادم يبحث على يوتيوب ويحفظ أول فيديو صالح (ويجدده كل أسبوع)،
 *   فأي درس جديد بينزل له فيديو صح بيتحدث في الموقع تلقائياً.
 */
export const LessonVideo: React.FC<LessonVideoProps> = ({ lesson, language }) => {
  const title = language === 'ar' ? lesson.titleAr : lesson.titleEn;
  const unit = language === 'ar' ? lesson.unitTitleAr : lesson.unitTitleEn;
  const subject = language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn;

  // دروس البرمجة عندها استعلام خاص باللغة نفسها، فلا يظهر فيديو جافا سكريبت داخل كورس بايثون.
  const searchQuery = (lesson.videoQuery || '').trim()
    || [title, unit, subject, lesson.subject === 'programming' ? '' : formatGradeLabel(lesson.grade, 'ar')].filter(Boolean).join(' ');
  const fallbackSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;

  const [video, setVideo] = useState<ResolvedVideo | null>(
    lesson.youtubeId ? { youtubeId: lesson.youtubeId, title } : null,
  );
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(lesson.youtubeId ? 'ready' : 'loading');
  const requestIdRef = useRef(0);
  const hasVideoRef = useRef(Boolean(lesson.youtubeId));

  const resolve = useCallback(
    async (refresh = false) => {
      const currentRequestId = ++requestIdRef.current;
      setStatus('loading');
      try {
        const params = new URLSearchParams({ key: lesson.id, q: searchQuery });
        if (lesson.videoLanguage) params.set('lang', lesson.videoLanguage);
        if (refresh) params.set('refresh', '1');
        const res = await fetch(`/api/lessons/video?${params.toString()}`);
        if (!res.ok) throw new Error('lookup failed');
        const data = (await res.json()) as { youtubeId?: string; title?: string; author?: string; publishedText?: string };
        if (!data?.youtubeId) throw new Error('no video');
        if (currentRequestId !== requestIdRef.current) return;
        hasVideoRef.current = true;
        setVideo({ youtubeId: data.youtubeId, title: data.title || title, author: data.author, publishedText: data.publishedText });
        setStatus('ready');
      } catch {
        if (currentRequestId !== requestIdRef.current) return;
        setStatus(hasVideoRef.current ? 'ready' : 'error');
      }
    },
    [lesson.id, lesson.videoLanguage, searchQuery, title],
  );

  useEffect(() => {
    requestIdRef.current += 1;
    if (lesson.youtubeId) {
      hasVideoRef.current = true;
      setVideo({ youtubeId: lesson.youtubeId, title });
      setStatus('ready');
      return;
    }
    hasVideoRef.current = false;
    setVideo(null);
    setStatus('loading');
    void resolve(false);
  }, [lesson.id, lesson.youtubeId, resolve, title]);

  const refreshButton = (
    <button
      type="button"
      onClick={() => void resolve(true)}
      disabled={status === 'loading'}
      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 disabled:opacity-50"
    >
      <RefreshCw className={`w-3 h-3 ${status === 'loading' ? 'animate-spin' : ''}`} />
      <span>{language === 'ar' ? 'تحديث الفيديو' : 'Refresh video'}</span>
    </button>
  );

  if (status === 'loading' && !video) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 flex items-center gap-3">
        <Loader2 className="w-5 h-5 text-teal-700 dark:text-teal-300 animate-spin shrink-0" />
        <div>
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'بنجهّز فيديو شرح الدرس...' : 'Preparing the lesson video...'}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {language === 'ar'
              ? 'بندور على أفضل فيديو مطابق للدرس على يوتيوب.'
              : 'Looking up the best matching YouTube video for this lesson.'}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error' || !video) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PlayCircle className="w-8 h-8 text-teal-700 dark:text-teal-300 shrink-0" />
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'فيديو شرح الدرس' : 'Lesson Video'}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {language === 'ar'
                ? 'مقدرناش نجيب فيديو تلقائياً دلوقتي — تقدر تبحث عنه على يوتيوب فوراً أو تجرب تاني.'
                : 'We could not fetch a video automatically right now — search YouTube or try again.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void resolve(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-900"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'جرّب تاني' : 'Try again'}</span>
          </button>
          <a
            href={fallbackSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
          >
            <span>{language === 'ar' ? 'ابحث عن فيديو الدرس' : 'Find the lesson video'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0`}
          title={language === 'ar' ? `فيديو شرح: ${title}` : `Lesson video: ${title}`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
          {language === 'ar' ? 'فيديو الدرس' : 'Lesson video'}
          {video.author ? ` · ${video.author}` : ''}
          {video.publishedText ? ` · ${video.publishedText}` : ''}
        </div>
        <div className="flex items-center gap-3">
          {refreshButton}
          <a
            href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
          >
            <span>{language === 'ar' ? 'فتح على يوتيوب' : 'Open on YouTube'}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
