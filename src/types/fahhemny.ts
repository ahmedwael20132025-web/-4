export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type EducationStage = 'primary' | 'preparatory';
export type EducationTrack = 'arabic' | 'languages';
export type AcademicYear = string;
export type SubjectId = 'science' | 'social_studies' | 'arabic' | 'english' | 'math' | 'programming';
export type VerificationStatus = 'draft' | 'needs_verification' | 'verified' | 'outdated' | 'archived';
export type ProgrammingPathId = 'none' | 'scratch' | 'python' | 'javascript' | 'html_css';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'verify'
  | 'onboarding'
  | 'welcome'
  | 'dashboard'
  | 'study'
  | 'subjects'
  | 'lesson'
  | 'tutor'
  | 'quiz'
  | 'study-sheet'
  | 'homework'
  | 'progress'
  | 'programming'
  | 'exams'
  | 'parent'
  | 'settings'
  | 'admin'
  | 'privacy';

export interface StudyPlanItem {
  id: string;
  title: string;
  subject: SubjectId;
  done: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  stage: EducationStage;
  grade: number; // 1-6 primary, 7-9 preparatory
  academicYear: AcademicYear;
  track: EducationTrack;
  term: 1 | 2;
  schoolName?: string;
  educationLanguage: Language;
  learningPreferences: string[];
  programmingInterest: 'yes' | 'no' | 'unsure';
  selectedProgrammingPath: ProgrammingPathId;
  enrolledProgrammingPaths?: Exclude<ProgrammingPathId, 'none'>[];
  parentalConsentConfirmed: boolean;
  studyGoal?: string;
  studyPlan?: StudyPlanItem[];
  role: 'student' | 'admin';
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonSection {
  id: string;
  titleAr: string;
  titleEn: string;
  explanationAr: string;
  explanationEn: string;
  exampleAr: string;
  exampleEn: string;
  diagramType?: 'water-cycle' | 'plant-cell' | 'fractions-bar' | 'nile-delta' | 'sentence-parts' | 'states-of-matter';
  diagramCaptionAr?: string;
  diagramCaptionEn?: string;
}

export interface VocabularyItem {
  termAr: string;
  termEn: string;
  meaningAr: string;
  meaningEn: string;
}

export interface WorkedExample {
  problemAr: string;
  problemEn: string;
  stepsAr: string[];
  stepsEn: string[];
  answerAr: string;
  answerEn: string;
}

export interface HomeworkQuestion {
  promptAr: string;
  promptEn: string;
  hintAr: string;
  hintEn: string;
}

export interface QuizQuestion {
  id: string;
  setIndex: 1 | 2;
  type: 'mcq' | 'tf' | 'short' | 'match';
  topicAr: string;
  topicEn: string;
  sectionId: string;
  questionAr: string;
  questionEn: string;
  optionsAr?: string[];
  optionsEn?: string[];
  correctIndex?: number;
  correctBoolean?: boolean;
  acceptedKeywordsAr?: string[];
  acceptedKeywordsEn?: string[];
  matchPairs?: Array<{
    leftAr: string;
    leftEn: string;
    rightAr: string;
    rightEn: string;
  }>;
  explanationAr: string;
  explanationEn: string;
}

export interface CurriculumLesson {
  id: string;
  academicYear: AcademicYear;
  stage: EducationStage;
  grade: number;
  track: 'arabic' | 'languages' | 'both';
  term: 1 | 2;
  subject: SubjectId;
  unitTitleAr: string;
  unitTitleEn: string;
  titleAr: string;
  titleEn: string;
  overviewAr: string;
  overviewEn: string;
  objectivesAr: string[];
  objectivesEn: string[];
  sections: LessonSection[];
  vocabulary: VocabularyItem[];
  workedExamples: WorkedExample[];
  homeworkQuestions: HomeworkQuestion[];
  quizBank: QuizQuestion[];
  youtubeId?: string;
  /** Language family used to keep lesson videos on the right language (e.g. python, javascript, html_css, scratch). */
  videoLanguage?: string;
  /** Explicit YouTube search query so a lesson never inherits another language's video. */
  videoQuery?: string;
  sourceTitle: string;
  sourceUrl: string;
  verificationStatus: VerificationStatus;
  checkedAt?: string;
  reviewerName?: string;
  reviewNotes?: string;
}

export interface LessonProgress {
  id?: string;
  userId: string;
  lessonId: string;
  subject: SubjectId;
  grade: number;
  academicYear: AcademicYear;
  completedSections: string[];
  status: 'started' | 'completed';
  sheetDownloaded?: boolean;
  updatedAt?: string;
}

export interface QuizAttempt {
  id?: string;
  userId: string;
  lessonId: string;
  lessonTitle: string;
  subject: SubjectId;
  grade: number;
  score: number;
  totalQuestions: number;
  weakTopics: string[];
  certificateRef?: string;
  createdAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  hasImage?: boolean;
  createdAt: string;
}

export interface HomeworkSubmission {
  id: string;
  userId: string;
  lessonId?: string;
  subject: SubjectId;
  notes?: string;
  readability: 'clear' | 'unclear';
  aiFeedback: string;
  encouragement?: string;
  nextTip?: string;
  status: 'reviewed' | 'needs_clearer_image' | 'pending';
  createdAt: string;
}

export interface LessonRevision {
  id: string;
  lessonId: string;
  academicYear: string;
  previousStatus: string;
  newStatus: string;
  changeSummary: string;
  reviewerUid: string;
  reviewerName: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface SystemHealth {
  ok: boolean;
  aiConfigured: boolean;
  emailConfigured: boolean;
  adminPasscodeConfigured?: boolean;
}

export interface AdminAuthStatus {
  envPasscodeConfigured: boolean;
  bootstrapClaimed: boolean;
}
