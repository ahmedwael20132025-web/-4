import { AcademicYear, EducationStage, Language, SubjectId, VerificationStatus } from '../types/fahhemny';

export const SUBJECT_META: Record<
  SubjectId,
  { nameAr: string; nameEn: string; accent: string; softBg: string }
> = {
  science: {
    nameAr: 'العلوم',
    nameEn: 'Science',
    accent: 'text-teal-700 dark:text-teal-300',
    softBg: 'bg-teal-50 dark:bg-teal-950/40',
  },
  math: {
    nameAr: 'الرياضيات',
    nameEn: 'Mathematics',
    accent: 'text-sky-700 dark:text-sky-300',
    softBg: 'bg-sky-50 dark:bg-sky-950/40',
  },
  arabic: {
    nameAr: 'اللغة العربية',
    nameEn: 'Arabic Language',
    accent: 'text-amber-700 dark:text-amber-300',
    softBg: 'bg-amber-50 dark:bg-amber-950/40',
  },
  english: {
    nameAr: 'اللغة الإنجليزية',
    nameEn: 'English Language',
    accent: 'text-indigo-700 dark:text-indigo-300',
    softBg: 'bg-indigo-50 dark:bg-indigo-950/40',
  },
  social_studies: {
    nameAr: 'الدراسات الاجتماعية',
    nameEn: 'Social Studies',
    accent: 'text-rose-700 dark:text-rose-300',
    softBg: 'bg-rose-50 dark:bg-rose-950/40',
  },
  programming: {
    nameAr: 'البرمجة',
    nameEn: 'Programming',
    accent: 'text-violet-700 dark:text-violet-300',
    softBg: 'bg-violet-50 dark:bg-violet-950/40',
  },
};

export function getApplicableSubjects(grade: number): SubjectId[] {
  // Primary Grades 1-3 focus on foundational Arabic, English, and Mathematics;
  // Science and Social Studies appear starting Primary Grade 4 through Preparatory Grade 3 (Grade 9).
  if (grade <= 3) {
    return ['arabic', 'math', 'english'];
  }
  return ['science', 'math', 'arabic', 'english', 'social_studies'];
}

export function formatGradeLabel(grade: number, lang: Language): string {
  const arNames: Record<number, string> = {
    1: 'الصف الأول الابتدائي',
    2: 'الصف الثاني الابتدائي',
    3: 'الصف الثالث الابتدائي',
    4: 'الصف الرابع الابتدائي',
    5: 'الصف الخامس الابتدائي',
    6: 'الصف السادس الابتدائي',
    7: 'الصف الأول الإعدادي',
    8: 'الصف الثاني الإعدادي',
    9: 'الصف الثالث الإعدادي',
  };
  const enNames: Record<number, string> = {
    1: 'Primary 1 (Grade 1)',
    2: 'Primary 2 (Grade 2)',
    3: 'Primary 3 (Grade 3)',
    4: 'Primary 4 (Grade 4)',
    5: 'Primary 5 (Grade 5)',
    6: 'Primary 6 (Grade 6)',
    7: 'Preparatory 1 (Grade 7)',
    8: 'Preparatory 2 (Grade 8)',
    9: 'Preparatory 3 (Grade 9)',
  };
  return lang === 'ar' ? arNames[grade] || `الصف ${grade}` : enNames[grade] || `Grade ${grade}`;
}

export function formatStageLabel(stage: EducationStage, lang: Language): string {
  if (lang === 'ar') {
    return stage === 'primary' ? 'المرحلة الابتدائية' : 'المرحلة الإعدادية';
  }
  return stage === 'primary' ? 'Primary Stage' : 'Preparatory Stage';
}

export function formatVerificationLabel(status: VerificationStatus, lang: Language): string {
  const map: Record<VerificationStatus, { ar: string; en: string }> = {
    verified: {
      ar: 'موثّق مقابل المنهج الرسمي',
      en: 'Verified against official curriculum',
    },
    needs_verification: {
      ar: 'محتوى تجريبي غير موثّق — لم يتم تأكيده بعد مقابل أحدث نسخة رسمية من منهج وزارة التربية والتعليم',
      en: 'Unverified sample content — not confirmed against the latest official Ministry curriculum',
    },
    draft: {
      ar: 'مسودة قيد الإعداد',
      en: 'Draft in preparation',
    },
    outdated: {
      ar: 'محتوى قديم لعام سابق',
      en: 'Outdated curriculum year',
    },
    archived: {
      ar: 'مؤرشف',
      en: 'Archived',
    },
  };
  return map[status][lang];
}

export function formatAcademicYear(year: AcademicYear, lang: Language): string {
  return lang === 'ar' ? `العام الدراسي ${year}` : `Academic Year ${year}`;
}

export const UI_COPY = {
  ar: {
    brand: 'فهمني',
    tagline: 'افهمها بطريقتك.',
    creator: 'مشروع الطالب أحمد',
    navHome: 'الرئيسية',
    navSubjects: 'المناهج',
    navTutor: 'المعلم المساعد',
    navHomework: 'مراجعة الواجب',
    navProgress: 'تقدمي',
    navCoding: 'البرمجة',
    navAdmin: 'الإدارة',
    startLearning: 'ابدأ التعلم',
    tryDemo: 'جرّب الوضع التجريبي',
    signInGoogle: 'الدخول بحساب Google',
    signOut: 'تسجيل الخروج',
    loading: 'جاري التحميل بهدوء...',
    back: 'رجوع',
    save: 'حفظ',
    cancel: 'إلغاء',
    printSheet: 'طباعة / حفظ كـ PDF',
    disclaimerCurriculum:
      'محتوى تجريبي غير موثّق — لم يتم تأكيده بعد مقابل أحدث نسخة رسمية من منهج وزارة التربية والتعليم.',
    checkTextbookNote:
      'تذكير: هذا شرح تعليمي مبسّط. تحقق دائماً من التفاصيل المهمة في كتاب المدرسة أو مع معلمك.',
  },
  en: {
    brand: 'Fahhemny',
    tagline: 'Understand it your way.',
    creator: 'Created by Student Ahmed',
    navHome: 'Home',
    navSubjects: 'Lessons',
    navTutor: 'AI Tutor',
    navHomework: 'Homework',
    navProgress: 'Progress',
    navCoding: 'Coding',
    navAdmin: 'Admin',
    startLearning: 'Start Learning',
    tryDemo: 'Try Demo Mode',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    loading: 'Loading...',
    back: 'Back',
    save: 'Save',
    cancel: 'Cancel',
    printSheet: 'Print / Save PDF',
    disclaimerCurriculum:
      'Unverified sample content — not confirmed against the latest official Ministry curriculum.',
    checkTextbookNote:
      'Reminder: Always verify important facts against your official school textbook or teacher.',
  },
} as const;
