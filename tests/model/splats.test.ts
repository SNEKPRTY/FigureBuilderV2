import { describe, expect, test } from 'bun:test';
import { normalize, quatFromZ, type V3 } from '../../src/lib/maths';
import { seeded } from '../../src/lib/random';
import { decodeSplats, emptySplats, encodeSplats, normalOf } from '../../src/model/splats';

function randomSet(n: number) {
  const rnd = seeded(7);
  const s = emptySplats(n);
  for (let i = 0; i < n; i++) {
    s.centre.set([rnd() * 2 - 1, rnd() * 2, rnd() - 0.5], i * 3);
    s.rotation.set(quatFromZ(normalize([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])), i * 4);
    s.scale.set([0.004, 0.004, 0.002], i * 3);
    s.joints.set([i % 163, 1, 2, 3], i * 4);
    s.weights.set([200, 55, 0, 0], i * 4);
    s.uv.set([rnd(), rnd()], i * 2);
    s.material[i] = 1 + (i % 3);
    s.part[i] = i % 12;
  }
  return s;
}

describe('splat file', () => {
  test('round trips within its quantisation', () => {
    const s = randomSet(500);
    const t = decodeSplats(encodeSplats(s));
    expect(t.count).toBe(500);
    expect(Array.from(t.centre)).toEqual(Array.from(s.centre));
    expect(Array.from(t.joints)).toEqual(Array.from(s.joints));
    expect(Array.from(t.weights)).toEqual(Array.from(s.weights));
    expect(Array.from(t.material)).toEqual(Array.from(s.material));
    expect(Array.from(t.part)).toEqual(Array.from(s.part));
    for (let i = 0; i < 500; i++) {
      const a = normalOf(s, i), b = normalOf(t, i);
      expect(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]).toBeGreaterThan(0.9999);
      expect(Math.abs(t.scale[i * 3]! - s.scale[i * 3]!)).toBeLessThan(1e-6);
    }
  });
  test('the same set encodes to the same bytes', () => expect(encodeSplats(randomSet(50))).toEqual(encodeSplats(randomSet(50))));
  test('a file that is not a splat file is refused', () => expect(() => decodeSplats(new Uint8Array(16))).toThrow('not a splat file'));
  test('a short file is refused', () => expect(() => decodeSplats(encodeSplats(randomSet(10)).slice(0, 60))).toThrow('ends early'));
  test('the normal is the rotated +Z', () => {
    const s = emptySplats(1);
    const n: V3 = normalize([1, 2, 3]);
    s.rotation.set(quatFromZ(n));
    const m = normalOf(s, 0);
    for (let k = 0; k < 3; k++) expect(m[k]).toBeCloseTo(n[k]!, 6);
  });
});
