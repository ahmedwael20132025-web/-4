import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_ID = 'gemini-4-hydrogen';
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BASE64_LENGTH = 5_600_000; // ~4 MB binary image
const MAX_TEXT_LENGTH = 2000;

// Sliding-window IP rate limiter for AI endpoints
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX = 30;

// Email OTP store & rate limiter (in-memory, hashed with HMAC-SHA256)
const SESSION_HMAC_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const otpBuckets = new Map<string, number[]>();
const OTP_RATE_MAX = 8;
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 45 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const otpStore = new Map<
  string,
  { codeHash: string; expiresAt: number; attempts: number; lastSentAt: number }
>();

function otpRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (otpBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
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
  return crypto
    .createHmac('sha256', SESSION_HMAC_SECRET)
    .update(`${email}:${code}`)
    .digest('hex');
}

function signEmailSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, iat: Date.now(), nonce: crypto.randomBytes(8).toString('hex') }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_HMAC_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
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

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.aistudio', '.next', 'coverage']);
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
      if (SKIP_FILES.has(entry.name) || entry.name.endsWith('.log')) continue;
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
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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
    const whatsappConfigured = Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
    const adminPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim() || claimedAdminCredential);
    res.json({
      ok: true,
      aiConfigured,
      emailConfigured,
      whatsappConfigured,
      adminPasscodeConfigured,
    });
  });

  // Public runtime curriculum additions published via /admin
  app.get('/api/curriculum', (_req: Request, res: Response) => {
    res.json(readRuntimeCurriculum());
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
    if (!/^20[2-3][0-9]-20[2-3][0-9]$/.test(year)) {
      return res.status(400).json({
        error: 'أدخل سنة دراسية بصيغة صحيحة مثل 2027-2028.',
        errorEn: 'Invalid academic year format (expected YYYY-YYYY).',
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
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || !titleAr || !/^20[2-3][0-9]-20[2-3][0-9]$/.test(academicYear)) {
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

  // 0a. Send Email OTP via Gmail SMTP or Resend
  app.post('/api/auth/email/send-otp', otpRateLimiter, async (req: Request, res: Response) => {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const gmailUser = process.env.GMAIL_SMTP_USER?.trim();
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
    if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        error: `يرجى الانتظار ${waitSec} ثانية قبل طلب رمز جديد.`,
        errorEn: `Please wait ${waitSec}s before requesting another code.`,
      });
    }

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
          text:
            lang === 'ar'
              ? `مرحباً بك في فهمني!\nرمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق. لا تشارك هذا الرمز مع أي شخص.`
              : `Welcome to Fahhemny!\nYour verification code is: ${code}\nValid for 10 minutes. Do not share this code with anyone.`,
          html: `<div dir="rtl" style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
            <h2 style="color:#0f766e;margin-top:0;">فهمني — Fahhemny</h2>
            <p style="color:#334155;font-size:15px;">استخدم رمز التحقق التالي لتأكيد بريدك الإلكتروني والدخول:</p>
            <div style="font-size:28px;font-weight:bold;letter-spacing:6px;background:#f0fdfa;color:#0f766e;padding:14px 20px;border-radius:10px;text-align:center;margin:16px 0;">${code}</div>
            <p style="color:#64748b;font-size:12px;">الرمز صالح لمدة 10 دقائق فقط.</p>
          </div>`,
        });
      } else {
        const resendResp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: rawFrom,
            to: [email],
            subject: lang === 'ar' ? 'رمز التحقق للدخول إلى فهمني' : 'Your Fahhemny Verification Code',
            text:
              lang === 'ar'
                ? `مرحباً بك في فهمني!\nرمز التحقق الخاص بك هو: ${code}\nصالح لمدة 10 دقائق. لا تشارك هذا الرمز مع أي شخص.`
                : `Welcome to Fahhemny!\nYour verification code is: ${code}\nValid for 10 minutes. Do not share this code with anyone.`,
            html: `<div dir="rtl" style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="color:#0f766e;margin-top:0;">فهمني — Fahhemny</h2>
              <p style="color:#334155;font-size:15px;">استخدم رمز التحقق التالي لتأكيد بريدك الإلكتروني والدخول:</p>
              <div style="font-size:28px;font-weight:bold;letter-spacing:6px;background:#f0fdfa;color:#0f766e;padding:14px 20px;border-radius:10px;text-align:center;margin:16px 0;">${code}</div>
              <p style="color:#64748b;font-size:12px;">الرمز صالح لمدة 10 دقائق فقط.</p>
            </div>`,
          }),
        });
        if (!resendResp.ok) {
          let resendErrMsg = '';
          try {
            const errBody = (await resendResp.json()) as { message?: string };
            resendErrMsg = errBody?.message ? String(errBody.message) : '';
          } catch {
            resendErrMsg = '';
          }
          console.error('Resend API rejected email delivery with status:', resendResp.status);
          return res.status(502).json({
            error: resendErrMsg
              ? `تعذر إرسال البريد عبر Resend: ${resendErrMsg}`
              : 'تعذر إرسال رمز التحقق عبر مزود البريد حالياً.',
            errorEn: resendErrMsg
              ? `Resend rejected email delivery: ${resendErrMsg}`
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
    } catch (err) {
      console.error('Resend request failed:', err instanceof Error ? err.message : 'network error');
      return res.status(502).json({
        error: 'تعذر الاتصال بخدمة إرسال البريد الإلكتروني حالياً.',
        errorEn: 'Could not reach transactional email provider.',
      });
    }
  });

  // 0b. Verify Email OTP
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

    const expectedHex = record.codeHash;
    const actualHex = hashOtp(email, code);
    const match = crypto.timingSafeEqual(Buffer.from(actualHex, 'hex'), Buffer.from(expectedHex, 'hex'));

    if (!match) {
      return res.status(400).json({
        error: 'رمز التحقق غير صحيح. راجع بريدك وحاول مرة أخرى.',
        errorEn: 'Incorrect verification code. Please check your email and try again.',
      });
    }

    otpStore.delete(email);
    const sessionToken = signEmailSessionToken(email);
    return res.json({
      ok: true,
      verified: true,
      email,
      sessionToken,
      firebasePassword: deriveFirebaseEmailPassword(email),
    });
  });

  function normalizeWhatsAppPhone(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const digits = raw.replace(/[^0-9]/g, '');
    if (!/^20\d{9,10}$/.test(digits) && !/^2\d{11,12}$/.test(digits)) return null;
    return digits.startsWith('20') ? digits : `20${digits}`;
  }

  app.post('/api/auth/whatsapp/send-otp', otpRateLimiter, async (req: Request, res: Response) => {
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    if (!accessToken || !phoneNumberId) {
      return res.status(503).json({
        error: 'لم يتم ضبط بيانات WhatsApp Business API بعد.',
        errorEn: 'WhatsApp Business API is not configured.',
      });
    }
    const phone = normalizeWhatsAppPhone(req.body?.phone);
    if (!phone) {
      return res.status(400).json({
        error: 'أدخل رقم هاتف مصري صحيحاً يبدأ بـ +20.',
        errorEn: 'Enter a valid Egyptian phone number starting with +20.',
      });
    }
    const now = Date.now();
    const existing = otpStore.get(`wa:${phone}`);
    if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        error: `انتظر ${waitSec} ثانية قبل طلب رمز جديد.`,
        errorEn: `Wait ${waitSec}s before requesting another code.`,
      });
    }
    const code = crypto.randomInt(100000, 1000000).toString();
    try {
      const waRes = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phone,
          type: 'text',
          text: { preview_url: false, body: `رمز تحقق فهمني: ${code}\nصالح لمدة 10 دقائق ولا تشاركه مع أي شخص.` },
        }),
      });
      if (!waRes.ok) {
        const errorBody = await waRes.text().catch(() => '');
        console.error('WhatsApp OTP rejected:', waRes.status, errorBody);
        return res.status(502).json({
          error: 'تعذر إرسال الرسالة عبر واتساب. تأكد من اعتماد الرقم الوجهة.',
          errorEn: 'WhatsApp rejected the message. Verify sender and recipient approval.',
        });
      }
      otpStore.set(`wa:${phone}`, {
        codeHash: hashOtp(`wa:${phone}`, code),
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
      });
      return res.json({ ok: true, phone, expiresInSeconds: 600 });
    } catch (err) {
      console.error('WhatsApp OTP request failed:', err instanceof Error ? err.message : 'network error');
      return res.status(502).json({
        error: 'تعذر الاتصال بخدمة واتساب.',
        errorEn: 'Could not reach WhatsApp.',
      });
    }
  });

  app.post('/api/auth/whatsapp/verify-otp', otpRateLimiter, (req: Request, res: Response) => {
    const phone = normalizeWhatsAppPhone(req.body?.phone);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!phone || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'أدخل الرقم والرمز المكوّن من 6 أرقام.', errorEn: 'Enter the phone and 6-digit code.' });
    }
    const key = `wa:${phone}`;
    const record = otpStore.get(key);
    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(key);
      return res.status(400).json({ error: 'انتهت صلاحية الرمز.', errorEn: 'Verification code expired.' });
    }
    record.attempts += 1;
    if (record.attempts > OTP_MAX_ATTEMPTS) {
      otpStore.delete(key);
      return res.status(429).json({ error: 'تم استنفاد المحاولات.', errorEn: 'Too many attempts.' });
    }
    const actualHex = hashOtp(key, code);
    if (!crypto.timingSafeEqual(Buffer.from(actualHex, 'hex'), Buffer.from(record.codeHash, 'hex'))) {
      return res.status(400).json({ error: 'رمز غير صحيح.', errorEn: 'Incorrect code.' });
    }
    otpStore.delete(key);
    const virtualEmail = `${phone}@whatsapp.fahimny.local`;
    return res.json({
      ok: true,
      verified: true,
      email: virtualEmail,
      sessionToken: signEmailSessionToken(virtualEmail),
      firebasePassword: deriveFirebaseEmailPassword(virtualEmail),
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
    const numericGrade = Number(grade) || 4;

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
      const response = await ai.models.generateContent({
        model: MODEL_ID,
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
      res.status(502).json({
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
    const numericGrade = Number(grade) || 4;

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
      if (typeof data !== 'string' || data.length === 0 || data.length > MAX_BASE64_LENGTH) {
        return res.status(400).json({
          error: 'حجم الصورة كبير جداً. الحد الأقصى المسموح هو 4 ميجابايت.',
          errorEn: 'Image is too large. Maximum allowed size is 4 MB.',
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
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts },
        config: {
          systemInstruction: buildTutorSystemInstruction({
            language: lang,
            grade: numericGrade,
            stage: stage === 'preparatory' ? 'preparatory' : 'primary',
            track: track === 'languages' ? 'languages' : 'arabic',
            lessonTitle: typeof lessonTitle === 'string' ? lessonTitle : undefined,
            subject: typeof subject === 'string' ? subject : undefined,
          }),
        },
      });
      res.json({ reply: response.text || '' });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error('AI chat error:', errMsg);
      res.status(502).json({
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
    const numericGrade = Number(grade) || 4;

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
    if (typeof data !== 'string' || data.length === 0 || data.length > MAX_BASE64_LENGTH) {
      return res.status(400).json({
        error: 'حجم الصورة يتجاوز الحد المسموح (4 ميجابايت).',
        errorEn: 'Image exceeds maximum size (4 MB).',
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
      const response = await ai.models.generateContent({
        model: MODEL_ID,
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
      res.status(502).json({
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
    const numericGrade = Number(grade) || 4;

    if (!isNonEmptyString(lessonTitle, 200)) {
      return res.status(400).json({ error: 'Lesson title is required.' });
    }

    const prompt = lang === 'ar'
      ? `أنشئ سؤالين اختيار من متعدد (بأربعة اختيارات) مبنيين على درس "${lessonTitle}" للصف ${numericGrade} مع شرح الإجابة الصحيحة بلطف. ملخص الدرس: ${String(summary || '').slice(0, 800)}`
      : `Create 2 multiple-choice practice questions (4 options each) based on the lesson "${lessonTitle}" for grade ${numericGrade}, with supportive explanations. Summary: ${String(summary || '').slice(0, 800)}`;

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: buildTutorSystemInstruction({
            language: lang,
            grade: numericGrade,
            stage: stage === 'preparatory' ? 'preparatory' : 'primary',
            track: track === 'languages' ? 'languages' : 'arabic',
            lessonTitle,
            subject: typeof subject === 'string' ? subject : undefined,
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
      res.json({ questions: Array.isArray(parsed) ? parsed : [] });
    } catch (err: unknown) {
      console.error('AI practice error:', err);
      res.status(502).json({
        error: 'تعذر إنشاء أسئلة إضافية حالياً.',
        errorEn: 'Could not generate extra practice questions right now.',
      });
    }
  });

  // Return JSON 404 for unknown /api/* paths so SPA fallback never masks API issues
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'مسار API غير موجود.',
      errorEn: 'API route not found.',
    });
  });

  // Frontend Vite / Static Production Serving
  if (process.env.NODE_ENV !== 'production') {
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
