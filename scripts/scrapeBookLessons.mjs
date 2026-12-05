import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'src', 'data', 'bookLessons.ts');
const PROGRESS = path.join(ROOT, 'scripts', 'scrape-progress.json');

const BASE = 'https://lessons.moe.gov.eg';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const DELAY_MS = 180;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchHtml(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8' },
        signal: AbortSignal.timeout(25000),
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (attempt === 2) return null;
      await sleep(1000 * (attempt + 1));
    }
  }
  return null;
}

function linksIn(html, pattern) {
  const out = [];
  const re = new RegExp(`href="(${pattern})"`, 'g');
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  // dedupe preserving order
  const seen = new Set();
  return out.filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
}

function anchorText(html, url) {
  const re = new RegExp(`<a[^>]*href="${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([\\s\\S]*?)</a>`, 'i');
  const m = html.match(re);
  if (!m) return '';
  return m[1].replace(/<[^>]+>/g, '').trim();
}

function mapSubject(title) {
  if (title.includes('اللغة العربية')) return 'arabic';
  if (title.includes('الدراسات')) return 'social_studies';
  if (title.includes('الرياضيات')) return 'math';
  if (title.includes('العلوم')) return 'science';
  if (title.includes('الإنجليزية') || title.includes('الانجليزية')) return 'english';
  return null;
}

function gradeStage(g) {
  return g <= 6 ? 'primary' : 'preparatory';
}

function bookId(subject, grade, term) {
  return `moe_${subject}_g${grade}_t${term}`;
}

function parseLessons(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  // unit title from breadcrumb: "الوحدة X"
  const unitMatch = text.match(/الوحدة\s+\S+/);
  const unitTitle = unitMatch ? unitMatch[0].trim() : '';
  // lessons: split by "--" then find "الدرس ...: title"
  const lessons = [];
  const seen = new Set();
  for (const chunk of text.split('--')) {
    const m = chunk.match(/الدرس\s+.+?[:：]\s*(.+)$/);
    if (!m) continue;
    const title = m[1].trim().replace(/\s+/g, ' ');
    if (!title || seen.has(title)) continue;
    seen.add(title);
    lessons.push({ title, unitTitle });
  }
  return { unitTitle, lessons };
}

async function main() {
  const result = {}; // bookId -> [{id, titleAr, unitTitleAr}]
  const progress = { startedAt: new Date().toISOString(), done: [], current: null };
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2));

  for (let g = 1; g <= 9; g++) {
    for (let t = 1; t <= 2; t++) {
      progress.current = `grade ${g} term ${t}`;
      fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2));

      const termUrl = `${BASE}/g${g}/t${t}`;
      const termHtml = await fetchHtml(termUrl);
      await sleep(DELAY_MS);
      if (!termHtml) continue;

      // subject links
      const subjLinks = linksIn(termHtml, `${BASE}/g${g}/t${t}/s\\d+`);
      const subjects = []; // {id, url}
      const seenSubj = new Set();
      for (const u of subjLinks) {
        const title = anchorText(termHtml, u);
        const sid = mapSubject(title);
        if (!sid || seenSubj.has(sid)) continue;
        seenSubj.add(sid);
        subjects.push({ id: sid, url: u });
      }

      for (const subj of subjects) {
        const subjHtml = await fetchHtml(subj.url);
        await sleep(DELAY_MS);
        if (!subjHtml) continue;
        const themeLinks = linksIn(subjHtml, `${BASE}/g${g}/t${t}/s\\d+/th\\d+`);
        const themes = [...new Set(themeLinks)];

        const collected = []; // {titleAr, unitTitleAr}
        const seenLesson = new Set();

        for (const thUrl of themes) {
          const thHtml = await fetchHtml(thUrl);
          await sleep(DELAY_MS);
          if (!thHtml) continue;
          const unitLinks = linksIn(thHtml, `${BASE}/g${g}/t${t}/s\\d+/th\\d+/u\\d+`);
          const units = [...new Set(unitLinks)];

          for (const uUrl of units) {
            const uHtml = await fetchHtml(uUrl);
            await sleep(DELAY_MS);
            if (!uHtml) continue;
            const conceptLinks = linksIn(uHtml, `${BASE}/g${g}/t${t}/s\\d+/th\\d+/u\\d+/c\\d+`);
            const concepts = [...new Set(conceptLinks)];

            for (const cUrl of concepts) {
              const cHtml = await fetchHtml(cUrl);
              await sleep(DELAY_MS);
              if (!cHtml) continue;
              const { unitTitle, lessons } = parseLessons(cHtml);
              for (const L of lessons) {
                const key = L.title;
                if (seenLesson.has(key)) continue;
                seenLesson.add(key);
                collected.push({
                  titleAr: L.title,
                  unitTitleAr: L.unitTitle || unitTitle || '',
                });
              }
            }
          }
        }

        if (collected.length === 0) continue;
        const id = bookId(subj.id, g, t);
        const lessons = collected.map((L, idx) => ({
          id: `${id}_l${idx + 1}`,
          titleAr: L.titleAr,
          unitTitleAr: L.unitTitleAr || 'الوحدة',
        }));
        result[id] = lessons;
        console.log(`  ${id}: ${lessons.length} lessons`);
      }
    }
    progress.done.push(g);
    fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2));
  }

  // Write TS file
  const lines = [];
  lines.push(`// Auto-generated from https://lessons.moe.gov.eg (Egyptian MOE official lessons).`);
  lines.push(`// Re-run: node scripts/scrapeBookLessons.mjs`);
  lines.push(``);
  lines.push(`export interface BookLesson {`);
  lines.push(`  id: string;`);
  lines.push(`  titleAr: string;`);
  lines.push(`  unitTitleAr: string;`);
  lines.push(`}`);
  lines.push(``);
  lines.push(`export const BOOK_LESSONS: Record<string, BookLesson[]> = {`);
  for (const [id, lessons] of Object.entries(result)) {
    lines.push(`  ${JSON.stringify(id)}: [`);
    for (const L of lessons) {
      lines.push(`    { id: ${JSON.stringify(L.id)}, titleAr: ${JSON.stringify(L.titleAr)}, unitTitleAr: ${JSON.stringify(L.unitTitleAr)} },`);
    }
    lines.push(`  ],`);
  }
  lines.push(`};`);
  lines.push(``);
  lines.push(`export function getBookLessons(bookId: string): BookLesson[] {`);
  lines.push(`  return BOOK_LESSONS[bookId] ?? [];`);
  lines.push(`}`);
  lines.push(``);

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
  console.log(`\nWrote ${Object.keys(result).length} books to ${OUT}`);
  progress.current = 'done';
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2));
}

main().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});