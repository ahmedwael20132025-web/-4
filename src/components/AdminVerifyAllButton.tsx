import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { CurriculumLesson, Language } from '../types/fahhemny';

export interface BulkVerificationOverride {
  allVerified: boolean;
  checkedAt: string;
  reviewerName?: string;
  reviewNotes?: string;
}

const META_REF = () => doc(db, 'curriculum_meta', 'verification');

export function useBulkVerificationOverride() {
  const [override, setOverride] = useState<BulkVerificationOverride | null>(null);
  const reload = useCallback(async () => {
    try {
      const snap = await getDoc(META_REF());
      const data = snap.exists() ? (snap.data() as Partial<BulkVerificationOverride>) : null;
      if (data && data.allVerified === true) {
        setOverride({
          allVerified: true,
          checkedAt: typeof data.checkedAt === 'string' ? data.checkedAt : '',
          reviewerName: typeof data.reviewerName === 'string' ? data.reviewerName : undefined,
          reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : undefined,
        });
        return;
      }
    } catch {
      // Ignore when the meta document cannot be read.
    }
    setOverride(null);
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { override, reload };
}

export function applyBulkVerification(
  lessons: CurriculumLesson[],
  override: BulkVerificationOverride | null,
): CurriculumLesson[] {
  if (!override?.allVerified) return lessons;
  return lessons.map((lesson) =>
    lesson.verificationStatus === 'verified'
      ? lesson
      : {
          ...lesson,
          verificationStatus: 'verified',
          checkedAt: override.checkedAt || lesson.checkedAt,
          reviewerName: override.reviewerName || lesson.reviewerName || 'Admin',
          reviewNotes: override.reviewNotes || lesson.reviewNotes,
        },
  );
}

interface AdminVerifyAllBarProps {
  language: Language;
  totalLessons: number;
  onVerified: () => Promise<void> | void;
}

export const AdminVerifyAllBar: React.FC<AdminVerifyAllBarProps> = ({
  language,
  totalLessons,
  onVerified,
}) => {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await setDoc(META_REF(), {
        allVerified: true,
        checkedAt: new Date().toISOString().slice(0, 10),
        reviewerName: 'Admin Portal',
        reviewNotes:
          language === 'ar'
            ? 'توثيق جماعي لكل الدروس من لوحة الإدارة.'
            : 'Bulk verification of all lessons from the admin portal.',
        updatedAt: serverTimestamp(),
      });
      await onVerified();
      setConfirming(false);
      setFeedback({
        ok: true,
        text:
          language === 'ar'
            ? `تم توثيق ${totalLessons} درساً بنجاح ✓`
            : `Marked ${totalLessons} lessons as verified ✓`,
      });
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      setFeedback({
        ok: false,
        text: raw.includes('permission-denied')
          ? language === 'ar'
            ? 'التوثيق الجماعي يحتاج تسجيل الدخول بحساب Google الإداري.'
            : 'Bulk verification requires signing in with the admin Google account.'
          : language === 'ar'
            ? `تعذر توثيق الدروس: ${raw}`
            : `Could not verify lessons: ${raw}`,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-300" />
            <span>{language === 'ar' ? 'توثيق كل الدروس مرة واحدة' : 'Verify All Lessons at Once'}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'ar'
              ? `سيتم وضع علامة «موثّق» على كل الدروس (${totalLessons} درساً) فوراً.`
              : `Every lesson (${totalLessons}) will be marked as verified.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!confirming ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirming(true);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'توثيق كل الدروس ✓' : 'Verify All Lessons ✓'}</span>
            </button>
          ) : (
            <>
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {language === 'ar' ? 'متأكد؟' : 'Are you sure?'}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {busy
                    ? language === 'ar'
                      ? 'جاري التوثيق...'
                      : 'Verifying...'
                    : language === 'ar'
                      ? 'نعم، وثّق الكل'
                      : 'Yes, verify all'}
                </span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {language === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`w-full text-xs font-semibold ${feedback.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}
          >
            {feedback.text}
          </div>
        )}
      </div>
    </div>
  );
};
