import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'data', 'bookLessons.ts');
const OUT = path.join(ROOT, 'src', 'data', 'authoredCurriculum.json');
const STATUS = process.env.AUTHOR_STATUS_FILE || '/tmp/author-status.json';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const LIMIT = Number(getArg('limit', '10'));
const DELAY_MS = Number(getArg('delay', process.env.AUTHOR_DELAY_MS || '4000'));
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GH_MODEL = process.env.GITHUB_MODELS_MODEL || 'openai/gpt-4o-mini';
const CONCURRENCY = 2;
const BANNED = ['شرح مختصر: يتناول هذا الدرس', 'راجع الفيديو (YouTube)', 'راجع درس «'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

const SUBJECT_AR = {
  arabic: 'اللغة العربية',
  english: 'اللغة الإنجليزية',
  math: 'الرياضيات',
  science: 'العلوم',
  social_studies: 'الدراسات الاجتماعية',
};
const GRADE_AR = {
  1: 'الأول الابتدائي',
  2: 'الثاني الابتدائي',
  3: 'الثالث الابتدائي',
  4: 'الرابع الابتدائي',
  5: 'الخامس الابتدائي',
  6: 'السادس الابتدائي',
  7: 'الأول الإعدادي',
  8: 'الثاني الإعدادي',
  9: 'الثالث الإعدادي',
};

function subjectOf(bookId) {
  if (bookId.includes('social_studies') || bookId.includes('social')) return 'social_studies';
  if (bookId.includes('arabic')) return 'arabic';
  if (bookId.includes('english')) return 'english';
  if (bookId.includes('math')) return 'math';
  if (bookId.includes('science')) return 'science';
  return 'arabic';
}

function parseLessons() {
  const text = fs.readFileSync(SRC, 'utf8');
  const map = {};
  const keyRe = /"(moe_[a-z_]+_g\d+_t\d+)": \[\n([\s\S]*?)\n  \],/g;
  let m;
  while ((m = keyRe.exec(text))) {
    const id = m[1];
    const body = m[2];
    const lessons = [];
    const lessonRe = /\{ id: "([^"]+)", titleAr: "((?:[^"\\]|\\.)*)", unitTitleAr:\s*"((?:[^"\\]|\\.)*)" \}/g;
    let lm;
    while ((lm = lessonRe.exec(body))) {
      lessons.push({
        id: lm[1],
        titleAr: JSON.parse(`"${lm[2]}"`),
        unitTitleAr: JSON.parse(`"${lm[3]}"`),
      });
    }
    if (lessons.length) map[id] = lessons;
  }
  const out = [];
  for (const [bookId, lessons] of Object.entries(map)) {
    const subject = subjectOf(bookId);
    const grade = Number(bookId.match(/_g(\d+)_/)[1]);
    const term = Number(bookId.match(/_t(\d+)$/)[1]);
    for (const L of lessons) {
      out.push({
        id: L.id,
        bookId,
        subject,
        grade,
        term,
        titleAr: L.titleAr,
        unitTitleAr: L.unitTitleAr || 'الوحدة',
      });
    }
  }
  return out;
}

const SYSTEM_PROMPT =
  'أنت معلم مصري خبير في مناهج وزارة التربية والتعليم. اكتب محتوى تعليمياً عربياً دقيقاً ومناسباً لعمر الطالب، ثم نسخة إنجليزية موجزة. أعد كائن JSON فقط بدون أي نص إضافي أو علامات markdown.';

