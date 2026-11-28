// Deals the journeys into CI pieces by the times main recorded, so the pieces finish together (release skill).
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Times = Record<string, number>;

/** Longest first onto the lightest piece; ties break by name, so the same input always gives the same pieces. */
export function deal(files: string[], times: Times, count: number): string[][] {
  const known = files.map((f) => times[f]).filter((t): t is number => t !== undefined);
  const fallback = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
  const cost = (f: string) => times[f] ?? fallback;
  const order = [...files].sort((a, b) => cost(b) - cost(a) || a.localeCompare(b));
  const pieces = Array.from({ length: count }, () => ({ files: [] as string[], total: 0 }));
  for (const f of order) {
    // Ties go to the piece with fewer files, so a piece is never left empty while another holds two.
    const lightest = pieces.reduce((min, p) => (p.total < min.total || (p.total === min.total && p.files.length < min.files.length) ? p : min));
    lightest.files.push(f);
    lightest.total += cost(f);
  }
  return pieces.map((p) => p.files.sort());
}

/** The CI matrix: one job per piece that was dealt a journey, keeping each piece's number. */
export const matrixOf = (pieces: string[][]) =>
  pieces.map((files, i) => ({ piece: i + 1, files: files.join(' ') })).filter((p) => p.files);

/** Per-file seconds from bun's junit reports: the outermost testsuite of each file carries its time. */
export function readTimes(reports: string[]): Times {
  const times: Times = {};
  for (const xml of reports) {
    let depth = 0;
    for (const [tag] of xml.matchAll(/<\/?testsuite\b[^>]*>/g)) {
      if (tag.startsWith('</')) { depth--; continue; }
      const top = depth === 0;
      if (!tag.endsWith('/>')) depth++;
      const file = /\bfile="([^"]+)"/.exec(tag)?.[1];
      const time = Number(/\btime="([^"]+)"/.exec(tag)?.[1]);
      if (top && file && Number.isFinite(time)) times[file] = (times[file] ?? 0) + time;
    }
  }
  return times;
}

/** The piece count lives in CLAUDE.md's Settings and nowhere else. */
export function piecesFromRules(rules = readFileSync('CLAUDE.md', 'utf8')): number {
  const n = Number(/Browser test pieces in CI: (\d+)/.exec(rules)?.[1]);
  if (!Number.isInteger(n) || n < 1) throw new Error('CLAUDE.md Settings names no browser test piece count.');
  return n;
}

// bun's own test file names, so no file bun would run as a test is left out of the pieces.
const testName = /(\.test|_test|\.spec|_spec)\.(ts|tsx|js|jsx)$/;

/** Every test file under the journeys folder, at any depth. */
export const journeyFiles = (dir = 'tests/journeys') =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((f) => f.split('\\').join('/'))
    .filter((f) => testName.test(f))
    .sort()
    .map((f) => `${dir}/${f}`);

// CLI: bun scripts/journey-pieces.ts [<dir of main's junit reports>]
if (import.meta.main) {
  const count = piecesFromRules();
  const reportsDir = process.argv[2];
  const reports = reportsDir && existsSync(reportsDir)
    ? readdirSync(reportsDir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.xml')).map((f) => readFileSync(join(reportsDir, f), 'utf8'))
    : [];
  const times = readTimes(reports);
  const pieces = deal(journeyFiles(), times, count);
  console.log(Object.keys(times).length ? `Times from main for ${Object.keys(times).length} files.` : 'No times from main: dealt evenly.');
  pieces.forEach((p, i) => console.log(`Piece ${i + 1}: ${p.join(' ') || '(none)'}`));
  const matrix = JSON.stringify(matrixOf(pieces));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${matrix}\n`);
}
