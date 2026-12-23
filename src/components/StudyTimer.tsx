import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { Language } from '../types/fahhemny';
import { useEncourage } from './EncouragementToast';

interface StudyTimerProps {
  language: Language;
}

const PRESETS = [
  { minutes: 25, labelAr: '25 د', labelEn: '25m' },
  { minutes: 15, labelAr: '15 د', labelEn: '15m' },
  { minutes: 5, labelAr: 'استراحة 5 د', labelEn: '5m Break' },
] as const;

export const StudyTimer: React.FC<StudyTimerProps> = ({ language }) => {
  const { encourage } = useEncourage();
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [done, setDone] = useState<boolean>(false);

  useEffect(() => {
    if (!running) return undefined;
    if (secondsLeft <= 0) {
      setRunning(false);
      setDone(true);
      encourage(
        selectedMinutes === 5
          ? language === 'ar'
            ? 'انتهت الاستراحة! جاهز نكمل بهدوء.'
            : 'Break complete! Ready to continue calmly.'
          : language === 'ar'
            ? 'عاش! أتممت جلسة تركيز كاملة — خُذ استراحة قصيرة.'
            : 'Awesome! Focus session finished — enjoy a short break.',
        'success',
      );
      return undefined;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [running, secondsLeft, selectedMinutes, language, encourage]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const pct = selectedMinutes > 0 ? Math.min(100, Math.round(((selectedMinutes * 60 - secondsLeft) / (selectedMinutes * 60)) * 100)) : 0;

  const choosePreset = (minutes: number) => {
    setSelectedMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setRunning(false);
    setDone(false);
  };

  const reset = () => {
    setSecondsLeft(selectedMinutes * 60);
    setRunning(false);
    setDone(false);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {language === 'ar' ? 'مؤقت التركيز الهادئ' : 'Calm Focus Timer'}
          </span>
          <span
            dir="ltr"
            className="font-mono-code text-sm font-extrabold tabular-nums text-teal-800 dark:text-teal-300"
          >
            {formatted}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.minutes}
              type="button"
              onClick={() => choosePreset(preset.minutes)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                selectedMinutes === preset.minutes
                  ? 'bg-teal-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500'
              }`}
            >
              {language === 'ar' ? preset.labelAr : preset.labelEn}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              if (secondsLeft === 0) {
                setSecondsLeft(selectedMinutes * 60);
                setDone(false);
              }
              setRunning((r) => !r);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-teal-600 text-white text-[11px] font-bold hover:opacity-90"
            aria-label={running ? (language === 'ar' ? 'إيقاف مؤقت' : 'Pause timer') : (language === 'ar' ? 'بدء المؤقت' : 'Start timer')}
          >
            {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{running ? (language === 'ar' ? 'إيقاف' : 'Pause') : language === 'ar' ? 'ابدأ' : 'Start'}</span>
          </button>

          <button
            type="button"
            onClick={reset}
            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            aria-label={language === 'ar' ? 'إعادة ضبط المؤقت' : 'Reset timer'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-teal-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {done && (
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {selectedMinutes === 5
            ? language === 'ar'
              ? 'انتهت الاستراحة! يمكنك العودة للمذاكرة بهدوء.'
              : 'Break complete! Ready to return calmly.'
            : language === 'ar'
              ? 'أحسنت! أتممت جلسة تركيز — خُذ استراحة قصيرة الآن.'
              : 'Well done! Focus session complete — take a short break.'}
        </p>
      )}
    </div>
  );
};
