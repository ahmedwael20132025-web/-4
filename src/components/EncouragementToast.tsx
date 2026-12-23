import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Award, Bookmark, CheckCircle2, Sparkles, X } from 'lucide-react';
import { Language } from '../types/fahhemny';

export type ToastTone = 'success' | 'cheer' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface EncouragementContextValue {
  encourage: (message: string, tone?: ToastTone) => void;
}

const EncouragementContext = createContext<EncouragementContextValue>({
  encourage: () => {},
});

export function useEncourage(): EncouragementContextValue {
  return useContext(EncouragementContext);
}

export function getQuizCheer(percent: number, language: Language): string {
  if (language === 'en') {
    if (percent >= 90) return `Amazing work (${percent}%)! You mastered this like a champion!`;
    if (percent >= 75) return `Great job (${percent}%)! You are very close to full mastery.`;
    if (percent >= 60) return `Well done (${percent}%)! Review one or two points to climb even higher.`;
    return `Nice try (${percent}%)! Every mistake teaches something new — review calmly and try again.`;
  }
  if (percent >= 90) return `ممتاز جداً يا بطل (${percent}%)! أتقنت الدرس بمرتبة الشرف!`;
  if (percent >= 75) return `رائع جداً (${percent}%)! أداء قوي وتقترب من الدرجة النهائية!`;
  if (percent >= 60) return `أحسنت (${percent}%)! مراجعة سريعة لنقطة أو اثنتين وستصل للقمة!`;
  return `بداية شجاعة (${percent}%)! كل خطأ يعلمك شيئاً جديداً — راجع بهدوء وحاول مرة أخرى.`;
}

export const EncouragementProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const encourage = useCallback(
    (message: string, tone: ToastTone = 'cheer') => {
      if (!message) return;
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      const timer = window.setTimeout(() => dismiss(id), 4000);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  return (
    <EncouragementContext.Provider value={{ encourage }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="no-print pointer-events-none fixed bottom-4 end-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'info'
                ? Bookmark
                : Sparkles;
          const styleClass =
            toast.tone === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/95 dark:text-emerald-100'
              : toast.tone === 'info'
                ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/95 dark:text-amber-100'
                : 'border-teal-300 bg-white text-slate-900 dark:border-teal-700 dark:bg-slate-900/95 dark:text-white';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm transition-all ${styleClass}`}
            >
              <span className="mt-0.5 shrink-0 text-teal-700 dark:text-teal-300">
                {toast.tone === 'success' ? (
                  <Award className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </span>
              <p className="flex-1 text-xs sm:text-sm font-bold leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="إغلاق الرسالة"
                className="shrink-0 rounded-lg p-0.5 opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </EncouragementContext.Provider>
  );
};
