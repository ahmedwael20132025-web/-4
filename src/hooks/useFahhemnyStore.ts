import { useCallback, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AdminAuditLog,
  AdminAuthStatus,
  AppRoute,
  ChatMessage,
  CurriculumLesson,
  HomeworkSubmission,
  Language,
  LessonProgress,
  LessonRevision,
  QuizAttempt,
  SystemHealth,
  ThemeMode,
  UserProfile,
} from '../types/fahhemny';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import { GENERATED_CURRICULUM_LESSONS } from '../data/generatedCurriculum';
import { COMPLETE_TERM1_LESSONS } from '../data/completeTerm1Lessons';
import { PROGRAMMING_CURRICULUM_LESSONS } from '../data/programmingLessons';
import { CURATED_LESSONS } from '../data/curatedLessons';
import { SAMPLE_CURRICULUM_LESSONS } from '../data/sampleCurriculum';
import { VERIFIED_LESSON_VIDEOS } from '../data/verifiedVideos';

function attachVerifiedVideo(lesson: CurriculumLesson): CurriculumLesson {
  if (lesson.youtubeId) return lesson;
  const verified = VERIFIED_LESSON_VIDEOS[lesson.id];
  return verified ? { ...lesson, youtubeId: verified.youtubeId } : lesson;
}

const ADMIN_BOOTSTRAP_EMAIL = 'mk1104239@gmail.com';

const DEMO_PROFILE: UserProfile = {
  uid: 'demo_student_ahmed',
  displayName: 'سيف (طالب تجريبي)',
  stage: 'primary',
  grade: 4,
  academicYear: '2026-2027',
  track: 'arabic',
  term: 1,
  schoolName: '',
  educationLanguage: 'ar',
  learningPreferences: ['short_steps', 'examples'],
  programmingInterest: 'unsure',
  selectedProgrammingPath: 'none',
  enrolledProgrammingPaths: [],
  parentalConsentConfirmed: true,
  studyGoal: 'فهم درس التكيف والكسور بهدوء هذا الأسبوع',
  studyPlan: [
    { id: 'sp1', title: 'قراءة درس التكيف والبقاء', subject: 'science', done: false },
    { id: 'sp2', title: 'حل تدريب قصير في الكسور', subject: 'math', done: false },
  ],
  role: 'student',
  isDemo: true,
};

function isAdminPathInUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const normalizedHash = window.location.hash.replace(/\/+$/, '').toLowerCase();
  const search = new URLSearchParams(window.location.search);
  return (
    normalizedPath === '/admin' ||
    normalizedPath.startsWith('/admin/') ||
    normalizedHash === '#/admin' ||
    normalizedHash === '#admin' ||
    search.has('admin')
  );
}

