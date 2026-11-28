import { describe, expect, test } from 'bun:test';
import { DUEL, isDuel } from '../../src/model/duel';
import { MATERIALS, MAX_STEPS } from '../../src/model/ramps';

describe('DUEL and the ramps (AC8)', () => {
  test('the palette has 256 distinct colours', () => {
    expect(DUEL).toHaveLength(256);
    expect(new Set(DUEL).size).toBe(256);
  });
  test('every ramp colour is a DUEL colour', () => {
    for (const m of MATERIALS) for (const c of m.ramp) expect(isDuel(c), `${m.name} ${c}`).toBe(true);
  });
  test('a colour off DUEL is caught', () => expect(isDuel('123456')).toBe(false));
  test('every ramp has 3 to 6 steps, darkest first, no repeats', () => {
    const luma = (h: string) => 0.2126 * parseInt(h.slice(0, 2), 16) + 0.7152 * parseInt(h.slice(2, 4), 16) + 0.0722 * parseInt(h.slice(4, 6), 16);
    for (const m of MATERIALS) {
      expect(m.ramp.length).toBeGreaterThanOrEqual(3);
      expect(m.ramp.length).toBeLessThanOrEqual(MAX_STEPS);
      expect(new Set(m.ramp).size).toBe(m.ramp.length);
      for (let i = 1; i < m.ramp.length; i++) expect(luma(m.ramp[i]!)).toBeGreaterThan(luma(m.ramp[i - 1]!));
    }
  });
  test('no two materials share a colour', () => {
    const all = MATERIALS.flatMap((m) => m.ramp);
    expect(new Set(all).size).toBe(all.length);
  });
});
