import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  Globe,
  GraduationCap,
  Headphones,
  HelpCircle,
  Lock,
  Mail,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  Unlock,
} from 'lucide-react';
import {
  AcademicYear,
  AppRoute,
  CurriculumLesson,
  EducationStage,
  EducationTrack,
  Language,
  LessonProgress,
  ProgrammingPathId,
  SystemHealth,
  ThemeMode,
  UserProfile,
} from '../types/fahhemny';
import { HeroScene3D } from '../components/HeroScene3D';
import { PROGRAMMING_PATHS } from '../data/sampleCurriculum';
import { SUBJECT_META, UI_COPY, formatGradeLabel } from '../lib/i18n';

const AUTH_STUDIO_IMAGE = '/src/assets/images/auth_study_studio_1795787223669.jpg';
const SCIENCE_BANNER_IMAGE = '/src/assets/images/subject_science_banner_1795783096163.jpg';
const CODING_BANNER_IMAGE = '/src/assets/images/subject_coding_banner_1795783097433.jpg';
const CODING_GATE_IMAGE = '/src/assets/images/coding_gate_banner_1795787223179.jpg';

// ─── 1. Landing View ──────────────────────────────────────────────────────────
interface LandingViewProps {
  language: Language;
  setLanguage: (l: Language) => void;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  onNavigate: (r: AppRoute) => void;
  onEnterDemo: () => void;
  profile: UserProfile | null;
}

