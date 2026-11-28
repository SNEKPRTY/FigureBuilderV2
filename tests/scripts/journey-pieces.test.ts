import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { deal, journeyFiles, matrixOf, piecesFromRules, readTimes } from '../../scripts/journey-pieces';

const all = (pieces: string[][]) => pieces.flat().sort();

describe('dealing journeys into pieces', () => {
  test('always gives the asked number of pieces, empty ones included', () => {
    expect(deal(['a.test.ts'], {}, 6)).toEqual([['a.test.ts'], [], [], [], [], []]);
  });

  test('deals evenly when main has recorded no times', () => {
    const files = Array.from({ length: 13 }, (_, i) => `f${i}.test.ts`);
    const pieces = deal(files, {}, 6);
    expect(all(pieces)).toEqual([...files].sort());
    const sizes = pieces.map((p) => p.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  });

  test('balances by the recorded times', () => {
    const pieces = deal(['slow', 'a', 'b', 'c'], { slow: 30, a: 10, b: 10, c: 10 }, 2);
    expect(pieces).toEqual([['slow'], ['a', 'b', 'c']]);
  });

  test('a file with no recorded time counts as the mean of the others', () => {
    const pieces = deal(['new', 'x', 'y'], { x: 20, y: 2 }, 2);
    expect(pieces).toEqual([['x'], ['new', 'y']]);
  });

  test('gives the same pieces whatever order the files come in', () => {
    const times = { a: 5, b: 5, c: 1, d: 9 };
    expect(deal(['a', 'b', 'c', 'd'], times, 3)).toEqual(deal(['d', 'c', 'b', 'a'], times, 3));
  });

  test('fills an empty piece before doubling up, even when files take no time', () => {
    expect(deal(['a', 'b', 'c'], { a: 0, b: 0, c: 0 }, 6).filter((p) => p.length)).toHaveLength(3);
  });

  test('every file lands in exactly one piece', () => {
    const files = Array.from({ length: 40 }, (_, i) => `j${i}`);
    const times = Object.fromEntries(files.map((f, i) => [f, (i * 7919) % 23]));
    expect(all(deal(files, times, 6))).toEqual([...files].sort());
  });
});

describe('the CI matrix', () => {
  test('starts no job for a piece with no journeys, and keeps the piece numbers', () => {
    expect(matrixOf([['b'], [], ['a', 'c'], [], [], []])).toEqual([{ piece: 1, files: 'b' }, { piece: 3, files: 'a c' }]);
  });
});

describe('reading the times main recorded', () => {
  test('sums the file times from bun junit reports', () => {
    const xml = `<?xml version="1.0"?>
<testsuites name="bun test" tests="2">
  <testsuite name="tests/journeys/a.test.ts" file="tests/journeys/a.test.ts" tests="2" time="1.5">
    <testsuite name="inner" file="tests/journeys/a.test.ts" time="1.2"></testsuite>
  </testsuite>
  <testsuite name="tests/journeys/b.test.ts" file="tests/journeys/b.test.ts" tests="1" time="0.25"></testsuite>
</testsuites>`;
    expect(readTimes([xml])).toEqual({ 'tests/journeys/a.test.ts': 1.5, 'tests/journeys/b.test.ts': 0.25 });
  });

  test('no reports give no times', () => expect(readTimes([])).toEqual({}));
});

describe('the piece count', () => {
  test('comes from Settings in CLAUDE.md', () => expect(piecesFromRules()).toBe(6));
  test('a rules file without it is refused', () => expect(() => piecesFromRules('# Settings')).toThrow());
});

describe('finding the journeys', () => {
  test('finds every file bun treats as a test, at any depth', () => {
    const dir = mkdtempSync(join(tmpdir(), 'journeys-'));
    const names = ['a.test.ts', 'b_test.tsx', 'c.spec.js', 'd_spec.jsx', 'sub/deep/e.test.ts', 'sub/f.spec.tsx'];
    for (const n of [...names, 'helper.ts', 'notes.md', 'sub/fixture.json']) {
      mkdirSync(dirname(join(dir, n)), { recursive: true });
      writeFileSync(join(dir, n), '');
    }
    expect(journeyFiles(dir)).toEqual(names.map((n) => `${dir}/${n}`).sort());
  });
});
