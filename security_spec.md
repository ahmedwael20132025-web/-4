# Fahhemny Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Owner-Only Student Data**: Student profiles (`users`), progress (`lesson_progress`), quiz attempts (`quiz_attempts`), chat sessions (`chat_sessions`), chat messages (`messages`), and homework feedback (`homework_submissions`) may only be read, queried, or deleted by their owning authenticated user (`request.auth.uid == resource.data.userId`) or an authorized administrator.
2. **No Self-Assigned Admin Roles**: A user creating or updating their own `/users/{userId}` document must never be permitted to set `role: "admin"` unless they already satisfy `isAdmin()`.
3. **Immutable Audit & Quiz Records**: `quiz_attempts`, `lesson_revisions`, and `admin_audit_logs` are append-only records; client updates are blocked to preserve integrity.
4. **Curriculum Separation & Review Protection**: Only verified adults (`isAdmin()`) can create, edit, verify, or archive `curriculum_lessons`, `lesson_revisions`, and `admin_audit_logs`. Non-admin students may never read `draft` or `archived` lessons.
5. **Master Gate for Subcollections**: Creating or reading `/chat_sessions/{sessionId}/messages/{messageId}` requires verifying via `get()` that the parent `/chat_sessions/{sessionId}` exists and belongs to `request.auth.uid`.
6. **Temporal & Size Bounds**: Every string field has strict `.size()` upper bounds, arrays are capped, IDs match `^[a-zA-Z0-9_\-]+$`, and timestamps equal `request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous `GET /users/student_1` -> Denied.
2. **Cross-User Profile Read**: `student_a` reads `GET /users/student_b` -> Denied.
3. **Privilege Escalation on Create**: `student_a` creates `/users/student_a` with `role: "admin"` -> Denied.
4. **Privilege Escalation on Update**: `student_a` updates `/users/student_a` changing `role` from `"student"` to `"admin"` -> Denied.
5. **Shadow / Ghost Field Injection**: `student_a` updates `/users/student_a` injecting `isVerified: true` -> Denied by `affectedKeys().hasOnly(...)` & `keys().hasOnly(...)`.
6. **Unverified Email Spoof**: Caller with `email: "mk1104239@gmail.com"` and `email_verified: false` attempts admin write on `/curriculum_lessons/lesson_1` -> Denied.
7. **Blanket List Query Scraping**: `student_a` runs unconstrained `LIST /lesson_progress` without `where('userId', '==', uid)` -> Denied by `resource.data.userId == request.auth.uid`.
8. **ID Poisoning**: Caller writes `/lesson_progress/aaa...2000chars` -> Denied by `isValidId()`.
9. **Parent-Child Spoofing in Chat Messages**: `student_a` writes `/chat_sessions/session_of_b/messages/msg_1` with `userId: "student_a"` -> Denied by Master Gate `get()` on parent `chat_sessions/session_of_b`.
10. **Quiz Attempt Tampering**: `student_a` updates `/quiz_attempts/attempt_1` to inflate `score` after submission -> Denied (immutable record).
11. **Student Publishing Curriculum**: `student_a` writes `/curriculum_lessons/sci_g4_1` with `verificationStatus: "verified"` -> Denied (admin-only).
12. **Client Timestamp Forgery**: `student_a` creates `/homework_submissions/hw_1` with backdated `createdAt` instead of `request.time` -> Denied by `incoming().createdAt == request.time`.