export const LandingView: React.FC<LandingViewProps> = ({
  language,
  setLanguage,
  theme,
  setTheme,
  reducedMotion,
  setReducedMotion,
  onNavigate,
  onEnterDemo,
  profile,
}) => {
  const t = UI_COPY[language];
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-16 pb-20">
      {/* Editorial Hero Split */}
      <section className="relative border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#091122] bg-studio-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Editorial Copy Side */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-8 py-2">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
                  <span>{t.creator}</span>
                  <span aria-hidden="true">·</span>
                  <span>{language === 'ar' ? 'الصفوف ١ إلى ٩' : 'Grades 1–9'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{language === 'ar' ? 'عربي ولغات' : 'Arabic & Languages'}</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 dark:text-white leading-[1.2] [text-wrap:balance]">
                  {language === 'ar'
                    ? 'فهمني — افهم دروسك بهدوء، خطوة بخطوة وبطريقتك.'
                    : 'Fahhemny — Understand your school lessons calmly, your way.'}
                </h1>

                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {language === 'ar'
                    ? 'رفيق تعليمي عربي صمّمه الطالب أحمد لمساعدة طلاب المرحلة الابتدائية والإعدادية في مصر على الفهم العميق، والتدرب بأمان دون ضغط أو مقارنة تنافسية.'
                    : 'An Arabic-first educational companion crafted by Student Ahmed for Egyptian primary and preparatory students to understand concepts clearly and practice privately.'}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(profile ? 'dashboard' : 'auth')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors whitespace-nowrap"
                  >
                    <span>
                      {profile ? (language === 'ar' ? 'اذهب إلى لوحة التعلم' : 'Open Dashboard') : t.startLearning}
                    </span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="px-5 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {t.tryDemo}
                  </button>
                </div>
              </div>

              {/* Clean Architectural Value Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">1–9</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'ar' ? 'الصفوف الدراسية' : 'School Grades'}
                  </div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {language === 'ar' ? 'عربي / لغات' : 'AR / EN'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'ar' ? 'مساران متكاملان' : 'Dual Tracks'}
                  </div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-teal-700 dark:text-teal-300">PDF + 3D</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'ar' ? 'مذكرات ورسوم' : 'Sheets & Scene'}
                  </div>
                </div>
              </div>
            </div>

            {/* 3D Animated Educational Scene */}
            <div className="lg:col-span-7 flex">
              <HeroScene3D
                language={language}
                reducedMotion={reducedMotion}
                onToggleReducedMotion={() => setReducedMotion(!reducedMotion)}
              />
            </div>
          </div>

          {/* Workspace Utility Bar */}
          <div className="mt-10 px-5 py-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>
                {language === 'ar'
                  ? 'بيئة تعليمية آمنة للطلاب: بلا إعلانات، بلا ترتيب علني للدرجات، وتوثيق واضح لمصادر المناهج.'
                  : 'Child-safe workspace: zero ads, private scores only, and transparent curriculum sources.'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 whitespace-nowrap transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'English' : 'العربية'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-600 whitespace-nowrap transition-colors"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span>
                  {theme === 'light'
                    ? language === 'ar'
                      ? 'الوضع الداكن'
                      : 'Dark Mode'
                    : language === 'ar'
                      ? 'الوضع الفاتح'
                      : 'Light Mode'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Feature Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="aspect-[16/10] bg-gradient-to-br from-teal-900 to-slate-900 overflow-hidden">
            <img
              src={SCIENCE_BANNER_IMAGE}
              alt={language === 'ar' ? 'توضيح علمي تفاعلي للدروس' : 'Interactive educational science illustration'}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-7 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'العلوم · الرياضيات · العربية · الإنجليزية · الدراسات'
                  : 'Science · Math · Arabic · English · Social Studies'}
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {language === 'ar'
                  ? 'شرح متدرج ورسوم تفاعلية ومذكرات جاهزة للطباعة'
                  : 'Calm Step-by-Step Lessons & Printable A4 Study Sheets'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {language === 'ar'
                  ? 'كل درس مقسّم إلى خطوات واضحة مع الاستماع الصوتي وزر «اشرح لي أبسط» وتدريبات متدرجة وشهادات إنجاز.'
                  : 'Every lesson features audio narration, simpler AI explanations, self-paced quizzes, and printable A4 study sheets.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="self-start inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 dark:text-teal-300 hover:underline pt-1"
            >
              <span>{language === 'ar' ? 'تصفح المناهج والدروس' : 'Browse Sample Lessons'}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>
        </article>

        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="aspect-[16/10] bg-gradient-to-br from-slate-900 to-indigo-950 overflow-hidden">
            <img
              src={CODING_BANNER_IMAGE}
              alt={language === 'ar' ? 'مسار تعلم البرمجة للمبتدئين' : 'Beginner programming learning path illustration'}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-7 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'مسارات البرمجة · Scratch · Python · JavaScript · HTML/CSS'
                  : 'Optional Coding · Scratch · Python · JavaScript · HTML/CSS'}
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {language === 'ar'
                  ? 'بوابة البرمجة للمبتدئين بعد إتمام درس مدرسي'
                  : 'Beginner Coding Paths Unlocked by School Study'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {language === 'ar'
                  ? 'يشجّع فهمني الطالب على إتمام درس واحد من مواده الدراسية أولاً، ثم يفتح له كورسات البرمجة الممتعة وأمثلتها العملية.'
                  : 'Students complete one school lesson first to unlock hands-on beginner coding paths and interactive code previews.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('programming')}
              className="self-start inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 dark:text-teal-300 hover:underline pt-1"
            >
              <span>{language === 'ar' ? 'استكشف كورسات البرمجة' : 'Explore Coding Paths'}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>
        </article>
      </section>
    </div>
  );
};

// ─── 2. Auth & Flagship Split Sign-In Studio ──────────────────────────────────
interface AuthViewProps {
  language: Language;
  systemHealth: SystemHealth;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onEmailVerifiedSignIn: (email: string, sessionToken: string, firebasePassword?: string) => void;
  onPhoneVerifiedSignIn: (firebaseCustomToken: string) => Promise<void>;
  onEnterDemo: () => void;
  onNavigate: (r: AppRoute) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  language,
  systemHealth,
  authBusy,
  authError,
  onGoogleSignIn,
  onEmailVerifiedSignIn,
  onPhoneVerifiedSignIn,
  onEnterDemo,
  onNavigate,
}) => {
  const [method, setMethod] = useState<'google' | 'email' | 'whatsapp'>('google');
  const [emailInput, setEmailInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpChallenge, setOtpChallenge] = useState<string | null>(null);
  const [whatsappOtpSentTo, setWhatsappOtpSentTo] = useState<string | null>(null);
  const [whatsappOtpChallengeId, setWhatsappOtpChallengeId] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBox, setErrorBox] = useState<string | null>(null);

  const handleSendEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorBox(null);
    if (!systemHealth.emailConfigured) {
      setNotice(
        language === 'ar'
          ? 'لم يتم ضبط RESEND_API_KEY في لوحة الأسرار (Secrets) على الخادم بعد. أضف RESEND_API_KEY في الأسرار ثم أعد المحاولة، أو ادخل بحساب Google.'
          : 'RESEND_API_KEY is not configured in server Secrets yet. Add it in Secrets or use Google Sign-In.',
      );
      return;
    }

    setEmailBusy(true);
    try {
      const res = await fetch('/api/auth/email/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBox(language === 'ar' ? data.error : data.errorEn || data.error);
      } else {
        setOtpSentTo(data.email || emailInput.trim());
        setOtpChallenge(data.challenge || null);
        setOtpInput('');
        setNotice(
          language === 'ar'
            ? `تم إرسال رمز تحقق من 6 أرقام إلى ${data.email}. تحقق من بريدك (أو مجلد الرسائل غير المرغوب فيها) ثم أدخل الرمز بالأسفل.`
            : `A 6-digit code was sent to ${data.email}. Check your inbox and enter it below.`,
        );
      }
    } catch {
      setErrorBox(
        language === 'ar'
          ? 'تعذر الاتصال بالخادم لإرسال رمز التحقق.'
          : 'Network error sending verification code.',
      );
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSentTo) return;
    setNotice(null);
    setErrorBox(null);
    setEmailBusy(true);
    try {
      const res = await fetch('/api/auth/email/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpSentTo, code: otpInput.trim(), challenge: otpChallenge }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setErrorBox(language === 'ar' ? data.error : data.errorEn || data.error);
      } else {
        onEmailVerifiedSignIn(data.email, data.sessionToken, data.firebasePassword);
      }
    } catch {
      setErrorBox(
        language === 'ar'
          ? 'تعذر التحقق من الرمز الآن. حاول مرة أخرى.'
          : 'Failed to verify code. Please try again.',
      );
    } finally {
      setEmailBusy(false);
    }
  };

  const handleWhatsappCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorBox(null);
    if (!systemHealth.whatsappConfigured) {
      setNotice(
        language === 'ar'
          ? 'يتطلب OTP إعداد بيانات واتساب وقالب Authentication معتمداً وحساب Firebase Admin على الخادم.'
          : 'WhatsApp OTP requires WhatsApp credentials, an approved Authentication template, and Firebase Admin server storage.',
      );
      return;
    }
    setEmailBusy(true);
    try {
      const verifying = Boolean(whatsappOtpSentTo);
      const res = await fetch(
        verifying ? '/api/auth/whatsapp/verify-otp' : '/api/auth/whatsapp/send-otp',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            verifying
              ? { phone: whatsappOtpSentTo, challengeId: whatsappOtpChallengeId, code: otpInput.trim() }
              : { phone: phoneInput.trim() },
          ),
        },
      );
      const data = await res.json();
      if (!res.ok || (verifying && !data.verified)) {
        setErrorBox(
          language === 'ar'
            ? data.error || 'تعذر إكمال التحقق عبر واتساب.'
            : data.errorEn || data.error || 'Could not complete WhatsApp verification.',
        );
        return;
      }
      if (verifying) {
        if (typeof data.firebaseCustomToken !== 'string') {
          setErrorBox(language === 'ar' ? 'لم يُنشئ الخادم جلسة Firebase.' : 'The server did not create a Firebase session.');
          return;
        }
        await onPhoneVerifiedSignIn(data.firebaseCustomToken);
      } else {
        setWhatsappOtpSentTo(data.phone);
        setWhatsappOtpChallengeId(data.challengeId);
        setOtpInput('');
        setNotice(
          language === 'ar'
            ? `قبلت Meta طلب إرسال الرمز (معرّف الرسالة: ${data.messageId}). إذا لم يصلك الرمز، تحقق من حالة التسليم في WhatsApp Manager.`
            : `Meta accepted the OTP request (message ID: ${data.messageId}). If it does not arrive, check delivery status in WhatsApp Manager.`,
        );
      }
    } catch {
      setErrorBox(language === 'ar' ? 'تعذر الاتصال بخدمة واتساب.' : 'Could not reach WhatsApp.');
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="bg-studio-grid py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Editorial Architectural Showcase Column */}
        <section className="lg:col-span-6 rounded-3xl overflow-hidden bg-slate-900 text-white border border-slate-800 flex flex-col justify-between relative min-h-[420px]">
          <div className="relative flex-1 overflow-hidden bg-gradient-to-br from-[#0a1628] via-[#0d2438] to-teal-950">
            <img
              src={AUTH_STUDIO_IMAGE}
              alt={language === 'ar' ? 'مكتب دراسة هادئ لطالب في منصة فهمني' : 'Calm student study desk'}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070f1d] via-[#070f1d]/65 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-300">
                <span>{language === 'ar' ? 'فهمني — افهمها بطريقتك' : 'Fahhemny — Understand it your way'}</span>
                <span aria-hidden="true">·</span>
                <span>{language === 'ar' ? 'مشروع الطالب أحمد' : 'Created by Student Ahmed'}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug [text-wrap:balance]">
                {language === 'ar'
                  ? 'مساحتك الدراسية الهادئة لفهم المناهج والانطلاق في البرمجة.'
                  : 'Your calm study sanctuary for school mastery and beginner coding.'}
              </h1>

              {/* Clean 3-Step Roadmap */}
              <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/15 text-xs">
                <li className="space-y-1">
                  <div className="font-mono-code text-teal-300 font-bold">01</div>
                  <div className="font-bold text-white">
                    {language === 'ar' ? 'دخول وتوثيق آمن' : 'Verified Sign-In'}
                  </div>
                  <div className="text-slate-300">
                    {language === 'ar' ? 'بريد إلكتروني أو Google' : 'Email OTP or Google'}
                  </div>
                </li>
                <li className="space-y-1">
                  <div className="font-mono-code text-teal-300 font-bold">02</div>
                  <div className="font-bold text-white">
                    {language === 'ar' ? 'مدرسة عربي أو لغات' : 'Arabic or Languages'}
                  </div>
                  <div className="text-slate-300">
                    {language === 'ar' ? 'اسمك وصفك ونظامك الدراسي' : 'Your name, grade & track'}
                  </div>
                </li>
                <li className="space-y-1">
                  <div className="font-mono-code text-teal-300 font-bold">03</div>
                  <div className="font-bold text-white">
                    {language === 'ar' ? 'لوحة 3D والدروس' : '3D Hub & Lessons'}
                  </div>
                  <div className="text-slate-300">
                    {language === 'ar' ? 'معلم ذكي وكورسات برمجة' : 'AI tutor & coding paths'}
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* Sign-In & Verification Studio */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-9 flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
              {language === 'ar' ? 'بوابة الطلاب' : 'Student Portal'}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {language === 'ar' ? 'تسجيل الدخول أو إنشاء حساب طالب' : 'Sign In or Create Student Account'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'نحفظ تقدمك ونتائج تدريباتك بخصوصية تامة دون إعلانات أو مقارنات تنافسية.'
                : 'Your progress and quiz results remain completely private—no ads, no public rankings.'}
            </p>
          </div>

          {/* Method Segmented Control */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMethod('google');
                setNotice(null);
                setErrorBox(null);
              }}
              className={`py-2.5 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                method === 'google'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('email');
                setNotice(null);
                setErrorBox(null);
              }}
              className={`py-2.5 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                method === 'email'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'ar' ? 'البريد (OTP)' : 'Email OTP'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('whatsapp');
                setNotice(null);
                setErrorBox(null);
              }}
              className={`py-2.5 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                method === 'whatsapp'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {language === 'ar' ? 'واتساب' : 'WhatsApp'}
            </button>
          </div>

          {method === 'google' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {language === 'ar'
                  ? 'التسجيل الأسرع والأكثر أماناً: يحفظ ملفك وتقدمك ونتائجك عبر جلساتك المختلفة مباشرة.'
                  : 'Fastest verified sign-in: keeps your profile, progress, and quiz certificates synced safely.'}
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full py-3.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm transition-colors"
              >
                {authBusy
                  ? language === 'ar'
                    ? 'جاري تسجيل الدخول...'
                    : 'Signing in...'
                  : language === 'ar'
                    ? 'المتابعة بحساب Google'
                    : 'Continue with Google'}
              </button>
              {authError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                  {authError}
                </div>
              )}
            </div>
          )}

          {method === 'email' && (
            <div className="space-y-4">
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  systemHealth.emailConfigured
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                <Mail className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {systemHealth.emailConfigured
                    ? language === 'ar'
                      ? 'إرسال رمز التحقق عبر البريد مُفعّل وجاهز. أدخل بريدك لاستلام رمز من 6 أرقام.'
                      : 'Email OTP verification is active. Enter your email to receive a 6-digit code.'
                    : language === 'ar'
                      ? 'يتطلب الإرسال الحقيقي إضافة RESEND_API_KEY في إعدادات الأسرار (Secrets) على الخادم.'
                      : 'Sending real emails requires adding RESEND_API_KEY in server Secrets.'}
                </span>
              </div>

              {!otpSentTo ? (
                <form onSubmit={handleSendEmailOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                      {language === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                    </label>
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={emailBusy}
                    className="w-full py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold transition-colors"
                  >
                    {emailBusy
                      ? language === 'ar'
                        ? 'جاري إرسال الرمز...'
                        : 'Sending Code...'
                      : systemHealth.emailConfigured
                        ? language === 'ar'
                          ? 'إرسال رمز التحقق إلى بريدي'
                          : 'Send Verification Code'
                        : language === 'ar'
                          ? 'فحص حالة مزود التحقق'
                          : 'Check Verification Provider'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                      {language === 'ar'
                        ? `أدخل رمز التحقق المرسل إلى ${otpSentTo}`
                        : `Enter 6-digit code sent to ${otpSentTo}`}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      dir="ltr"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-center text-lg font-mono-code tracking-widest focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={emailBusy || otpInput.length !== 6}
                      className="flex-1 py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold transition-colors"
                    >
                      {emailBusy
                        ? language === 'ar'
                          ? 'جاري التحقق...'
                          : 'Verifying...'
                        : language === 'ar'
                          ? 'تأكيد الرمز والمتابعة'
                          : 'Verify Code & Continue'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSentTo(null);
                        setNotice(null);
                        setErrorBox(null);
                      }}
                      className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {language === 'ar' ? 'تغيير البريد' : 'Change Email'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {method === 'whatsapp' && (
            <form onSubmit={handleWhatsappCheck} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {systemHealth.whatsappConfigured
                    ? language === 'ar'
                      ? 'سيُرسل رمز OTP عبر قالب Authentication من نوع Copy Code معتمد من Meta إلى رقمك.'
                      : 'An OTP will be sent to your number using a Meta-approved Copy Code Authentication template.'
                    : language === 'ar'
                      ? 'يتطلب حساب WhatsApp Business إنتاجياً وقالب Authentication معتمداً وإعداد Firebase Admin وSESSION_SECRET.'
                      : 'Requires a production WhatsApp Business account, an approved Authentication template, Firebase Admin, and SESSION_SECRET.'}
                </span>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  {language === 'ar' ? 'رقم الهاتف المصري' : 'Egyptian Mobile Number'}
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+20 10XXXXXXXX"
                  disabled={Boolean(whatsappOtpSentTo)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              {whatsappOtpSentTo && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                      {language === 'ar' ? 'رمز التحقق' : 'Verification code'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      dir="ltr"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-center tracking-[0.35em]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWhatsappOtpSentTo(null);
                      setWhatsappOtpChallengeId(null);
                      setOtpInput('');
                      setNotice(null);
                      setErrorBox(null);
                    }}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    {language === 'ar' ? 'تغيير رقم الهاتف' : 'Change phone number'}
                  </button>
                </>
              )}
              <button
                type="submit"
                disabled={emailBusy}
                className="w-full py-3 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                {emailBusy
                  ? language === 'ar' ? 'جارٍ التنفيذ...' : 'Please wait...'
                  : whatsappOtpSentTo
                    ? language === 'ar' ? 'تأكيد الرمز والدخول' : 'Verify code & sign in'
                    : language === 'ar' ? 'إرسال رمز واتساب' : 'Send WhatsApp code'}
              </button>
            </form>
          )}

          {errorBox && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
              {errorBox}
            </div>
          )}

          {notice && (
            <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-100 leading-relaxed">
              {notice}
            </div>
          )}

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full py-3 px-4 rounded-xl border border-teal-700 dark:border-teal-500 text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-sm font-bold transition-colors"
            >
              {language === 'ar' ? 'الدخول في الوضع التجريبي فوراً' : 'Enter Demo Mode Immediately'}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button type="button" onClick={() => onNavigate('landing')} className="hover:text-slate-900 dark:hover:text-white hover:underline">
                {language === 'ar' ? 'تعرّف على فهمني أولاً' : 'Explore Overview'}
              </button>
              <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-slate-900 dark:hover:text-white hover:underline inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'الخصوصية وحماية الطلاب' : 'Privacy'}</span>
              </button>
              <button type="button" onClick={() => onNavigate('verify')} className="hover:text-slate-900 dark:hover:text-white hover:underline inline-flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'استرداد الحساب' : 'Recovery'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

// ─── 3. Account Recovery / Verification Info View ─────────────────────────────
export const VerifyAndRecoveryView: React.FC<{
  language: Language;
  onNavigate: (r: AppRoute) => void;
}> = ({ language, onNavigate }) => (
  <div className="max-w-xl mx-auto px-4 py-12">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">
        {language === 'ar' ? 'التحقق من الحساب واسترداد الوصول' : 'Account Verification & Safe Recovery'}
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {language === 'ar'
          ? 'يعتمد فهمني على تسجيل الدخول الموثّق عبر Google أو البريد الإلكتروني برموز مؤقتة لحماية حسابات الطلاب دون تخزين كلمات مرور مكشوفة.'
          : 'Fahhemny uses verified Google sign-in and one-time email codes so student accounts stay protected without storing raw passwords.'}
      </p>
      <button
        type="button"
        onClick={() => onNavigate('auth')}
        className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold"
      >
        {language === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
      </button>
    </div>
  </div>
);

// ─── 4. Student Profile Onboarding View ───────────────────────────────────────
interface OnboardingViewProps {
  language: Language;
  profile: UserProfile | null;
  academicYears: string[];
  onSaveProfile: (input: Partial<UserProfile>, nextRoute?: AppRoute) => Promise<void>;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  language,
  profile,
  academicYears,
  onSaveProfile,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [stage, setStage] = useState<EducationStage>(profile?.stage || 'primary');
  const [grade, setGrade] = useState<number>(profile?.grade || 4);
  const [academicYear, setAcademicYear] = useState<AcademicYear>(profile?.academicYear || academicYears[0] || '2026-2027');
  const [track, setTrack] = useState<EducationTrack>(profile?.track || 'arabic');
  const [term, setTerm] = useState<1 | 2>(profile?.term || 1);
  const [schoolName, setSchoolName] = useState(profile?.schoolName || '');
  const [educationLanguage, setEducationLanguage] = useState<Language>(profile?.educationLanguage || language);
  const [prefs, setPrefs] = useState<string[]>(profile?.learningPreferences || ['short_steps', 'examples']);
  const [parentConsent, setParentConsent] = useState<boolean>(profile?.parentalConsentConfirmed ?? true);
  const [saving, setSaving] = useState(false);

  const gradeOptions = stage === 'primary' ? [1, 2, 3, 4, 5, 6] : [7, 8, 9];

  const handleStageChange = (nextStage: EducationStage) => {
    setStage(nextStage);
    setGrade(nextStage === 'primary' ? 4 : 7);
  };

  const togglePref = (key: string) => {
    setPrefs((prev) => (prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await onSaveProfile(
        {
          displayName: displayName.trim(),
          stage,
          grade,
          academicYear,
          track,
          term,
          schoolName: schoolName.trim(),
          educationLanguage,
          learningPreferences: prefs,
          parentalConsentConfirmed: parentConsent,
        },
        'welcome',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-9 space-y-6"
      >
        <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
            {language === 'ar' ? 'الخطوة ٢ من ٣ · إعداد الملف الدراسي' : 'Step 2 of 3 · Study Profile'}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ar' ? 'بياناتك الدراسية بعد تأكيد الدخول' : 'Complete Your Study Profile'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'ar'
              ? 'اختر اسمك والمرحلة ونوع مدرستك (عربي أم لغات) لنجهّز لك دروسك المناسبة، ثم ننتقل للوحة الترحيب 3D.'
              : 'Pick your name, stage, grade, and school type (Arabic or Languages), then open the interactive 3D hub.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'اسم الطالب المفضّل' : 'Student Preferred Name'}
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={language === 'ar' ? 'مثال: سيف أو مريم' : 'e.g., Seif or Mariam'}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* Explicit School Type Selector */}
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-100">
              {language === 'ar' ? 'نوع المدرسة:' : 'School Type:'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTrack('arabic')}
                className={`text-start p-4 rounded-2xl border-2 transition-colors space-y-1.5 ${
                  track === 'arabic'
                    ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/40'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {language === 'ar' ? 'مدرسة عربي (التعليم العام)' : 'Arabic School'}
                  </span>
                  <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {language === 'ar'
                    ? 'دراسة العلوم والرياضيات والمواد باللغة العربية.'
                    : 'Science, Math, and core lessons taught in Arabic.'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTrack('languages')}
                className={`text-start p-4 rounded-2xl border-2 transition-colors space-y-1.5 ${
                  track === 'languages'
                    ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/40'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {language === 'ar' ? 'مدرسة لغات (تجريبي / رسمي / خاص)' : 'Language School'}
                  </span>
                  <Compass className="w-4 h-4 text-teal-700 dark:text-teal-300" />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {language === 'ar'
                    ? 'دعم المصطلحات العلمية والرياضية بالإنجليزية مع الشرح الواضح.'
                    : 'English Math & Science terminology alongside clear explanations.'}
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'المرحلة الدراسية' : 'Education Stage'}
            </label>
            <select
              value={stage}
              onChange={(e) => handleStageChange(e.target.value as EducationStage)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="primary">{language === 'ar' ? 'المرحلة الابتدائية (1–6)' : 'Primary (Grades 1–6)'}</option>
              <option value="preparatory">{language === 'ar' ? 'المرحلة الإعدادية (1–3 إعدادي)' : 'Preparatory (Grades 7–9)'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'الصف الدراسي' : 'Grade'}
            </label>
            <select
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {gradeOptions.map((g) => (
                <option key={g} value={g}>
                  {formatGradeLabel(g, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'العام الدراسي' : 'Academic Year'}
            </label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {academicYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'الفصل الدراسي' : 'Term'}
            </label>
            <select
              value={term}
              onChange={(e) => setTerm(Number(e.target.value) === 2 ? 2 : 1)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value={1}>{language === 'ar' ? 'الفصل الدراسي الأول' : 'First Term'}</option>
              <option value={2}>{language === 'ar' ? 'الفصل الدراسي الثاني' : 'Second Term'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'لغة الواجهة المفضّلة' : 'Preferred App Language'}
            </label>
            <select
              value={educationLanguage}
              onChange={(e) => setEducationLanguage(e.target.value === 'en' ? 'en' : 'ar')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              {language === 'ar' ? 'اسم المدرسة (اختياري)' : 'School Name (Optional)'}
            </label>
            <input
              type="text"
              maxLength={120}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder={language === 'ar' ? 'يمكنك تركه فارغاً' : 'Leave blank if preferred'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        {/* Learning Preferences */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {language === 'ar' ? 'كيف تفضّل أن نشرح لك؟ (اختياري)' : 'How do you prefer explanations? (Optional)'}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'short_steps', ar: 'شرح قصير وخطوات', en: 'Short steps' },
              { id: 'examples', ar: 'أمثلة من الحياة اليومية', en: 'Everyday examples' },
              { id: 'visuals', ar: 'رسوم وملخصات بصرية', en: 'Visual diagrams' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => togglePref(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  prefs.includes(item.id)
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                }`}
              >
                {language === 'ar' ? item.ar : item.en}
              </button>
            ))}
          </div>
        </div>

        {/* Minor Privacy & Parental Consent Notice */}
        <label className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={parentConsent}
            onChange={(e) => setParentConsent(e.target.checked)}
            required
            className="mt-0.5 rounded accent-teal-700"
          />
          <span>
            {language === 'ar'
              ? 'أوافق على إشعار الخصوصية المخصّص للطلاب (وبموافقة ولي الأمر لمن هم دون السن القانوني): تظل درجاتي ومحادثاتي خاصة ويمكنني حذفها في أي وقت.'
              : 'I agree to the student privacy notice (with parent/guardian consent where required): my progress and chats remain private and can be deleted anytime.'}
          </span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm transition-colors"
        >
          {saving
            ? language === 'ar'
              ? 'جاري الحفظ...'
              : 'Saving...'
            : language === 'ar'
              ? 'حفظ والانتقال للوحة الترحيب ثلاثية الأبعاد'
              : 'Save & Open 3D Welcome Panel'}
        </button>
      </form>
    </div>
  );
};

