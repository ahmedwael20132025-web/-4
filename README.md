# Fahhemny (فهمني) — "Understand it your way"

**Creator:** Student Ahmed  
**Category:** Student Competition — Applications and Websites  
**Audience:** Egyptian Primary (Grades 1–6) and Preparatory (Grades 7–9) School Students  

Fahhemny is an Arabic-first (full RTL with an English LTR toggle) educational companion designed to help Egyptian school students understand lessons step by step, choose their school type (**مدرسة عربي** vs **مدرسة لغات**), practice safely without public leaderboards or pressure streaks, download printable A4 study sheets & completion certificates, and unlock optional beginner programming courses after completing a school lesson.

---

## Student Journey & Core Features

1. **Sign-In First (`auth`)**:
   - **Google Sign-In**: Verified Firebase Authentication (`signInWithPopup`) with owner-scoped Firestore persistence.
   - **Firebase Email & Password**: Account creation, sign-in, email verification, password reset, and sign-out use Firebase Authentication. Passwords are never stored in application data.
   - **Email OTP Sign-In**: Resend or Gmail SMTP can deliver a 6-digit sign-in code. Codes expire after 10 minutes and are rate-limited and HMAC-hashed.
   - **Instant Demo Mode**: Immediate exploration using local fictional sample data without requiring login.
2. **Profile & School Track Onboarding (`onboarding`)**:
   - Choose preferred name, education stage & grade (Grades 1–9), academic year, term, and **School Type (`مدرسة عربي` vs `مدرسة لغات`)**—which adapts AI Tutor & explanation terminology automatically.
3. **3D Animated Welcome & Programming Unlock Gate (`welcome` / `programming`)**:
   - Interactive **Three.js 3D scene** with a `reduced-motion` toggle, loading placeholders, and lazy-loaded scene bundles.
   - Asks **"هل تحب البرمجة؟" (Yes / No)**: students can pick & subscribe to beginner coding paths (`Scratch`, `Python`, `JavaScript`, `HTML & CSS`). Each path is a full lesson-by-lesson course (38 lessons: Python 10, JavaScript 10, HTML & CSS 10, Scratch 8) with a written explanation, a concrete code example, a language-locked YouTube explainer video, a multiple-choice review question, and two homework tasks (concept + hands-on) with hints. Course cards unlock after completing at least **1 school lesson**.
4. **Interactive Lessons, Audio Playback & AI Tutor**:
   - Step-by-step lesson sections, interactive SVG diagrams, browser audio narration (`speechSynthesis`), and server-proxied Gemini AI (`gemini-3.5-flash-lite` with `gemini-3.8-flash` capacity fallback) explanations, tutor chat, homework image feedback, and extra practice generation. Each model request has a 15-second timeout and the API key stays server-side.
5. **Printable Study Sheets & Completion Certificates**:
   - Clean A4 print layouts (`@media print`) for lesson summaries, homework sheets, and informal achievement certificates (accessible after quizzes and from the private Progress page).
6. **Protected Admin Curriculum & Academic Year Management (`admin`)**:
   - Verified admin accounts can add new **academic years** (`YYYY-YYYY`), create full lessons for each year/track/grade, verify against official Ministry textbook portals, and record revision snapshots + audit logs in Firestore.

---

## Truthful Curriculum Verification & Safety

- **Academic Years Separated:** Academic years (e.g., `2026-2027`, `2025-2026`, or admin-added years like `2027-2028`) are strictly filtered independently.
- **Official Ministry Sources Referenced:**
  - Electronic Textbooks Portal: `https://studentbooks.moe.gov.eg/`
  - Egyptian Ministry of Education Portal: `https://moe.gov.eg/ar/`
- **Verification Status:** Bundled starter lessons are explicitly marked **`needs_verification` (محتوى تجريبي غير موثّق)** until manually reviewed and promoted to **`verified` (موثّق ✓)** by an Admin. Fahhemny makes zero claims of official Ministry approval or school accreditation.

---

## Secrets & Environment Variables

Configure secrets strictly in your platform **Secrets** panel or deployment environment (never commit `.env` or hardcode API keys in source files; see `.env.example`):

| Variable | Purpose | Status when Unset |
|---|---|---|
| `GEMINI_API_KEY` | Server-side Gemini AI explanations, tutor chat, homework review, and practice | Returns `503` honestly; static lessons, SVG diagrams, quizzes, and A4 sheets continue working |
| `RESEND_API_KEY` or `GMAIL_SMTP_USER` + `GMAIL_SMTP_APP_PASSWORD` | Real 6-digit Email OTP delivery | The Email OTP login option reports that email delivery is not configured |
| `VITE_FIREBASE_AUTH_DOMAIN` | Optional custom Firebase Auth domain after Hosting & OAuth Redirect URI setup | Defaults to `firebase-config.json` `authDomain` |
| `APP_URL` | Hosted application URL | Injected automatically by runtime |


---

## Verification & Production Start

```bash
# Install dependencies
npm install

# Run full-stack development server on port 3000
npm run dev

# TypeScript check, ESLint rules check, production build, and unit/security tests
npm run lint
npx eslint .
npm run build
npm test

# Production start (after npm run build)
NODE_ENV=production npm start
```
