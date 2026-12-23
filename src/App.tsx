/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { Globe, Moon, ShieldCheck, Sun } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import { MotivationBanner } from './components/MotivationBanner';
import { useFahhemnyStore } from './hooks/useFahhemnyStore';
import { useBookmarks } from './hooks/useBookmarks';
import { EncouragementProvider, useEncourage } from './components/EncouragementToast';
import { UI_COPY } from './lib/i18n';
import { AppRoute, CurriculumLesson, SubjectId } from './types/fahhemny';
import {
  AuthView,
  LandingView,
  OnboardingView,
  VerifyAndRecoveryView,
  WelcomeAndProgrammingView,
} from './views/LandingAndAuthViews';
import { ProgrammingHubView } from './views/ProgrammingHubView';

const DashboardView = React.lazy(() =>
  import('./views/DashboardAndBrowserViews').then((module) => ({ default: module.DashboardView })),
);
const SubjectsBrowserView = React.lazy(() =>
  import('./views/DashboardAndBrowserViews').then((module) => ({ default: module.SubjectsBrowserView })),
);
const StudyHubView = React.lazy(() =>
  import('./views/StudyHubView').then((module) => ({ default: module.StudyHubView })),
);
const LessonView = React.lazy(() =>
  import('./views/LessonAndQuizViews').then((module) => ({ default: module.LessonView })),
);
const QuizView = React.lazy(() =>
  import('./views/LessonAndQuizViews').then((module) => ({ default: module.QuizView })),
);
const StudySheetView = React.lazy(() =>
  import('./views/LessonAndQuizViews').then((module) => ({ default: module.StudySheetView })),
);
const HomeworkReviewView = React.lazy(() =>
  import('./views/TutorHomeworkProgressViews').then((module) => ({ default: module.HomeworkReviewView })),
);
const ProgressView = React.lazy(() =>
  import('./views/TutorHomeworkProgressViews').then((module) => ({ default: module.ProgressView })),
);
const TutorChatView = React.lazy(() =>
  import('./views/TutorHomeworkProgressViews').then((module) => ({ default: module.TutorChatView })),
);
const AdminView = React.lazy(() =>
  import('./views/SettingsAdminPrivacyViews').then((module) => ({ default: module.AdminView })),
);
const PrivacyAndAboutView = React.lazy(() =>
  import('./views/SettingsAdminPrivacyViews').then((module) => ({ default: module.PrivacyAndAboutView })),
);
const SettingsView = React.lazy(() =>
  import('./views/SettingsAdminPrivacyViews').then((module) => ({ default: module.SettingsView })),
);
const ExamHubView = React.lazy(() =>
  import('./views/ExamHubView').then((module) => ({ default: module.ExamHubView })),
);

