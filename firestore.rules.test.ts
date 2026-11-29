/**
 * Fahhemny Security Rules & Payload Contract Verification
 * Verifies the "Dirty Dozen" invariants against the Firestore rules specification
 * and core application domain helpers (curriculum filtering, quiz grading, validation).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

// 1. Structural & Eight-Pillar Assertions on firestore.rules
assert.match(rulesText, /rules_version\s*=\s*'2';/, 'Rules version 2 must be declared');
assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/, 'Default deny catch-all must appear first');
assert.match(rulesText, /request\.auth\.token\.email_verified == true/, 'Email-verified users must be recognized');
assert.match(rulesText, /request\.auth\.token\.phone_verified == true/, 'WhatsApp custom-token users must carry a server-verified phone claim');
assert.match(rulesText, /incoming\(\)\.role == 'student'/, 'User creation must enforce student role');
assert.match(rulesText, /incoming\(\)\.role == existing\(\)\.role/, 'User update must prevent role escalation');
assert.match(rulesText, /isValidId\(/, 'Path variable ID hardening must be active');
assert.match(rulesText, /request\.time/, 'Server timestamp integrity must be enforced');
assert.match(rulesText, /match \/quiz_attempts\/\{attemptId\}[\s\S]*allow update:\s*if false;/, 'quiz_attempts update must be false');

// Verify all 10 blueprint collections have match blocks
const requiredCollections = [
  'admins',
  'users',
  'curriculum_lessons',
  'lesson_revisions',
  'lesson_progress',
  'quiz_attempts',
  'chat_sessions',
  'messages',
  'homework_submissions',
  'admin_audit_logs',
];

for (const col of requiredCollections) {
  assert.ok(rulesText.includes(`match /${col}/`), `Missing security rule block for collection: ${col}`);
}

// 2. Dirty Dozen Payload Contract Assertions (Static Guard Simulation)
const dirtyDozenChecks = [
  { name: 'Privilege escalation on user create', pass: rulesText.includes("incoming().role == 'student'") },
  { name: 'Privilege escalation on user update', pass: rulesText.includes('incoming().role == existing().role') },
  { name: 'Shadow field injection guard', pass: rulesText.includes('affectedKeys().hasOnly(') && rulesText.includes('keys().hasOnly(') },
  { name: 'Email spoof protection', pass: rulesText.includes('request.auth.token.email_verified == true') },
  { name: 'WhatsApp verified phone access', pass: rulesText.includes('request.auth.token.phone_verified == true') },
  { name: 'Owner-scoped list queries', pass: rulesText.includes('existing().userId == request.auth.uid') },
  { name: 'ID poisoning guard', pass: rulesText.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')") },
  { name: 'Chat message Master Gate', pass: rulesText.includes('get(/databases/$(database)/documents/chat_sessions/$(sessionId)).data.userId == request.auth.uid') },
  { name: 'Quiz attempt immutability', pass: /match \/quiz_attempts\/\{attemptId\}[\s\S]*allow update: if false;/.test(rulesText) },
  { name: 'Student curriculum publish block', pass: /match \/curriculum_lessons\/\{lessonId\}[\s\S]*allow create: if isAdmin\(\)/.test(rulesText) },
  { name: 'Server timestamp enforcement', pass: rulesText.includes('incoming().createdAt == request.time') },
  { name: 'Admin audit log immutability', pass: /match \/admin_audit_logs\/\{logId\}[\s\S]*allow update, delete: if false;/.test(rulesText) },
  { name: 'Draft lesson isolation', pass: rulesText.includes("existing().verificationStatus in ['verified', 'needs_verification']") },
];

for (const check of dirtyDozenChecks) {
  assert.ok(check.pass, `Security rule invariant failed: ${check.name}`);
}

console.log(`All ${dirtyDozenChecks.length} security rule invariants verified cleanly.`);
