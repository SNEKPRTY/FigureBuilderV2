// The journeys-ran step: the pieces together ran exactly the files in tests/journeys/, each once.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { journeyFiles, piecesFromRules } from './journey-pieces';

export function journeysRan(lists: string[][], files: string[], count: number): string[] {
  if (!files.length) return ['No journeys in tests/journeys/'];
  if (lists.length !== count) return [`Lists from ${lists.length} pieces, not ${count}`];
  const ran = lists.flat();
  const problems: string[] = [];
  for (const f of files) if (!ran.includes(f)) problems.push(`Not run: ${f}`);
  for (const f of new Set(ran)) {
    if (!files.includes(f)) problems.push(`Not a journey: ${f}`);
    else if (ran.filter((r) => r === f).length > 1) problems.push(`Ran more than once: ${f}`);
  }
  return problems;
}

// CLI: bun scripts/journeys-ran.ts <dir holding each piece's ran.txt>
if (import.meta.main) {
  const count = piecesFromRules();
  const dir = process.argv[2]!;
  const lists = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('ran.txt'))
    .sort()
    .map((f) => readFileSync(join(dir, f), 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));
  const problems = journeysRan(lists, journeyFiles(), count);
  lists.forEach((l, i) => console.log(`List ${i + 1}: ${l.join(' ') || '(none)'}`));
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log(`All ${journeyFiles().length} journeys ran, each once, across ${count} pieces.`);
}