// ─── 5. First-Run 3D Welcome & Programming Paths Gate View ────────────────────
interface WelcomeAndProgrammingProps {
  mode: 'welcome' | 'programming';
  language: Language;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList: LessonProgress[];
  onSaveProfile: (input: Partial<UserProfile>, nextRoute?: AppRoute) => Promise<void>;
  onSelectLesson: (lessonId: string, targetRoute?: AppRoute) => void;
  onNavigate: (r: AppRoute) => void;
}

export const WelcomeAndProgrammingView: React.FC<WelcomeAndProgrammingProps> = ({
  mode,
  language,
  reducedMotion,
  setReducedMotion,
  profile,
  lessons,
  progressList,
  onSaveProfile,
  onSelectLesson,
  onNavigate,
}) => {
  const [previewOutputs, setPreviewOutputs] = useState<Record<string, boolean>>({});
  const grade = profile?.grade || 4;
  const academicYear = profile?.academicYear || '2026-2027';
  const track = profile?.track || 'arabic';

  const hasCompletedSchoolLesson = progressList.some((p) => p.status === 'completed');
  const enrolledPaths = profile?.enrolledProgrammingPaths || [];
  const lovesProgramming = mode === 'programming' ? profile?.programmingInterest !== 'no' : profile?.programmingInterest === 'yes';

  const firstSchoolLesson =
    lessons.find((l) => l.academicYear === academicYear && l.grade === grade && (l.track === 'both' || l.track === track)) ||
    lessons.find((l) => l.academicYear === academicYear) ||
    lessons[0];

  const handleAnswerProgramming = async (answer: 'yes' | 'no') => {
    if (answer === 'no') {
      await onSaveProfile({ programmingInterest: 'no' }, 'dashboard');
    } else {
      await onSaveProfile({ programmingInterest: 'yes' });
    }
  };

  const toggleCourseSubscription = async (pathId: Exclude<ProgrammingPathId, 'none'>) => {
    const exists = enrolledPaths.includes(pathId);
    const nextEnrolled = exists
      ? enrolledPaths.filter((p) => p !== pathId)
      : [...enrolledPaths, pathId].slice(0, 4);
    await onSaveProfile({
      programmingInterest: 'yes',
      enrolledProgrammingPaths: nextEnrolled,
      selectedProgrammingPath: !exists ? pathId : nextEnrolled[0] || 'none',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* 3D Interactive Studio Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
              {formatGradeLabel(grade, language)} ·{' '}
              {track === 'languages'
                ? language === 'ar'
                  ? 'مدرسة لغات'
                  : 'Language School'
                : language === 'ar'
                  ? 'مدرسة عربي'
                  : 'Arabic School'}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug [text-wrap:balance]">
              {language === 'ar'
                ? `أهلاً بك يا ${profile?.displayName || 'بطل'} في فهمني!`
                : `Welcome, ${profile?.displayName || 'Learner'}, to Fahhemny!`}
            </h1>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'هنا نتعلم دروس المدرسة بهدوء، وبإمكانك استكشاف مسارات البرمجة أيضاً. أخبرنا أولاً:'
                : 'Here you learn school lessons calmly and can explore beginner coding paths too. First, tell us:'}
            </p>
          </div>

          {/* Interactive Yes / No Programming Gate Question */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3.5">
            <div className="text-base font-extrabold text-slate-900 dark:text-white">
              {language === 'ar' ? 'هل تحب البرمجة؟' : 'Do you like programming?'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAnswerProgramming('yes')}
                className={`py-3.5 px-4 rounded-xl text-sm font-bold border-2 transition-colors ${
                  profile?.programmingInterest === 'yes'
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 hover:border-teal-600'
                }`}
              >
                {language === 'ar' ? 'نعم، أحب البرمجة' : 'Yes, I like coding'}
              </button>

              <button
                type="button"
                onClick={() => handleAnswerProgramming('no')}
                className={`py-3.5 px-4 rounded-xl text-sm font-bold border-2 transition-colors ${
                  profile?.programmingInterest === 'no'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-slate-500'
                }`}
              >
                {language === 'ar' ? 'لا، أكتفي بالمواد الدراسية' : 'No, school subjects only'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>{language === 'ar' ? 'الذهاب للوحة الطالب' : 'Go to Student Dashboard'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {language === 'ar' ? 'تصفح دروس صفك' : 'Browse Your Lessons'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 flex">
          <HeroScene3D
            language={language}
            reducedMotion={reducedMotion}
            onToggleReducedMotion={() => setReducedMotion(!reducedMotion)}
          />
        </div>
      </section>

      {/* Programming Unlock Requirement + Enrolled Courses */}
      {lovesProgramming && (
        <section className="space-y-6">
          {/* Isometric Banner + Unlock Gate */}
          <div className="rounded-3xl overflow-hidden bg-slate-900 text-white border border-slate-800 grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[190px] bg-gradient-to-br from-slate-900 to-teal-950">
              <img
                src={CODING_GATE_IMAGE}
                alt={language === 'ar' ? 'مسارات البرمجة التفاعلية' : 'Interactive coding blocks banner'}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-teal-300">
                  {hasCompletedSchoolLesson ? (
                    <Unlock className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-amber-400" />
                  )}
                  <span>
                    {hasCompletedSchoolLesson
                      ? language === 'ar'
                        ? 'ممتاز! تم فتح دروس وكورسات البرمجة بعد إتمامك لدرسك المدرسي.'
                        : 'Awesome! Programming courses are unlocked after your school lesson.'
                      : language === 'ar'
                        ? 'يلزم استماع وإتمام درس مدرسي واحد على الأقل لفتح دروس البرمجة'
                        : 'Listen to & complete 1 school lesson to unlock programming lessons'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {hasCompletedSchoolLesson
                    ? language === 'ar'
                      ? 'يمكنك الآن الاشتراك في الكورسات التي تفضلها وتجربة الأمثلة التفاعلية بحرية.'
                      : 'Subscribe to any course below and run starter interactive coding previews.'
                    : language === 'ar'
                      ? 'اختر الكورسات التي تحب الاشتراك بها الآن، ثم استمع لدرس واحد من موادك واضغط «تم الاستماع وفهم الدرس» لتُفتح لك دروس البرمجة فوراً.'
                      : 'Choose the coding courses you want to join below, then listen to and complete 1 school lesson to unlock them immediately.'}
                </p>
              </div>

              {!hasCompletedSchoolLesson && firstSchoolLesson && (
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectLesson(firstSchoolLesson.id, 'lesson')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <Headphones className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? `استمع لدرس «${firstSchoolLesson.titleAr}» الآن وافتح البرمجة`
                        : 'Listen to First Lesson & Unlock'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Subscribed / Enrolled Courses Summary */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>{language === 'ar' ? 'كورسات البرمجة التي تشترك بها' : 'Your Subscribed Programming Courses'}</span>
            </h2>
            {enrolledPaths.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'ar'
                  ? 'لم تختر أي كورس بعد — اضغط «اشتراك في الكورس» على المسارات أدناه لتحديد الكورسات التي تريدها.'
                  : 'No courses selected yet — click Subscribe on any course card below.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {enrolledPaths.map((pid) => {
                  const info = PROGRAMMING_PATHS.find((p) => p.id === pid);
                  if (!info) return null;
                  return (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-900 dark:text-teal-200"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? info.nameAr : info.nameEn}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Courses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PROGRAMMING_PATHS.map((path) => {
              const isEnrolled = enrolledPaths.includes(path.id);
              const showOutput = Boolean(previewOutputs[path.id]);
              return (
                <div
                  key={path.id}
                  className={`bg-white dark:bg-slate-900 border rounded-2xl p-6 space-y-4 transition-colors ${
                    isEnrolled
                      ? 'border-teal-600 dark:border-teal-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {language === 'ar' ? path.difficultyAr : path.difficultyEn}
                        {path.isMarkupOnly && (
                          <>
                            {' · '}
                            {language === 'ar' ? 'توصيف وتنسيق ويب' : 'Markup & Styling'}
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {language === 'ar' ? path.nameAr : path.nameEn}
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      {hasCompletedSchoolLesson ? (
                        <Unlock className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Lock className="w-4 h-4 text-amber-600" />
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {language === 'ar' ? path.purposeAr : path.purposeEn}
                  </p>

                  <div className="text-xs text-slate-700 dark:text-slate-200">
                    <span className="font-bold">{language === 'ar' ? 'فكرة مشروع بسيط: ' : 'Starter project idea: '}</span>
                    {language === 'ar' ? path.projectIdeaAr : path.projectIdeaEn}
                  </div>

                  {hasCompletedSchoolLesson ? (
                    <>
                      <div className="rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono-code overflow-x-auto" dir="ltr">
                        <pre className="whitespace-pre-wrap">{path.sampleCode}</pre>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewOutputs((prev) => ({ ...prev, [path.id]: !prev[path.id] }))
                          }
                          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          {showOutput
                            ? language === 'ar'
                              ? 'إخفاء المعاينة'
                              : 'Hide Preview'
                            : language === 'ar'
                              ? 'ابدأ الدرس الأول في الكورس'
                              : 'Open Starter Lesson'}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCourseSubscription(path.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                            isEnrolled
                              ? 'bg-emerald-700 text-white'
                              : 'bg-teal-700 hover:bg-teal-800 text-white'
                          }`}
                        >
                          {isEnrolled && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>
                            {isEnrolled
                              ? language === 'ar'
                                ? 'مشترك في الكورس ✓'
                                : 'Subscribed ✓'
                              : language === 'ar'
                                ? 'اشتراك في الكورس'
                                : 'Subscribe to Course'}
                          </span>
                        </button>
                      </div>

                      {showOutput && (
                        <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200">
                          {language === 'ar' ? path.sampleOutputAr : path.sampleOutputEn}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {language === 'ar'
                            ? 'دروس هذا الكورس مقفلة مؤقتاً — استمع لدرس مدرسي واحد لفتحها.'
                            : 'Course lessons unlock after listening to 1 school lesson.'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCourseSubscription(path.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                            isEnrolled
                              ? 'bg-emerald-700 text-white'
                              : 'bg-teal-700 hover:bg-teal-800 text-white'
                          }`}
                        >
                          {isEnrolled && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>
                            {isEnrolled
                              ? language === 'ar'
                                ? 'مضاف لكورساتي ✓'
                                : 'Added to My Courses ✓'
                              : language === 'ar'
                                ? 'اختر واشترك في الكورس'
                                : 'Select & Subscribe'}
                          </span>
                        </button>

                        {firstSchoolLesson && (
                          <button
                            type="button"
                            onClick={() => onSelectLesson(firstSchoolLesson.id, 'lesson')}
                            className="text-xs font-bold text-teal-700 dark:text-teal-300 hover:underline"
                          >
                            {language === 'ar' ? 'استمع للدرس الآن ←' : 'Listen to lesson ->'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