function buildPrompt(L) {
  return `اكتب محتوى درس من منهج وزارة التربية والتعليم المصرية:\n- المادة: ${SUBJECT_AR[L.subject] || L.subject}\n- الصف: ${GRADE_AR[L.grade] || L.grade}\n- الفصل الدراسي: ${L.term === 1 ? 'الأول' : 'الثاني'}\n- الوحدة: ${L.unitTitleAr}\n- عنوان الدرس: ${L.titleAr}\n\nالمطلوب:\n1. شرح حقيقي للدرس يشرح الفكرة نفسها: تعريف واضح، ثم العناصر أو الخطوات أو الأسباب والنتائج، ثم مثال من الحياة اليومية. لا تكتفِ بإعادة صياغة عنوان الدرس، ولا تحِل الطالب على الفيديو أو كتاب الوزارة بدل الشرح. لا تخترع أرقام صفحات أو اقتباسات حرفية. اجعل الشرح مناسباً لمستوى الصف.\n2. خمسة أسئلة واجب مختلفة تماماً (تعريف، سبب، مقارنة، تطبيق، تفكير نقدي) مع تلميح قصير لكل سؤال.\n3. ثلاثة أسئلة اختيار من متعدد، لكل سؤال 4 اختيارات مختلفة وإجابة صحيحة واحدة وتوضيح قصير.\n4. نسخة إنجليزية مختصرة جداً (جملة أو جملتان) للواجهة الإنجليزية.\n\nأعد كائن JSON بهذا الشكل بالضبط:\n{\n  "overviewAr": "ملخص من جملتين إلى ثلاث",\n  "overviewEn": "short English summary (1-2 sentences)",\n  "objectivesAr": ["هدف 1", "هدف 2", "هدف 3"],\n  "objectivesEn": ["objective 1", "objective 2", "objective 3"],\n  "sections": [\n    {\n      "titleAr": "عنوان الجزء",\n      "titleEn": "section title in English",\n      "explanationAr": "شرح من 60 إلى 110 كلمات",\n      "explanationEn": "2 sentences max",\n      "exampleAr": "مثال عملي قصير",\n      "exampleEn": "short example in English"\n    }\n  ],\n  "vocabulary": [\n    { "termAr": "مصطلح", "termEn": "term", "meaningAr": "معنى قصير", "meaningEn": "short meaning" }\n  ],\n  "homeworkQuestions": [\n    { "promptAr": "سؤال الواجب", "promptEn": "English prompt", "hintAr": "تلميح قصير", "hintEn": "short hint" }\n  ],\n  "quizBank": [\n    {\n      "questionAr": "سؤال اختيار من متعدد",\n      "questionEn": "English question",\n      "optionsAr": ["أ", "ب", "ج", "د"],\n      "optionsEn": ["A", "B", "C", "D"],\n      "correctIndex": 0,\n      "explanationAr": "توضيح قصير",\n      "explanationEn": "short explanation"\n    }\n  ]\n}\nالالتزام: sections جزء واحد أو جزآن، vocabulary من 3 إلى 5 مصطلحات، homeworkQuestions خمسة أسئلة بالضبط، quizBank ثلاثة أسئلة بالضبط.`;
}

