import React, { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  AcademicYear,
  AdminAuditLog,
  AdminAuthStatus,
  AppRoute,
  CurriculumLesson,
  EducationStage,
  EducationTrack,
  Language,
  LessonRevision,
  SubjectId,
  SystemHealth,
  ThemeMode,
  UserProfile,
  VerificationStatus,
} from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel, formatVerificationLabel } from '../lib/i18n';
import { OFFICIAL_MINISTRY_SOURCES } from '../data/sampleCurriculum';

// ─── 14. Account & Privacy Settings View ──────────────────────────────────────
interface SettingsViewProps {
  language: Language;
  setLanguage: (l: Language) => void;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  profile: UserProfile | null;
  academicYears: string[];
  onSaveProfile: (input: Partial<UserProfile>) => Promise<void>;
  onClearChat: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onLogout: () => Promise<void>;
  onNavigate: (r: AppRoute) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  setLanguage,
  theme,
  setTheme,
  reducedMotion,
  setReducedMotion,
  profile,
  academicYears,
  onSaveProfile,
  onClearChat,
  onDeleteAccount,
  onLogout,
  onNavigate,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [grade, setGrade] = useState(profile?.grade || 4);
  const [academicYear, setAcademicYear] = useState<AcademicYear>(profile?.academicYear || academicYears[0] || '2026-2027');
  const [track, setTrack] = useState<EducationTrack>(profile?.track || 'arabic');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setGrade(profile.grade || 4);
      setAcademicYear(profile.academicYear || academicYears[0] || '2026-2027');
      setTrack(profile.track || 'arabic');
    }
  }, [profile, academicYears]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile({
      displayName: displayName.trim() || profile?.displayName,
      grade,
      stage: grade <= 6 ? 'primary' : 'preparatory',
      academicYear,
      track,
      educationLanguage: language,
    });
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {language === 'ar' ? 'إعدادات الحساب والخصوصية' : 'Account & Privacy Settings'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {language === 'ar'
              ? 'تعديل مرحلتك الدراسية ونوع المدرسة ومظهر التطبيق بخصوصية تامة.'
              : 'Update your study profile, school track, and calm workspace preferences.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{language === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      </div>

      {/* Preferences */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'بياناتك الدراسية والمظهر' : 'Study Profile & Appearance'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {language === 'ar' ? 'الاسم المعروض' : 'Display Name'}
            </label>
            <input
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {language === 'ar' ? 'الصف الدراسي' : 'Grade'}
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
                <option key={g} value={g}>
                  {formatGradeLabel(g, language)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {language === 'ar' ? 'العام الدراسي' : 'Academic Year'}
            </label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
            >
              {academicYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {language === 'ar' ? 'نوع المدرسة' : 'School Type'}
            </label>
            <select
              value={track}
              onChange={(e) => setTrack(e.target.value as EducationTrack)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
            >
              <option value="arabic">{language === 'ar' ? 'مدرسة عربي' : 'Arabic School'}</option>
              <option value="languages">{language === 'ar' ? 'مدرسة لغات' : 'Language School'}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {language === 'ar' ? 'اللغة' : 'Language'}
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value === 'en' ? 'en' : 'ar')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
            >
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 transition-colors"
          >
            {theme === 'light'
              ? language === 'ar'
                ? 'التبديل للوضع الداكن'
                : 'Switch to Dark Mode'
              : language === 'ar'
                ? 'التبديل للوضع الفاتح'
                : 'Switch to Light Mode'}
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="accent-teal-700"
            />
            <span>{language === 'ar' ? 'تقليل الحركة والرسوم ثلاثية الأبعاد' : 'Reduce motion & 3D animations'}</span>
          </label>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors"
          >
            {language === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
          </button>
          {savedNote && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {language === 'ar' ? 'تم الحفظ بنجاح.' : 'Saved.'}
            </span>
          )}
        </div>
      </form>


      {/* Data Retention & Account Deletion */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'إدارة بياناتك وحذف الحساب' : 'Data Retention & Account Deletion'}
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {language === 'ar'
            ? 'لا نحتفظ بصور الواجبات على الخادم بعد المراجعة الفورية، ويمكنك مسح سجل المحادثات أو حذف حسابك وجميع بياناتك المحفوظة نهائياً بضغطة واحدة.'
            : 'Homework photos are never persisted on our server disk. You may clear chat history or permanently delete your account and all saved records anytime.'}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onClearChat}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {language === 'ar' ? 'مسح سجل محادثات المعلم' : 'Clear AI Tutor History'}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {language === 'ar' ? 'اقرأ سياسة الخصوصية والشروط' : 'Read Privacy Policy & Terms'}
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'حذف حسابي وجميع بياناتي نهائياً' : 'Delete My Account & All Data'}</span>
            </button>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-3">
              <p className="text-xs text-rose-900 dark:text-rose-200 font-semibold">
                {language === 'ar'
                  ? 'هل أنت متأكد؟ سيتم حذف ملفك وتقدمك ونتائج تدريباتك ولا يمكن التراجع.'
                  : 'Are you sure? Your profile, progress, and quiz records will be permanently deleted.'}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onDeleteAccount}
                  className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-bold"
                >
                  {language === 'ar' ? 'نعم، احذف نهائياً' : 'Yes, Delete Permanently'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

// ─── 15. Protected Dedicated /admin Portal & Curriculum Studio ────────────────
interface AdminViewProps {
  language: Language;
  isAdminUser: boolean;
  adminSessionToken: string | null;
  adminAuthStatus: AdminAuthStatus;
  lessons: CurriculumLesson[];
  academicYears: string[];
  onAddAcademicYear: (year: string) => boolean;
  revisions: LessonRevision[];
  auditLogs: AdminAuditLog[];
  systemHealth: SystemHealth;
  onAdminSaveLesson: (lesson: CurriculumLesson, summary: string, prevStatus: string) => Promise<void>;
  onBootstrapAdminPasscode: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginWithAdminPasscode: (passcode: string) => Promise<{ ok: boolean; error?: string; code?: string }>;
  onLogoutAdminPasscode: () => void;
  onChangeAdminPasscode: (
    currentPasscode: string,
    newPasscode: string,
  ) => Promise<{ ok: boolean; error?: string; envOverrideNotice?: boolean }>;
  onDownloadProjectZip: () => Promise<{ ok: boolean; error?: string }>;
  onGoogleSignIn?: () => Promise<void>;
  authBusy?: boolean;
  authError?: string | null;
  onNavigate: (r: AppRoute) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  language,
  isAdminUser,
  adminSessionToken,
  adminAuthStatus,
  lessons,
  academicYears,
  onAddAcademicYear,
  revisions,
  auditLogs,
  systemHealth,
  onAdminSaveLesson,
  onBootstrapAdminPasscode,
  onLoginWithAdminPasscode,
  onLogoutAdminPasscode,
  onChangeAdminPasscode,
  onDownloadProjectZip,
  onGoogleSignIn,
  authBusy = false,
  authError = null,
  onNavigate,
}) => {
  const [selectedId, setSelectedId] = useState(lessons[0]?.id || '');
  const selected = lessons.find((l) => l.id === selectedId) || lessons[0];

  const [titleAr, setTitleAr] = useState(selected?.titleAr || '');
  const [titleEn, setTitleEn] = useState(selected?.titleEn || '');
  const [sourceUrl, setSourceUrl] = useState(selected?.sourceUrl || 'https://studentbooks.moe.gov.eg/');
  const [sourceTitle, setSourceTitle] = useState(selected?.sourceTitle || '');
  const [status, setStatus] = useState<VerificationStatus>(selected?.verificationStatus || 'needs_verification');
  const [reviewNotes, setReviewNotes] = useState(selected?.reviewNotes || '');
  const [changeSummary, setChangeSummary] = useState('');

  // Passcode login / setup / change state
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [passcodeBusy, setPasscodeBusy] = useState(false);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const [showChangePassPanel, setShowChangePassPanel] = useState(false);
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showNewPassFields, setShowNewPassFields] = useState(false);
  const [changePassBusy, setChangePassBusy] = useState(false);
  const [changePassMsg, setChangePassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Academic Year addition state
  const [newYearInput, setNewYearInput] = useState('');
  const [yearFeedback, setYearFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Full Curriculum / Lesson creation state
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonTitleEn, setNewLessonTitleEn] = useState('');
  const [newLessonUnit, setNewLessonUnit] = useState('');
  const [newLessonOverview, setNewLessonOverview] = useState('');
  const [newLessonExplanation, setNewLessonExplanation] = useState('');
  const [newLessonGrade, setNewLessonGrade] = useState(4);
  const [newLessonYear, setNewLessonYear] = useState<AcademicYear>(academicYears[0] || '2026-2027');
  const [newLessonTrack, setNewLessonTrack] = useState<'arabic' | 'languages' | 'both'>('both');
  const [newLessonTerm, setNewLessonTerm] = useState<1 | 2>(1);
  const [newLessonSubject, setNewLessonSubject] = useState<SubjectId>('science');
  const [newLessonSourceUrl, setNewLessonSourceUrl] = useState('https://studentbooks.moe.gov.eg/');
  const [newLessonStatus, setNewLessonStatus] = useState<VerificationStatus>('verified');

  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);

  // Read-only user directory (admin can list users; role changes remain server-side).
  const [users, setUsers] = useState<Array<UserProfile & { email?: string }>>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  const dedicatedAdminUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/admin` : '/admin';

  const isFirstRunSetup =
    !adminAuthStatus.envPasscodeConfigured && !adminAuthStatus.bootstrapClaimed;

  useEffect(() => {
    if (!isAdminUser) return;
    let active = true;
    setUsersLoading(true);
    setUsersError(null);
    getDocs(query(collection(db, 'users'), limit(100)))
      .then((snap) => {
        if (!active) return;
        setUsers(
          snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })),
        );
      })
      .catch(() => {
        if (active) setUsersError(language === 'ar' ? 'تعذر تحميل قائمة المستخدمين.' : 'Could not load the user directory.');
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdminUser, language]);

  useEffect(() => {
    if (selected) {
      setTitleAr(selected.titleAr);
      setTitleEn(selected.titleEn);
      setSourceUrl(selected.sourceUrl);
      setSourceTitle(selected.sourceTitle);
      setStatus(selected.verificationStatus);
      setReviewNotes(selected.reviewNotes || '');
    }
  }, [selected?.id]);

  const handleCopyAdminUrl = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(dedicatedAdminUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } catch {
        // Ignore clipboard errors in restricted frames
      }
    }
  };

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passcodeInput.trim();
    if (!trimmed || passcodeBusy) return;
    setPasscodeError(null);
    setPasscodeBusy(true);
    try {
      const res = isFirstRunSetup
        ? await onBootstrapAdminPasscode(trimmed)
        : await onLoginWithAdminPasscode(trimmed);
      if (!res.ok) {
        setPasscodeError(
          res.error || (language === 'ar' ? 'تعذر التحقق من كلمة المرور.' : 'Verification failed.'),
        );
      } else {
        setPasscodeInput('');
      }
    } finally {
      setPasscodeBusy(false);
    }
  };

  const handleChangePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changePassBusy) return;
    setChangePassMsg(null);
    const cur = currentPassInput.trim();
    const next = newPassInput.trim();
    const confirm = confirmPassInput.trim();

    if (next.length < 4 || next.length > 64) {
      setChangePassMsg({
        ok: false,
        text:
          language === 'ar'
            ? 'يجب أن تتكون كلمة المرور الجديدة من 4 إلى 64 حرفاً أو رقماً.'
            : 'New passcode must be 4 to 64 characters long.',
      });
      return;
    }
    if (next !== confirm) {
      setChangePassMsg({
        ok: false,
        text:
          language === 'ar'
            ? 'كلمة المرور الجديدة وتأكيدها غير متطابقين.'
            : 'New passcode and confirmation do not match.',
      });
      return;
    }

    setChangePassBusy(true);
    try {
      const res = await onChangeAdminPasscode(cur, next);
      if (!res.ok) {
        setChangePassMsg({
          ok: false,
          text: res.error || (language === 'ar' ? 'تعذر تغيير كلمة المرور.' : 'Failed to change passcode.'),
        });
      } else {
        setCurrentPassInput('');
        setNewPassInput('');
        setConfirmPassInput('');
        setChangePassMsg({
          ok: true,
          text: res.envOverrideNotice
            ? language === 'ar'
              ? 'تم تحديث كلمة المرور وتفعيلها فوراً! لتثبيتها بعد إعادة تشغيل الخادم، حدّث قيمة ADMIN_PASSCODE في Secrets أيضاً.'
              : 'Passcode updated and active now! Update ADMIN_PASSCODE in Secrets to persist across restarts.'
            : language === 'ar'
              ? 'تم تغيير كلمة مرور الإدارة بنجاح وتحديث جلستك بأمان.'
              : 'Admin passcode changed successfully and your session has been refreshed.',
        });
      }
    } finally {
      setChangePassBusy(false);
    }
  };

  const handleDownloadZip = async () => {
    if (zipBusy) return;
    setZipError(null);
    setZipBusy(true);
    try {
      const res = await onDownloadProjectZip();
      if (!res.ok) {
        setZipError(res.error || (language === 'ar' ? 'تعذر تنزيل المشروع.' : 'Failed to download project.'));
      }
    } finally {
      setZipBusy(false);
    }
  };

  if (!isAdminUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {language === 'ar' ? 'بوابة الإدارة الخاصة' : 'Dedicated Admin Portal'}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'ar'
                    ? 'إدارة المناهج، التوثيق الرسمي، وتنزيل حزمة المشروع الكاملة'
                    : 'Curriculum publishing, official verification, and project archive'}
                </p>
              </div>
            </div>
          </div>

          {/* Copyable /admin Direct Link */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {language === 'ar' ? 'الرابط الخاص ببوابة الإدارة:' : 'Dedicated Admin URL:'}
            </div>
            <div className="flex items-center justify-between gap-2">
              <code
                dir="ltr"
                className="text-xs font-mono-code text-slate-800 dark:text-slate-200 truncate"
              >
                {dedicatedAdminUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyAdminUrl}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 shrink-0"
              >
                {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>
                  {copiedLink
                    ? language === 'ar'
                      ? 'تم النسخ'
                      : 'Copied'
                    : language === 'ar'
                      ? 'نسخ الرابط'
                      : 'Copy'}
                </span>
              </button>
            </div>
          </div>

          <form onSubmit={handlePasscodeSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isFirstRunSetup
                  ? language === 'ar'
                    ? 'تعيين كلمة مرور الإدارة لأول مرة'
                    : 'Set First-Run Admin Passcode'
                  : language === 'ar'
                    ? 'أدخل كلمة مرور الإدارة'
                    : 'Enter Admin Passcode'}
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {isFirstRunSetup
                  ? language === 'ar'
                    ? 'لم يتم ضبط متغير ADMIN_PASSCODE بعد. عيّن كلمة المرور الخاصة بك الآن للدخول وتشفير الجلسة على الخادم، أو أضف ADMIN_PASSCODE في Secrets لتثبيتها دائماً.'
                    : 'No server ADMIN_PASSCODE is set yet. Set your admin passcode now for this session, or configure ADMIN_PASSCODE in Secrets.'
                  : language === 'ar'
                    ? 'يتم التحقق من كلمة المرور على الخادم عبر جلسة مشفّرة.'
                    : 'Passcode is verified server-side via an encrypted session token.'}
              </p>
              <div className="relative">
                <input
                  type={showPasscode ? 'text' : 'password'}
                  required
                  minLength={4}
                  maxLength={64}
                  dir="ltr"
                  autoComplete="current-password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={language === 'ar' ? 'أدخل كلمة المرور...' : 'Enter passcode...'}
                  className="w-full pe-10 ps-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-code text-slate-900 dark:text-white focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute inset-y-0 end-0 px-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {passcodeError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                {passcodeError}
              </div>
            )}

            <button
              type="submit"
              disabled={passcodeBusy || passcodeInput.trim().length < 4}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-bold transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {passcodeBusy
                  ? language === 'ar'
                    ? 'جاري التحقق...'
                    : 'Verifying...'
                  : isFirstRunSetup
                    ? language === 'ar'
                      ? 'تفعيل كلمة المرور والدخول للإدارة'
                      : 'Activate & Enter Admin Portal'
                    : language === 'ar'
                      ? 'فتح لوحة الإدارة'
                      : 'Unlock Admin Portal'}
              </span>
            </button>
          </form>

          {onGoogleSignIn && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                <span>
                  {authBusy
                    ? language === 'ar'
                      ? 'جاري تسجيل الدخول...'
                      : 'Signing in...'
                    : language === 'ar'
                      ? 'أو الدخول بحساب Google الإداري'
                      : 'Or Sign in with Admin Google Account'}
                </span>
              </button>
              {authError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-800 dark:text-rose-200">
                  {authError}
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="font-semibold text-teal-700 dark:text-teal-300 hover:underline"
            >
              {language === 'ar' ? 'العودة لتسجيل دخول الطالب' : 'Back to Student Sign-In'}
            </button>
            <span className="text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {language === 'ar' ? 'وصول إداري محمي' : 'Protected Admin Access'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const selectLessonToEdit = (id: string) => {
    setSelectedId(id);
    const target = lessons.find((l) => l.id === id);
    if (target) {
      setTitleAr(target.titleAr);
      setTitleEn(target.titleEn);
      setSourceUrl(target.sourceUrl);
      setSourceTitle(target.sourceTitle);
      setStatus(target.verificationStatus);
      setReviewNotes(target.reviewNotes || '');
    }
  };

  const handleAddYear = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newYearInput.trim();
    const ok = onAddAcademicYear(cleaned);
    if (!ok) {
      setYearFeedback({
        ok: false,
        msg:
          language === 'ar'
            ? 'أدخل سنة بصيغة صحيحة مثل 2027-2028.'
            : 'Enter a valid academic year format such as 2027-2028.',
      });
      return;
    }
    setNewLessonYear(cleaned);
    setNewYearInput('');
    setYearFeedback({
      ok: true,
      msg:
        language === 'ar'
          ? `تمت إضافة السنة الدراسية ${cleaned} ويمكنك الآن إضافة مناهجها الموثّقة.`
          : `Added academic year ${cleaned}. You can now add verified lessons to it.`,
    });
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || savingAdmin) return;
    setAdminError(null);
    setSavingAdmin(true);
    try {
      const updated: CurriculumLesson = {
        ...selected,
        titleAr: (titleAr.trim() || selected.titleAr).slice(0, 160),
        titleEn: (titleEn.trim() || selected.titleEn).slice(0, 160),
        sourceUrl: sourceUrl.trim() || selected.sourceUrl,
        sourceTitle: sourceTitle.trim() || selected.sourceTitle,
        verificationStatus: status,
        checkedAt: new Date().toISOString().slice(0, 10),
        reviewNotes: reviewNotes.trim(),
      };
      await onAdminSaveLesson(
        updated,
        changeSummary.trim() || `Updated status to ${status}`,
        selected.verificationStatus,
      );
      setChangeSummary('');
      setSavedBanner(language === 'ar' ? 'تم حفظ التعديلات وسجل المراجعة بأمان.' : 'Lesson review and audit log saved.');
      setTimeout(() => setSavedBanner(null), 3000);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleCreateCurriculumLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLessonTitle.trim() || savingAdmin) return;
    setAdminError(null);
    setSavingAdmin(true);
    try {
      const stage: EducationStage = newLessonGrade <= 6 ? 'primary' : 'preparatory';
      const newId = `curr_${newLessonYear.replace('-', '')}_${newLessonSubject}_g${newLessonGrade}_${Date.now()}`;
      const cleanTitleAr = newLessonTitle.trim().slice(0, 160);
      const cleanTitleEn = (newLessonTitleEn.trim() || cleanTitleAr).slice(0, 160);
      const cleanUnitAr = (newLessonUnit.trim() || 'الوحدة المنهجية المضافة').slice(0, 160);
      const cleanOverview =
        newLessonOverview.trim() ||
        'ملخص منهجي أضيف بواسطة المشرف للعام الدراسي المحدد مع مراجعة المصدر الرسمي.';
      const cleanExplanation =
        newLessonExplanation.trim() ||
        'شرح مبسّط ومنظّم لخطوات الدرس الأساسية مع ربطه بأمثلة من واقع الطالب.';

      const newLesson: CurriculumLesson = {
        id: newId,
        academicYear: newLessonYear,
        stage,
        grade: newLessonGrade,
        track: newLessonTrack,
        term: newLessonTerm,
        subject: newLessonSubject,
        unitTitleAr: cleanUnitAr,
        unitTitleEn: cleanUnitAr,
        titleAr: cleanTitleAr,
        titleEn: cleanTitleEn,
        overviewAr: cleanOverview,
        overviewEn: cleanOverview,
        objectivesAr: [`فهم وتطبيق ${cleanTitleAr} بوضوح.`],
        objectivesEn: [`Understand and apply ${cleanTitleEn} clearly.`],
        sections: [
          {
            id: 'sec_1',
            titleAr: '١. الشرح الأساسي للدرس',
            titleEn: '1. Core Lesson Explanation',
            explanationAr: cleanExplanation,
            explanationEn: cleanExplanation,
            exampleAr: 'مثال تطبيقي بسيط من الحياة اليومية لترسيخ الفكرة.',
            exampleEn: 'Simple everyday example to reinforce the concept.',
          },
        ],
        vocabulary: [],
        workedExamples: [],
        homeworkQuestions: [
          {
            promptAr: `اكتب مثالاً أو تطبيقاً واحداً يوضح فهمك لدرس «${cleanTitleAr}».`,
            promptEn: `Write one example showing your understanding of "${cleanTitleEn}".`,
            hintAr: 'راجع الشرح الأساسي واذكر خطوة واضحة.',
            hintEn: 'Review the core explanation and write one clear step.',
          },
        ],
        quizBank: [
          {
            id: 'q_1',
            setIndex: 1,
            type: 'tf',
            sectionId: 'sec_1',
            topicAr: cleanTitleAr,
            topicEn: cleanTitleEn,
            questionAr: `راجع هذا الدرس مع المعلم المساعد وتأكد من فهم الفكرة الأساسية لـ «${cleanTitleAr}». هل أتممت المراجعة؟`,
            questionEn: `Review "${cleanTitleEn}" calmly and confirm you understood the main idea.`,
            correctBoolean: true,
            explanationAr: 'ممتاز! يمكنك استكمال التدريب مع المعلم المساعد لأسئلة أكثر.',
            explanationEn: 'Great! Ask the AI Tutor for more custom practice questions.',
          },
        ],
        sourceTitle: 'بوابة الكتب الإلكترونية — وزارة التربية والتعليم',
        sourceUrl: newLessonSourceUrl.trim() || 'https://studentbooks.moe.gov.eg/',
        verificationStatus: newLessonStatus,
        checkedAt: new Date().toISOString().slice(0, 10),
        reviewNotes:
          newLessonStatus === 'verified'
            ? 'تمت إضافة المنهج وتوثيقه عبر لوحة الإدارة.'
            : 'مسودة منهج مضافة وبانتظار المراجعة.',
      };

      await onAdminSaveLesson(
        newLesson,
        `Added ${newLessonStatus} curriculum lesson for ${newLessonYear}`,
        'none',
      );
      setNewLessonTitle('');
      setNewLessonTitleEn('');
      setNewLessonUnit('');
      setNewLessonOverview('');
      setNewLessonExplanation('');
      selectLessonToEdit(newId);
      setSavedBanner(
        newLessonStatus === 'verified'
          ? language === 'ar'
            ? `تمت إضافة المنهج وتوثيقه للعام الدراسي ${newLessonYear} ✓`
            : `Curriculum lesson added & verified for ${newLessonYear} ✓`
          : language === 'ar'
            ? `تم إنشاء المسودة للعام الدراسي ${newLessonYear}.`
            : `Draft lesson created for ${newLessonYear}.`,
      );
      setTimeout(() => setSavedBanner(null), 3500);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      lessons,
      revisions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fahhemny-curriculum-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Executive Header + Dedicated Link + Project Export */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {language === 'ar' ? 'بوابة الإدارة ومراجعة المناهج' : 'Admin Portal & Curriculum Studio'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'ar'
                ? 'لا يُسمح بتغيير حالة أي درس إلى «موثّق» إلا بعد التحقق البشري اليدوي من مصدر الوزارة الرسمي.'
                : 'Never mark any lesson Verified without manual human review against an official Ministry source.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {adminSessionToken && (
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={zipBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>
                  {zipBusy
                    ? language === 'ar'
                      ? 'جاري تجهيز الحزمة...'
                      : 'Packaging ZIP...'
                    : language === 'ar'
                      ? 'تحميل ملف المشروع الكامل (.zip)'
                      : 'Download Full Project (.zip)'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'نسخة المناهج (JSON)' : 'Curriculum JSON'}</span>
            </button>

            {adminSessionToken && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassPanel((v) => !v);
                    setChangePassMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-600 transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'تغيير كلمة المرور' : 'Change Passcode'}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogoutAdminPasscode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'قفل الإدارة' : 'Lock Admin'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Dedicated /admin Link bar + optional passcode unlock for Google Admins */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              {language === 'ar' ? 'الرابط الخاص:' : 'Dedicated URL:'}
            </span>
            <code
              dir="ltr"
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono-code text-slate-800 dark:text-slate-200"
            >
              {dedicatedAdminUrl}
            </code>
            <button
              type="button"
              onClick={handleCopyAdminUrl}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-teal-600"
            >
              {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copiedLink ? (language === 'ar' ? 'تم النسخ' : 'Copied') : language === 'ar' ? 'نسخ' : 'Copy'}</span>
            </button>
          </div>

          {!adminSessionToken && (
            <form onSubmit={handlePasscodeSubmit} className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                dir="ltr"
                minLength={4}
                maxLength={64}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={
                  isFirstRunSetup
                    ? language === 'ar'
                      ? 'عيّن كلمة المرور لتحميل ZIP...'
                      : 'Set passcode for ZIP...'
                    : language === 'ar'
                      ? 'كلمة مرور الإدارة لتحميل ZIP...'
                      : 'Admin passcode for ZIP...'
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono-code w-48"
              />
              <button
                type="submit"
                disabled={passcodeBusy || passcodeInput.trim().length < 4}
                className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {language === 'ar' ? 'تفعيل' : 'Unlock'}
              </button>
            </form>
          )}
        </div>

        {(zipError || passcodeError) && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
            {zipError || passcodeError}
          </div>
        )}

        {adminSessionToken && showChangePassPanel && (
          <form
            onSubmit={handleChangePasscodeSubmit}
            className="mt-2 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {language === 'ar' ? 'تغيير كلمة مرور بوابة الإدارة' : 'Change Admin Portal Passcode'}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {language === 'ar'
                    ? 'أدخل كلمة المرور الحالية ثم اختر كلمة المرور الجديدة.'
                    : 'Verify your current passcode, then set and confirm your new passcode.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPassFields((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:underline"
              >
                {showNewPassFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>
                  {showNewPassFields
                    ? language === 'ar'
                      ? 'إخفاء الحقول'
                      : 'Hide'
                    : language === 'ar'
                      ? 'إظهار الحقول'
                      : 'Show'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar' ? 'كلمة المرور الحالية' : 'Current Passcode'}
                </label>
                <input
                  type={showNewPassFields ? 'text' : 'password'}
                  required
                  dir="ltr"
                  autoComplete="current-password"
                  value={currentPassInput}
                  onChange={(e) => setCurrentPassInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono-code"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar' ? 'كلمة المرور الجديدة' : 'New Passcode'}
                </label>
                <input
                  type={showNewPassFields ? 'text' : 'password'}
                  required
                  minLength={4}
                  maxLength={64}
                  dir="ltr"
                  autoComplete="new-password"
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono-code"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'ar' ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Passcode'}
                </label>
                <input
                  type={showNewPassFields ? 'text' : 'password'}
                  required
                  minLength={4}
                  maxLength={64}
                  dir="ltr"
                  autoComplete="new-password"
                  value={confirmPassInput}
                  onChange={(e) => setConfirmPassInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono-code"
                />
              </div>
            </div>

            {changePassMsg && (
              <div
                className={`p-3 rounded-xl border text-xs font-semibold ${
                  changePassMsg.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                {changePassMsg.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={changePassBusy}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
              >
                {changePassBusy
                  ? language === 'ar'
                    ? 'جاري التحديث...'
                    : 'Updating...'
                  : language === 'ar'
                    ? 'حفظ كلمة المرور الجديدة'
                    : 'Update Admin Passcode'}
              </button>
              <button
                type="button"
                onClick={() => setShowChangePassPanel(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Admin KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label={language === 'ar' ? 'مؤشرات لوحة الإدارة' : 'Admin dashboard metrics'}>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'إجمالي الدروس' : 'Total lessons'}</div>
          <div className="text-2xl font-extrabold text-teal-700 dark:text-teal-300 tabular-nums">{lessons.length.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'دروس موثّقة' : 'Verified lessons'}</div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">{lessons.filter((l) => l.verificationStatus === 'verified').length.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'بانتظار المراجعة' : 'Needs review'}</div>
          <div className="text-2xl font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">{lessons.filter((l) => l.verificationStatus === 'needs_verification').length.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'حسابات الطلاب' : 'Student accounts'}</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">{users.length.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}</div>
        </div>
      </div>

      {/* Users & Permissions (read-only directory for competition compliance) */}
      <section aria-labelledby="admin-users-heading" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="admin-users-heading" className="text-sm font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'المستخدمون والصلاحيات' : 'Users & Permissions'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {language === 'ar'
                ? 'عرض حسابات الطلاب ودرجاتهم وأدوارهم. تغيير الأدوار يتم من لوحة Firebase الإدارية حفاظاً على الأمان.'
                : 'Read-only directory of students, grades, and roles. Role changes stay in the Firebase admin console for safety.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 text-[11px] font-bold">
            <Users className="w-3.5 h-3.5" />
            {users.length.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')}
          </span>
        </div>

        {usersLoading && (
          <p className="text-xs text-slate-500" role="status">{language === 'ar' ? 'جارٍ تحميل المستخدمين...' : 'Loading users...'}</p>
        )}
        {usersError && (
          <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">{usersError}</p>
        )}
        {!usersLoading && !usersError && users.length === 0 && (
          <p className="text-xs text-slate-500">{language === 'ar' ? 'لا توجد حسابات طلاب مسجلة بعد.' : 'No student accounts yet.'}</p>
        )}
        {!usersLoading && !usersError && users.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="text-slate-500 dark:text-slate-400">
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th scope="col" className="py-2 pe-3 text-start font-semibold">{language === 'ar' ? 'الاسم' : 'Name'}</th>
                  <th scope="col" className="py-2 pe-3 text-start font-semibold">{language === 'ar' ? 'الصف' : 'Grade'}</th>
                  <th scope="col" className="py-2 pe-3 text-start font-semibold">{language === 'ar' ? 'المسار' : 'Track'}</th>
                  <th scope="col" className="py-2 pe-3 text-start font-semibold">{language === 'ar' ? 'الدور' : 'Role'}</th>
                </tr>
              </thead>
              <tbody>
                {users.slice(0, 12).map((u) => (
                  <tr key={u.uid} className="border-b border-slate-100 dark:border-slate-800/70 last:border-0">
                    <td className="py-2 pe-3 font-semibold text-slate-900 dark:text-slate-100">{u.displayName || '—'}</td>
                    <td className="py-2 pe-3 text-slate-600 dark:text-slate-300">{u.grade ? formatGradeLabel(u.grade, language) : '—'}</td>
                    <td className="py-2 pe-3 text-slate-600 dark:text-slate-300">{u.track === 'languages' ? (language === 'ar' ? 'لغات' : 'Languages') : (language === 'ar' ? 'عربي' : 'Arabic')}</td>
                    <td className="py-2 pe-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold ${u.role === 'admin' ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                        {u.role === 'admin' ? (language === 'ar' ? 'مدير' : 'Admin') : (language === 'ar' ? 'طالب' : 'Student')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length > 12 && (
              <p className="pt-2 text-[11px] text-slate-500">
                {language === 'ar' ? `يتم عرض أول 12 من ${users.length} حساباً.` : `Showing first 12 of ${users.length} accounts.`}
              </p>
            )}
          </div>
        )}
      </section>

      {/* System Health (no student chats or secrets exposed) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">Gemini AI Proxy</div>
          <div className={systemHealth.aiConfigured ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-300'}>
            {systemHealth.aiConfigured
              ? language === 'ar'
                ? 'مُفعّل على الخادم'
                : 'Configured on server'
              : language === 'ar'
                ? 'غير مضبوط'
                : 'Not configured'}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'حماية /admin' : '/admin Protection'}
          </div>
          <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {adminAuthStatus.envPasscodeConfigured
              ? language === 'ar'
                ? 'كلمة مرور الخادم دائمة'
                : 'Server Secret Active'
              : language === 'ar'
                ? 'جلسة مشفّرة نشطة'
                : 'Encrypted Session Active'}
          </div>
        </div>
      </div>

      {/* Limitation notice for manual Ministry PDF download */}
      <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 space-y-1">
        <div className="font-bold">
          {language === 'ar'
            ? 'تنبيه الوصول الآلي لمكتبة الوزارة:'
            : 'Ministry Library Automated Access Note:'}
        </div>
        <p className="leading-relaxed">
          {language === 'ar'
            ? 'قد تتطلب بوابة studentbooks.moe.gov.eg تصفحاً يدوياً أو تحميل الكتب يدوياً بواسطة المعلم/المشرف. قم بتحميل الكتاب الرسمي يدوياً ثم أدخل رابط المصدر وتاريخ المراجعة هنا.'
            : 'studentbooks.moe.gov.eg may require manual browser download by an educator. Download the official textbook manually, verify topics, and record the source URL and check date below.'}
        </p>
      </div>

      {adminError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
          {adminError}
        </div>
      )}

      {/* Add Academic Year Section */}
      <form
        onSubmit={handleAddYear}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4"
      >
        <div className="space-y-1 flex-1 min-w-[220px]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {language === 'ar' ? 'إدارة السنوات الدراسية' : 'Manage Academic Years'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'ar'
              ? `السنوات المتاحة حالياً: ${academicYears.join(' ، ')}. أضف سنة دراسية جديدة لإدراج مناهجها الموثّقة.`
              : `Available years: ${academicYears.join(', ')}. Add a new academic year to publish its verified curriculum.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newYearInput}
            onChange={(e) => setNewYearInput(e.target.value)}
            aria-label={language === 'ar' ? 'سنة دراسية جديدة' : 'New academic year'}
            placeholder="2027-2028"
            dir="ltr"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono-code w-32"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'إضافة سنة دراسية' : 'Add Academic Year'}</span>
          </button>
        </div>
        {yearFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`w-full text-xs font-semibold ${
              yearFeedback.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {yearFeedback.msg}
          </div>
        )}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lesson List + Add New Curriculum Lesson */}
        <div className="space-y-4">
          <form
            onSubmit={handleCreateCurriculumLesson}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'إضافة منهج / درس جديد للعام الدراسي' : 'Add Curriculum Lesson'}
            </h2>
            <input
              type="text"
              required
              maxLength={160}
              value={newLessonTitle}
              onChange={(e) => setNewLessonTitle(e.target.value)}
              aria-label={language === 'ar' ? 'عنوان الدرس بالعربية' : 'Lesson title in Arabic'}
              placeholder={language === 'ar' ? 'عنوان الدرس بالعربية...' : 'Lesson Title (Arabic)...'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <input
              type="text"
              maxLength={160}
              value={newLessonTitleEn}
              onChange={(e) => setNewLessonTitleEn(e.target.value)}
              aria-label={language === 'ar' ? 'عنوان الدرس بالإنجليزية' : 'Lesson title in English'}
              placeholder={language === 'ar' ? 'العنوان بالإنجليزية (اختياري)...' : 'Lesson Title (English, optional)...'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <input
              type="text"
              maxLength={160}
              value={newLessonUnit}
              onChange={(e) => setNewLessonUnit(e.target.value)}
              aria-label={language === 'ar' ? 'اسم الوحدة' : 'Unit name'}
              placeholder={language === 'ar' ? 'اسم الوحدة (مثال: الوحدة الأولى)...' : 'Unit Name (e.g., Unit 1)...'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newLessonYear}
                aria-label={language === 'ar' ? 'العام الدراسي للدرس' : 'Lesson academic year'}
                onChange={(e) => setNewLessonYear(e.target.value as AcademicYear)}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                {academicYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <select
                value={newLessonGrade}
                aria-label={language === 'ar' ? 'الصف الدراسي للدرس' : 'Lesson grade'}
                onChange={(e) => setNewLessonGrade(Number(e.target.value))}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
                  <option key={g} value={g}>
                    {formatGradeLabel(g, language)}
                  </option>
                ))}
              </select>
              <select
                value={newLessonTrack}
                aria-label={language === 'ar' ? 'المسار الدراسي للدرس' : 'Lesson school track'}
                onChange={(e) => setNewLessonTrack(e.target.value as 'arabic' | 'languages' | 'both')}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="both">{language === 'ar' ? 'عربي ولغات' : 'Arabic & Languages'}</option>
                <option value="arabic">{language === 'ar' ? 'مدرسة عربي' : 'Arabic School'}</option>
                <option value="languages">{language === 'ar' ? 'مدرسة لغات' : 'Language School'}</option>
              </select>
              <select
                value={newLessonTerm}
                aria-label={language === 'ar' ? 'الترم الدراسي للدرس' : 'Lesson term'}
                onChange={(e) => setNewLessonTerm(Number(e.target.value) === 2 ? 2 : 1)}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value={1}>{language === 'ar' ? 'الترم الأول' : 'Term 1'}</option>
                <option value={2}>{language === 'ar' ? 'الترم الثاني' : 'Term 2'}</option>
              </select>
              <select
                value={newLessonSubject}
                aria-label={language === 'ar' ? 'مادة الدرس' : 'Lesson subject'}
                onChange={(e) => setNewLessonSubject(e.target.value as SubjectId)}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                {Object.keys(SUBJECT_META).map((k) => (
                  <option key={k} value={k}>
                    {language === 'ar' ? SUBJECT_META[k as SubjectId].nameAr : SUBJECT_META[k as SubjectId].nameEn}
                  </option>
                ))}
              </select>
              <select
                value={newLessonStatus}
                aria-label={language === 'ar' ? 'حالة توثيق الدرس' : 'Lesson verification status'}
                onChange={(e) => setNewLessonStatus(e.target.value as VerificationStatus)}
                className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
              >
                <option value="verified">{language === 'ar' ? 'موثّق من الإدارة ✓' : 'Verified ✓'}</option>
                <option value="needs_verification">{language === 'ar' ? 'بانتظار المراجعة' : 'Needs Verification'}</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={newLessonOverview}
              onChange={(e) => setNewLessonOverview(e.target.value)}
              aria-label={language === 'ar' ? 'ملخص الدرس' : 'Lesson overview'}
              placeholder={language === 'ar' ? 'ملخص الدرس...' : 'Short overview...'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <textarea
              rows={2}
              value={newLessonExplanation}
              onChange={(e) => setNewLessonExplanation(e.target.value)}
              aria-label={language === 'ar' ? 'الشرح الأساسي للدرس' : 'Core lesson explanation'}
              placeholder={language === 'ar' ? 'الشرح الأساسي للدرس...' : 'Core explanation...'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <input
              type="url"
              value={newLessonSourceUrl}
              onChange={(e) => setNewLessonSourceUrl(e.target.value)}
              aria-label={language === 'ar' ? 'رابط المصدر الرسمي' : 'Official source URL'}
              placeholder="https://studentbooks.moe.gov.eg/"
              dir="ltr"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <button
              type="submit"
              disabled={savingAdmin}
              className="w-full inline-flex items-center justify-center gap-1 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {newLessonStatus === 'verified'
                  ? language === 'ar'
                    ? 'إضافة المنهج وتوثيقه الآن ✓'
                    : 'Publish Verified Lesson ✓'
                  : language === 'ar'
                    ? 'إنشاء مسودة للمراجعة'
                    : 'Create Draft'}
              </span>
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 max-h-[420px] overflow-y-auto">
            {lessons.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => selectLessonToEdit(l.id)}
                className={`w-full text-start p-3 rounded-xl border text-xs transition-colors ${
                  selected?.id === l.id
                    ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{l.titleAr}</span>
                  {l.verificationStatus === 'verified' && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      {language === 'ar' ? 'موثّق' : 'Verified'}
                    </span>
                  )}
                </div>
                <div className="text-slate-500 mt-0.5 tabular-nums">
                  {l.academicYear} · G{l.grade} · {l.track} · {l.verificationStatus}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Lesson Editor + Audit History */}
        <div className="lg:col-span-2 space-y-6">
          {selected && (
            <form
              onSubmit={handleSaveReview}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {language === 'ar' ? 'مراجعة وتحديث حالة الدرس' : 'Review & Publish Controls'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Title (AR)</label>
                  <input
                    type="text"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Title (EN)</label>
                  <input
                    type="text"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Official Source Title</label>
                  <input
                    type="text"
                    value={sourceTitle}
                    onChange={(e) => setSourceTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Official Source URL</label>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Verification Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as VerificationStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option value="draft">Draft</option>
                    <option value="needs_verification">Needs Verification (Unverified Sample)</option>
                    <option value="verified">Verified (Human Checked)</option>
                    <option value="outdated">Outdated</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Change Summary</label>
                  <input
                    type="text"
                    value={changeSummary}
                    onChange={(e) => setChangeSummary(e.target.value)}
                    placeholder="What did you verify or update?"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Review Notes</label>
                  <textarea
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
              <div className="text-xs text-slate-500">
                {formatVerificationLabel(status, language)}
              </div>
              <button
                type="submit"
                disabled={savingAdmin}
                className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold transition-colors"
              >
                {language === 'ar' ? 'حفظ المراجعة وتسجيلها' : 'Save Review & Record Audit'}
              </button>
              {savedBanner && (
                <div role="status" aria-live="polite" className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">{savedBanner}</div>
              )}
            </form>
          )}

          {/* Revision & Audit Log */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {language === 'ar' ? 'سجل المراجعات والإجراءات الإدارية' : 'Revision & Admin Audit Log'}
            </h2>
            {auditLogs.length === 0 && revisions.length === 0 ? (
              <p className="text-xs text-slate-500">
                {language === 'ar' ? 'لا توجد سجلات مراجعة مسجلة بعد.' : 'No admin audit actions recorded yet.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                {revisions.map((rev) => (
                  <div key={rev.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-teal-700 dark:text-teal-300">{rev.newStatus}</span> · {rev.academicYear} · {rev.changeSummary}
                  </div>
                ))}
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="font-bold">{log.action}</span> · {log.targetId} · {log.details}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 16. Privacy Policy, Terms & Competition Overview ─────────────────────────
export const PrivacyAndAboutView: React.FC<{
  language: Language;
  systemHealth: SystemHealth;
}> = ({ language, systemHealth }) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {language === 'ar'
          ? 'سياسة الخصوصية وحماية الطلاب وبيان المشروع'
          : 'Privacy Policy, Student Safety & Project Overview'}
      </h1>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
        <h2 className="font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? '١. حماية خصوصية الطلاب' : '1. Student Privacy & Safeguarding'}
        </h2>
        <p>
          {language === 'ar'
            ? 'صُمّم تطبيق فهمني ليكون مساحة تعلّم آمنة وهادئة لطلاب المرحلة الابتدائية والإعدادية. لا نعرض إعلانات، ولا نتتبع الطلاب لأغراض تسويقية، ولا نجمع العنوان المنزلي أو الموقع الجغرافي الدقيق أو تاريخ الميلاد الكامل. تظل الدرجات والمحادثات خاصة بالطالب وحده، مع إمكانية المسح والحذف الكامل في أي وقت.'
            : 'Fahhemny is built as a calm, safe space for school students. We serve zero ads, perform no behavioral tracking, and never collect home addresses, precise locations, or full birth dates. All progress and chats stay private and can be deleted anytime.'}
        </p>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
        <h2 className="font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? '٢. هوية المشروع والمصادر الرسمية' : '2. Project Ownership & Truthful Curriculum Status'}
        </h2>
        <p>
          {language === 'ar'
            ? 'فهمني (Fahhemny — افهمها بطريقتك) مشروع تعليمي ابتكره الطالب أحمد للمشاركة في مسابقة التطبيقات والمواقع الإلكترونية. لا يدّعي التطبيق اعتماداً رسمياً من وزارة التربية والتعليم أو المدارس. الدروس التمهيدية الحالية معروضة كمحتوى تجريبي غير موثّق إلى أن يقوم معلم أو مشرف بمراجعتها يدوياً مقابل الكتب الرسمية:'
            : 'Fahhemny ("Understand it your way") is a student-created educational project by Student Ahmed for the Applications & Websites competition. It does not claim official Ministry or school endorsement. Starter lessons are clearly marked as unverified sample content until manually reviewed against official sources:'}
        </p>
        <div className="flex flex-wrap gap-4 text-xs pt-1">
          {OFFICIAL_MINISTRY_SOURCES.map((src) => (
            <a
              key={src.id}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-semibold hover:underline"
            >
              <span>{language === 'ar' ? src.titleAr : src.titleEn}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </section>

      <section className="space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
        <h2 className="font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? '٣. الخدمات الخارجية ومتطلبات الإعداد' : '3. External Services & Required Configuration'}
        </h2>
        <ul className="list-disc list-inside space-y-1 text-xs">
          <li>
            Firebase Auth & Firestore: {language === 'ar' ? 'مُفعّل لتسجيل الدخول وحفظ التقدم.' : 'Active for Google Sign-In and private persistence.'}
          </li>
          <li>
            Gemini API (GEMINI_API_KEY): {systemHealth.aiConfigured ? 'Configured' : 'Requires server-side secret'}
          </li>
        </ul>
      </section>
    </div>
  </div>
);
