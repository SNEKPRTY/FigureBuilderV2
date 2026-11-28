import { describe, expect, test } from 'bun:test';
import { journeysRan } from '../../scripts/journeys-ran';

const files = ['tests/journeys/a.test.ts', 'tests/journeys/b.test.ts'];

describe('journeys-ran', () => {
  test('passes when the pieces together ran exactly every journey', () => {
    expect(journeysRan([['tests/journeys/b.test.ts'], [], ['tests/journeys/a.test.ts'], [], [], []], files, 6)).toEqual([]);
  });

  test('fails when a piece skipped a file', () => {
    expect(journeysRan([['tests/journeys/a.test.ts'], [], [], [], [], []], files, 6)).toEqual([
      'Not run: tests/journeys/b.test.ts',
    ]);
  });

  test('fails when a file ran twice', () => {
    expect(journeysRan([files, ['tests/journeys/a.test.ts'], [], [], [], []], files, 6)).toEqual([
      'Ran more than once: tests/journeys/a.test.ts',
    ]);
  });

  test('fails when a piece ran a file that is not a journey', () => {
    expect(journeysRan([[...files, 'tests/journeys/gone.test.ts'], [], [], [], [], []], files, 6)).toEqual([
      'Not a journey: tests/journeys/gone.test.ts',
    ]);
  });

  test('fails when a piece sent no list', () => {
    expect(journeysRan([files, [], [], [], []], files, 6)).toEqual(['Lists from 5 pieces, not 6']);
  });

  test('fails when there are no journeys at all', () => {
    expect(journeysRan([[], [], [], [], [], []], [], 6)).toEqual(['No journeys in tests/journeys/']);
  });
});