function normalize(raw, L) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'response is not a JSON object' };
  const overviewAr = clean(raw.overviewAr, 500);
  if (overviewAr.length < 60) return { error: 'overviewAr too short' };
  for (const b of BANNED) if (overviewAr.includes(b)) return { error: 'overviewAr contains placeholder phrase' };
  const overviewEn = clean(raw.overviewEn, 500) || clean(`Lesson: ${L.titleAr}`, 500);
  const objectivesAr = (Array.isArray(raw.objectivesAr) ? raw.objectivesAr : [])
    .map((x) => clean(x, 200))
    .filter(Boolean)
    .slice(0, 5);
  if (objectivesAr.length < 2) return { error: 'objectivesAr needs at least 2 items' };
  const objectivesEn = (Array.isArray(raw.objectivesEn) ? raw.objectivesEn : [])
    .map((x) => clean(x, 200))
    .filter(Boolean)
    .slice(0, objectivesAr.length);
  while (objectivesEn.length < objectivesAr.length) objectivesEn.push(clean(`Understand: ${L.titleAr}`, 200));

  const rawSections = Array.isArray(raw.sections) ? raw.sections.slice(0, 2) : [];
  if (!rawSections.length) return { error: 'sections missing' };
  const sections = [];
  for (const s of rawSections) {
    if (!s || typeof s !== 'object') continue;
    const explanationAr = clean(s.explanationAr, 1100);
    if (explanationAr.length < 160) return { error: 'section explanationAr too short' };
    if (explanationAr === L.titleAr.trim()) return { error: 'section explanationAr repeats title only' };
    for (const b of BANNED) if (explanationAr.includes(b)) return { error: 'section explanationAr contains placeholder phrase' };
    const exampleAr = clean(s.exampleAr, 400);
    if (exampleAr.length < 15) return { error: 'section exampleAr missing' };
    sections.push({
      titleAr: clean(s.titleAr, 120) || L.titleAr,
      titleEn: clean(s.titleEn, 120) || L.titleAr,
      explanationAr,
      explanationEn: clean(s.explanationEn, 700) || overviewEn,
      exampleAr,
      exampleEn: clean(s.exampleEn, 400) || exampleAr,
    });
  }
  if (!sections.length) return { error: 'no valid sections' };

  const vocabulary = [];
  for (const v of Array.isArray(raw.vocabulary) ? raw.vocabulary.slice(0, 6) : []) {
    if (!v || typeof v !== 'object') continue;
    const termAr = clean(v.termAr, 80);
    const meaningAr = clean(v.meaningAr, 260);
    if (termAr.length < 2 || meaningAr.length < 4) continue;
    vocabulary.push({
      termAr,
      termEn: clean(v.termEn, 80) || termAr,
      meaningAr,
      meaningEn: clean(v.meaningEn, 260) || meaningAr,
    });
  }
  if (vocabulary.length < 3) return { error: 'vocabulary needs at least 3 items' };

  const hwRaw = Array.isArray(raw.homeworkQuestions) ? raw.homeworkQuestions : [];
  if (hwRaw.length !== 5) return { error: `homeworkQuestions must be exactly 5 (got ${hwRaw.length})` };
  const homeworkQuestions = [];
  const seenPrompts = new Set();
  for (const q of hwRaw) {
    if (!q || typeof q !== 'object') return { error: 'invalid homework item' };
    const promptAr = clean(q.promptAr, 400);
    if (promptAr.length < 12) return { error: 'homework promptAr too short' };
    if (seenPrompts.has(promptAr)) return { error: 'duplicate homework prompt' };
    seenPrompts.add(promptAr);
    homeworkQuestions.push({
      promptAr,
      promptEn: clean(q.promptEn, 400) || promptAr,
      hintAr: clean(q.hintAr, 260) || 'راجع الشرح والأمثلة في الدرس.',
      hintEn: clean(q.hintEn, 260) || 'Review the lesson explanation and examples.',
    });
  }

  const quizRaw = Array.isArray(raw.quizBank) ? raw.quizBank : [];
  if (quizRaw.length < 3) return { error: 'quizBank needs at least 3 MCQs' };
  const quizBank = [];
  for (const q of quizRaw.slice(0, 3)) {
    if (!q || typeof q !== 'object') return { error: 'invalid quiz item' };
    const optionsAr = (Array.isArray(q.optionsAr) ? q.optionsAr : []).map((x) => clean(x, 140));
    if (optionsAr.length !== 4 || optionsAr.some((x) => !x) || new Set(optionsAr).size !== 4) {
      return { error: 'quiz needs 4 distinct options' };
    }
    const correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) return { error: 'quiz correctIndex must be 0-3' };
    const questionAr = clean(q.questionAr, 400);
    const explanationAr = clean(q.explanationAr, 500);
    if (questionAr.length < 12) return { error: 'quiz questionAr too short' };
    if (explanationAr.length < 10) return { error: 'quiz explanationAr too short' };
    let optionsEn = (Array.isArray(q.optionsEn) ? q.optionsEn : []).map((x) => clean(x, 140));
    if (optionsEn.length !== 4 || optionsEn.some((x) => !x)) optionsEn = optionsAr;
    quizBank.push({
      questionAr,
      questionEn: clean(q.questionEn, 400) || questionAr,
      optionsAr,
      optionsEn,
      correctIndex,
      explanationAr,
      explanationEn: clean(q.explanationEn, 500) || explanationAr,
    });
  }

  return { content: { overviewAr, overviewEn, objectivesAr, objectivesEn, sections, vocabulary, homeworkQuestions, quizBank } };
}

