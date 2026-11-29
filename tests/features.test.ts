import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';

/** Each line of the feature map: the journey and the test file it names. */
export function featureLines(text: string): { line: string; tests: string[] }[] {
  return text
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((line) => ({ line, tests: [...line.matchAll(/`([^`]+\.test\.tsx?)`/g)].map((m) => m[1]!) }));
}

export const missing = (text: string, exists: (p: string) => boolean = existsSync) =>
  featureLines(text).filter(({ tests }) => tests.length === 0 || tests.some((t) => !exists(t))).map(({ line }) => line);

describe('feature map', () => {
  const map = readFileSync('docs/superpowers/features.md', 'utf8');
  test('has lines', () => expect(featureLines(map).length).toBeGreaterThan(0));
  test('every line names a test that exists', () => expect(missing(map)).toEqual([]));
  test('a line whose test was removed fails', () =>
    expect(missing('- Look: `tests/journeys/gone.test.ts`\n')).toEqual(['- Look: `tests/journeys/gone.test.ts`']));
  test('a line with no test fails', () => expect(missing('- Look at nothing\n')).toHaveLength(1));
});
