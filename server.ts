import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { ApiError, GoogleGenAI, Type, type GenerateContentParameters } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const GEMINI_MODEL_IDS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'] as const;
const GEMINI_REQUEST_TIMEOUT_MS = 15_000;
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BASE64_LENGTH = 5_600_000; // ~4 MB binary image
const MAX_TEXT_LENGTH = 2000;

// Sliding-window IP rate limiter for AI endpoints
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX = 30;

const SESSION_HMAC_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const otpBuckets = new Map<string, number[]>();
const otpStore = new Map<
  string,
  { codeHash: string; expiresAt: number; attempts: number; lastSentAt: number }
>();
const OTP_RATE_WINDOW_MS = 10 * 60 * 1000;
const OTP_RATE_MAX = 8;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 45 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const MAX_RATE_BUCKET_KEYS = 500;
function pruneRateBuckets(buckets: Map<string, number[]>, windowMs: number, now: number) {
  if (buckets.size <= MAX_RATE_BUCKET_KEYS) return;
  for (const [k, stamps] of buckets.entries()) {
    const active = stamps.filter((t) => now - t < windowMs);
    if (active.length === 0) buckets.delete(k);
    else buckets.set(k, active);
  }
}

function otpRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  pruneRateBuckets(otpBuckets, OTP_RATE_WINDOW_MS, now);
  const timestamps = (otpBuckets.get(ip) || []).filter((t) => now - t < OTP_RATE_WINDOW_MS);
  if (timestamps.length >= OTP_RATE_MAX) {
    return res.status(429).json({
      error: 'تم تجاوز محاولات التحقق المسموحة مؤقتاً. انتظر بضع دقائق وحاول مجدداً.',
      errorEn: 'Too many verification attempts. Please wait a few minutes and try again.',
    });
  }
  timestamps.push(now);
  otpBuckets.set(ip, timestamps);
  next();
}

function normalizeValidEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 254) return null;
  if (/[\r\n]/.test(trimmed)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return null;
  return trimmed;
}

function hashOtp(email: string, code: string): string {
  return crypto.createHmac('sha256', SESSION_HMAC_SECRET).update(`${email}:${code}`).digest('hex');
}

function signEmailSessionToken(email: string): string {
  const payload = Buffer.from(JSON.stringify({
    email,
    iat: Date.now(),
    nonce: crypto.randomBytes(8).toString('hex'),
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_HMAC_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function deriveFirebaseEmailPassword(email: string): string {
  return crypto.createHmac('sha256', SESSION_HMAC_SECRET).update(`firebase:${email}`).digest('hex');
}

// ─── Dedicated Admin Portal Auth & Runtime Curriculum Store ──────────────────
const adminAuthBuckets = new Map<string, number[]>();
const ADMIN_AUTH_RATE_MAX = 12;
const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const ADMIN_CURRICULUM_FILE = path.join(os.tmpdir(), 'fahhemny-admin-curriculum.json');
const ADMIN_CREDENTIAL_FILE = path.join(os.tmpdir(), 'fahhemny-admin-credential.json');

interface ScryptCredential {
  salt: string;
  hashHex: string;
}

function loadClaimedAdminCredential(): ScryptCredential | null {
  try {
    if (fs.existsSync(ADMIN_CREDENTIAL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_CREDENTIAL_FILE, 'utf8')) as Partial<ScryptCredential>;
      if (typeof parsed.salt === 'string' && typeof parsed.hashHex === 'string' && parsed.salt.length >= 16 && parsed.hashHex.length >= 64) {
        return { salt: parsed.salt, hashHex: parsed.hashHex };
      }
    }
  } catch {
    // Fallback cleanly
  }
  return null;
}

function saveClaimedAdminCredential(cred: ScryptCredential) {
  try {
    fs.writeFileSync(ADMIN_CREDENTIAL_FILE, JSON.stringify(cred), 'utf8');
  } catch {
    // Non-fatal in read-only sandboxes
  }
}

let claimedAdminCredential: ScryptCredential | null = loadClaimedAdminCredential();
let sessionPasscodeOverride: ScryptCredential | null = null;

interface RuntimeCurriculumStore {
  academicYears: string[];
  lessons: Record<string, unknown>[];
}

function readRuntimeCurriculum(): RuntimeCurriculumStore {
  try {
    if (fs.existsSync(ADMIN_CURRICULUM_FILE)) {
      const raw = JSON.parse(fs.readFileSync(ADMIN_CURRICULUM_FILE, 'utf8'));
      return {
        academicYears: Array.isArray(raw.academicYears) ? raw.academicYears : [],
        lessons: Array.isArray(raw.lessons) ? raw.lessons : [],
      };
    }
  } catch {
    // Fallback to empty store
  }
  return { academicYears: [], lessons: [] };
}

function writeRuntimeCurriculum(store: RuntimeCurriculumStore) {
  try {
    fs.writeFileSync(ADMIN_CURRICULUM_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only sandboxes
  }
}

function adminAuthRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  pruneRateBuckets(adminAuthBuckets, RATE_WINDOW_MS, now);
  const timestamps = (adminAuthBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= ADMIN_AUTH_RATE_MAX) {
    return res.status(429).json({
      error: 'تم تجاوز محاولات الدخول للإدارة مؤقتاً. انتظر بضع دقائق وحاول مجدداً.',
      errorEn: 'Too many admin login attempts. Please wait a few minutes and try again.',
    });
  }
  timestamps.push(now);
  adminAuthBuckets.set(ip, timestamps);
  next();
}

function sha256Digest(val: string): Buffer {
  return crypto.createHash('sha256').update(val, 'utf8').digest();
}

function verifyScryptCredential(candidate: string, cred: ScryptCredential): boolean {
  const derived = crypto.scryptSync(candidate, cred.salt, 64);
  const expected = Buffer.from(cred.hashHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function verifyAdminPasscode(candidate: string): boolean {
  if (sessionPasscodeOverride) {
    return verifyScryptCredential(candidate, sessionPasscodeOverride);
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return crypto.timingSafeEqual(sha256Digest(candidate), sha256Digest(envPass));
  }
  if (claimedAdminCredential) {
    return verifyScryptCredential(candidate, claimedAdminCredential);
  }
  return false;
}

function signAdminBearerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + ADMIN_TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_HMAC_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminBearerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_HMAC_SECRET).update(payloadB64).digest('base64url');
  const actualBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim() || '';
  if (!token || !verifyAdminBearerToken(token)) {
    return res.status(401).json({
      error: 'يتطلب هذا الإجراء تسجيل الدخول بكلمة مرور الإدارة.',
      errorEn: 'Admin authorization required.',
    });
  }
  next();
}

// Pure Node.js ZIP builder (excludes node_modules, dist, .git, and secret .env files)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.next', 'coverage']);
const SKIP_FILES = new Set(['.env', '.env.local', '.env.production', '.env.development']);

function collectProjectFiles(rootDir: string, currentDir = rootDir): Array<{ relPath: string; fullPath: string }> {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: Array<{ relPath: string; fullPath: string }> = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const fullPath = path.resolve(currentDir, entry.name);
    if (!fullPath.startsWith(rootDir + path.sep)) continue;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      results.push(...collectProjectFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      const isEnvSecretFile =
        entry.name === '.env' || (entry.name.startsWith('.env.') && entry.name !== '.env.example');
      if (SKIP_FILES.has(entry.name) || isEnvSecretFile || entry.name.endsWith('.log')) continue;
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push({ relPath, fullPath });
    }
  }
  return results;
}

function buildProjectZipBuffer(rootDir: string): Buffer {
  const files = collectProjectFiles(rootDir);
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const item of files) {
    const raw = fs.readFileSync(item.fullPath);
    const compressed = zlib.deflateRawSync(raw);
    const crc = crc32(raw);
    const nameBuf = Buffer.from(item.relPath, 'utf8');

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  pruneRateBuckets(rateBuckets, RATE_WINDOW_MS, now);
  const timestamps = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: 'تم تجاوز الحد المسموح به للطلبات مؤقتاً. يرجى الانتظار بضع دقائق والمحاولة مجدداً.',
      errorEn: 'Rate limit reached temporarily. Please wait a few minutes and try again.',
    });
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  next();
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: GEMINI_REQUEST_TIMEOUT_MS,
      retryOptions: { attempts: 1 },
      headers: {
        'User-Agent': 'fahhemny-app',
      },
    },
  });
}

async function generateTutorContent(
  ai: GoogleGenAI,
  request: Omit<GenerateContentParameters, 'model'>,
) {
  for (const [index, model] of GEMINI_MODEL_IDS.entries()) {
    try {
      return await ai.models.generateContent({ ...request, model });
    } catch (error) {
      const isCapacityError = error instanceof ApiError && [429, 503].includes(error.status);
      if (!isCapacityError || index === GEMINI_MODEL_IDS.length - 1) {
        throw error;
      }
      console.warn(`AI model ${model} is busy; trying fallback model.`);
    }
  }
  throw new Error('No Gemini models are configured.');
}

function getAiFailureStatus(error: unknown): 502 | 503 | 504 {
  if (error instanceof ApiError && [429, 503].includes(error.status)) return 503;
  if (error instanceof Error && error.name === 'TimeoutError') return 504;
  return 502;
}

function isNonEmptyString(val: unknown, maxLen = MAX_TEXT_LENGTH): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
}

