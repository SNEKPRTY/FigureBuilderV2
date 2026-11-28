import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

// AC19: no Three.js and no Spark in the app, its manifest or its lockfile (REVIEW.md, this-repo).
const banned = ['three', '@sparkjsdev/spark'];
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const lock = readFileSync('pnpm-lock.yaml', 'utf8');

/** Package entries the lockfile resolves (installed), not peer ranges another package merely declares. */
export function lockedPackages(text: string): string[] {
  const names = new Set<string>();
  for (const m of text.matchAll(/^ {2}'?((?:@[^/@'\s]+\/)?[^@'\s]+)@[^:]*'?:\s*$/gm)) names.add(m[1]!);
  return [...names];
}

describe('dependencies', () => {
  test('package.json names neither three nor spark', () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies };
    for (const b of banned) expect(Object.keys(all)).not.toContain(b);
  });
  test('the lockfile installs neither three nor spark', () => {
    const locked = lockedPackages(lock);
    expect(locked).toContain('pixi.js');
    for (const b of banned) expect(locked).not.toContain(b);
  });
  test('a locked three would be caught', () =>
    expect(lockedPackages("packages:\n\n  three@0.180.0:\n    resolution: {}\n")).toContain('three'));
  test('every version is exact', () => {
    for (const v of Object.values({ ...pkg.dependencies, ...pkg.devDependencies }) as string[]) expect(v).toMatch(/^\d/);
  });
});