export function useFahhemnyStore() {
  const [route, setRouteState] = useState<AppRoute>(() => (isAdminPathInUrl() ? 'admin' : 'auth'));
  const [language, setLanguage] = useState<Language>('ar');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [emailSessionToken, setEmailSessionToken] = useState<string | null>(null);
  const [adminSessionToken, setAdminSessionToken] = useState<string | null>(null);
  const [adminAuthStatus, setAdminAuthStatus] = useState<AdminAuthStatus>({
    envPasscodeConfigured: false,
    bootstrapClaimed: false,
  });
  const [firebaseAdminFlag, setFirebaseAdminFlag] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const isAdminUser = firebaseAdminFlag || Boolean(adminSessionToken);

  const setRoute = useCallback((next: AppRoute | ((prev: AppRoute) => AppRoute)) => {
    setRouteState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (typeof window !== 'undefined') {
        const currentlyAdmin = isAdminPathInUrl();
        if (resolved === 'admin' && !currentlyAdmin) {
          window.history.pushState({ route: 'admin' }, '', '/admin');
        } else if (resolved !== 'admin' && currentlyAdmin) {
          window.history.pushState({ route: resolved }, '', '/');
        }
      }
      return resolved;
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      if (isAdminPathInUrl()) {
        setRouteState('admin');
      } else {
        setRouteState((prev) => (prev === 'admin' ? 'auth' : prev));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [lessons, setLessons] = useState<CurriculumLesson[]>(() => {
    const byId = new Map<string, CurriculumLesson>();
    GENERATED_CURRICULUM_LESSONS.forEach((l) => byId.set(l.id, l));
    COMPLETE_TERM1_LESSONS.forEach((l) => byId.set(l.id, l));
    PROGRAMMING_CURRICULUM_LESSONS.forEach((l) => byId.set(l.id, l));
    CURATED_LESSONS.forEach((l) => byId.set(l.id, l));
    SAMPLE_CURRICULUM_LESSONS.forEach((l) => byId.set(l.id, l));
    return Array.from(byId.values()).map(attachVerifiedVideo);
  });
  const [customAcademicYears, setCustomAcademicYears] = useState<string[]>(['2026-2027', '2025-2026']);
  const [activeLessonId, setActiveLessonId] = useState<string>(
    SAMPLE_CURRICULUM_LESSONS[0]?.id || GENERATED_CURRICULUM_LESSONS[0]?.id || '',
  );
  const [progressList, setProgressList] = useState<LessonProgress[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [homeworkList, setHomeworkList] = useState<HomeworkSubmission[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<LessonRevision[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    ok: true,
    aiConfigured: false,
    emailConfigured: false,
    adminPasscodeConfigured: false,
  });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const academicYears = Array.from(
    new Set([
      ...customAcademicYears,
      ...lessons.map((l) => l.academicYear),
    ]),
  ).sort((a, b) => b.localeCompare(a));

  const addAcademicYear = (year: string) => {
    const clean = year.trim();
    if (!/^20[2-3][0-9]-20[2-3][0-9]$/.test(clean)) return false;
    setCustomAcademicYears((prev) => Array.from(new Set([clean, ...prev])));
    if (adminSessionToken) {
      fetch('/api/admin/years', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSessionToken}`,
        },
        body: JSON.stringify({ year: clean }),
      }).catch(() => {});
    }
    return true;
  };

  // Sync RTL/LTR & Language
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  // Sync Dark/Light theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const refreshAdminAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth-status');
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as AdminAuthStatus;
        setAdminAuthStatus(data);
      }
    } catch {
      // Ignore network hiccup
    }
  }, []);

  // Check Firestore connection & backend provider health
  useEffect(() => {
    testConnection();
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setSystemHealth(data);
      })
      .catch(() => {});
    refreshAdminAuthStatus();
  }, [refreshAdminAuthStatus]);

  // Load any published lessons from server store & Firestore (merged over sample starter lessons)
  const refreshCurriculumLessons = useCallback(async (adminFlag = false) => {
    let serverLessons: CurriculumLesson[] = [];
    try {
      const res = await fetch('/api/curriculum');
      if (res.ok) {
        const payload = (await res.json()) as {
          academicYears?: string[];
          lessons?: CurriculumLesson[];
        };
        if (Array.isArray(payload.academicYears) && payload.academicYears.length > 0) {
          setCustomAcademicYears((prev) => Array.from(new Set([...payload.academicYears!, ...prev])));
        }
        if (Array.isArray(payload.lessons)) {
          serverLessons = payload.lessons;
        }
      }
    } catch {
      // Ignore if server curriculum unavailable
    }

    let remoteLessons: CurriculumLesson[] = [];
    try {
      const colRef = collection(db, 'curriculum_lessons');
      const q = adminFlag
        ? query(colRef, limit(80))
        : query(colRef, where('verificationStatus', 'in', ['verified', 'needs_verification']), limit(80));
      const snap = await getDocs(q);
      if (!snap.empty) {
        remoteLessons = snap.docs.map((d) => ({ ...(d.data() as CurriculumLesson), id: d.id }));
      }
    } catch {
      // Unauthenticated or empty Firestore gracefully uses server + sample starter lessons
    }

    const byId = new Map<string, CurriculumLesson>();
    GENERATED_CURRICULUM_LESSONS.forEach((l) => byId.set(l.id, l));
    COMPLETE_TERM1_LESSONS.forEach((l) => byId.set(l.id, l));
    PROGRAMMING_CURRICULUM_LESSONS.forEach((l) => byId.set(l.id, l));
    CURATED_LESSONS.forEach((l) => byId.set(l.id, l));
    SAMPLE_CURRICULUM_LESSONS.forEach((l) => byId.set(l.id, l));
    serverLessons.forEach((l) => byId.set(l.id, l));
    remoteLessons.forEach((l) => byId.set(l.id, l));
    setLessons(Array.from(byId.values()).map(attachVerifiedVideo));
  }, []);

  useEffect(() => {
    refreshCurriculumLessons(false);
  }, [refreshCurriculumLessons]);

  const loadStudentPrivateData = useCallback(async (uid: string, adminFlag: boolean) => {
    try {
      const progQ = query(collection(db, 'lesson_progress'), where('userId', '==', uid), limit(50));
      const progSnap = await getDocs(progQ);
      setProgressList(
        progSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LessonProgress, 'id'>),
        })),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'lesson_progress');
    }

    try {
      const quizQ = query(collection(db, 'quiz_attempts'), where('userId', '==', uid), limit(50));
      const quizSnap = await getDocs(quizQ);
      setQuizAttempts(
        quizSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuizAttempt, 'id'>),
        })),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'quiz_attempts');
    }

    try {
      const hwQ = query(collection(db, 'homework_submissions'), where('userId', '==', uid), limit(25));
      const hwSnap = await getDocs(hwQ);
      setHomeworkList(
        hwSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HomeworkSubmission, 'id'>),
        })),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'homework_submissions');
    }

    if (adminFlag) {
      try {
        const revSnap = await getDocs(query(collection(db, 'lesson_revisions'), orderBy('createdAt', 'desc'), limit(30)));
        setRevisions(
          revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonRevision, 'id'>) })),
        );
        const logSnap = await getDocs(query(collection(db, 'admin_audit_logs'), orderBy('createdAt', 'desc'), limit(40)));
        setAuditLogs(
          logSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAuditLog, 'id'>) })),
        );
      } catch {
        // Ignore if admin collections don't exist yet
      }
    }
  }, []);

  // Auth State Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setFirebaseAdminFlag(false);
        if (!isDemoMode && !emailSessionToken) {
          setProfile(null);
          setProgressList([]);
          setQuizAttempts([]);
          setHomeworkList([]);
          setRoute((prev) =>
            prev === 'landing' || prev === 'auth' || prev === 'verify' || prev === 'privacy'
              ? prev
              : 'auth',
          );
        }
        setAuthReady(true);
        return;
      }

      setIsDemoMode(false);
      const isPasswordProvider = user.providerData.some((provider) => provider.providerId === 'password');
      if (isPasswordProvider && !user.emailVerified) {
        await signOut(auth);
        setAuthNotice('تم إنشاء الحساب أو تم اكتشافه قبل التحقق. افتح رابط التحقق المرسل إلى بريدك ثم سجّل الدخول.');
        setAuthError(null);
        setRoute('auth');
        setAuthReady(true);
        return;
      }
      let adminFlag = user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified;
      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (adminDoc.exists()) adminFlag = true;
        } catch {
          // Not admin
        }
      }
      setFirebaseAdminFlag(adminFlag);
      if (adminFlag) {
        try {
          const idToken = await user.getIdToken();
          const sessRes = await fetch('/api/admin/firebase-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
          });
          const sessData = await sessRes.json().catch(() => null);
          if (sessRes.ok && sessData?.token) {
            setAdminSessionToken(sessData.token);
          }
        } catch {
          // Ignore: passcode fallback remains available
        }
      }
      refreshCurriculumLessons(adminFlag);

      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const p = userSnap.data() as UserProfile;
          setProfile(p);
          if (p.educationLanguage) setLanguage(p.educationLanguage);
          await loadStudentPrivateData(user.uid, adminFlag);
          // Ask the programming question only once: skip the welcome gate if already answered.
          const alreadyAnswered = p.programmingInterest && p.programmingInterest !== 'unsure';
          setRoute((prev) =>
            prev === 'auth' || prev === 'landing'
              ? alreadyAnswered
                ? 'dashboard'
                : 'welcome'
              : prev,
          );
        } else {
          setProfile(null);
          setRoute((prev) => (prev === 'admin' ? 'admin' : 'onboarding'));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [isDemoMode, emailSessionToken, loadStudentPrivateData, refreshCurriculumLessons, setRoute]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      if (msg.includes('auth/configuration-not-found')) {
        setAuthError(
          language === 'ar'
            ? 'تسجيل Google غير مفعّل في مشروع Firebase. فعّل Google في Authentication > Sign-in method، وأضف fahmny.vercel.app كـ Authorized domain.'
            : 'Google Sign-In is not enabled in Firebase. Enable Google under Authentication > Sign-in method and add fahmny.vercel.app to Authorized domains.',
        );
      } else if (msg.includes('auth/unauthorized-domain')) {
        setAuthError(
          language === 'ar'
            ? 'النطاق غير معتمد في Firebase. أضف fahmny.vercel.app وlocalhost إلى Authorized domains.'
            : 'This domain is not authorized in Firebase. Add fahmny.vercel.app and localhost to Authorized domains.',
        );
      } else if (msg.includes('auth/popup-closed-by-user')) {
        setAuthError(language === 'ar' ? 'تم إغلاق نافذة تسجيل Google قبل اكتمال الدخول.' : 'The Google sign-in window was closed before completion.');
      } else if (msg.includes('auth/popup-blocked')) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (displayName.trim()) {
        await updateProfile(credential.user, { displayName: displayName.trim() });
      }
      await sendEmailVerification(credential.user);
      setIsDemoMode(false);
      setAuthNotice('تم إنشاء الحساب وإرسال رابط التحقق إلى بريدك. افتح الرابط ثم سجّل الدخول.');
      setRoute('auth');
    } catch (err: unknown) {
      const code = err instanceof Error ? err.message : '';
      if (code.includes('auth/email-already-in-use')) {
        setAuthError('هذا البريد مسجل مسبقاً. سجّل الدخول أو اختر «نسيت كلمة المرور؟».');
      } else if (code.includes('auth/invalid-email')) {
        setAuthError('صيغة البريد الإلكتروني غير صحيحة.');
      } else if (code.includes('auth/weak-password')) {
        setAuthError('كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل وتتضمن حرفاً ورقماً.');
      } else if (code.includes('auth/operation-not-allowed')) {
        setAuthError('تسجيل البريد الإلكتروني غير مفعّل في Firebase حالياً.');
      } else {
        setAuthError('تعذر إنشاء الحساب حالياً. تحقق من الاتصال وحاول مرة أخرى.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    } catch (err: unknown) {
      const code = err instanceof Error ? err.message : '';
      if (code.includes('auth/user-not-found') || code.includes('auth/invalid-credential') || code.includes('auth/wrong-password')) {
        setAuthError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      } else if (code.includes('auth/invalid-email')) {
        setAuthError('صيغة البريد الإلكتروني غير صحيحة.');
      } else if (code.includes('auth/user-disabled')) {
        setAuthError('تم تعطيل هذا الحساب. تواصل مع إدارة فهمني.');
      } else if (code.includes('auth/too-many-requests')) {
        setAuthError('محاولات كثيرة جداً. انتظر قليلاً ثم حاول مرة أخرى.');
      } else {
        setAuthError('تعذر تسجيل الدخول حالياً. تحقق من الاتصال وحاول مرة أخرى.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const resetPasswordByEmail = async (email: string): Promise<string | null> => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      return 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.';
    } catch (err: unknown) {
      const code = err instanceof Error ? err.message : '';
      if (code.includes('auth/invalid-email')) return 'صيغة البريد الإلكتروني غير صحيحة.';
      if (code.includes('auth/user-not-found')) return 'لا يوجد حساب مسجل بهذا البريد الإلكتروني.';
      if (code.includes('auth/too-many-requests')) return 'طلبات كثيرة جداً. انتظر قليلاً ثم حاول مرة أخرى.';
      return 'تعذر إرسال رابط الاستعادة حالياً. حاول مرة أخرى.';
    }
  };

  const enterEmailVerifiedSession = async (
    email: string,
    _sessionToken: string,
    firebasePassword?: string,
  ) => {
    setIsDemoMode(false);
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (firebasePassword) {
        try {
          await signInWithEmailAndPassword(auth, email, firebasePassword);
        } catch (signInError: any) {
          // If the account doesn't exist yet (or any sign-in failure), try creating it.
          try {
            await createUserWithEmailAndPassword(auth, email, firebasePassword);
          } catch (createError: any) {
            // If creation fails because the email is already registered, try signing in once more.
            if (createError?.code === 'auth/email-already-in-use') {
              await signInWithEmailAndPassword(auth, email, firebasePassword);
            } else {
              throw createError;
            }
          }
        }
      }
      setRoute('onboarding');
    } catch (error: any) {
      const code = error?.code || '';
      setAuthError(
        language === 'ar'
          ? `تم التحقق من البريد، لكن تعذر إنشاء جلسة الدخول${code ? ` (${code})` : ''}. تأكد من تفعيل مزود Email/Password في Firebase.`
          : `Email verified, but sign-in session could not be created${code ? ` (${code})` : ''}. Ensure the Email/Password provider is enabled in Firebase.`,
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const enterDemoMode = () => {
    setEmailSessionToken(null);
    setIsDemoMode(true);
    setProfile(DEMO_PROFILE);
    setProgressList([]);
    setQuizAttempts([]);
    setHomeworkList([]);
    setRoute('onboarding');
  };

  const logout = async () => {
    if (auth.currentUser) {
      await signOut(auth);
    }
    setIsDemoMode(false);
    setAuthNotice(null);
    setEmailSessionToken(null);
    setAdminSessionToken(null);
    setFirebaseAdminFlag(false);
    setProfile(null);
    setChatMessages([]);
    setChatSessionId(null);
    setRoute('auth');
  };

  const parseApiJsonSafe = async (res: Response) => {
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return null;
    }
    return res.json();
  };

  const backendMissingMessage =
    language === 'ar'
      ? 'خادم الإدارة الخلفي (Node.js) غير مفعّل على هذه الاستضافة الساكنة. شغّل الخادم عبر npm start أو ادخل مباشرة بحساب Google الإداري أدناه.'
      : 'Node.js backend (/api) is not active on this static host. Run npm start or sign in with your Admin Google Account below.';

  const bootstrapAdminPasscode = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await parseApiJsonSafe(res);
      if (!data) {
        return { ok: false, error: backendMissingMessage };
      }
      if (!res.ok || !data.token) {
        return { ok: false, error: language === 'ar' ? data.error : data.errorEn || data.error };
      }
      setAdminSessionToken(data.token);
      await refreshAdminAuthStatus();
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: language === 'ar' ? 'تعذر الاتصال بالخادم.' : 'Network error connecting to server.',
      };
    }
  };

  const loginWithAdminPasscode = async (passcode: string): Promise<{ ok: boolean; error?: string; code?: string }> => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await parseApiJsonSafe(res);
      if (!data) {
        return { ok: false, error: backendMissingMessage };
      }
      if (!res.ok || !data.token) {
        return {
          ok: false,
          code: data.code,
          error: language === 'ar' ? data.error : data.errorEn || data.error,
        };
      }
      setAdminSessionToken(data.token);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: language === 'ar' ? 'تعذر الاتصال بالخادم.' : 'Network error connecting to server.',
      };
    }
  };

  const logoutAdminPasscode = () => {
    setAdminSessionToken(null);
  };

  const changeAdminPasscode = async (
    currentPasscode: string,
    newPasscode: string,
  ): Promise<{ ok: boolean; error?: string; envOverrideNotice?: boolean }> => {
    if (!adminSessionToken) {
      return {
        ok: false,
        error:
          language === 'ar'
            ? 'أدخل كلمة المرور الحالية لتفعيل جلسة الإدارة أولاً.'
            : 'Unlock the admin portal first before changing the passcode.',
      };
    }
    try {
      const res = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSessionToken}`,
        },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = await parseApiJsonSafe(res);
      if (!data) {
        return { ok: false, error: backendMissingMessage };
      }
      if (!res.ok || !data.token) {
        return {
          ok: false,
          error: language === 'ar' ? data.error : data.errorEn || data.error,
        };
      }
      setAdminSessionToken(data.token);
      await refreshAdminAuthStatus();
      return { ok: true, envOverrideNotice: Boolean(data.envOverrideNotice) };
    } catch {
      return {
        ok: false,
        error: language === 'ar' ? 'تعذر الاتصال بالخادم.' : 'Network error connecting to server.',
      };
    }
  };

  const downloadProjectZip = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!adminSessionToken) {
      return {
        ok: false,
        error:
          language === 'ar'
            ? 'أدخل كلمة مرور الإدارة أولاً لتحميل ملف المشروع الكامل.'
            : 'Sign in with the admin passcode first to download the project archive.',
      };
    }
    try {
      const res = await fetch('/api/admin/export-project', {
        headers: { Authorization: `Bearer ${adminSessionToken}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return {
          ok: false,
          error: language === 'ar' ? data.error || 'تعذر التحميل.' : data.errorEn || 'Download failed.',
        };
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fahhemny-project-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: language === 'ar' ? 'حدث خطأ أثناء تنزيل المشروع.' : 'Failed to download project archive.',
      };
    }
  };

  const saveStudentProfile = async (input: Partial<UserProfile>, nextRoute?: AppRoute) => {
    if (isDemoMode || !authUser) {
      const merged: UserProfile = {
        ...(profile || DEMO_PROFILE),
        ...input,
        uid: profile?.uid || DEMO_PROFILE.uid,
        role: 'student',
        isDemo: Boolean(isDemoMode),
      };
      setProfile(merged);
      if (input.educationLanguage) setLanguage(input.educationLanguage);
      if (nextRoute) setRoute(nextRoute);
      return;
    }

    const userRef = doc(db, 'users', authUser.uid);
    const existingSnap = await getDoc(userRef);

    const safePayload: Record<string, unknown> = {
      uid: authUser.uid,
      displayName: (input.displayName ?? profile?.displayName ?? authUser.displayName ?? 'طالب فهمني').slice(0, 80),
      stage: input.stage ?? profile?.stage ?? 'primary',
      grade: Number(input.grade ?? profile?.grade ?? 4),
      academicYear: input.academicYear ?? profile?.academicYear ?? '2026-2027',
      track: input.track ?? profile?.track ?? 'arabic',
      term: Number(input.term ?? profile?.term ?? 1) === 2 ? 2 : 1,
      schoolName: (input.schoolName ?? profile?.schoolName ?? '').slice(0, 120),
      educationLanguage: input.educationLanguage ?? profile?.educationLanguage ?? language,
      learningPreferences: (input.learningPreferences ?? profile?.learningPreferences ?? ['short_steps']).slice(0, 6),
      programmingInterest: input.programmingInterest ?? profile?.programmingInterest ?? 'unsure',
      selectedProgrammingPath: input.selectedProgrammingPath ?? profile?.selectedProgrammingPath ?? 'none',
      enrolledProgrammingPaths: (input.enrolledProgrammingPaths ?? profile?.enrolledProgrammingPaths ?? []).slice(0, 4),
      parentalConsentConfirmed: Boolean(input.parentalConsentConfirmed ?? profile?.parentalConsentConfirmed ?? true),
      studyGoal: (input.studyGoal ?? profile?.studyGoal ?? '').slice(0, 200),
      studyPlan: (input.studyPlan ?? profile?.studyPlan ?? []).slice(0, 10),
      updatedAt: serverTimestamp(),
    };

    try {
      if (!existingSnap.exists()) {
        await setDoc(userRef, {
          ...safePayload,
          email: (authUser.email || '').slice(0, 254),
          role: 'student',
          createdAt: serverTimestamp(),
        });
      } else {
        const updateFields = { ...safePayload };
        delete updateFields.uid;
        await updateDoc(userRef, updateFields);
      }
      const refreshed = await getDoc(userRef);
      if (refreshed.exists()) {
        const savedProfile = refreshed.data() as UserProfile;
        setProfile(savedProfile);
        if (savedProfile.educationLanguage) setLanguage(savedProfile.educationLanguage);
      }
      if (nextRoute) setRoute(nextRoute);
    } catch (err) {
      handleFirestoreError(err, existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE, `users/${authUser.uid}`);
    }
  };

  const markSectionProgress = async (lesson: CurriculumLesson, sectionId: string, completeLesson = false) => {
    const uid = authUser?.uid || profile?.uid || DEMO_PROFILE.uid;
    const existing = progressList.find((p) => p.lessonId === lesson.id);
    const nextSections = existing
      ? Array.from(new Set([...existing.completedSections, sectionId])).slice(0, 12)
      : [sectionId];
    const nextStatus: 'started' | 'completed' =
      completeLesson || nextSections.length >= lesson.sections.length ? 'completed' : 'started';

    const localEntry: LessonProgress = {
      id: existing?.id || `${uid}_${lesson.id}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
      userId: uid,
      lessonId: lesson.id,
      subject: lesson.subject,
      grade: lesson.grade,
      academicYear: lesson.academicYear,
      completedSections: nextSections,
      status: nextStatus,
      sheetDownloaded: existing?.sheetDownloaded ?? false,
      updatedAt: new Date().toISOString(),
    };

    setProgressList((prev) => {
      const idx = prev.findIndex((p) => p.lessonId === lesson.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = localEntry;
        return copy;
      }
      return [localEntry, ...prev];
    });

    if (isDemoMode || !authUser) return;

    const docId = `${authUser.uid}_${lesson.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    const progRef = doc(db, 'lesson_progress', docId);
    try {
      const snap = await getDoc(progRef);
      if (!snap.exists()) {
        await setDoc(progRef, {
          userId: authUser.uid,
          lessonId: lesson.id,
          subject: lesson.subject,
          grade: lesson.grade,
          academicYear: lesson.academicYear,
          completedSections: nextSections,
          status: nextStatus,
          sheetDownloaded: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(progRef, {
          completedSections: nextSections,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `lesson_progress/${docId}`);
    }
  };

  const markSheetDownloaded = async (lesson: CurriculumLesson) => {
    const uid = authUser?.uid || profile?.uid || DEMO_PROFILE.uid;
    const existing = progressList.find((p) => p.lessonId === lesson.id);
    const docId = `${uid}_${lesson.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    setProgressList((prev) => {
      const idx = prev.findIndex((p) => p.lessonId === lesson.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], sheetDownloaded: true };
        return copy;
      }
      return [
        {
          id: docId,
          userId: uid,
          lessonId: lesson.id,
          subject: lesson.subject,
          grade: lesson.grade,
          academicYear: lesson.academicYear,
          completedSections: [],
          status: 'started',
          sheetDownloaded: true,
        },
        ...prev,
      ];
    });

    if (isDemoMode || !authUser) return;
    const progRef = doc(db, 'lesson_progress', docId);
    try {
      if (existing) {
        await updateDoc(progRef, { sheetDownloaded: true, updatedAt: serverTimestamp() });
      } else {
        await setDoc(progRef, {
          userId: authUser.uid,
          lessonId: lesson.id,
          subject: lesson.subject,
          grade: lesson.grade,
          academicYear: lesson.academicYear,
          completedSections: [],
          status: 'started',
          sheetDownloaded: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `lesson_progress/${docId}`);
    }
  };

  const recordQuizAttempt = async (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => {
    const uid = authUser?.uid || profile?.uid || DEMO_PROFILE.uid;
    const attemptId = `qa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const localAttempt: QuizAttempt = {
      ...attempt,
      id: attemptId,
      userId: uid,
      createdAt: new Date().toISOString(),
    };
    setQuizAttempts((prev) => [localAttempt, ...prev]);

    if (isDemoMode || !authUser) return localAttempt;

    try {
      await setDoc(doc(db, 'quiz_attempts', attemptId), {
        userId: authUser.uid,
        lessonId: attempt.lessonId,
        lessonTitle: attempt.lessonTitle.slice(0, 160),
        subject: attempt.subject,
        grade: attempt.grade,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        weakTopics: attempt.weakTopics.slice(0, 10),
        certificateRef: attempt.certificateRef || '',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `quiz_attempts/${attemptId}`);
    }
    return localAttempt;
  };

  const saveHomeworkRecord = async (record: Omit<HomeworkSubmission, 'id' | 'userId' | 'createdAt'>) => {
    const uid = authUser?.uid || profile?.uid || DEMO_PROFILE.uid;
    const id = `hw_${Date.now()}`;
    const item: HomeworkSubmission = {
      ...record,
      id,
      userId: uid,
      createdAt: new Date().toISOString(),
    };
    setHomeworkList((prev) => [item, ...prev]);

    if (isDemoMode || !authUser) return item;

    try {
      const safeFeedback = (record.aiFeedback || 'تم استلام الملاحظات التعليمية.').slice(0, 4000);
      await setDoc(doc(db, 'homework_submissions', id), {
        userId: authUser.uid,
        lessonId: record.lessonId || '',
        subject: record.subject,
        notes: (record.notes || '').slice(0, 1000),
        aiFeedback: safeFeedback,
        status: record.status,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `homework_submissions/${id}`);
    }
    return item;
  };

  const deleteHomeworkRecord = async (id: string) => {
    setHomeworkList((prev) => prev.filter((h) => h.id !== id));
    if (isDemoMode || !authUser) return;
    try {
      await deleteDoc(doc(db, 'homework_submissions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `homework_submissions/${id}`);
    }
  };

  const persistChatTurn = async (lesson: CurriculumLesson, userMsg: ChatMessage, assistantMsg: ChatMessage) => {
    if (isDemoMode || !authUser) return;
    const sid = chatSessionId || `cs_${authUser.uid.slice(0, 16)}_${Date.now()}`;
    if (!chatSessionId) setChatSessionId(sid);
    const sessionRef = doc(db, 'chat_sessions', sid);
    try {
      const snap = await getDoc(sessionRef);
      if (!snap.exists()) {
        await setDoc(sessionRef, {
          userId: authUser.uid,
          lessonId: lesson.id,
          lessonTitle: lesson.titleAr.slice(0, 160),
          grade: lesson.grade,
          messageCount: 2,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingCount = Number(snap.data().messageCount);
        await updateDoc(sessionRef, {
          messageCount: Math.min(500, (Number.isFinite(existingCount) ? existingCount : 0) + 2),
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'chat_sessions', sid, 'messages', userMsg.id), {
        userId: authUser.uid,
        role: 'user',
        content: userMsg.content.slice(0, 4000),
        hasImage: Boolean(userMsg.hasImage),
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'chat_sessions', sid, 'messages', assistantMsg.id), {
        userId: authUser.uid,
        role: 'assistant',
        content: assistantMsg.content.slice(0, 4000),
        hasImage: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chat_sessions/${sid}`);
    }
  };

  const clearChatHistory = async () => {
    setChatMessages([]);
    if (!isDemoMode && authUser && chatSessionId) {
      try {
        const messageSnap = await getDocs(
          query(collection(db, 'chat_sessions', chatSessionId, 'messages'), where('userId', '==', authUser.uid)),
        );
        for (const messageDoc of messageSnap.docs) {
          await deleteDoc(messageDoc.ref);
        }
        await deleteDoc(doc(db, 'chat_sessions', chatSessionId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `chat_sessions/${chatSessionId}`);
      }
    }
    setChatSessionId(null);
  };

  const deleteAccountAndData = async () => {
    if (isDemoMode || !authUser) {
      await logout();
      return;
    }
    const uid = authUser.uid;
    try {
      for (const p of progressList) {
        if (p.id) await deleteDoc(doc(db, 'lesson_progress', p.id));
      }
      for (const q of quizAttempts) {
        if (q.id) await deleteDoc(doc(db, 'quiz_attempts', q.id));
      }
      for (const h of homeworkList) {
        await deleteDoc(doc(db, 'homework_submissions', h.id));
      }
      const chatSnap = await getDocs(query(collection(db, 'chat_sessions'), where('userId', '==', uid)));
      for (const cs of chatSnap.docs) {
        const messageSnap = await getDocs(
          query(collection(db, 'chat_sessions', cs.id, 'messages'), where('userId', '==', uid)),
        );
        for (const messageDoc of messageSnap.docs) {
          await deleteDoc(messageDoc.ref);
        }
        await deleteDoc(cs.ref);
      }
      await deleteDoc(doc(db, 'users', uid));
      await logout();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  };

  // Admin Curriculum Operations (requires verified Google Admin OR /admin passcode session)
  const adminSaveLesson = async (lesson: CurriculumLesson, changeSummary: string, previousStatus: string) => {
    setLessons((prev) => {
      const idx = prev.findIndex((l) => l.id === lesson.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = lesson;
        return copy;
      }
      return [lesson, ...prev];
    });

    if (adminSessionToken) {
      const resp = await fetch('/api/admin/lessons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSessionToken}`,
        },
        body: JSON.stringify({ lesson }),
      });
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to persist lesson on server');
      }
      if (!authUser || !firebaseAdminFlag) {
        const revEntry: LessonRevision = {
          id: `rev_${Date.now()}`,
          lessonId: lesson.id,
          academicYear: lesson.academicYear,
          previousStatus,
          newStatus: lesson.verificationStatus,
          changeSummary: (changeSummary || `Updated status to ${lesson.verificationStatus}`).slice(0, 400),
          reviewerUid: authUser?.uid || 'admin_portal',
          reviewerName: authUser?.displayName || 'Admin Portal',
          createdAt: new Date().toISOString(),
        };
        setRevisions((prev) => [revEntry, ...prev]);
      }
    }

    if (!authUser || !firebaseAdminFlag) return;

    const lessonRef = doc(db, 'curriculum_lessons', lesson.id);
    try {
      const existingSnap = await getDoc(lessonRef);
      const payload = {
        id: lesson.id,
        academicYear: lesson.academicYear,
        stage: lesson.stage,
        grade: lesson.grade,
        track: lesson.track,
        term: lesson.term,
        subject: lesson.subject,
        unitTitleAr: lesson.unitTitleAr.slice(0, 160),
        unitTitleEn: lesson.unitTitleEn.slice(0, 160),
        titleAr: lesson.titleAr.slice(0, 160),
        titleEn: lesson.titleEn.slice(0, 160),
        overviewAr: lesson.overviewAr.slice(0, 1200),
        overviewEn: lesson.overviewEn.slice(0, 1200),
        objectivesAr: lesson.objectivesAr.slice(0, 8),
        objectivesEn: lesson.objectivesEn.slice(0, 8),
        sections: lesson.sections.slice(0, 10),
        vocabulary: lesson.vocabulary.slice(0, 16),
        workedExamples: lesson.workedExamples.slice(0, 6),
        homeworkQuestions: lesson.homeworkQuestions.slice(0, 8),
        sourceTitle: lesson.sourceTitle.slice(0, 200),
        sourceUrl: lesson.sourceUrl.slice(0, 400),
        verificationStatus: lesson.verificationStatus,
        checkedAt: (lesson.checkedAt || new Date().toISOString().slice(0, 10)).slice(0, 64),
        reviewerName: (lesson.reviewerName || authUser.displayName || 'Admin').slice(0, 100),
        reviewNotes: (lesson.reviewNotes || '').slice(0, 600),
        updatedAt: serverTimestamp(),
      };
      if (!existingSnap.exists()) {
        await setDoc(lessonRef, { ...payload, createdAt: serverTimestamp() });
      } else {
        await setDoc(lessonRef, { ...payload, createdAt: existingSnap.data().createdAt || serverTimestamp() });
      }

      const revId = `rev_${Date.now()}`;
      const revPayload = {
        lessonId: lesson.id,
        academicYear: lesson.academicYear,
        previousStatus,
        newStatus: lesson.verificationStatus,
        changeSummary: (changeSummary || `Updated status to ${lesson.verificationStatus}`).slice(0, 400),
        reviewerUid: authUser.uid,
        reviewerName: (authUser.displayName || authUser.email || 'Admin').slice(0, 100),
      };
      const revEntry: LessonRevision = {
        id: revId,
        ...revPayload,
        createdAt: new Date().toISOString(),
      };
      setRevisions((prev) => [revEntry, ...prev]);
      await setDoc(doc(db, 'lesson_revisions', revId), {
        ...revPayload,
        createdAt: serverTimestamp(),
      });

      const logId = `log_${Date.now()}`;
      const auditPayload = {
        actorUid: authUser.uid,
        actorEmail: (authUser.email || '').slice(0, 254),
        action: `lesson_${lesson.verificationStatus}`,
        targetType: 'curriculum_lesson',
        targetId: lesson.id,
        details: (changeSummary || `Updated status to ${lesson.verificationStatus}`).slice(0, 500),
      };
      const auditEntry: AdminAuditLog = {
        id: logId,
        ...auditPayload,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [auditEntry, ...prev]);
      await setDoc(doc(db, 'admin_audit_logs', logId), {
        ...auditPayload,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `curriculum_lessons/${lesson.id}`);
    }
  };

  const activeLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];

  return {
    route,
    setRoute,
    language,
    setLanguage,
    theme,
    setTheme,
    reducedMotion,
    setReducedMotion,
    authUser,
    authReady,
    isDemoMode,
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
  };
}
