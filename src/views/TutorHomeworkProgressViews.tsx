import React, { useState } from 'react';
import {
  Award,
  Camera,
  FileUp,
  MessageCircle,
  Printer,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  AppRoute,
  ChatMessage,
  CurriculumLesson,
  HomeworkSubmission,
  Language,
  LessonProgress,
  QuizAttempt,
  SubjectId,
  SystemHealth,
  UserProfile,
} from '../types/fahhemny';
import { SUBJECT_META, formatGradeLabel, getApplicableSubjects } from '../lib/i18n';
import { getAppreciationLabel, printCompletionCertificate } from '../lib/certificate';
import { useEncourage } from '../components/EncouragementToast';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_FILE_BYTES = 4 * 1024 * 1024;

function readFileAsBase64(file: File): Promise<{ mimeType: string; data: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve({
        mimeType: file.type,
        data: commaIdx >= 0 ? res.slice(commaIdx + 1) : res,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

// ─── 11. AI Tutor Chat View ───────────────────────────────────────────────────
interface TutorChatViewProps {
  language: Language;
  profile: UserProfile | null;
  lesson: CurriculumLesson;
  lessons: CurriculumLesson[];
  onSelectLesson: (id: string) => void;
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  systemHealth: SystemHealth;
  onPersistTurn: (lesson: CurriculumLesson, userMsg: ChatMessage, assistantMsg: ChatMessage) => Promise<void>;
  onClearChat: () => Promise<void>;
}

export const TutorChatView: React.FC<TutorChatViewProps> = ({
  language,
  profile,
  lesson,
  lessons,
  onSelectLesson,
  chatMessages,
  setChatMessages,
  systemHealth,
  onPersistTurn,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setErrorMsg(null);
    if (!f) return;
    if (!ALLOWED_TYPES.has(f.type)) {
      setErrorMsg(
        language === 'ar'
          ? 'نوع الصورة غير مدعوم. اختر PNG أو JPG أو WebP فقط.'
          : 'Unsupported file type. Please choose PNG, JPG, or WebP.',
      );
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      setErrorMsg(
        language === 'ar'
          ? 'حجم الصورة يتجاوز 4 ميجابايت. اختر صورة أصغر أو أوضح.'
          : 'Image exceeds 4 MB limit.',
      );
      return;
    }
    setImageFile(f);
  };

  const sendMessage = async (textOverride?: string) => {
    const promptText = (textOverride ?? input).trim();
    if (!promptText || sending) return;
    setErrorMsg(null);
    setSending(true);

    let encodedImage: { mimeType: string; data: string } | undefined;
    if (imageFile) {
      try {
        encodedImage = await readFileAsBase64(imageFile);
      } catch {
        setErrorMsg(language === 'ar' ? 'تعذر قراءة الصورة المختارة.' : 'Failed to read selected image.');
        setSending(false);
        return;
      }
    }

    const userMsg: ChatMessage = {
      id: `m_u_${Date.now()}`,
      role: 'user',
      content: promptText,
      hasImage: Boolean(encodedImage),
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setImageFile(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptText,
          history: chatMessages.slice(-8),
          lessonTitle: language === 'ar' ? lesson.titleAr : lesson.titleEn,
          subject: language === 'ar' ? SUBJECT_META[lesson.subject].nameAr : SUBJECT_META[lesson.subject].nameEn,
          grade: profile?.grade || lesson.grade,
          stage: profile?.stage || lesson.stage,
          track: profile?.track || 'arabic',
          language,
          image: encodedImage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(language === 'ar' ? data.error : data.errorEn || data.error);
      } else {
        const assistantMsg: ChatMessage = {
          id: `m_a_${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          createdAt: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
        await onPersistTurn(lesson, userMsg, assistantMsg);
      }
    } catch {
      setErrorMsg(
        language === 'ar'
          ? 'تعذر الاتصال بالمعلم المساعد الآن. تأكد من اتصالك وحاول مجدداً.'
          : 'Unable to reach AI Tutor right now.',
      );
    } finally {
      setSending(false);
    }
  };

  const quickPrompts =
    language === 'ar'
      ? [
          'اشرح لي فكرة هذا الدرس بأسلوب أبسط',
          'أعطني مثالاً جديداً من حياتنا اليومية',
          'لخّص أهم نقطتين في الدرس',
          'أعطني سؤال تدريب واحد لأختبر نفسي',
        ]
      : [
          'Explain this lesson more simply',
          'Give me a fresh everyday example',
          'Summarize the two key ideas',
          'Give me one practice question',
        ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <span>{language === 'ar' ? 'المعلم المساعد — فهمني' : 'Fahhemny AI Tutor'}</span>
          </h1>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {formatGradeLabel(profile?.grade || lesson.grade, language)} ·{' '}
            {language === 'ar' ? lesson.titleAr : lesson.titleEn}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={lesson.id}
            onChange={(e) => onSelectLesson(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs max-w-[220px]"
          >
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {language === 'ar' ? l.titleAr : l.titleEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'مسح المحادثة' : 'Clear Chat'}</span>
          </button>
        </div>
      </div>

      {!systemHealth.aiConfigured && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          {language === 'ar'
            ? 'تنبيه: مفتاح الذكاء الاصطناعي غير مضبوط على الخادم حالياً (GEMINI_API_KEY). لا يمكن للمحادثة الرد حتى يتم إعداده.'
            : 'Notice: GEMINI_API_KEY is not configured on the server. AI Tutor replies are unavailable until configured.'}
        </div>
      )}

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => sendMessage(qp)}
            disabled={!systemHealth.aiConfigured || sending}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-600 disabled:opacity-50"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 min-h-[320px] max-h-[460px] overflow-y-auto space-y-3">
        {chatMessages.length === 0 ? (
          <div className="h-60 flex flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
            <p>
              {language === 'ar'
                ? 'اسأل أي سؤال حول الدرس الحالي، أو اطلب تلخيص نص أو شرح فقرة.'
                : 'Ask any question about your active lesson, request a summary, or paste a passage.'}
            </p>
            <p className="text-xs">
              {language === 'ar'
                ? 'نحفظ محادثاتك لراحتك فقط، ويمكنك مسحها في أي وقت. لا تشارك معلومات شخصية خاصة.'
                : 'Chats are never used for ads. Clear them anytime and avoid sharing personal info.'}
            </p>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'ms-auto bg-teal-700 text-white'
                  : 'me-auto bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
              }`}
            >
              {msg.hasImage && (
                <div className="text-[11px] opacity-80 mb-1">
                  {language === 'ar' ? '[تم إرفاق صورة للفقرة]' : '[Image attached]'}
                </div>
              )}
              {msg.content}
            </div>
          ))
        )}
        {sending && (
          <div
            role="status"
            aria-live="polite"
            className="me-auto inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            <span className="h-2 w-2 rounded-full bg-teal-600 animate-pulse" />
            {language === 'ar' ? 'أجهّز إجابة مختصرة على سؤالك...' : 'Preparing a concise answer...'}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center gap-2"
      >
        <label className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0">
          <Camera className="w-4 h-4" />
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImagePick} />
        </label>
        {imageFile && (
          <span className="text-xs text-teal-700 dark:text-teal-300 font-semibold truncate max-w-[140px]">
            {imageFile.name}
          </span>
        )}
        <input
          type="text"
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            language === 'ar'
              ? 'اكتب سؤالك أو الصق فقرة تريد فهمها...'
              : 'Type your question or paste a passage...'
          }
          className="flex-1 min-w-[200px] px-3 py-2 bg-transparent text-sm focus:outline-none"
        />
        <button
          type="submit"
          disabled={!systemHealth.aiConfigured || sending || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? (language === 'ar' ? 'جاري الرد...' : 'Sending...') : language === 'ar' ? 'إرسال' : 'Send'}</span>
        </button>
      </form>
    </div>
  );
};

// ─── 12. Homework Upload & Review View ────────────────────────────────────────
interface HomeworkReviewViewProps {
  language: Language;
  profile: UserProfile | null;
  systemHealth: SystemHealth;
  homeworkList: HomeworkSubmission[];
  onSaveHomework: (rec: Omit<HomeworkSubmission, 'id' | 'userId' | 'createdAt'>) => Promise<HomeworkSubmission>;
  onDeleteHomework: (id: string) => Promise<void>;
}

export const HomeworkReviewView: React.FC<HomeworkReviewViewProps> = ({
  language,
  profile,
  systemHealth,
  homeworkList,
  onSaveHomework,
  onDeleteHomework,
}) => {
  const grade = profile?.grade || 4;
  const subjects = getApplicableSubjects(grade);
  const [subject, setSubject] = useState<SubjectId>(subjects[0] || 'science');
  const [notes, setNotes] = useState('');
  React.useEffect(() => {
    if (!subjects.includes(subject)) {
      setSubject(subjects[0] || 'arabic');
    }
  }, [grade, subject, subjects]);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!file) {
      setErr(language === 'ar' ? 'يرجى اختيار صورة واضحة للواجب أولاً.' : 'Please select a clear homework image first.');
      return;
    }
    if (!ALLOWED_TYPES.has(file.type) || file.size > MAX_FILE_BYTES) {
      setErr(
        language === 'ar'
          ? 'تأكد أن الصورة بصيغة PNG/JPG/WebP ولا يتجاوز حجمها 4 ميجابايت.'
          : 'Please ensure the image is PNG/JPG/WebP and under 4 MB.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const encoded = await readFileAsBase64(file);
      const res = await fetch('/api/ai/homework-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: encoded,
          notes,
          subject: language === 'ar' ? SUBJECT_META[subject].nameAr : SUBJECT_META[subject].nameEn,
          grade,
          stage: profile?.stage || 'primary',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(language === 'ar' ? data.error : data.errorEn || data.error);
      } else {
        await onSaveHomework({
          subject,
          notes,
          readability: data.readability === 'unclear' ? 'unclear' : 'clear',
          aiFeedback: data.stepByStepFeedback || '',
          encouragement: data.encouragement || '',
          nextTip: data.nextTip || '',
          status: data.readability === 'unclear' ? 'needs_clearer_image' : 'reviewed',
        });
        setFile(null);
        setNotes('');
      }
    } catch {
      setErr(language === 'ar' ? 'حدث خطأ أثناء مراجعة الصورة.' : 'Error reviewing homework image.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'مراجعة صورة الواجب المدرسي' : 'Homework Image Review'}
        </h1>

        <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-slate-700 dark:text-slate-200 space-y-1.5">
          <div className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-sky-700 dark:text-sky-300" />
            <span>{language === 'ar' ? 'كيف تُستخدم صورتك؟' : 'How your image is handled'}</span>
          </div>
          <p className="leading-relaxed">
            {language === 'ar'
              ? 'تُستخدم الصورة فقط لتقديم شرح وتوجيه فوري لك خطوة بخطوة ولا يتم حفظ ملف الصورة على الخادم أو استخدامه لتدريب أي نماذج ذكاء اصطناعي. إذا كان الخط غير واضح سنطلب صورة أوضح ولن نخمن.'
              : 'Your image is sent only for immediate step-by-step feedback, is not stored on our server disk, and is never used for model training. Unclear handwriting will prompt a polite request for a clearer photo.'}
          </p>
        </div>

        {!systemHealth.aiConfigured ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            {language === 'ar'
              ? 'خدمة تحليل الصور غير مفعلة حالياً لأن مفتاح الذكاء الاصطناعي غير مضبوط على الخادم.'
              : 'Homework image analysis is disabled until GEMINI_API_KEY is configured on the server.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {language === 'ar' ? 'المادة' : 'Subject'}
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as SubjectId)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {language === 'ar' ? SUBJECT_META[s].nameAr : SUBJECT_META[s].nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {language === 'ar' ? 'ملاحظتك أو سؤالك (اختياري)' : 'Your Note (Optional)'}
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={language === 'ar' ? 'مثال: تأكد من الخطوة الثانية...' : 'e.g., Check step 2...'}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>

            <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 cursor-pointer text-center space-y-2">
              <FileUp className="w-6 h-6 text-teal-700 dark:text-teal-300" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {file
                  ? file.name
                  : language === 'ar'
                    ? 'اختر صورة الواجب (PNG / JPG / WebP — حد أقصى 4MB)'
                    : 'Choose homework image (PNG / JPG / WebP — max 4MB)'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={privacyAccepted}
                onChange={(e) => setPrivacyAccepted(e.target.checked)}
                required
                className="mt-0.5 accent-teal-700"
              />
              <span>
                {language === 'ar'
                  ? 'قرأت توضيح الخصوصية وأؤكد أن الصورة تخص واجبي الدراسي فقط دون بيانات شخصية حساسة.'
                  : 'I understand the privacy note and confirm the photo contains only my school homework.'}
              </span>
            </label>

            {err && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                {err}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !privacyAccepted}
              className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-bold"
            >
              {submitting
                ? language === 'ar'
                  ? 'جاري المراجعة خطوة بخطوة...'
                  : 'Reviewing step by step...'
                : language === 'ar'
                  ? 'مراجعة الواجب الآن'
                  : 'Review Homework'}
            </button>
          </form>
        )}
      </div>

      {/* Saved Feedback History */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'مراجعاتي المحفوظة (خاصة بك)' : 'Your Saved Homework Feedback'}
        </h2>
        {homeworkList.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            {language === 'ar' ? 'لا توجد مراجعات واجب بعد.' : 'No homework reviews yet.'}
          </div>
        ) : (
          homeworkList.map((hw) => (
            <div
              key={hw.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
                  {language === 'ar' ? SUBJECT_META[hw.subject]?.nameAr : SUBJECT_META[hw.subject]?.nameEn} ·{' '}
                  {hw.readability === 'unclear'
                    ? language === 'ar'
                      ? 'تحتاج صورة أوضح'
                      : 'Needs clearer image'
                    : language === 'ar'
                      ? 'تمت المراجعة'
                      : 'Reviewed'}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteHomework(hw.id)}
                  className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'حذف' : 'Delete'}</span>
                </button>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {hw.aiFeedback}
              </p>
              {hw.nextTip && (
                <p className="text-xs text-slate-500 dark:text-slate-400">{hw.nextTip}</p>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
};

// ─── 13. Private Student Progress View ────────────────────────────────────────
interface ProgressViewProps {
  language: Language;
  profile: UserProfile | null;
  lessons: CurriculumLesson[];
  progressList: LessonProgress[];
  quizAttempts: QuizAttempt[];
  onSaveProfile: (input: Partial<UserProfile>) => Promise<void>;
  onSelectLesson: (id: string, route?: AppRoute) => void;
  onNavigate?: (r: AppRoute) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  language,
  profile,
  lessons,
  progressList,
  quizAttempts,
  onSaveProfile,
  onSelectLesson,
  onNavigate,
}) => {
  const { encourage } = useEncourage();
  const [goalInput, setGoalInput] = useState(profile?.studyGoal || '');
  const [savedToast, setSavedToast] = useState(false);
  const [activeCert, setActiveCert] = useState<QuizAttempt | null>(null);

  const grade = profile?.grade || 4;
  const completedIds = new Set(progressList.filter((p) => p.status === 'completed').map((p) => p.lessonId));
  const completedCount = completedIds.size;
  const downloadedSheets = progressList.filter((p) => p.sheetDownloaded).length;

  const subjectMastery = getApplicableSubjects(grade).map((sub) => {
    const subLessons = lessons.filter((l) => l.grade === grade && l.subject === sub && l.term === 1);
    const done = subLessons.filter((l) => completedIds.has(l.id)).length;
    const pct = subLessons.length > 0 ? Math.round((done / subLessons.length) * 100) : 0;
    const attempts = quizAttempts.filter((qa) => qa.subject === sub && qa.totalQuestions > 0);
    const avgScore =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((acc, qa) => acc + (qa.score / qa.totalQuestions) * 100, 0) / attempts.length,
          )
        : null;
    return { sub, total: subLessons.length, done, pct, avgScore, attemptsCount: attempts.length };
  });

  const weakSubjects = Array.from(
    new Set(
      quizAttempts
        .filter((qa) => qa.score / Math.max(1, qa.totalQuestions) < 0.7)
        .map((qa) => qa.subject),
    ),
  );

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveProfile({ studyGoal: goalInput.trim() });
    setSavedToast(true);
    encourage(
      language === 'ar' ? 'تم حفظ هدفك — أنت قدّها!' : 'Goal saved — you have got this!',
      'cheer',
    );
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'تقدمك الشخصي (خاص بك فقط)' : 'Your Private Progress'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {language === 'ar'
            ? 'نتابع هنا خطواتك لنشجعك بهدوء؛ لا توجد لوحات مقارنة مع الطلاب الآخرين ولا خصم نقاط عند الغياب.'
            : 'Track your personal milestones calmly—no public leaderboards and no penalties for taking breaks.'}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { val: progressList.length, ar: 'دروس بدأتَها', en: 'Lessons Started' },
          { val: completedCount, ar: 'دروس مكتملة', en: 'Lessons Completed' },
          { val: quizAttempts.length, ar: 'محاولات تدريبية', en: 'Quiz Attempts' },
          { val: downloadedSheets, ar: 'أوراق مذاكرة مطبوعة', en: 'Study Sheets Printed' },
        ].map((stat, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
          >
            <div className="text-3xl font-extrabold text-teal-700 dark:text-teal-300 tabular-nums">
              {stat.val}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {language === 'ar' ? stat.ar : stat.en}
            </div>
          </div>
        ))}
      </div>

      {/* Personal Study Goal */}
      <form
        onSubmit={handleSaveGoal}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3"
      >
        <label className="block text-sm font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'هدفك الشخصي الهادئ هذا الأسبوع' : 'Your Personal Learning Goal'}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            maxLength={200}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder={
              language === 'ar'
                ? 'مثال: مراجعة درس الكسور وكتابة مثالين بنفسي'
                : 'e.g., Review equivalent fractions at my own pace'
            }
            className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
          >
            {language === 'ar' ? 'حفظ الهدف' : 'Save Goal'}
          </button>
        </div>
        {savedToast && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            {language === 'ar' ? 'تم حفظ هدفك الشخصي.' : 'Personal goal saved.'}
          </p>
        )}
      </form>

      {/* Subject Mastery Breakdown (Term 1) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {language === 'ar'
              ? `تقدّمك حسب المادة (${formatGradeLabel(grade, 'ar')} — الترم الأول)`
              : `Subject Mastery (${formatGradeLabel(grade, 'en')} — Term 1)`}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'ar' ? 'الترم الثاني قريباً' : 'Term 2 coming soon'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {subjectMastery.map((item) => (
            <div
              key={item.sub}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  {language === 'ar' ? SUBJECT_META[item.sub].nameAr : SUBJECT_META[item.sub].nameEn}
                </span>
                <span className="font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                  {item.done}/{item.total} ({item.pct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-teal-600 transition-all duration-300" style={{ width: `${item.pct}%` }} />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {item.avgScore !== null
                  ? language === 'ar'
                    ? `متوسط التدريبات: ${item.avgScore}% (${item.attemptsCount} محاولة)`
                    : `Quiz average: ${item.avgScore}% (${item.attemptsCount} attempts)`
                  : language === 'ar'
                    ? 'لم تُجرِ تدريبات في هذه المادة بعد'
                    : 'No quizzes taken in this subject yet'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Subjects Suggested for Gentle Review */}
      {weakSubjects.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
            {language === 'ar' ? 'موضوعات قد تستفيد من مراجعة هادئة' : 'Subjects for Gentle Review'}
          </h2>
          <p className="text-xs text-amber-900 dark:text-amber-200">
            {weakSubjects
              .map((s) => (language === 'ar' ? SUBJECT_META[s].nameAr : SUBJECT_META[s].nameEn))
              .join(' · ')}
          </p>
        </div>
      )}

      {/* Quiz Attempts History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {language === 'ar' ? 'سجل تدريباتك الخاصة' : 'Private Quiz Attempts'}
        </h2>
        {quizAttempts.length === 0 ? (
          <p className="text-sm text-slate-500">
            {language === 'ar' ? 'لم تكمل أي تدريب بعد.' : 'No practice quizzes completed yet.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {quizAttempts.map((qa, i) => {
              const isMockExam = qa.lessonId.startsWith('mock-exam-');
              const pct = qa.totalQuestions > 0 ? Math.round((qa.score / qa.totalQuestions) * 100) : 0;
              return (
                <div
                  key={qa.id || i}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="font-bold text-slate-900 dark:text-white">{qa.lessonTitle}</div>
                    <div className="text-slate-500">
                      {language === 'ar' ? SUBJECT_META[qa.subject]?.nameAr : SUBJECT_META[qa.subject]?.nameEn}
                      {` · ${getAppreciationLabel(pct, language)}`}
                      {qa.certificateRef && ` · ${qa.certificateRef}`}
                    </div>
                    {qa.weakTopics && qa.weakTopics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          {language === 'ar' ? 'نقاط للمراجعة:' : 'Review topics:'}
                        </span>
                        {qa.weakTopics.slice(0, 4).map((wt, wi) => (
                          <span
                            key={wi}
                            className="rounded-md bg-amber-100/80 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:text-amber-200"
                          >
                            {wt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-code tabular-nums font-bold text-teal-700 dark:text-teal-300">
                      {qa.score}/{qa.totalQuestions} ({pct}%)
                    </span>
                    {qa.certificateRef && (
                      <button
                        type="button"
                        onClick={() => setActiveCert(qa)}
                        className="inline-flex items-center gap-1 font-bold text-teal-700 dark:text-teal-300 hover:underline"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'الشهادة' : 'Certificate'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isMockExam && onNavigate) {
                          onNavigate('exams');
                        } else {
                          onSelectLesson(qa.lessonId, 'lesson');
                        }
                      }}
                      className="font-semibold text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      {isMockExam
                        ? language === 'ar'
                          ? 'إعادة الامتحان'
                          : 'Retake Exam'
                        : language === 'ar'
                          ? 'مراجعة الدرس'
                          : 'Review'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {lessons.length === 0 && <span className="sr-only">Empty</span>}
      </section>

      {activeCert && activeCert.certificateRef && (() => {
        const certPct = activeCert.totalQuestions > 0
          ? Math.round((activeCert.score / activeCert.totalQuestions) * 100)
          : 0;
        const certTier = getAppreciationLabel(certPct, language);
        const subjectName = language === 'ar' ? SUBJECT_META[activeCert.subject]?.nameAr : SUBJECT_META[activeCert.subject]?.nameEn;
        const printSavedCert = () => {
          printCompletionCertificate({
            studentName: profile?.displayName || (language === 'ar' ? 'طالب فهمني' : 'Fahhemny Learner'),
            gradeLabel: formatGradeLabel(activeCert.grade || grade, language),
            subjectLabel: subjectName,
            title:
              language === 'ar'
                ? `شهادة تقدير وإتمام — ${activeCert.lessonTitle}`
                : `Certificate of Appreciation — ${activeCert.lessonTitle}`,
            detail:
              language === 'ar'
                ? `أتم الطالب/ة «${activeCert.lessonTitle}» في مادة ${subjectName} بتقدير «${certTier}».`
                : `Completed "${activeCert.lessonTitle}" in ${subjectName} with tier "${certTier}".`,
            date: (activeCert.createdAt || new Date().toISOString()).slice(0, 10),
            certId: activeCert.certificateRef || '',
            language,
            score: activeCert.score,
            totalQuestions: activeCert.totalQuestions,
            percent: certPct,
            appreciation: certTier,
          });
        };
        return (
          <section className="print-only-sheet bg-white dark:bg-slate-900 border-2 border-teal-700 rounded-2xl p-8 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
              {language === 'ar' ? 'منصة فهمني — Fahhemny' : 'Fahhemny Learning Companion'}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {language === 'ar' ? 'شهادة تقدير وإتمام تدريب تعليمي' : 'Learning Achievement Certificate'}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-200">
              {language === 'ar'
                ? `يُشيد تطبيق فهمني بجهد الطالب/ة: ${profile?.displayName || 'طالب فهمني'}`
                : `Awarded for completing practice in: ${profile?.displayName || 'Fahhemny Learner'}`}
            </p>
            <div className="text-base font-bold text-slate-900 dark:text-white">
              {subjectName} — {activeCert.lessonTitle}
            </div>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 px-4 py-2 text-xs font-bold text-teal-900 dark:text-teal-100">
              <span className="tabular-nums">
                {language === 'ar' ? 'الدرجة:' : 'Score:'} {activeCert.score}/{activeCert.totalQuestions}
              </span>
              <span aria-hidden="true">•</span>
              <span className="tabular-nums">{certPct}%</span>
              <span aria-hidden="true">•</span>
              <span className="text-amber-800 dark:text-amber-300">{certTier}</span>
            </div>
            <div className="text-xs text-slate-500 font-mono-code tabular-nums">
              {(activeCert.createdAt || new Date().toISOString()).slice(0, 10)} · Ref: {activeCert.certificateRef}
            </div>
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 pt-2 border-t border-slate-200 dark:border-slate-800">
              {language === 'ar'
                ? 'إنجاز تعلّم غير رسمي من فهمني. هذه ليست شهادة مدرسية أو حكومية رسمية.'
                : 'Informal learning achievement from Fahhemny. Not an official school or government certificate.'}
            </p>
            <div className="no-print flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={printSavedCert}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                <Printer className="w-4 h-4" />
                <span>{language === 'ar' ? 'طباعة الشهادة أو حفظها كـ PDF' : 'Print / Save Certificate PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveCert(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </section>
        );
      })()}
    </div>
  );
};
