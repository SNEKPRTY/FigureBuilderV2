// The journeys-ran step: the pieces together ran exactly the files in tests/journeys/, each once.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { journeyFiles, piecesFromRules } from './journey-pieces';

export function journeysRan(lists: string[][], files: string[], count: number): string[] {
  if (!files.length) return ['No journeys in tests/journeys/'];
  // Only a piece dealt a journey runs, and dealing fills every piece before doubling up.
  const pieces = Math.min(count, files.length);
  if (lists.length !== pieces) return [`Lists from ${lists.length} pieces, not ${pieces}`];
  const ran = lists.flat();
  const problems: string[] = [];
  for (const f of files) if (!ran.includes(f)) problems.push(`Not run: ${f}`);
  for (const f of new Set(ran)) {
    if (!files.includes(f)) problems.push(`Not a journey: ${f}`);
    else if (ran.filter((r) => r === f).length > 1) problems.push(`Ran more than once: ${f}`);
  }
  return problems;
}

/** Each piece's list, read from exactly `<dir>/<piece>/ran.txt` and nothing a journey saved beside it. */
export const readLists = (dir: string) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'ran.txt')))
    .map((d) => d.name)
    .sort()
    .map((p) => readFileSync(join(dir, p, 'ran.txt'), 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));

// CLI: bun scripts/journeys-ran.ts <dir holding each piece's folder>
if (import.meta.main) {
  const count = piecesFromRules();
  const lists = readLists(process.argv[2]!);
  const problems = journeysRan(lists, journeyFiles(), count);
  lists.forEach((l, i) => console.log(`List ${i + 1}: ${l.join(' ') || '(none)'}`));
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log(`All ${journeyFiles().length} journeys ran, each once, across ${Math.min(count, journeyFiles().length)} of ${count} pieces.`);
}