function buildTutorSystemInstruction(params: {
  language: 'ar' | 'en';
  grade: number;
  stage: string;
  track?: 'arabic' | 'languages';
  lessonTitle?: string;
  subject?: string;
  objectives?: string[];
}) {
  const langLabel = params.language === 'ar' ? 'Arabic (clear, warm Egyptian-friendly Modern Standard Arabic)' : 'English (clear, supportive school-friendly English)';
  const stageLabel = params.stage === 'primary' ? `Primary Grade ${params.grade}` : `Preparatory Grade ${params.grade - 6} (Grade ${params.grade})`;
  const trackInstruction =
    params.track === 'languages'
      ? 'The student attends an Egyptian Language School (مدرسة لغات): include key Science/Math technical terms in English alongside the clear explanation.'
      : 'The student attends an Egyptian Arabic School (مدرسة عربي): keep terminology aligned with standard Arabic school terms.';
  const objText = params.objectives?.length ? `Lesson objectives: ${params.objectives.join('; ')}.` : '';

  return [
    `You are Fahhemny (فهمني), a patient, kind, age-appropriate learning companion created for Egyptian school students (${stageLabel}).`,
    `Respond in ${langLabel}.`,
    trackInstruction,
    params.lessonTitle ? `Current lesson: ${params.lessonTitle} (Subject: ${params.subject || 'General'}).` : '',
    objText,
    'Rules:',
    '1. Explain concepts calmly step by step with relatable everyday examples.',
    '2. Never claim to quote the official Ministry textbook verbatim, and never claim official Ministry approval.',
    '3. If uncertain about a specific school detail or curriculum point, state your uncertainty clearly and encourage the student to check their school textbook or ask their teacher.',
    '4. Safety & safeguarding: Keep all content strictly educational and age-appropriate (ages 6-15). If a student asks about unsafe, adult, self-harm, or personal crisis topics, gently decline to answer that topic and advise them to talk to a parent, teacher, or trusted adult immediately.',
    '5. Never ask for personal information such as address, phone number, or full birth date.',
    '6. Keep responses focused, concise, and encouraging without shaming or pressure.',
  ]
    .filter(Boolean)
    .join('\n');
}

// ─── Automatic YouTube lesson videos (search → score → filter → validate → cache v2) ───
const LESSON_VIDEO_FILE = path.join(os.tmpdir(), 'fahhemny-lesson-videos-v2.json');
const LESSON_VIDEO_CACHE_VERSION = 2;
const LESSON_VIDEO_TTL_MS = 24 * 60 * 60 * 1000; // 24 ساعة — مع إمكانية التحديث اليدوي
const YOUTUBE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const UNSAFE_CACHE_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf']);
const lessonVideoBuckets = new Map<string, number[]>();
const LESSON_VIDEO_RATE_MAX = 40;

type LessonVideoKind = 'school' | 'programming';

interface LessonVideoEntry {
  youtubeId: string;
  title: string;
  author?: string;
  query: string;
  langKey?: string;
  kind?: LessonVideoKind;
  subject?: string;
  grade?: number;
  publishedText?: string;
  durationText?: string;
  trustedChannel?: boolean;
  trustedLabel?: string;
  cacheVersion: number;
  resolvedAt: number;
  source: 'auto' | 'manual';
}

let lessonVideoCache: Record<string, LessonVideoEntry> | null = null;

function readLessonVideoCache(): Record<string, LessonVideoEntry> {
  if (lessonVideoCache) return lessonVideoCache;
  const fresh: Record<string, LessonVideoEntry> = Object.create(null);
  try {
    if (fs.existsSync(LESSON_VIDEO_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LESSON_VIDEO_FILE, 'utf8')) as Record<string, LessonVideoEntry>;
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (UNSAFE_CACHE_KEYS.has(k) || !v || typeof v !== 'object') continue;
          if (v.cacheVersion !== LESSON_VIDEO_CACHE_VERSION) continue;
          if (!YOUTUBE_ID_RE.test(String(v.youtubeId || ''))) continue;
          fresh[k] = v;
        }
      }
    }
  } catch {
    // Start with empty cache if file is corrupted
  }
  lessonVideoCache = fresh;
  return lessonVideoCache;
}

