import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

// Settings in CLAUDE.md: "a test fails when a rules file passes its limit (rows at 120 columns: ...)".
const claude = readFileSync('CLAUDE.md', 'utf8');
const list = /rows at 120 columns: ([^)]*)\)/.exec(claude)?.[1] ?? '';
const files: Record<string, string> = {
  'CLAUDE.md': 'CLAUDE.md',
  'REVIEW.md': 'REVIEW.md',
};
const limits = [...list.matchAll(/([\w.-]+) (\d+)/g)].map(([, name, n]) => ({
  name: name!,
  path: files[name!] ?? `.claude/skills/${name}/SKILL.md`,
  limit: Number(n),
}));

export const rows = (text: string) =>
  text.replace(/\n+$/, '').split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 120)), 0);

describe('rules length', () => {
  test('CLAUDE.md names the limits', () => expect(limits.length).toBe(9));
  for (const { name, path, limit } of limits)
    test(`${name} stays within ${limit} rows`, () => expect(rows(readFileSync(path, 'utf8'))).toBeLessThanOrEqual(limit));
  test('a file one row over fails', () => expect(rows('x\n'.repeat(161)) > 160).toBe(true));
});
