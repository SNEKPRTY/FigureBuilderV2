import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { journeysRan, readLists } from '../../scripts/journeys-ran';

const files = ['tests/journeys/a.test.ts', 'tests/journeys/b.test.ts'];

describe('journeys-ran', () => {
  test('passes when the pieces together ran exactly every journey', () => {
    expect(journeysRan([['tests/journeys/b.test.ts'], ['tests/journeys/a.test.ts']], files, 6)).toEqual([]);
  });

  test('fails when a piece skipped a file', () => {
    expect(journeysRan([['tests/journeys/a.test.ts'], []], files, 6)).toEqual([
      'Not run: tests/journeys/b.test.ts',
    ]);
  });

  test('fails when a file ran twice', () => {
    expect(journeysRan([files, ['tests/journeys/a.test.ts']], files, 6)).toEqual([
      'Ran more than once: tests/journeys/a.test.ts',
    ]);
  });

  test('fails when a piece ran a file that is not a journey', () => {
    expect(journeysRan([[...files, 'tests/journeys/gone.test.ts'], []], files, 6)).toEqual([
      'Not a journey: tests/journeys/gone.test.ts',
    ]);
  });

  test('fails when a piece sent no list', () => {
    expect(journeysRan([files], files, 6)).toEqual(['Lists from 1 pieces, not 2']);
  });

  test('expects one list from each piece that was dealt a journey', () => {
    expect(journeysRan([['tests/journeys/a.test.ts'], ['tests/journeys/b.test.ts']], files, 6)).toEqual([]);
    const many = Array.from({ length: 8 }, (_, i) => `tests/journeys/${i}.test.ts`);
    expect(journeysRan([many.slice(0, 3), many.slice(3)], many, 6)).toEqual(['Lists from 2 pieces, not 6']);
  });

  test('fails when there are no journeys at all', () => {
    expect(journeysRan([[], [], [], [], [], []], [], 6)).toEqual(['No journeys in tests/journeys/']);
  });

  test('reads only each piece\'s own ran.txt', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pieces-'));
    const put = (f: string, text: string) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); };
    put('journeys-2/ran.txt', 'tests/journeys/b.test.ts\n');
    put('journeys-1/ran.txt', 'tests/journeys/a.test.ts\n\n');
    put('journeys-1/shots/ran.txt', 'tests/journeys/gone.test.ts\n');
    put('journeys-1/shots/look-ran.txt', 'tests/journeys/gone.test.ts\n');
    put('stray-ran.txt', 'tests/journeys/gone.test.ts\n');
    expect(readLists(dir)).toEqual([['tests/journeys/a.test.ts'], ['tests/journeys/b.test.ts']]);
  });
});
