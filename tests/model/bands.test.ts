import { describe, expect, test } from 'bun:test';
import { band, roles, STYLES, stepNames } from '../../src/model/bands';

describe('step names from a ramp length', () => {
  test('3 steps: line, shadow, base, and middle is base', () => {
    expect(stepNames(3)).toEqual(['line', 'shadow', 'base']);
    expect(roles(stepNames(3))).toEqual({ line: 0, shadow: 1, middle: 2, base: 2, shine: -1 });
  });
  test('4 steps: line, shadow, middle, base', () => {
    expect(stepNames(4)).toEqual(['line', 'shadow', 'middle', 'base']);
    expect(roles(stepNames(4))).toEqual({ line: 0, shadow: 1, middle: 2, base: 3, shine: -1 });
  });
  test('5 steps: shine is the last', () => {
    expect(stepNames(5)).toEqual(['line', 'shadow', 'middle', 'base', 'shine']);
    expect(roles(stepNames(5))).toEqual({ line: 0, shadow: 1, middle: 2, base: 3, shine: 4 });
  });
  test('6 steps: shine is the last and the fifth is unused', () => {
    expect(stepNames(6)).toEqual(['line', 'shadow', 'middle', 'base', null, 'shine']);
    expect(roles(stepNames(6))).toEqual({ line: 0, shadow: 1, middle: 2, base: 3, shine: 5 });
  });
  test('other lengths are refused', () => {
    expect(() => stepNames(2)).toThrow();
    expect(() => stepNames(7)).toThrow();
  });
  test('a ramp can name its own steps', () => {
    expect(roles(['line', 'shadow', null, 'base', 'middle'])).toEqual({ line: 0, shadow: 1, middle: 4, base: 3, shine: -1 });
  });
  test('named steps need a line, a shadow and a base, each once', () => {
    expect(() => roles(['line', 'shadow', 'middle'])).toThrow(/base/);
    expect(() => roles(['line', 'shadow', 'base', 'base'])).toThrow(/twice/);
  });
});

describe('the band map', () => {
  test('anime: base at 0.55 and up, middle from 0.45, shadow below', () => {
    expect(STYLES.anime).toEqual({ id: 1, middle: 0.45, base: 0.55 });
    expect(band('anime', 0.9, false)).toBe('base');
    expect(band('anime', 0.55, false)).toBe('base');
    expect(band('anime', 0.5, false)).toBe('middle');
    expect(band('anime', 0.45, false)).toBe('middle');
    expect(band('anime', 0.44, false)).toBe('shadow');
    expect(band('anime', 0, false)).toBe('shadow');
  });
  test('anime: a cast shadow drops base and middle to shadow, never below', () => {
    for (const light of [0, 0.3, 0.5, 0.7, 1]) expect(band('anime', light, true)).toBe('shadow');
  });
  test('five is the old even split and has no band map', () => {
    expect(STYLES.five.id).toBe(0);
    expect(() => band('five', 0.5, false)).toThrow();
  });
});