function FahhemnyShell() {
  const store = useFahhemnyStore();
  const {
    route,
    setRoute,
    language,
    setLanguage,
    theme,
    setTheme,
    reducedMotion,
    setReducedMotion,
    authReady,
    profile,
    isAdminUser,
    adminSessionToken,
    adminAuthStatus,
    lessons,
    academicYears,
    addAcademicYear,
    activeLesson,
    setActiveLessonId,
    progressList,
    quizAttempts,
    homeworkList,
    chatMessages,
    setChatMessages,
    revisions,
    auditLogs,
    systemHealth,
    authBusy,
    authError,
    authNotice,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    resetPasswordByEmail,
    enterEmailVerifiedSession,
    enterDemoMode,
    logout,
    bootstrapAdminPasscode,
    loginWithAdminPasscode,
    logoutAdminPasscode,
    changeAdminPasscode,
    downloadProjectZip,
    saveStudentProfile,
    markSectionProgress,
    markSheetDownloaded,
    recordQuizAttempt,
    saveHomeworkRecord,
    deleteHomeworkRecord,
    persistChatTurn,
    clearChatHistory,
    deleteAccountAndData,
    adminSaveLesson,
  } = store;

  const t = UI_COPY[language];
  const { encourage } = useEncourage();
  const { bookmarkedIds, isBookmarked, toggleBookmark } = useBookmarks();
  const [preferredSubject, setPreferredSubject] = React.useState<SubjectId | 'all'>('all');

  const handleToggleBookmark = (lessonId: string) => {
    const wasSaved = isBookmarked(lessonId);
    toggleBookmark(lessonId);
    encourage(
      wasSaved
        ? language === 'ar'
          ? 'تمت إزالة الدرس من قائمة المراجعة.'
          : 'Removed from saved lessons.'
        : language === 'ar'
          ? 'تم حفظ الدرس في قائمتك للمراجعة السريعة!'
          : 'Saved to your quick review list!',
      'info',
    );
  };

  const handleMarkSectionWithCheer = async (
    lessonItem: CurriculumLesson,
    sectionId: string,
    completeLesson?: boolean,
  ) => {
    await markSectionProgress(lessonItem, sectionId, completeLesson);
    if (completeLesson) {
      encourage(
        language === 'ar'
          ? 'عاش يا بطل! أتممت الدرس بنجاح وفتحت مسارات البرمجة!'
          : 'Awesome job! Lesson completed and coding paths unlocked!',
        'success',
      );
    } else {
      encourage(
        language === 'ar'
          ? 'ممتاز! خطوة رائعة نحو فهم الدرس بالكامل.'
          : 'Nice step! You are making calm, steady progress.',
        'cheer',
      );
    }
  };

  const handleMarkSheetWithCheer = async (lessonItem: CurriculumLesson) => {
    await markSheetDownloaded(lessonItem);
    encourage(
      language === 'ar'
        ? 'بالتوفيق في المذاكرة! ورقة الدرس جاهزة للطباعة PDF.'
        : 'Happy studying! Your printable sheet is ready.',
      'info',
    );
  };

  const handleOpenSubject = (subjectId: SubjectId) => {
    setPreferredSubject(subjectId);
    setRoute('subjects');
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleSelectLesson = (lessonId: string, targetRoute: AppRoute = 'lesson') => {
    setActiveLessonId(lessonId);
    setRoute(targetRoute);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute === 'subjects') setPreferredSubject('all');
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const activeProgress = activeLesson ? progressList.find((p) => p.lessonId === activeLesson.id) : undefined;

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950 text-slate-700 dark:text-slate-200 px-4">
        <div className="text-center space-y-2">
          <div className="text-2xl font-extrabold text-teal-700 dark:text-teal-300">{t.brand}</div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {language === 'ar' ? 'جاري تجهيز مساحة التعلم الآمنة...' : 'Preparing your calm learning space...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen flex flex-col bg-[#f6f7f9] dark:bg-[#070d19] text-slate-900 dark:text-slate-100">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:rounded-xl focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
        >
          {language === 'ar' ? 'الانتقال إلى المحتوى الرئيسي' : 'Skip to main content'}
        </a>
        <TopNav
          route={route}
          onNavigate={handleNavigate}
          language={language}
          profile={profile}
          isAdminUser={isAdminUser}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <React.Suspense
            fallback={
              <div
                className="mx-auto min-h-[50vh] max-w-7xl px-4 py-10 sm:px-6"
                role="status"
                aria-live="polite"
                aria-label={language === 'ar' ? 'جارٍ تحميل الصفحة' : 'Loading page'}
              >
                <div className="h-40 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-900" />
              </div>
            }
          >
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {route === 'landing' && (
                <LandingView
                  language={language}
                  setLanguage={setLanguage}
                  theme={theme}
                  setTheme={setTheme}
                  reducedMotion={reducedMotion}
                  setReducedMotion={setReducedMotion}
                  onNavigate={handleNavigate}
                  onEnterDemo={enterDemoMode}
                  profile={profile}
                />
              )}

              {route === 'auth' && (
                <AuthView
                  language={language}
                  systemHealth={systemHealth}
                  authBusy={authBusy}
                  authError={authError}
                  authNotice={authNotice}
                  onGoogleSignIn={signInWithGoogle}
                  onSignUpEmail={signUpWithEmail}
                  onSignInEmail={signInWithEmail}
                  onResetPassword={resetPasswordByEmail}
                  onEmailVerifiedSignIn={enterEmailVerifiedSession}
                  onEnterDemo={enterDemoMode}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'verify' && (
                <VerifyAndRecoveryView language={language} onNavigate={handleNavigate} />
              )}

              {route === 'onboarding' && (
                <OnboardingView
                  language={language}
                  profile={profile}
                  academicYears={academicYears}
                  onSaveProfile={saveStudentProfile}
                />
              )}

              {route === 'welcome' && (
                <WelcomeAndProgrammingView
                  mode="welcome"
                  language={language}
                  reducedMotion={reducedMotion}
                  setReducedMotion={setReducedMotion}
                  profile={profile}
                  lessons={lessons}
                  progressList={progressList}
                  onSaveProfile={saveStudentProfile}
                  onSelectLesson={handleSelectLesson}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'programming' && (
                <ProgrammingHubView
                  language={language}
                  lessons={lessons}
                  onSelectLesson={handleSelectLesson}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'dashboard' && (
                <>
                  <MotivationBanner
                    profile={profile}
                    progressList={progressList}
                    quizAttempts={quizAttempts}
                  />
                  <DashboardView
                    language={language}
                    profile={profile}
                    lessons={lessons}
                    progressList={progressList}
                    quizAttempts={quizAttempts}
                    bookmarkedIds={bookmarkedIds}
                    reducedMotion={reducedMotion}
                    onToggleReducedMotion={() => setReducedMotion((v) => !v)}
                    onSelectLesson={handleSelectLesson}
                    onOpenSubject={handleOpenSubject}
                    onNavigate={handleNavigate}
                    onSaveProfile={saveStudentProfile}
                  />
                </>
              )}

              {route === 'study' && (
                <StudyHubView
                  language={language}
                  profile={profile}
                  lessons={lessons}
                  progressList={progressList}
                  onSelectLesson={handleSelectLesson}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'subjects' && (
                <SubjectsBrowserView
                  language={language}
                  profile={profile}
                  lessons={lessons}
                  progressList={progressList}
                  bookmarkedIds={bookmarkedIds}
                  initialSubject={preferredSubject}
                  onToggleBookmark={handleToggleBookmark}
                  academicYears={academicYears}
                  onSelectLesson={handleSelectLesson}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'lesson' && (
                <LessonView
                  lesson={activeLesson}
                  lessons={lessons}
                  language={language}
                  profile={profile}
                  progress={activeProgress}
                  systemHealth={systemHealth}
                  bookmarked={isBookmarked(activeLesson.id)}
                  onToggleBookmark={handleToggleBookmark}
                  onSelectLesson={handleSelectLesson}
                  onMarkSection={handleMarkSectionWithCheer}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'quiz' && (
                <QuizView
                  lesson={activeLesson}
                  language={language}
                  profile={profile}
                  systemHealth={systemHealth}
                  onRecordAttempt={recordQuizAttempt}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'study-sheet' && (
                <StudySheetView
                  lesson={activeLesson}
                  language={language}
                  onMarkDownloaded={handleMarkSheetWithCheer}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'tutor' && (
                <TutorChatView
                  language={language}
                  profile={profile}
                  lesson={activeLesson}
                  lessons={lessons}
                  onSelectLesson={(id) => setActiveLessonId(id)}
                  chatMessages={chatMessages}
                  setChatMessages={setChatMessages}
                  systemHealth={systemHealth}
                  onPersistTurn={persistChatTurn}
                  onClearChat={clearChatHistory}
                />
              )}

              {route === 'homework' && (
                <HomeworkReviewView
                  language={language}
                  profile={profile}
                  systemHealth={systemHealth}
                  homeworkList={homeworkList}
                  onSaveHomework={saveHomeworkRecord}
                  onDeleteHomework={deleteHomeworkRecord}
                />
              )}

              {route === 'progress' && (
                <ProgressView
                  language={language}
                  profile={profile}
                  lessons={lessons}
                  progressList={progressList}
                  quizAttempts={quizAttempts}
                  onSaveProfile={saveStudentProfile}
                  onSelectLesson={handleSelectLesson}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'exams' && (
                <ExamHubView
                  profile={profile}
                  lessons={lessons}
                  progressList={progressList}
                  onRecordAttempt={recordQuizAttempt}
                />
              )}

              {route === 'settings' && (
                <SettingsView
                  language={language}
                  setLanguage={setLanguage}
                  theme={theme}
                  setTheme={setTheme}
                  reducedMotion={reducedMotion}
                  setReducedMotion={setReducedMotion}
                  profile={profile}
                  academicYears={academicYears}
                  onSaveProfile={saveStudentProfile}
                  onClearChat={clearChatHistory}
                  onDeleteAccount={deleteAccountAndData}
                  onLogout={logout}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'admin' && (
                <AdminView
                  language={language}
                  isAdminUser={isAdminUser}
                  adminSessionToken={adminSessionToken}
                  adminAuthStatus={adminAuthStatus}
                  lessons={lessons}
                  academicYears={academicYears}
                  onAddAcademicYear={addAcademicYear}
                  revisions={revisions}
                  auditLogs={auditLogs}
                  systemHealth={systemHealth}
                  onAdminSaveLesson={adminSaveLesson}
                  onBootstrapAdminPasscode={bootstrapAdminPasscode}
                  onLoginWithAdminPasscode={loginWithAdminPasscode}
                  onLogoutAdminPasscode={logoutAdminPasscode}
                  onChangeAdminPasscode={changeAdminPasscode}
                  onDownloadProjectZip={downloadProjectZip}
                  onGoogleSignIn={signInWithGoogle}
                  authBusy={authBusy}
                  authError={authError}
                  onNavigate={handleNavigate}
                />
              )}

              {route === 'privacy' && (
                <PrivacyAndAboutView language={language} systemHealth={systemHealth} />
              )}
            </motion.div>
          </AnimatePresence>
          </React.Suspense>
        </main>

        {/* Quiet, Organized Footer */}
        <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-6 mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-slate-900 dark:text-white">{t.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{t.tagline}</span>
              <span aria-hidden="true">·</span>
              <span>{t.creator}</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNavigate('homework')}
                className="hover:text-teal-700 dark:hover:text-teal-300"
              >
                {t.navHomework}
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('programming')}
                className="hover:text-teal-700 dark:hover:text-teal-300"
              >
                {t.navCoding}
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('privacy')}
                className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-300"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'الخصوصية والمصادر' : 'Privacy & Sources'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="hover:text-teal-700 dark:hover:text-teal-300 font-semibold"
              >
                {language === 'ar' ? 'بوابة الإدارة (/admin)' : 'Admin Portal (/admin)'}
              </button>
              <button
                type="button"
                onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
                className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200 hover:underline"
                aria-label={language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'English' : 'العربية'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200 hover:underline"
                aria-label={theme === 'light' ? 'Dark mode' : 'Light mode'}
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EncouragementProvider>
        <FahhemnyShell />
      </EncouragementProvider>
    </ErrorBoundary>
  );
}
