import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, ExternalLink, Loader2, PlayCircle, RefreshCw } from 'lucide-react';
import { CurriculumLesson, Language } from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel } from '../lib/i18n';
import { VERIFIED_LESSON_VIDEOS } from '../data/verifiedVideos';

interface LessonVideoProps {
  lesson: CurriculumLesson;
  language: Language;
}

interface ResolvedVideo {
  youtubeId: string;
  title: string;
  author?: string;
  publishedText?: string;
  durationText?: string;
  trustedChannel?: boolean;
  trustedLabel?: string;
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * فيديو شرح الدرس:
 * - لو الدرس عنده youtubeId محفوظ وصالح، بنعرضه فوراً.
 * - لو لأ، بنسأل الخادم يبحث على يوتيوب بأولوية لقناة مدرستنا (للمنهج المصري)
 *   وقنوات البرمجة الموثّقة (لكورسات البرمجة)، مع استبعاد الشورتس والفيديوهات غير التعليمية.
 */
export const LessonVideo: React.FC<LessonVideoProps> = ({ lesson, language }) => {
  const isProgramming = lesson.subject === 'programming';
  const displayTitle = language === 'ar' ? lesson.titleAr : lesson.titleEn;
  const searchTitle = (lesson.titleAr || lesson.titleEn).trim();
  const subjectAr = SUBJECT_META[lesson.subject]?.nameAr || '';
  const gradeAr = isProgramming || lesson.grade < 1 ? '' : formatGradeLabel(lesson.grade, 'ar');

  // للدروس المدرسية نبحث دائماً بالعربية مع اسم المادة والصف و"شرح" لضمان فيديوهات مدرستنا/المنهج المصري
  // ولدروس البرمجة نستخدم استعلام اللغة الخاص بكل درس حتى لا تختلط لغات البرمجة
  const searchQuery =
    (lesson.videoQuery || '').trim() ||
    (isProgramming
      ? [searchTitle, 'برمجة شرح'].filter(Boolean).join(' ')
      : [searchTitle, subjectAr, gradeAr, 'شرح'].filter(Boolean).join(' '));

  const fallbackSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    isProgramming ? searchQuery : `${searchQuery} قناة مدرستنا`,
  )}`;

  const verifiedPreset = VERIFIED_LESSON_VIDEOS[lesson.id];
  const validPresetId =
    (lesson.youtubeId && YOUTUBE_ID_RE.test(lesson.youtubeId) ? lesson.youtubeId : null) ||
    (verifiedPreset && YOUTUBE_ID_RE.test(verifiedPreset.youtubeId) ? verifiedPreset.youtubeId : null);

  const buildPresetVideo = useCallback((): ResolvedVideo | null => {
    if (!validPresetId) return null;
    if (verifiedPreset && verifiedPreset.youtubeId === validPresetId) {
      return {
        youtubeId: verifiedPreset.youtubeId,
        title: verifiedPreset.title || displayTitle,
        author: verifiedPreset.author,
        durationText: verifiedPreset.durationText,
        trustedChannel: verifiedPreset.trustedChannel,
        trustedLabel: verifiedPreset.trustedLabel,
      };
    }
    return { youtubeId: validPresetId, title: displayTitle };
  }, [displayTitle, validPresetId, verifiedPreset]);

  const [video, setVideo] = useState<ResolvedVideo | null>(() => buildPresetVideo());
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(validPresetId ? 'ready' : 'loading');
  const requestIdRef = useRef(0);
  const hasVideoRef = useRef(Boolean(validPresetId));

  const resolve = useCallback(
    async (refresh = false) => {
      const currentRequestId = ++requestIdRef.current;
      setStatus('loading');
      try {
        const params = new URLSearchParams({
          key: lesson.id,
          q: searchQuery,
          kind: isProgramming ? 'programming' : 'school',
          subject: lesson.subject,
          title: searchTitle.slice(0, 160),
        });
        if (!isProgramming && lesson.grade >= 1 && lesson.grade <= 9) {
          params.set('grade', String(lesson.grade));
        }
        if (lesson.videoLanguage) params.set('lang', lesson.videoLanguage);
        if (refresh) params.set('refresh', '1');

        const res = await fetch(`/api/lessons/video?${params.toString()}`);
        if (!res.ok) throw new Error('lookup failed');
        const data = (await res.json()) as {
          youtubeId?: string;
          title?: string;
          author?: string;
          publishedText?: string;
          durationText?: string;
          trustedChannel?: boolean;
          trustedLabel?: string;
        };
        if (!data?.youtubeId || !YOUTUBE_ID_RE.test(data.youtubeId)) throw new Error('invalid video');
        if (currentRequestId !== requestIdRef.current) return;
        hasVideoRef.current = true;
        setVideo({
          youtubeId: data.youtubeId,
          title: data.title || searchTitle,
          author: data.author,
          publishedText: data.publishedText,
          durationText: data.durationText,
          trustedChannel: Boolean(data.trustedChannel),
          trustedLabel: data.trustedLabel,
        });
        setStatus('ready');
      } catch {
        if (currentRequestId !== requestIdRef.current) return;
        setStatus(hasVideoRef.current ? 'ready' : 'error');
      }
    },
    [isProgramming, lesson.grade, lesson.id, lesson.subject, lesson.videoLanguage, searchQuery, searchTitle],
  );

  useEffect(() => {
    requestIdRef.current += 1;
    const preset = buildPresetVideo();
    if (preset) {
      hasVideoRef.current = true;
      setVideo(preset);
      setStatus('ready');
      return;
    }
    hasVideoRef.current = false;
    setVideo(null);
    setStatus('loading');
    void resolve(false);
  }, [buildPresetVideo, lesson.id, resolve]);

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
            {isProgramming
              ? language === 'ar'
                ? 'بندور على فيديو شرح برمجة موثّق ومطابق للغة الدرس.'
                : 'Finding a verified programming tutorial matching this lesson.'
              : language === 'ar'
                ? 'بندور على شرح حقيقي للدرس من قناة مدرستنا أو معلّم موثّق.'
                : 'Finding a real explanation from Madrasetna or a verified teacher.'}
          </p>
        </div>
      </div>
    );
  }

  if (status === 'error' || !video || !YOUTUBE_ID_RE.test(video.youtubeId)) {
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
                ? 'مقدرناش نأكد فيديو شرح مطابق للدرس دلوقتي — جرّب تاني أو ابحث مباشرة على يوتيوب.'
                : 'Could not verify a matching explanation video right now — try again or search YouTube.'}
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
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
          >
            <span>{language === 'ar' ? (isProgramming ? 'ابحث عن شرح برمجة' : 'ابحث في مدرستنا / يوتيوب') : 'Search YouTube'}</span>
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
          title={language === 'ar' ? `فيديو شرح: ${displayTitle}` : `Lesson video: ${displayTitle}`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0 text-xs text-slate-500 dark:text-slate-400">
          {video.trustedChannel && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 font-bold text-[11px] shrink-0">
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{video.trustedLabel || (language === 'ar' ? 'قناة موثّقة' : 'Verified channel')}</span>
            </span>
          )}
          <span className="line-clamp-1">
            {video.author || (language === 'ar' ? 'فيديو شرح الدرس' : 'Lesson video')}
            {video.durationText ? ` · ${video.durationText}` : ''}
            {video.publishedText ? ` · ${video.publishedText}` : ''}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {refreshButton}
          <a
            href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
            target="_blank"
            rel="noopener noreferrer"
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