class HttpError extends Error {
  constructor(message, status, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function callGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.35, maxOutputTokens: 4096, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new HttpError(`Gemini HTTP ${res.status}: ${body.slice(0, 300)}`, res.status, Number(res.headers.get('retry-after') || 0));
  }
  const data = await res.json();
  return (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
}

async function callGithubModels(prompt) {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch('https://models.github.ai/inference/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    signal: AbortSignal.timeout(120000),
    body: JSON.stringify({
      model: GH_MODEL,
      temperature: 0.35,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new HttpError(`GitHub Models HTTP ${res.status}: ${body.slice(0, 300)}`, res.status, Number(res.headers.get('retry-after') || 0));
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

function providerName() {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.GITHUB_TOKEN) return 'github-models';
  return '';
}

function extractJson(text) {
  if (typeof text !== 'string') return null;
  let t = text.trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(t);
  } catch {
    // continue
  }
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(t.slice(start, end + 1));
    } catch {
      // continue
    }
  }
  return null;
}

async function generateOne(L) {
  const provider = providerName();
  const prompt = buildPrompt(L);
  let lastError = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const text = provider === 'gemini' ? await callGemini(prompt) : await callGithubModels(prompt);
      const result = normalize(extractJson(text), L);
      if (result.content) return result.content;
      lastError = result.error || 'invalid content';
      console.warn(`  retry ${attempt} ${L.id}: ${lastError}`);
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      if (e?.status === 401 || e?.status === 403) {
        throw new Error(`${lastError} — add GEMINI_API_KEY as a repository secret (Settings -> Secrets and variables -> Actions)`);
      }
      const wait = Math.min(60000, Math.max(5000, Number(e?.retryAfter) * 1000 || 8000 * attempt));
      console.warn(`  retry ${attempt} ${L.id}: ${lastError} (waiting ${Math.round(wait / 1000)}s)`);
      await sleep(wait);
    }
  }
  throw new Error(lastError || 'generation failed after retries');
}

const lessons = parseLessons();
let authored = {};
if (fs.existsSync(OUT)) {
  try {
    authored = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  } catch {
    authored = {};
  }
}
const lessonIds = new Set(lessons.map((l) => l.id));
for (const k of Object.keys(authored)) if (!lessonIds.has(k)) delete authored[k];

const pending = lessons.filter((l) => !authored[l.id]);
const doneBefore = lessons.length - pending.length;
console.log(`Lessons: ${lessons.length} | authored: ${doneBefore} | pending: ${pending.length} | provider: ${providerName() || 'none'}`);

const writeStatus = (extra = {}) => {
  const done = lessons.filter((l) => authored[l.id]).length;
  fs.writeFileSync(
    STATUS,
    JSON.stringify({ total: lessons.length, done, remaining: lessons.length - done, ...extra }),
  );
  return lessons.length - done;
};

if (!providerName() && pending.length > 0) {
  console.error('No AI provider configured. Add GEMINI_API_KEY as a repository secret (Settings -> Secrets and variables -> Actions).');
  writeStatus({ error: 'no-provider' });
  process.exit(2);
}

const batch = pending.slice(0, LIMIT);
let cursor = 0;
let newlyDone = 0;
const failures = [];
async function worker() {
  while (cursor < batch.length) {
    const L = batch[cursor++];
    try {
      const content = await generateOne(L);
      authored[L.id] = content;
      fs.mkdirSync(path.dirname(OUT), { recursive: true });
      fs.writeFileSync(OUT, JSON.stringify(authored));
      newlyDone++;
      console.log(`OK ${L.id} — ${L.titleAr}`);
    } catch (e) {
      failures.push(L.id);
      console.error(`FAIL ${L.id}: ${e instanceof Error ? e.message : e}`);
    }
    await sleep(DELAY_MS);
  }
}

if (batch.length) {
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batch.length) }, () => worker()));
}
const remaining = writeStatus({ newlyDone, failed: failures.slice(0, 20) });
console.log(`AUTHOR_BATCH_RESULT newlyDone=${newlyDone} remaining=${remaining} failed=${failures.length}`);
if (remaining > 0 && batch.length > 0 && newlyDone === 0) process.exit(3);
