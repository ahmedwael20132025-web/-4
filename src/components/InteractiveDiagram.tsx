import React, { useState } from 'react';
import { Language } from '../types/fahhemny';

interface InteractiveDiagramProps {
  type: 'water-cycle' | 'plant-cell' | 'fractions-bar' | 'nile-delta' | 'sentence-parts' | 'states-of-matter';
  language: Language;
  captionAr?: string;
  captionEn?: string;
}

export const InteractiveDiagram: React.FC<InteractiveDiagramProps> = ({
  type,
  language,
  captionAr,
  captionEn,
}) => {
  const [fractionStep, setFractionStep] = useState(2); // 1 -> 1/2, 2 -> 2/4, 3 -> 3/6
  const [matterState, setMatterState] = useState<'solid' | 'liquid' | 'gas'>('solid');
  const [waterStage, setWaterStage] = useState<'evaporation' | 'condensation' | 'precipitation'>('evaporation');
  const [cellHighlight, setCellHighlight] = useState<'wall' | 'vacuole' | 'chloroplast'>('vacuole');

  const caption = language === 'ar' ? captionAr : captionEn;

  return (
    <div className="my-5 p-5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
      {type === 'fractions-bar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {language === 'ar' ? 'نموذج الكسور المتكافئة (النصف دائماً متساوٍ)' : 'Equivalent Fractions Model (Always Equal to 1/2)'}
            </span>
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
              {[1, 2, 3, 4].map((mul) => (
                <button
                  key={mul}
                  type="button"
                  onClick={() => setFractionStep(mul)}
                  className={`px-3 py-1 rounded-md text-xs font-mono-code tabular-nums transition-colors ${
                    fractionStep === mul
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {mul}/{mul * 2}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2.5">
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mb-1 font-mono-code tabular-nums">1/2</div>
              <div className="grid grid-cols-2 gap-1 h-9">
                <div className="rounded-md bg-teal-600 text-white text-xs font-semibold flex items-center justify-center">1/2</div>
                <div className="rounded-md bg-slate-200 dark:bg-slate-800 text-slate-500 text-xs flex items-center justify-center">1/2</div>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mb-1 font-mono-code tabular-nums">
                {fractionStep}/{fractionStep * 2}
              </div>
              <div
                className="grid gap-1 h-9"
                style={{ gridTemplateColumns: `repeat(${fractionStep * 2}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: fractionStep * 2 }).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-md text-[11px] font-mono-code tabular-nums flex items-center justify-center ${
                      i < fractionStep
                        ? 'bg-sky-600 text-white font-semibold'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    1/{fractionStep * 2}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {type === 'states-of-matter' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {language === 'ar' ? 'تنظيم الجزيئات في حالات المادة' : 'Particle Arrangement Across States'}
            </span>
            <div className="flex gap-1.5">
              {(['solid', 'liquid', 'gas'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMatterState(st)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    matterState === st
                      ? 'bg-teal-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {language === 'ar'
                    ? st === 'solid'
                      ? 'صلبة'
                      : st === 'liquid'
                        ? 'سائلة'
                        : 'غازية'
                    : st.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 320 120" className="w-full max-w-md h-32 mx-auto bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            {matterState === 'solid' &&
              Array.from({ length: 15 }).map((_, i) => {
                const col = i % 5;
                const row = Math.floor(i / 5);
                return <circle key={i} cx={100 + col * 30} cy={32 + row * 28} r={10} fill="#0d9488" />;
              })}
            {matterState === 'liquid' &&
              [
                [70, 88], [104, 72], [136, 92], [168, 76], [202, 90], [238, 78],
                [86, 52], [122, 46], [160, 54], [194, 48], [228, 56],
              ].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={10} fill="#0284c7" />)}
            {matterState === 'gas' &&
              [
                [42, 26], [120, 96], [190, 30], [270, 84], [85, 62], [235, 42], [156, 68],
              ].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={9} fill="#f43f5e" />)}
          </svg>
        </div>
      )}

      {type === 'water-cycle' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {language === 'ar' ? 'مراحل دورة الماء في الطبيعة' : 'Water Cycle Stages'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['evaporation', 'condensation', 'precipitation'] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setWaterStage(stage)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    waterStage === stage
                      ? 'bg-sky-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {language === 'ar'
                    ? stage === 'evaporation'
                      ? '١. التبخر'
                      : stage === 'condensation'
                        ? '٢. التكاثف'
                        : '٣. الهطول'
                    : stage}
                </button>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 360 150" className="w-full max-w-lg h-36 mx-auto bg-sky-50/70 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <rect x="0" y="112" width="360" height="38" fill="#0284c7" opacity="0.25" />
            <circle cx="55" cy="36" r="20" fill="#fbbf24" />
            <path d="M165 48 C155 32, 185 20, 202 32 C220 22, 248 36, 238 52 Z" fill={waterStage === 'condensation' ? '#0284c7' : '#94a3b8'} />
            <path d="M90 105 L125 65" stroke={waterStage === 'evaporation' ? '#f97316' : '#cbd5e1'} strokeWidth="4" strokeLinecap="round" strokeDasharray="6 4" />
            <path d="M210 62 L210 104 M230 62 L230 104" stroke={waterStage === 'precipitation' ? '#0d9488' : '#cbd5e1'} strokeWidth="4" strokeLinecap="round" strokeDasharray="5 5" />
          </svg>
        </div>
      )}

      {type === 'plant-cell' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {language === 'ar' ? 'أجزاء أساسية في الخلية النباتية' : 'Key Plant Cell Parts'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['wall', 'vacuole', 'chloroplast'] as const).map((part) => (
                <button
                  key={part}
                  type="button"
                  onClick={() => setCellHighlight(part)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    cellHighlight === part
                      ? 'bg-teal-700 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {language === 'ar'
                    ? part === 'wall'
                      ? 'الجدار الخلوي'
                      : part === 'vacuole'
                        ? 'الفجوة العصارية (حفظ الماء)'
                        : 'البلاستيدات الخضراء'
                    : part}
                </button>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 320 140" className="w-full max-w-md h-36 mx-auto bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <rect
              x="60"
              y="20"
              width="200"
              height="100"
              rx="18"
              fill="#ecfdf5"
              stroke={cellHighlight === 'wall' ? '#0f766e' : '#99f6e4'}
              strokeWidth={cellHighlight === 'wall' ? 7 : 4}
            />
            <ellipse
              cx="155"
              cy="72"
              rx="52"
              ry="26"
              fill={cellHighlight === 'vacuole' ? '#0ea5e9' : '#bae6fd'}
              opacity="0.8"
            />
            <ellipse cx="92" cy="48" rx="14" ry="8" fill={cellHighlight === 'chloroplast' ? '#15803d' : '#86efac'} />
            <ellipse cx="222" cy="92" rx="14" ry="8" fill={cellHighlight === 'chloroplast' ? '#15803d' : '#86efac'} />
            <circle cx="105" cy="95" r="11" fill="#1e3a8a" opacity="0.7" />
          </svg>
        </div>
      )}

      {type === 'nile-delta' && (
        <svg viewBox="0 0 340 160" className="w-full max-w-md h-40 mx-auto bg-amber-50/40 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
          <rect x="0" y="0" width="340" height="28" fill="#0284c7" opacity="0.3" />
          <path d="M170 150 Q168 110 170 76 L112 28 M170 76 L228 28" fill="none" stroke="#0284c7" strokeWidth="5" strokeLinecap="round" />
          <polygon points="170,76 105,28 235,28" fill="#10b981" opacity="0.22" />
          <circle cx="170" cy="80" r="5" fill="#f43f5e" />
          <text x="170" y="18" textAnchor="middle" fontSize="11" fill="#0369a1">
            {language === 'ar' ? 'البحر المتوسط' : 'Mediterranean Sea'}
          </text>
          <text x="95" y="48" textAnchor="middle" fontSize="10" fill="#0f172a">
            {language === 'ar' ? 'رشيد' : 'Rosetta'}
          </text>
          <text x="245" y="48" textAnchor="middle" fontSize="10" fill="#0f172a">
            {language === 'ar' ? 'دمياط' : 'Damietta'}
          </text>
        </svg>
      )}

      {type === 'sentence-parts' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-teal-200 dark:border-teal-800">
            <div className="text-xs text-teal-700 dark:text-teal-300 font-semibold mb-1">
              {language === 'ar' ? '١. المبتدأ (نبدأ به الجملة)' : '1. Mubtada (Subject)'}
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white">العلمُ</div>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-sky-200 dark:border-sky-800">
            <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold mb-1">
              {language === 'ar' ? '٢. الخبر (يكمّل المعنى)' : '2. Khabar (Predicate)'}
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white">نورٌ</div>
          </div>
        </div>
      )}

      {caption && (
        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{caption}</p>
      )}
    </div>
  );
};
