import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { LessonProgress, QuizAttempt, UserProfile } from '../types/fahhemny';

const QUOTES = [
  'خطوة صغيرة كل يوم تصنع فرقاً كبيراً في آخر السنة.',
  'لا تقارن نفسك بغيرك؛ قارن نفسك بنفسك أمس.',
  'خذ نفساً عميقاً وابدأ بأسهل خطوة في درسك.',
  'الخطأ الذي تكتشفه بنفسك لا تنساه أبداً.',
  'خمس دقائق تركيز أفضل من ساعة تشتت.',
  'حل تمريناً بيدك أفضل من قراءة عشرة.',
  'أنت أقرب للفهم مما تظن؛ راجع بهدوء.',
  'كل عالم كبير بدأ طالباً صغيراً يسأل كثيراً.',
  'المذاكرة المنتظمة أقوى من السهر ليلة الامتحان.',
  'اكتب سؤالاً لا تفهمه واسأل المعلم المساعد عنه.',
];

interface Props {
  profile: UserProfile | null;
  progressList: LessonProgress[];
  quizAttempts: QuizAttempt[];
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const MotivationBanner: React.FC<Props> = ({ profile, progressList, quizAttempts }) => {
  const [hidden, setHidden] = useState(false);
  const [streak, setStreak] = useState(1);
  const uid = profile?.uid || 'guest';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = `fahhemny_visit_${uid}`;
    const today = dayKey(new Date());
    const yesterday = dayKey(new Date(Date.now() - 86400000));
    try {
      const prev = JSON.parse(window.localStorage.getItem(key) || 'null') as { date?: string; streak?: number } | null;
      if (prev && prev.date === today) {
        setStreak(Math.max(1, prev.streak || 1));
        return;
      }
      const next = prev && prev.date === yesterday ? Math.max(1, prev.streak || 1) + 1 : 1;
      window.localStorage.setItem(key, JSON.stringify({ date: today, streak: next }));
      setStreak(next);
    } catch {
      setStreak(1);
    }
  }, [uid]);

  const quote = useMemo(() => {
    const days = Math.floor(Date.now() / 86400000);
    const seed = uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return QUOTES[Math.abs(days + seed) % QUOTES.length];
  }, [uid]);

  if (hidden || !profile) return null;
  const completed = progressList.filter((p) => p.status === 'completed').length;
  const points = completed * 10 + quizAttempts.length * 5;

  return (
    <section aria-label="رسالة تحفيز اليوم" className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6">
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-l from-teal-50 via-white to-amber-50 p-4 dark:border-teal-900 dark:from-teal-950/40 dark:via-slate-900 dark:to-amber-950/30 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-teal-800 dark:text-teal-300">
              <Sparkles className="h-4 w-4" />
              <span>رسالة اليوم — {profile.displayName}</span>
            </div>
            <p className="max-w-3xl text-base font-semibold leading-relaxed text-slate-800 dark:text-slate-100">{quote}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-3 py-1 text-teal-900 dark:bg-teal-900/50 dark:text-teal-200">
                <Flame className="h-3.5 w-3.5" />
                <span>سلسلة المذاكرة: {streak} يوم</span>
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">نقاطك: {points}</span>
              <span className="rounded-full bg-white px-3 py-1 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">دروس مكتملة: {completed}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHidden(true)}
            aria-label="إخفاء رسالة التحفيز"
            className="rounded-xl p-2 text-slate-500 hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