function saveLessonVideoCache() {
  try {
    fs.writeFileSync(LESSON_VIDEO_FILE, JSON.stringify(readLessonVideoCache()), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function lessonVideoRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  pruneRateBuckets(lessonVideoBuckets, RATE_WINDOW_MS, now);
  const stamps = (lessonVideoBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (stamps.length >= LESSON_VIDEO_RATE_MAX) {
    return res.status(429).json({
      error: 'طلبات فيديو كثيرة مؤقتاً. جرّب بعد شوية.',
      errorEn: 'Too many video lookups. Please try again shortly.',
    });
  }
  stamps.push(now);
  lessonVideoBuckets.set(ip, stamps);
  next();
}

async function isEmbeddableYouTube(videoId: string): Promise<{ title: string; author?: string } | null> {
  if (!YOUTUBE_ID_RE.test(videoId)) return null;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      { headers: { 'User-Agent': YOUTUBE_UA }, signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    if (!data?.title) return null;
    return { title: data.title, author: data.author_name };
  } catch {
    return null;
  }
}

/**
 * قواعد مطابقة لغة البرمجة: لازم اسم اللغة يظهر في عنوان الفيديو، وما ينفعش
 * يظهر اسم لغة تانية. ده اللي يمنع فيديو JavaScript إنه يظهر جوه كورس Python.
 */
const VIDEO_LANGUAGE_RULES: Record<string, { require: RegExp; reject: RegExp }> = {
  python: { require: /python|بايثون|پايثون/i, reject: /javascript|جافا\s*سكريبت|scratch|سكراتش|\bc\+\+\b|\bjava\b/i },
  javascript: { require: /javascript|\bjs\b|جافا\s*سكريبت/i, reject: /python|بايثون|scratch|سكراتش|\bc\+\+\b/i },
  html_css: { require: /html|css|اتش\s*تي\s*ام|سي\s*اس\s*اس/i, reject: /python|بايثون|javascript|جافا\s*سكريبت|scratch|سكراتش/i },
  scratch: { require: /scratch|سكراتش/i, reject: /python|بايثون|javascript|جافا\s*سكريبت/i },
};

const SCHOOL_SUBJECT_AR_LABEL: Record<string, string> = {
  science: 'علوم',
  math: 'رياضيات',
  arabic: 'لغة عربية',
  english: 'انجليزي',
  social_studies: 'دراسات اجتماعية',
};

const SCHOOL_GRADE_AR_SEARCH: Record<number, string> = {
  1: 'الصف الاول الابتدائي',
  2: 'الصف الثاني الابتدائي',
  3: 'الصف الثالث الابتدائي',
  4: 'الصف الرابع الابتدائي',
  5: 'الصف الخامس الابتدائي',
  6: 'الصف السادس الابتدائي',
  7: 'الصف الاول الاعدادي',
  8: 'الصف الثاني الاعدادي',
  9: 'الصف الثالث الاعدادي',
};

const SCHOOL_GRADE_MATCHERS: Record<number, RegExp> = {
  1: /الاول الابتدائي|الأول الابتدائي|اولي ابتدائي|أولى ابتدائي|grade\s*1\b|prim(?:ary)?\s*1\b/i,
  2: /الثاني الابتدائي|الثانى الابتدائي|تانية ابتدائي|ثانية ابتدائي|grade\s*2\b|prim(?:ary)?\s*2\b/i,
  3: /الثالث الابتدائي|تالتة ابتدائي|ثالثة ابتدائي|grade\s*3\b|prim(?:ary)?\s*3\b/i,
  4: /الرابع الابتدائي|رابعة ابتدائي|رابعه ابتدائي|grade\s*4\b|prim(?:ary)?\s*4\b/i,
  5: /الخامس الابتدائي|خامسة ابتدائي|خامسه ابتدائي|grade\s*5\b|prim(?:ary)?\s*5\b/i,
  6: /السادس الابتدائي|سادسة ابتدائي|سادسه ابتدائي|grade\s*6\b|prim(?:ary)?\s*6\b/i,
  7: /الاول الاعدادي|الأول الإعدادي|اولي اعدادي|أولى إعدادي|اولى اعدادى|grade\s*7\b|prep\s*1\b/i,
  8: /الثاني الاعدادي|الثانى الإعدادي|تانية اعدادي|ثانية إعدادي|تانية اعدادى|grade\s*8\b|prep\s*2\b/i,
  9: /الثالث الاعدادي|تالتة اعدادي|ثالثة إعدادي|تالته اعدادى|grade\s*9\b|prep\s*3\b/i,
};

const SCHOOL_SUBJECT_MATCHERS: Record<string, RegExp> = {
  science: /علوم|ساينس|science/i,
  math: /رياضيات|رياضه|رياضة|حساب|ماث|math/i,
  arabic: /عربي|عربى|العربية|نحو|قراءة|نصوص|قصة|بلاغة|إملاء|املاء|arabic/i,
  english: /انجليزي|انجليزى|إنجليزي|انجلش|english|connect/i,
  social_studies: /دراسات|جغرافيا|تاريخ|social/i,
};

interface TrustedChannelRule {
  pattern: RegExp;
  label: string;
  bonus: number;
}

const TRUSTED_SCHOOL_CHANNELS: TrustedChannelRule[] = [
  { pattern: /مدرستنا|madrasetna/i, label: 'قناة مدرستنا', bonus: 140 },
  { pattern: /الاسكوله|الإسكوله|elschoola|el\s*schoola/i, label: 'الاسكولة', bonus: 95 },
  { pattern: /مصر التعليمية|masr\s*ta3lim/i, label: 'قناة مصر التعليمية', bonus: 95 },
  { pattern: /ذاكرلي|zakerly|zakrly/i, label: 'ذاكرلي', bonus: 80 },
  { pattern: /نفهم|nafham/i, label: 'نفهم', bonus: 80 },
  { pattern: /الخطة|elkheta/i, label: 'الخطة التعليمية', bonus: 75 },
  { pattern: /دروس أونلاين|دروس اونلاين|مستر محمد ابراهيم/i, label: 'معلّم موثّق', bonus: 70 },
  { pattern: /بسطتهالك|بسطها|محمد صلاح|مستر عطا|عطا زكي|عطا زكى/i, label: 'معلّم موثّق', bonus: 70 },
  { pattern: /وزارة التربية والتعليم|moe\s*egypt/i, label: 'وزارة التربية والتعليم', bonus: 120 },
  { pattern: /مستر|أستاذ|استاذ|أستاذة|استاذة|الأستاذ|الأستاذة|المعلم|المعلمة|مس\s+\S|أ\.\s*\S|دروس الرياضيات|العلوم من الألف|teacher|academy/i, label: 'معلّم تعليمي', bonus: 40 },
];

const TRUSTED_CODING_CHANNELS: TrustedChannelRule[] = [
  { pattern: /elzero|الزيرو/i, label: 'Elzero Web School', bonus: 130 },
  { pattern: /codezilla|كودزيلا/i, label: 'Codezilla', bonus: 120 },
  { pattern: /octucode|اكتوكود/i, label: 'OctuCode', bonus: 120 },
  { pattern: /freecodecamp/i, label: 'freeCodeCamp', bonus: 115 },
  { pattern: /programming advices/i, label: 'Programming Advices', bonus: 110 },
  { pattern: /حسوب|hsoub/i, label: 'أكاديمية حسوب', bonus: 110 },
  { pattern: /hassouna|حسونة|حسونه/i, label: 'Hassouna Academy', bonus: 100 },
  { pattern: /ghareeb|غريب الشيخ/i, label: 'غريب الشيخ', bonus: 95 },
  { pattern: /rakwan|راكوان/i, label: 'Rakwan Ali', bonus: 90 },
  { pattern: /cs50|traversy|programming with mosh|net ninja|fireship|bro code|web dev simplified/i, label: 'قناة برمجة موثّقة', bonus: 100 },
  { pattern: /أكاديمية ترميز|ترميز|tarmeez|أحمد أبو زيد|احمد ابو زيد|عبدالرحمن جمال|abdelrahman gamal|برمجة بالعربي|عالم البرمجة|المبرمج/i, label: 'قناة برمجة عربية', bonus: 85 },
];

/**
 * كلمات محظورة لمنع فيديوهات الرسم والتلوين والأغاني والألعاب والشورتس والمقالب
 * إلا لو عنوان الدرس نفسه بيحتوي الكلمة (مثلاً درس "الرسم البياني" في الرياضيات).
 */
const HARD_BLOCKED_CONTENT: Array<{ pattern: RegExp; allowIfInLesson: RegExp }> = [
  { pattern: /طريقة\s*رسم|تعلم\s*الرسم|تعليم\s*الرسم|كيف\s*ترسم|ارسم|رسمة|رسومات|تلوين|الوان\s*مائية|ألوان\s*خشب|صلصال|اعمال\s*يدوية|أعمال\s*يدوية|أشغال\s*يدوية|اشغال\s*يدوية|كروشيه|أوريجامي|اوريجامي/i, allowIfInLesson: /رسم|تلوين|فن/i },
  { pattern: /\b(?:drawing|how to draw|sketch|sketching|coloring|colouring|painting|origami|diy|craft|crafts|watercolor|pencil art|speedpaint|makeup|cooking|recipe|mukbang|asmr)\b/i, allowIfInLesson: /draw|paint|art|sketch|graph/i },
  { pattern: /كارتون|كرتون|أغنية|اغنية|أغاني|اغاني|أنشودة|انشودة|اناشيد|أناشيد|مقلب|مقالب|تحدي\s|تحديات|فلوج|يومياتي|روتين|طبخ|مكياج|مباراة|أهداف\s|اهداف\s|ملخص\s*مباراة|ردة\s*فعل|تيك\s*توك|شورتس/i, allowIfInLesson: /أغنية|اغنية|نشيد|انشودة|طبخ|مباراة/i },
  { pattern: /\b(?:cartoon|nursery rhyme|music video|official video|lyrics|prank|vlog|gameplay|roblox|minecraft|fortnite|pubg|free fire|tiktok|#shorts|\bshorts\b|reaction|unboxing|trailer|movie|episode|fifa|football highlights)\b/i, allowIfInLesson: /music|game|scratch|minecraft/i },
];

const GENERAL_DRAW_WORD_RE = /(?<!\p{L})(?:رسم|الرسم|تلوين)(?!\p{L})/u;
const EXPLANATION_KEYWORD_RE = /شرح|درس|الدرس|الوحدة|الوحده|مراجعة|مراجعه|ملخص|منهج|تأسيس|قواعد|حل\s*تدريبات|حل\s*أسئلة|حل\s*اسئلة|تعلم|دورة|كورس|مقدمة|أساسيات|اساسيات|tutorial|lesson|course|explained|guide|learn|basics|crash course|for beginners/i;
const QUERY_STOP_WORDS = new Set([
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'هذا', 'هذه', 'الذي', 'التي', 'ما', 'هي', 'هو', 'و', 'أو', 'او',
  'شرح', 'درس', 'الدرس', 'للصف', 'الصف', 'الترم', 'الاول', 'الأول', 'الثاني', 'الثانى', 'الابتدائي', 'الاعدادي', 'الإعدادي',
  'بالعربي', 'عربي', 'للمبتدئين', 'قناة', 'مدرستنا', 'المنهج', 'الجديد', '2024', '2025', '2026', '2027',
  'the', 'and', 'for', 'with', 'from', 'what', 'how', 'why', 'unit', 'lesson', 'grade', 'term', 'primary', 'preparatory',
  'tutorial', 'learn', 'beginners', 'arabic', 'explained', 'intro', 'introduction', 'mini', 'project',
]);

interface YouTubeCandidate {
  id: string;
  title: string;
  publishedText?: string;
  durationText?: string;
  durationSec?: number | null;
  author?: string;
  isShort?: boolean;
}

function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (digit) => String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(digit)))
    .replace(/[\u06f0-\u06f9]/g, (digit) => String('\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9'.indexOf(digit)));
}

function normalizeArabicText(input: string): string {
  return normalizeDigits(input)
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDurationSeconds(durationText?: string): number | null {
  if (!durationText) return null;
  const clean = normalizeDigits(durationText).trim();
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function safeJsonText(raw: string): string {
  try {
    return JSON.parse(`"${raw}"`) as string;
  } catch {
    return raw;
  }
}

function parseYouTubeCandidates(html: string): YouTubeCandidate[] {
  const chunks = html.split('"videoRenderer":{').slice(1);
  const seen = new Set<string>();
  const candidates: YouTubeCandidate[] = [];
  for (const chunk of chunks) {
    const id = chunk.match(/"videoId":"([A-Za-z0-9_-]{11})"/)?.[1];
    if (!id || seen.has(id)) continue;
    const rawTitle =
      chunk.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1] ??
      chunk.match(/"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/)?.[1];
    const title = rawTitle ? safeJsonText(rawTitle) : '';
    if (!title) continue;
    const rawPublished =
      chunk.match(/"publishedTimeText":\{"simpleText":"((?:[^"\\]|\\.)*)"/)?.[1] ??
      chunk.match(/"publishedTimeText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1];
    const rawDuration =
      chunk.match(/"lengthText":\{[^}]*?"simpleText":"((?:[^"\\]|\\.)*)"/)?.[1];
    const rawAuthor = chunk.match(/"ownerText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1];
    const durationText = rawDuration ? safeJsonText(rawDuration) : undefined;
    const durationSec = parseDurationSeconds(durationText);
    const isShort = /"\/shorts\/|#shorts/i.test(chunk.slice(0, 2200)) || (durationSec !== null && durationSec > 0 && durationSec < 90);
    seen.add(id);
    candidates.push({
      id,
      title,
      publishedText: rawPublished ? safeJsonText(rawPublished) : undefined,
      durationText,
      durationSec,
      author: rawAuthor ? safeJsonText(rawAuthor) : undefined,
      isShort,
    });
  }
  return candidates;
}

function extractMeaningfulTokens(text: string): string[] {
  const normalized = normalizeArabicText(text);
  const rawTokens = normalized.split(' ');
  const out: string[] = [];
  const seen = new Set<string>();
  for (const tok of rawTokens) {
    if (tok.length < 2) continue;
    if (QUERY_STOP_WORDS.has(tok) || QUERY_STOP_WORDS.has(tok.replace(/^ال/, ''))) continue;
    if (seen.has(tok)) continue;
    seen.add(tok);
    out.push(tok);
  }
  return out;
}

function isBlockedVideo(title: string, author: string | undefined, lessonContext: string, kind: LessonVideoKind): boolean {
  const combined = `${title} ${author || ''}`;
  for (const entry of HARD_BLOCKED_CONTENT) {
    if (entry.pattern.test(combined) && !entry.allowIfInLesson.test(lessonContext)) {
      return true;
    }
  }
  // Reject generic drawing/coloring videos unless lesson itself is about drawing/graphs
  if (
    kind === 'school' &&
    GENERAL_DRAW_WORD_RE.test(title) &&
    !/رسم|بياني|مخطط|خريطة|هندس|شكل/.test(lessonContext)
  ) {
    return true;
  }
  return false;
}

function matchTrustedChannel(author: string | undefined, title: string, kind: LessonVideoKind): TrustedChannelRule | null {
  const list = kind === 'programming' ? TRUSTED_CODING_CHANNELS : TRUSTED_SCHOOL_CHANNELS;
  const authorText = author || '';
  for (const rule of list) {
    if (authorText && rule.pattern.test(authorText)) return rule;
  }
  // Sometimes Egyptian TV/channel names appear explicitly in the video title (e.g. re-uploads from قناة مدرستنا)
  for (const rule of list) {
    if (rule.bonus >= 80 && rule.pattern.test(title)) return rule;
  }
  return null;
}

interface ScoreResult {
  score: number;
  accepted: boolean;
  trustedChannel: boolean;
  trustedLabel?: string;
}

interface VideoSearchOptions {
  query: string;
  langKey?: string;
  kind: LessonVideoKind;
  subject?: string;
  grade?: number;
  lessonTitle?: string;
}

function scoreVideoCandidate(candidate: YouTubeCandidate, opts: VideoSearchOptions): ScoreResult {
  const lessonContext = `${opts.lessonTitle || ''} ${opts.query}`;
  const title = candidate.title || '';
  const author = candidate.author || '';
  const normTitle = normalizeArabicText(title);

  if (candidate.isShort) {
    return { score: -999, accepted: false, trustedChannel: false };
  }
  if (isBlockedVideo(title, author, lessonContext, opts.kind)) {
    return { score: -999, accepted: false, trustedChannel: false };
  }

  // Programming language guard: prevent JS videos inside Python courses, etc.
  const rule = opts.langKey ? VIDEO_LANGUAGE_RULES[opts.langKey] : undefined;
  if (rule && (!rule.require.test(title) || rule.reject.test(title))) {
    return { score: -999, accepted: false, trustedChannel: false };
  }

  let score = 0;

  // Trusted channel boost (Madrasetna first for school, Elzero/Codezilla/OctuCode/freeCodeCamp for coding)
  const trusted = matchTrustedChannel(author, title, opts.kind);
  if (trusted) score += trusted.bonus;

  // Explanation keywords
  const hasExplanationWord = EXPLANATION_KEYWORD_RE.test(title);
  if (hasExplanationWord) score += 35;

  // Lesson title / query token overlap
  const tokens = extractMeaningfulTokens(opts.lessonTitle || opts.query);
  let matchedTokens = 0;
  for (const tok of tokens) {
    const bare = tok.replace(/^ال/, '');
    if (normTitle.includes(tok) || (bare.length >= 3 && normTitle.includes(bare))) {
      matchedTokens += 1;
      score += 24;
    }
  }
  const matchRatio = tokens.length > 0 ? matchedTokens / tokens.length : 0;
  if (matchRatio >= 0.5) score += 30;

  // Strongly penalize generic review / exam recap videos unless the lesson itself is a review
  const lessonIsReview = /مراجعة|مراجعه|review|recap|امتحان/i.test(lessonContext);
  const videoIsGenericReview = /مراجعة\s*(?:عامة|نهائية|شاملة|ليلة)|أسئلة\s*مهمة|اسئلة\s*مهمة|review\s*\d+/i.test(title);
  if (!lessonIsReview && videoIsGenericReview) {
    score -= 140;
  }

  // Penalize explicit unit-number mismatch (e.g. requesting Unit 3 but video says Unit 4 / الوحدة الرابعة)
  if (opts.kind === 'school') {
    const wantedUnit = opts.query.match(/\bunit\s*([1-9])\b/i)?.[1];
    if (wantedUnit) {
      const arUnitMap: Record<string, string> = {
        '1': 'الاولي|الأولى|اولي|1',
        '2': 'الثانية|الثانيه|تانية|2',
        '3': 'الثالثة|الثالثه|تالتة|3',
        '4': 'الرابعة|الرابعه|رابعة|4',
        '5': 'الخامسة|الخامسه|خامسة|5',
        '6': 'السادسة|السادسه|سادسة|6',
      };
      const videoUnitEn = title.match(/\bunit\s*([1-9])\b/i)?.[1];
      if (videoUnitEn && videoUnitEn !== wantedUnit) {
        score -= 130;
      } else if (arUnitMap[wantedUnit]) {
        const otherArUnits = Object.entries(arUnitMap)
          .filter(([u]) => u !== wantedUnit && u.length === 1)
          .some(([, pat]) => new RegExp(`الوحد[ةه]\\s*(?:${pat})`).test(title));
        if (otherArUnits && !new RegExp(`الوحد[ةه]\\s*(?:${arUnitMap[wantedUnit]})`).test(title)) {
          score -= 130;
        }
      }
    }
  }

  // Grade & subject checks for school lessons
  if (opts.kind === 'school') {
    if (opts.subject && SCHOOL_SUBJECT_MATCHERS[opts.subject]) {
      if (SCHOOL_SUBJECT_MATCHERS[opts.subject].test(`${title} ${author}`)) {
        score += 30;
      } else {
        // Penalize when another school subject is obviously in the title
        const otherMatched = Object.entries(SCHOOL_SUBJECT_MATCHERS).some(
          ([sub, re]) => sub !== opts.subject && re.test(title),
        );
        if (otherMatched) score -= 55;
      }
    }
    if (opts.grade && opts.grade >= 1 && opts.grade <= 9 && SCHOOL_GRADE_MATCHERS[opts.grade]) {
      if (SCHOOL_GRADE_MATCHERS[opts.grade].test(title)) {
        score += 40;
      } else {
        const wrongGrade = Object.entries(SCHOOL_GRADE_MATCHERS).some(
          ([g, re]) => Number(g) !== opts.grade && re.test(title),
        );
        if (wrongGrade) score -= 70;
      }
    }
  }

  // Duration sweet spot: prefer 3–50 min lessons; penalize < 2 min or > 2h streams
  if (typeof candidate.durationSec === 'number') {
    if (candidate.durationSec >= 180 && candidate.durationSec <= 3000) score += 20;
    else if (candidate.durationSec >= 90 && candidate.durationSec < 180) score -= 10;
    else if (candidate.durationSec > 7200) score -= 35;
  }

  // Require real educational relevance before accepting any candidate (no zero-match generic reviews)
  const accepted =
    opts.kind === 'programming'
      ? score >= 40 && (Boolean(rule) || matchedTokens >= 1 || Boolean(trusted))
      : score >= 55 && matchedTokens >= 1;

  return {
    score,
    accepted,
    trustedChannel: Boolean(trusted),
    trustedLabel: trusted?.label,
  };
}

async function fetchYouTubeSearchHtml(searchQuery: string): Promise<string | null> {
  try {
    // No &sp=CAI%3D so YouTube returns relevance-ranked results instead of newest random uploads.
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}&hl=ar&gl=EG`,
      {
        headers: { 'User-Agent': YOUTUBE_UA, 'Accept-Language': 'ar,en;q=0.8' },
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

/**
 * يبحث عن فيديو شرح حقيقي باستخدام ترتيب الصلة (relevance)، مع أولوية قوية
 * لقناة مدرستنا ومعلّمي المنهج المصري للدروس المدرسية، وقنوات البرمجة الموثوقة
 * لدروس البرمجة. يفلتر الشورتس والفيديوهات غير التعليمية (رسم/أغاني/ألعاب/مقالب)،
 * ثم يتأكد عبر oEmbed إن الفيديو شغال وقابل للتضمين.
 */
async function findLessonVideo(
  opts: VideoSearchOptions,
): Promise<{
  youtubeId: string;
  title: string;
  author?: string;
  publishedText?: string;
  durationText?: string;
  trustedChannel: boolean;
  trustedLabel?: string;
} | null> {
  try {
    const queries: string[] = [];
    if (opts.kind === 'school') {
      const subjectAr = (opts.subject && SCHOOL_SUBJECT_AR_LABEL[opts.subject]) || '';
      const gradeAr = (opts.grade && SCHOOL_GRADE_AR_SEARCH[opts.grade]) || '';
      const coreTopic = (opts.lessonTitle || opts.query).trim();
      const madrasetnaQuery = [coreTopic, subjectAr, gradeAr, 'قناة مدرستنا شرح'].filter(Boolean).join(' ');
      queries.push(madrasetnaQuery);
      const generalSchoolQuery = [opts.query, 'شرح درس'].filter(Boolean).join(' ');
      if (generalSchoolQuery !== madrasetnaQuery) queries.push(generalSchoolQuery);
    } else {
      queries.push(opts.query);
      if (!/elzero|codezilla|octucode|freecodecamp/i.test(opts.query)) {
        const focusedCoding = opts.langKey === 'scratch'
          ? `${opts.query} scratch شرح`
          : `${opts.query} Elzero OR Codezilla OR OctuCode`;
        queries.push(focusedCoding);
      }
    }

    const htmlResults = await Promise.all(queries.map((q) => fetchYouTubeSearchHtml(q)));
    const candidateMap = new Map<string, YouTubeCandidate>();
    for (const html of htmlResults) {
      if (!html) continue;
      for (const c of parseYouTubeCandidates(html)) {
        if (!candidateMap.has(c.id)) candidateMap.set(c.id, c);
      }
    }

    const scored = Array.from(candidateMap.values())
      .map((candidate) => ({ candidate, eval: scoreVideoCandidate(candidate, opts) }))
      .filter((item) => item.eval.accepted)
      .sort((a, b) => b.eval.score - a.eval.score);

    const lessonContext = `${opts.lessonTitle || ''} ${opts.query}`;
    const rule = opts.langKey ? VIDEO_LANGUAGE_RULES[opts.langKey] : undefined;

    for (const item of scored.slice(0, 10)) {
      const meta = await isEmbeddableYouTube(item.candidate.id);
      if (!meta) continue;
      // Re-verify canonical title & author returned by YouTube oEmbed
      if (isBlockedVideo(meta.title, meta.author, lessonContext, opts.kind)) continue;
      if (rule && (!rule.require.test(meta.title) || rule.reject.test(meta.title))) continue;
      const verifiedTrust = matchTrustedChannel(meta.author || item.candidate.author, meta.title, opts.kind);
      return {
        youtubeId: item.candidate.id,
        title: meta.title,
        author: meta.author || item.candidate.author,
        publishedText: item.candidate.publishedText,
        durationText: item.candidate.durationText,
        trustedChannel: Boolean(verifiedTrust),
        trustedLabel: verifiedTrust?.label,
      };
    }

    return null;
  } catch {
    return null;
  }
}

// ─── Ministry textbooks sync (Primary / Preparatory / all terms) ───────────────
const MINISTRY_CACHE_FILE = path.join(os.tmpdir(), 'fahhemny-ministry-books.json');
const MINISTRY_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const MINISTRY_SOURCES = [
  { stage: 'primary', url: 'https://studentbooks.moe.gov.eg/books/Books-Primary/books.json' },
  { stage: 'preparatory', url: 'https://studentbooks.moe.gov.eg/books/Books-Preparatory/books.json' },
];

interface MinistryBookRow {
  id: string;
  stage: 'primary' | 'preparatory';
  grade: number;
  term: 1 | 2;
  subject: string;
  titleAr: string;
  titleEn: string;
  url: string;
}

const MINISTRY_GRADE_MAP: Record<string, number> = {
  'الصف الأول الابتدائي': 1,
  'الصف الثانى الابتدائي': 2,
  'الصف الثاني الابتدائي': 2,
  'الصف الثالث الابتدائي': 3,
  'الصف الرابع الابتدائي': 4,
  'الصف الخامس الابتدائي': 5,
  'الصف السادس الابتدائي': 6,
  'الصف الأول الإعدادي': 7,
  'الصف الأول الاعدادي': 7,
  'الصف الثاني الإعدادي': 8,
  'الصف الثاني الاعدادي': 8,
  'الصف الثالث الإعدادي': 9,
  'الصف الثالث الاعدادي': 9,
};

const MINISTRY_SUBJECT_AR: Record<string, string> = {
  arabic: 'اللغة العربية',
  english: 'اللغة الإنجليزية',
  math: 'الرياضيات',
  science: 'العلوم',
  social_studies: 'الدراسات الاجتماعية',
};

const MINISTRY_SUBJECT_EN: Record<string, string> = {
  arabic: 'Arabic',
  english: 'English',
  math: 'Mathematics',
  science: 'Science',
  social_studies: 'Social Studies',
};

const MINISTRY_GRADE_AR: Record<number, string> = {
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

function ministrySubjectOf(name: string): string | null {
  if (name.includes('الرياضيات')) return 'math';
  if (name.includes('الإنجليزية') || name.includes('الانجليزية')) return 'english';
  if (name.includes('العلوم')) return 'science';
  if (name.includes('الاجتماعية')) return 'social_studies';
  if (name.includes('العربية')) return 'arabic';
  return null;
}

function readMinistryBookCache(): { books: MinistryBookRow[]; updatedAt: number } | null {
  try {
    if (!fs.existsSync(MINISTRY_CACHE_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(MINISTRY_CACHE_FILE, 'utf8')) as {
      books?: MinistryBookRow[];
      updatedAt?: number;
    };
    if (!Array.isArray(parsed.books) || typeof parsed.updatedAt !== 'number') return null;
    return { books: parsed.books, updatedAt: parsed.updatedAt };
  } catch {
    return null;
  }
}

function writeMinistryBookCache(payload: { books: MinistryBookRow[]; updatedAt: number }) {
  try {
    fs.writeFileSync(MINISTRY_CACHE_FILE, JSON.stringify(payload), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

async function fetchMinistryBooks(): Promise<MinistryBookRow[]> {
  const rows = new Map<string, MinistryBookRow>();
  for (const source of MINISTRY_SOURCES) {
    try {
      const res = await fetch(source.url, {
        headers: { 'User-Agent': YOUTUBE_UA },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const raw = (await res.json()) as Array<{
        grade?: string;
        term?: string;
        subject?: string;
        type?: string;
        link?: string;
      }>;
      if (!Array.isArray(raw)) continue;
      for (const item of raw) {
        const grade = MINISTRY_GRADE_MAP[String(item.grade || '').trim()];
        const subject = ministrySubjectOf(String(item.subject || ''));
        const url = String(item.link || '').trim();
        if (!grade || !subject || !/^https:\/\//.test(url)) continue;
        const term = /الثانى|الثاني/.test(String(item.term || '')) ? 2 : 1;
        const stage: 'primary' | 'preparatory' = grade <= 6 ? 'primary' : 'preparatory';
        rows.set(`moe_${subject}_g${grade}_t${term}`, {
          id: `moe_${subject}_g${grade}_t${term}`,
          stage,
          grade,
          term,
          subject,
          titleAr: `${MINISTRY_SUBJECT_AR[subject]} — ${MINISTRY_GRADE_AR[grade]} — الفصل الدراسي ${
            term === 1 ? 'الأول' : 'الثاني'
          }`,
          titleEn: `${MINISTRY_SUBJECT_EN[subject]} — Grade ${grade} — Term ${term}`,
          url,
        });
      }
    } catch {
      // جرّب المصدر التالي وكمّل بالكاش لو موجود
    }
  }
  return Array.from(rows.values()).sort((a, b) => a.grade - b.grade || a.term - b.term || a.subject.localeCompare(b.subject));
}

export async function createFahhemnyApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (process.env.VERCEL) {
      next();
      return;
    }
    let alreadyParsedBody: unknown = null;
    try {
      alreadyParsedBody = req.body;
    } catch {
      alreadyParsedBody = null;
    }
    if (alreadyParsedBody && typeof alreadyParsedBody === 'object') {
      next();
      return;
    }
    express.json({ limit: '7mb' })(req, res, next);
  });

  // Health & provider configuration status (never exposes secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    const emailConfigured = Boolean(
      process.env.RESEND_API_KEY?.trim() ||
      (process.env.GMAIL_SMTP_USER?.trim() && process.env.GMAIL_SMTP_APP_PASSWORD?.trim()),
    );
    const adminPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim() || claimedAdminCredential);
    res.json({
      ok: true,
      aiConfigured,
      emailConfigured,
      adminPasscodeConfigured,
    });
  });

  // Public runtime curriculum additions published via /admin
  app.get('/api/curriculum', (_req: Request, res: Response) => {
    res.json(readRuntimeCurriculum());
  });

  // Issue an admin session token for a verified Firebase (Google) admin without a passcode.
  app.post('/api/admin/firebase-session', adminAuthRateLimiter, async (req: Request, res: Response) => {
    const ADMIN_BOOTSTRAP_EMAIL = 'mk1104239@gmail.com';
    const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID?.trim() || 'fahimny';
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
    if (!idToken) {
      return res.status(400).json({ error: 'Missing Firebase ID token.', errorEn: 'Missing Firebase ID token.' });
    }
    try {
      const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!verifyRes.ok) {
        return res.status(401).json({ error: 'Invalid Firebase session.', errorEn: 'Invalid Firebase session.' });
      }
      const claims = (await verifyRes.json()) as Record<string, string>;
      if (
        claims.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
        (claims.aud && claims.aud !== FIREBASE_PROJECT_ID)
      ) {
        return res.status(401).json({ error: 'Invalid token issuer.', errorEn: 'Invalid token issuer.' });
      }
      if (claims.email_verified !== 'true') {
        return res.status(401).json({ error: 'Email not verified.', errorEn: 'Email not verified.' });
      }
      const now = Math.floor(Date.now() / 1000);
      if (Number(claims.exp || 0) <= now) {
        return res.status(401).json({ error: 'Expired Firebase session.', errorEn: 'Expired Firebase session.' });
      }
      const uid = claims.sub || '';
      const email = (claims.email || '').toLowerCase();
      let isAdmin = email === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
      if (!isAdmin && uid) {
        try {
          const fsRes = await fetch(
            `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/admins/${encodeURIComponent(uid)}`,
            {
              headers: { Authorization: `Bearer ${idToken}` },
              signal: AbortSignal.timeout(8000),
            },
          );
          if (fsRes.ok) isAdmin = true;
        } catch {
          // Ignore Firestore lookup failure
        }
      }
      if (!isAdmin) {
        return res.status(403).json({ error: 'Not an admin account.', errorEn: 'Not an admin account.' });
      }
      const token = signAdminBearerToken();
      return res.json({ ok: true, token, expiresInSeconds: Math.floor(ADMIN_TOKEN_TTL_MS / 1000) });
    } catch {
      return res.status(500).json({ error: 'تعذر التحقق من جلسة Firebase.', errorEn: 'Could not verify Firebase session.' });
    }
  });

  // Dedicated /admin portal authentication status
  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    res.json({
      envPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      bootstrapClaimed: Boolean(claimedAdminCredential),
    });
  });

  // First-run admin passcode setup (locked once ADMIN_PASSCODE env is set or already claimed)
  app.post('/api/admin/bootstrap', adminAuthRateLimiter, (req: Request, res: Response) => {
    if (process.env.ADMIN_PASSCODE?.trim() || claimedAdminCredential) {
      return res.status(409).json({
        error: 'تم إعداد كلمة مرور الإدارة بالفعل. استخدم نموذج تسجيل الدخول.',
        errorEn: 'Admin passcode is already configured. Please sign in.',
      });
    }
    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (rawPass.length < 4 || rawPass.length > 64) {
      return res.status(400).json({
        error: 'يجب أن تتكون كلمة مرور الإدارة من 4 إلى 64 حرفاً أو رقماً.',
        errorEn: 'Admin passcode must be between 4 and 64 characters.',
      });
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(rawPass, salt, 64).toString('hex');
    claimedAdminCredential = { salt, hashHex };
    saveClaimedAdminCredential(claimedAdminCredential);
    const token = signAdminBearerToken();
    return res.json({ ok: true, token, expiresInSeconds: Math.floor(ADMIN_TOKEN_TTL_MS / 1000) });
  });

  // Dedicated /admin passcode login
  app.post('/api/admin/login', adminAuthRateLimiter, (req: Request, res: Response) => {
    if (!process.env.ADMIN_PASSCODE?.trim() && !claimedAdminCredential && !sessionPasscodeOverride) {
      return res.status(409).json({
        code: 'bootstrap_required',
        error: 'يرجى تعيين كلمة مرور الإدارة لأول مرة أولاً.',
        errorEn: 'First-run admin passcode setup required.',
      });
    }
    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!rawPass || !verifyAdminPasscode(rawPass)) {
      return res.status(401).json({
        error: 'كلمة مرور الإدارة غير صحيحة.',
        errorEn: 'Invalid admin passcode.',
      });
    }
    const token = signAdminBearerToken();
    return res.json({ ok: true, token, expiresInSeconds: Math.floor(ADMIN_TOKEN_TTL_MS / 1000) });
  });

  // Change /admin passcode (requires active admin session + verified current passcode)
  app.post('/api/admin/change-passcode', requireAdminAuth, adminAuthRateLimiter, (req: Request, res: Response) => {
    const currentPass = typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
    const newPass = typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';

    if (!currentPass || !verifyAdminPasscode(currentPass)) {
      return res.status(401).json({
        error: 'كلمة المرور الحالية غير صحيحة.',
        errorEn: 'Current admin passcode is incorrect.',
      });
    }
    if (newPass.length < 4 || newPass.length > 64) {
      return res.status(400).json({
        error: 'يجب أن تتكون كلمة المرور الجديدة من 4 إلى 64 حرفاً أو رقماً.',
        errorEn: 'New passcode must be between 4 and 64 characters.',
      });
    }
    if (newPass === currentPass) {
      return res.status(400).json({
        error: 'اختر كلمة مرور جديدة مختلفة عن الكلمة الحالية.',
        errorEn: 'New passcode must differ from the current passcode.',
      });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(newPass, salt, 64).toString('hex');
    const nextCred: ScryptCredential = { salt, hashHex };
    const hasEnvPass = Boolean(process.env.ADMIN_PASSCODE?.trim());
    if (hasEnvPass) {
      sessionPasscodeOverride = nextCred;
    } else {
      claimedAdminCredential = nextCred;
      saveClaimedAdminCredential(nextCred);
    }

    const token = signAdminBearerToken();
    return res.json({
      ok: true,
      token,
      envOverrideNotice: hasEnvPass,
      expiresInSeconds: Math.floor(ADMIN_TOKEN_TTL_MS / 1000),
    });
  });

  // Admin: Add academic year
  app.post('/api/admin/years', requireAdminAuth, (req: Request, res: Response) => {
    const year = typeof req.body?.year === 'string' ? req.body.year.trim() : '';
    const yearMatch = /^(20[2-3][0-9])-(20[2-3][0-9])$/.exec(year);
    if (!yearMatch || Number(yearMatch[2]) !== Number(yearMatch[1]) + 1) {
      return res.status(400).json({
        error: 'أدخل سنة دراسية بصيغة صحيحة مثل 2027-2028.',
        errorEn: 'Invalid academic year format (expected consecutive YYYY-YYYY).',
      });
    }
    const store = readRuntimeCurriculum();
    store.academicYears = Array.from(new Set([year, ...store.academicYears]));
    writeRuntimeCurriculum(store);
    return res.json({ ok: true, academicYears: store.academicYears });
  });

  // Admin: Publish or update a curriculum lesson
  app.post('/api/admin/lessons', requireAdminAuth, (req: Request, res: Response) => {
    const lesson = req.body?.lesson as Record<string, unknown> | undefined;
    if (!lesson || typeof lesson !== 'object') {
      return res.status(400).json({ error: 'Invalid lesson payload.' });
    }
    const id = typeof lesson.id === 'string' ? lesson.id.trim() : '';
    const titleAr = typeof lesson.titleAr === 'string' ? lesson.titleAr.trim() : '';
    const academicYear = typeof lesson.academicYear === 'string' ? lesson.academicYear.trim() : '';
    const validStages = new Set(['primary', 'preparatory']);
    const validSubjects = new Set(['science', 'social_studies', 'arabic', 'english', 'math', 'programming']);
    const validStatuses = new Set(['draft', 'needs_verification', 'verified', 'outdated', 'archived']);
    const gradeNum = Number(lesson.grade);
    const termNum = Number(lesson.term);
    const isProgramming = String(lesson.subject) === 'programming';
    const minGrade = isProgramming ? 0 : 1;
    const rawYoutubeId = lesson.youtubeId;
    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(id) ||
      !titleAr ||
      titleAr.length > 160 ||
      !/^20[2-3][0-9]-20[2-3][0-9]$/.test(academicYear) ||
      (lesson.stage !== undefined && !validStages.has(String(lesson.stage))) ||
      (lesson.grade !== undefined && (!Number.isInteger(gradeNum) || gradeNum < minGrade || gradeNum > 9)) ||
      (lesson.term !== undefined && termNum !== 1 && termNum !== 2) ||
      (lesson.subject !== undefined && !validSubjects.has(String(lesson.subject))) ||
      (lesson.verificationStatus !== undefined && !validStatuses.has(String(lesson.verificationStatus))) ||
      (rawYoutubeId !== undefined && rawYoutubeId !== '' && !YOUTUBE_ID_RE.test(String(rawYoutubeId)))
    ) {
      return res.status(400).json({ error: 'Missing or invalid required lesson fields.' });
    }
    const store = readRuntimeCurriculum();
    const idx = store.lessons.findIndex((item) => item?.id === id);
    if (idx >= 0) {
      store.lessons[idx] = lesson;
    } else {
      store.lessons.unshift(lesson);
    }
    store.academicYears = Array.from(new Set([academicYear, ...store.academicYears]));
    writeRuntimeCurriculum(store);
    return res.json({ ok: true, lesson });
  });

  // Admin: Download complete clean project archive (.zip, excludes secrets/node_modules/dist)
  app.get('/api/admin/export-project', requireAdminAuth, (_req: Request, res: Response) => {
    try {
      const zipBuffer = buildProjectZipBuffer(__dirname);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="fahhemny-project.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch (err) {
      console.error('Project export error:', err instanceof Error ? err.message : 'unknown error');
      res.status(500).json({
        error: 'تعذر تجهيز ملف المشروع المضغوط حالياً.',
        errorEn: 'Could not generate project ZIP archive.',
      });
    }
  });

  // Email OTP sign-in
  const inFlightOtpEmails = new Set<string>();
  app.post('/api/auth/email/send-otp', otpRateLimiter, async (req: Request, res: Response) => {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const gmailUser = process.env.GMAIL_SMTP_USER?.replace(/[\r\n]/g, '').trim();
    const gmailAppPassword = process.env.GMAIL_SMTP_APP_PASSWORD?.trim();
    if (!resendKey && (!gmailUser || !gmailAppPassword)) {
      return res.status(503).json({
        error: 'لم يتم ضبط مزود إرسال البريد في إعدادات الأسرار (Secrets) على الخادم بعد.',
        errorEn: 'No transactional email provider is configured in server Secrets yet.',
      });
    }
    const email = normalizeValidEmail(req.body?.email);
    const lang: 'ar' | 'en' = req.body?.language === 'en' ? 'en' : 'ar';
    if (!email) {
      return res.status(400).json({
        error: 'يرجى إدخال بريد إلكتروني صحيح.',
        errorEn: 'Please enter a valid email address.',
      });
    }
    const now = Date.now();
    const existing = otpStore.get(email);
    if (inFlightOtpEmails.has(email) || (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS)) {
      const waitSec = existing ? Math.max(1, Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000)) : 5;
      return res.status(429).json({
        error: `يرجى الانتظار ${waitSec} ثانية قبل طلب رمز جديد.`,
        errorEn: `Please wait ${waitSec}s before requesting another code.`,
      });
    }
    inFlightOtpEmails.add(email);
    const code = crypto.randomInt(100000, 1000000).toString();
    const rawFrom = (process.env.EMAIL_FROM || 'فهمني <onboarding@resend.dev>').replace(/[\r\n]/g, '').trim();
    try {
      if (gmailUser && gmailAppPassword) {
        const smtp = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: gmailUser, pass: gmailAppPassword.replace(/\s/g, '') },
        });
        await smtp.sendMail({
          from: `فهمني — Fahhemny <${gmailUser}>`,
          to: email,
          subject: lang === 'ar' ? 'رمز التحقق للدخول إلى فهمني' : 'Your Fahhemny Verification Code',
          text: lang === 'ar'
            ? `مرحباً بك في فهمني!\nرمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق. لا تشارك هذا الرمز مع أي شخص.`
            : `Welcome to Fahhemny!\nYour verification code is: ${code}\nValid for 10 minutes. Do not share this code with anyone.`,
          html: `<div dir="rtl" style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;"><h2 style="color:#0f766e;">فهمني — Fahhemny</h2><p>استخدم رمز التحقق التالي للدخول:</p><div style="font-size:28px;font-weight:bold;letter-spacing:6px;background:#f0fdfa;color:#0f766e;padding:14px 20px;border-radius:10px;text-align:center;">${code}</div><p style="color:#64748b;font-size:12px;">الرمز صالح لمدة 10 دقائق فقط.</p></div>`,
        });
      } else {
        const resendResp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            from: rawFrom,
            to: [email],
            subject: lang === 'ar' ? 'رمز التحقق للدخول إلى فهمني' : 'Your Fahhemny Verification Code',
            text: lang === 'ar'
              ? `مرحباً بك في فهمني!\nرمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق. لا تشارك هذا الرمز مع أي شخص.`
              : `Welcome to Fahhemny!\nYour verification code is: ${code}\nValid for 10 minutes. Do not share this code with anyone.`,
            html: `<div dir="rtl" style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;"><h2 style="color:#0f766e;">فهمني — Fahhemny</h2><p>استخدم رمز التحقق التالي للدخول:</p><div style="font-size:28px;font-weight:bold;letter-spacing:6px;background:#f0fdfa;color:#0f766e;padding:14px 20px;border-radius:10px;text-align:center;">${code}</div><p style="color:#64748b;font-size:12px;">الرمز صالح لمدة 10 دقائق فقط.</p></div>`,
          }),
        });
        if (!resendResp.ok) {
          const resendBody = await resendResp.json().catch(() => ({})) as { message?: string };
          return res.status(502).json({
            error: resendBody.message
              ? `تعذر إرسال البريد عبر Resend: ${resendBody.message}`
              : 'تعذر إرسال رمز التحقق عبر مزود البريد حالياً.',
            errorEn: resendBody.message
              ? `Resend rejected email delivery: ${resendBody.message}`
              : 'Email provider rejected the delivery request.',
          });
        }
      }
      otpStore.set(email, {
        codeHash: hashOtp(email, code),
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
      });
      return res.json({ ok: true, email, expiresInSeconds: 600 });
    } catch (error) {
      console.error('Email OTP delivery failed:', error instanceof Error ? error.message : 'network error');
      return res.status(502).json({
        error: 'تعذر الاتصال بخدمة إرسال البريد الإلكتروني حالياً.',
        errorEn: 'Could not reach transactional email provider.',
      });
    } finally {
      inFlightOtpEmails.delete(email);
    }
  });

  app.post('/api/auth/email/verify-otp', otpRateLimiter, (req: Request, res: Response) => {
    const email = normalizeValidEmail(req.body?.email);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!email || !/^\d{6}$/.test(code)) {
      return res.status(400).json({
        error: 'أدخل البريد الإلكتروني ورمز التحقق المكون من 6 أرقام.',
        errorEn: 'Enter your email and the 6-digit verification code.',
      });
    }
    const record = otpStore.get(email);
    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(email);
      return res.status(400).json({
        error: 'انتهت صلاحية الرمز أو لم يتم إرساله بعد. اطلب رمزاً جديداً.',
        errorEn: 'Verification code expired or not found. Request a new code.',
      });
    }
    record.attempts += 1;
    if (record.attempts > OTP_MAX_ATTEMPTS) {
      otpStore.delete(email);
      return res.status(429).json({
        error: 'تم استنفاد محاولات الإدخال الخاطئ. يرجى طلب رمز جديد.',
        errorEn: 'Too many invalid attempts. Please request a new code.',
      });
    }
    const expected = record.codeHash;
    const actual = hashOtp(email, code);
    if (!crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'))) {
      if (record.attempts >= OTP_MAX_ATTEMPTS) {
        otpStore.delete(email);
      }
      return res.status(400).json({
        error: 'رمز التحقق غير صحيح. راجع بريدك وحاول مرة أخرى.',
        errorEn: 'Incorrect verification code. Please check your email and try again.',
      });
    }
    otpStore.delete(email);
    return res.json({
      ok: true,
      verified: true,
      email,
      sessionToken: signEmailSessionToken(email),
      firebasePassword: deriveFirebaseEmailPassword(email),
    });
  });

  // 1. Step-by-step AI lesson explanation action
  app.post('/api/ai/explain', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'خدمة الشرح الذكي غير مفعلة حالياً لأن مفتاح الذكاء الاصطناعي غير مضبوط على الخادم.',
        errorEn: 'AI explanation is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
    }

    const { action, sectionTitle, sectionContent, lessonTitle, subject, grade, stage, track, language, objectives } = req.body ?? {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    const rawGrade = Number(grade);
    const numericGrade = Number.isFinite(rawGrade) ? Math.max(0, Math.min(9, Math.round(rawGrade))) : 4;

    if (!isNonEmptyString(sectionContent, 3000) || !isNonEmptyString(lessonTitle, 200)) {
      return res.status(400).json({ error: 'Invalid lesson section payload.' });
    }

    const actionPrompts: Record<string, { ar: string; en: string }> = {
      simpler: {
        ar: 'اشرح هذه الفكرة بطريقة أبسط بكثير وبخطوات قصيرة وهادئة تناسب عمري:',
        en: 'Explain this idea in a much simpler way using calm, short steps for my grade:',
      },
      example: {
        ar: 'أعطني مثالاً جديداً ومختلفاً من حياتي اليومية في مصر يوضح هذه الفكرة:',
        en: 'Give me a fresh everyday example from daily life that illustrates this idea:',
      },
      summarize: {
        ar: 'لخّص هذا الجزء في 3 نقاط واضحة ومباشرة بدون تطويل:',
        en: 'Summarize this part into 3 clear, concise bullet points:',
      },
      another_way: {
        ar: 'لم أفهم هذه النقطة جيداً. اشرحها لي بأسلوب وتشبيه مختلف تماماً دون تكرار نفس الجمل:',
        en: 'I did not fully understand this part. Explain it using a completely different angle and analogy without repeating the same phrasing:',
      },
    };

    const chosen = actionPrompts[String(action)] || actionPrompts.simpler;
    const prompt = `${chosen[lang]}\n\n${sectionTitle ? `Section: ${sectionTitle}\n` : ''}${sectionContent}\n\n${
      lang === 'ar'
        ? 'اختم بجملة لطيفة تذكرني بمراجعة الكتاب المدرسي أو سؤال المعلم عند الحاجة.'
        : 'End with a gentle reminder to verify key facts with the textbook or teacher.'
    }`;

    try {
      const response = await generateTutorContent(ai, {
        contents: prompt,
        config: {
          systemInstruction: buildTutorSystemInstruction({
            language: lang,
            grade: numericGrade,
            stage: stage === 'preparatory' ? 'preparatory' : 'primary',
            track: track === 'languages' ? 'languages' : 'arabic',
            lessonTitle,
            subject: typeof subject === 'string' ? subject : undefined,
            objectives: Array.isArray(objectives) ? objectives.slice(0, 6).map(String) : undefined,
          }),
        },
      });
      res.json({ text: response.text || '' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown Gemini API error';
      console.error('AI explain error:', message);
      res.status(getAiFailureStatus(err)).json({
        error: 'تعذر الحصول على شرح إضافي حالياً. يمكنك مراجعة محتوى الدرس والمحاولة مرة أخرى.',
        errorEn: 'Could not reach the AI service right now. Please try again shortly.',
      });
    }
  });

  // 2. Contextual AI Tutor Chat (with optional validated image)
  app.post('/api/ai/chat', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'المعلم المساعد غير متاح حالياً لأن مفتاح الذكاء الاصطناعي غير مضبوط على الخادم.',
        errorEn: 'AI Tutor is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
    }

    const { message, history, lessonTitle, subject, grade, stage, track, language, image } = req.body ?? {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    const rawGrade = Number(grade);
    const numericGrade = Number.isFinite(rawGrade) ? Math.max(0, Math.min(9, Math.round(rawGrade))) : 4;

    if (!isNonEmptyString(message, MAX_TEXT_LENGTH)) {
      return res.status(400).json({ error: 'Message must be 1–2000 characters.' });
    }

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (image && typeof image === 'object') {
      const { mimeType, data } = image as { mimeType?: string; data?: string };
      if (!mimeType || !ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        return res.status(400).json({
          error: 'نوع الصورة غير مدعوم. الرجاء رفع صورة PNG أو JPG أو WebP فقط.',
          errorEn: 'Unsupported image type. Please upload PNG, JPG, or WebP.',
        });
      }
      if (
        typeof data !== 'string' ||
        data.length === 0 ||
        data.length > MAX_BASE64_LENGTH ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(data)
      ) {
        return res.status(400).json({
          error: 'حجم أو صيغة الصورة غير صالحة. الحد الأقصى المسموح هو 4 ميجابايت.',
          errorEn: 'Image is invalid or too large. Maximum allowed size is 4 MB.',
        });
      }
      parts.push({ inlineData: { mimeType, data } });
    }

    const historySummary = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m: { role?: string; content?: string }) =>
            `${m?.role === 'assistant' ? 'Tutor' : 'Student'}: ${String(m?.content || '').slice(0, 500)}`,
          )
          .join('\n')
      : '';

    const fullText = historySummary
      ? `Previous conversation:\n${historySummary}\n\nCurrent student message: ${message}`
      : message;
    parts.push({ text: fullText });

    try {
      const response = await generateTutorContent(ai, {
        contents: { parts },
        config: {
          systemInstruction: buildTutorSystemInstruction({
            language: lang,
            grade: numericGrade,
            stage: stage === 'preparatory' ? 'preparatory' : 'primary',
            track: track === 'languages' ? 'languages' : 'arabic',
            lessonTitle: typeof lessonTitle === 'string' ? lessonTitle.slice(0, 200) : undefined,
            subject: typeof subject === 'string' ? subject.slice(0, 60) : undefined,
          }),
        },
      });
      res.json({ reply: response.text || '' });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error('AI chat error:', errMsg);
      res.status(getAiFailureStatus(err)).json({
        error: 'تعذر الرد حالياً من خدمة الذكاء الاصطناعي. يرجى المحاولة بعد قليل.',
        errorEn: 'Failed to get a response from the AI service. Please try again.',
      });
    }
  });

  // 3. Homework Image Review (structured JSON feedback)
  app.post('/api/ai/homework-review', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'مراجعة صور الواجبات غير متاحة حالياً لأن مفتاح الذكاء الاصطناعي غير مضبوط.',
        errorEn: 'Homework image review is unavailable because GEMINI_API_KEY is not configured.',
      });
    }

    const { image, notes, subject, grade, stage, language } = req.body ?? {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    const rawGrade = Number(grade);
    const numericGrade = Number.isFinite(rawGrade) ? Math.max(0, Math.min(9, Math.round(rawGrade))) : 4;

    if (!image || typeof image !== 'object') {
      return res.status(400).json({ error: 'Homework image is required.' });
    }

    const { mimeType, data } = image as { mimeType?: string; data?: string };
    if (!mimeType || !ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({
        error: 'نوع الملف غير مدعوم. الرجاء استخدام PNG أو JPG أو WebP.',
        errorEn: 'Unsupported file type. Use PNG, JPG, or WebP.',
      });
    }
    if (
      typeof data !== 'string' ||
      data.length === 0 ||
      data.length > MAX_BASE64_LENGTH ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(data)
    ) {
      return res.status(400).json({
        error: 'حجم أو صيغة الصورة غير صالحة (الحد الأقصى 4 ميجابايت).',
        errorEn: 'Image is invalid or exceeds maximum size (4 MB).',
      });
    }

    const prompt = lang === 'ar'
      ? `راجع صورة الواجب المدرسي المرفقة لمادة (${subject || 'عام'}) للصف (${numericGrade}).
ملاحظة الطالب: ${typeof notes === 'string' ? notes.slice(0, 500) : 'لا توجد'}.
قواعد صارمة:
1. إذا كان الخط أو الصورة غير واضحة أو ضبابية، اجعل readability = "unclear" واطلب بلطف صورة أوضح دون تخمين.
2. لا تعتبر أي إجابة غير مؤكدة خاطئة بصمت؛ وضّح الجزء غير الواضح.
3. اشرح التصحيح أو التوجيه خطوة بخطوة بأسلوب مشجع يساعد الطالب على الفهم لا مجرد نسخ الحل.`
      : `Review the attached homework image for subject (${subject || 'General'}) at grade ${numericGrade}.
Student note: ${typeof notes === 'string' ? notes.slice(0, 500) : 'None'}.
Strict rules:
1. If handwriting or image is blurry/unreadable, set readability to "unclear" and gently ask for a clearer photo without guessing.
2. Do not silently mark uncertain answers wrong; explain what is unclear.
3. Explain feedback step by step in a supportive way so the student understands the solution.`;

    try {
      const response = await generateTutorContent(ai, {
        contents: {
          parts: [
            { inlineData: { mimeType, data } },
            { text: prompt },
          ],
        },
        config: {
          systemInstruction: buildTutorSystemInstruction({
            language: lang,
            grade: numericGrade,
            stage: stage === 'preparatory' ? 'preparatory' : 'primary',
            subject: typeof subject === 'string' ? subject : undefined,
          }),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readability: {
                type: Type.STRING,
                description: 'Either "clear" if readable, or "unclear" if blurry or unreadable.',
              },
              stepByStepFeedback: {
                type: Type.STRING,
                description: 'Supportive step-by-step review in the requested language.',
              },
              encouragement: {
                type: Type.STRING,
                description: 'Gentle encouraging closing note.',
              },
              nextTip: {
                type: Type.STRING,
                description: 'Short tip to review in textbook or ask teacher.',
              },
            },
            required: ['readability', 'stepByStepFeedback', 'encouragement', 'nextTip'],
          },
        },
      });

      const raw = (response.text || '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error('AI homework review error:', errMsg);
      res.status(getAiFailureStatus(err)).json({
        error: 'تعذر تحليل صورة الواجب حالياً. يرجى المحاولة مرة أخرى لاحقاً.',
        errorEn: 'Could not analyze homework image right now. Please try again later.',
      });
    }
  });

  // 4. Generate extra practice questions for a lesson
  app.post('/api/ai/practice', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'توليد الأسئلة الإضافية غير متاح حالياً لأن مفتاح الذكاء الاصطناعي غير مضبوط.',
        errorEn: 'AI practice generation is unavailable because GEMINI_API_KEY is not configured.',
      });
    }

    const { lessonTitle, subject, grade, stage, track, language, summary } = req.body ?? {};
    const lang: 'ar' | 'en' = language === 'en' ? 'en' : 'ar';
    const rawGrade = Number(grade);
    const numericGrade = Number.isFinite(rawGrade) ? Math.max(0, Math.min(9, Math.round(rawGrade))) : 4;

    if (!isNonEmptyString(lessonTitle, 200)) {
      return res.status(400).json({ error: 'Lesson title is required.' });
    }

    const prompt = lang === 'ar'
      ? `أنشئ سؤالين اختيار من متعدد (بأربعة اختيارات) مبنيين على درس "${lessonTitle}" للصف ${numericGrade} مع شرح الإجابة الصحيحة بلطف. ملخص الدرس: ${String(summary || '').slice(0, 800)}`
      : `Create 2 multiple-choice practice questions (4 options each) based on the lesson "${lessonTitle}" for grade ${numericGrade}, with supportive explanations. Summary: ${String(summary || '').slice(0, 800)}`;

    try {
      const response = await generateTutorContent(ai, {
        contents: prompt,
        config: {
          systemInstruction: buildTutorSystemInstruction({
            language: lang,
            grade: numericGrade,
            stage: stage === 'preparatory' ? 'preparatory' : 'primary',
            track: track === 'languages' ? 'languages' : 'arabic',
            lessonTitle,
            subject: typeof subject === 'string' ? subject.slice(0, 60) : undefined,
          }),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
      });
      const parsed = JSON.parse((response.text || '[]').trim());
      const sanitized = Array.isArray(parsed)
        ? parsed
            .filter(
              (item): item is { question: string; options: string[]; correctIndex: number; explanation: string } =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof item.question === 'string' &&
                Array.isArray(item.options) &&
                item.options.length >= 2 &&
                item.options.every((opt: unknown) => typeof opt === 'string') &&
                Number.isInteger(item.correctIndex) &&
                item.correctIndex >= 0 &&
                item.correctIndex < item.options.length,
            )
            .slice(0, 6)
        : [];
      res.json({ questions: sanitized });
    } catch (err: unknown) {
      console.error('AI practice error:', err);
      res.status(getAiFailureStatus(err)).json({
        error: 'تعذر إنشاء أسئلة إضافية حالياً.',
        errorEn: 'Could not generate extra practice questions right now.',
      });
    }
  });

  // Return JSON 404 for unknown /api/* paths so SPA fallback never masks API issues
  /**
   * مزامنة كتب الوزارة الرسمية (Primary/Preparatory) من مكتبة الوزارة،
   * فالكتب الجديدة (زي الترم الثاني) بتظهر في الموقع لوحدها أول ما تنشر.
   */
  app.get('/api/ministry/books', async (_req: Request, res: Response) => {
    const cache = readMinistryBookCache();
    if (cache && Date.now() - cache.updatedAt < MINISTRY_CACHE_TTL_MS) {
      return res.json({ ok: true, cached: true, ...cache });
    }
    const books = await fetchMinistryBooks();
    if (books.length === 0) {
      if (cache) return res.json({ ok: true, cached: true, stale: true, ...cache });
      return res.status(502).json({
        error: 'مقدرناش نحدّث كتب الوزارة دلوقتي.',
        errorEn: 'Could not refresh the ministry book list right now.',
      });
    }
    const payload = { books, updatedAt: Date.now() };
    writeMinistryBookCache(payload);
    return res.json({ ok: true, cached: false, ...payload });
  });

  /**
   * فيديو شرح الدرس تلقائياً: بيدور على يوتيوب لو الدرس ملوش فيديو،
   * وبيحفظ النتيجة في كاش محلي. بعد أسبوع (أو بطلب refresh=1) بيجدد البحث،
   * فلو فيديو أحدث/أصح نزل للدرس بيتحدث في الموقع لوحده.
   */
  app.get('/api/lessons/video', lessonVideoRateLimiter, async (req: Request, res: Response) => {
    const key = String(req.query.key || '').trim().slice(0, 140);
    const query = String(req.query.q || '').trim().slice(0, 200);
    const langKey = String(req.query.lang || '').trim().toLowerCase().slice(0, 20) || undefined;
    const rawKind = String(req.query.kind || '').trim().toLowerCase();
    const rawSubject = String(req.query.subject || '').trim().toLowerCase().slice(0, 32);
    const allowedSubjects = new Set(['science', 'math', 'arabic', 'english', 'social_studies', 'programming']);
    const subject = allowedSubjects.has(rawSubject) ? rawSubject : undefined;
    const kind: LessonVideoKind =
      rawKind === 'programming' || subject === 'programming' || Boolean(langKey && VIDEO_LANGUAGE_RULES[langKey])
        ? 'programming'
        : 'school';
    const rawGrade = Number(req.query.grade);
    const grade = Number.isInteger(rawGrade) && rawGrade >= 1 && rawGrade <= 9 ? rawGrade : undefined;
    const lessonTitle = String(req.query.title || '').trim().slice(0, 160) || undefined;
    const refresh = req.query.refresh === '1';

    if (!key || !query || UNSAFE_CACHE_KEYS.has(key)) {
      return res.status(400).json({ error: 'محتاج اسم الدرس للبحث.', errorEn: 'A valid lesson key and search query are required.' });
    }

    const cacheKey = `v${LESSON_VIDEO_CACHE_VERSION}:${key}`;
    const cache = readLessonVideoCache();
    const cached = Object.prototype.hasOwnProperty.call(cache, cacheKey) ? cache[cacheKey] : undefined;
    const langMatches = !langKey || cached?.langKey === langKey;
    const kindMatches = !cached?.kind || cached.kind === kind;
    const validCachedId = cached && YOUTUBE_ID_RE.test(cached.youtubeId);
    const fresh = validCachedId && langMatches && kindMatches && Date.now() - cached.resolvedAt < LESSON_VIDEO_TTL_MS;

    if (validCachedId && langMatches && kindMatches && cached.source === 'manual' && !refresh) {
      return res.json({ ok: true, ...cached, cached: true });
    }
    if (fresh && !refresh) {
      return res.json({ ok: true, ...cached, cached: true });
    }

    const found = await findLessonVideo({
      query,
      langKey,
      kind,
      subject,
      grade,
      lessonTitle,
    });
    if (!found) {
      if (validCachedId && langMatches && kindMatches) {
        return res.json({ ok: true, ...cached, cached: true, stale: true });
      }
      return res.status(502).json({
        error: 'مقدرتش ألاقي فيديو شرح موثوق ومطابق للدرس دلوقتي.',
        errorEn: 'No verified matching explanation video was found for this lesson right now.',
      });
    }

    const entry: LessonVideoEntry = {
      youtubeId: found.youtubeId,
      title: found.title,
      author: found.author,
      query,
      langKey,
      kind,
      subject,
      grade,
      publishedText: found.publishedText,
      durationText: found.durationText,
      trustedChannel: found.trustedChannel,
      trustedLabel: found.trustedLabel,
      cacheVersion: LESSON_VIDEO_CACHE_VERSION,
      resolvedAt: Date.now(),
      source: 'auto',
    };
    cache[cacheKey] = entry;
    saveLessonVideoCache();
    return res.json({ ok: true, ...entry, cached: false });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'مسار API غير موجود.',
      errorEn: 'API route not found.',
    });
  });

  // Frontend Vite / Static Production Serving
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  return app;
}

const isDirectServerEntry =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === __filename;

if (isDirectServerEntry) {
  createFahhemnyApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Fahhemny server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start Fahhemny server:', err);
      process.exit(1);
    });
}
