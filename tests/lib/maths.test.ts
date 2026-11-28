import { describe, expect, test } from 'bun:test';
import { compose, invertRigid, mul, normalize, quatFromAxisAngle, quatFromZ, rotate, transformPoint, type V3 } from '../../src/lib/maths';
import { seeded } from '../../src/lib/random';

describe('maths', () => {
  test('quatFromZ turns +Z onto the normal, for many normals', () => {
    const rnd = seeded(1);
    for (let i = 0; i < 1000; i++) {
      const n = normalize([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
      const r = rotate(quatFromZ(n), [0, 0, 1]);
      for (let k = 0; k < 3; k++) expect(r[k]).toBeCloseTo(n[k]!, 9);
    }
    expect(rotate(quatFromZ([0, 0, -1]), [0, 0, 1])[2]).toBeCloseTo(-1, 9);
  });
  test('a matrix times its rigid inverse is the identity', () => {
    const m = compose([1, 2, 3], quatFromAxisAngle([1, 1, 0], 0.7), [2, 2, 2]);
    const p: V3 = [0.3, -0.2, 5];
    const q = transformPoint(mul(invertRigid(m), m), p);
    for (let k = 0; k < 3; k++) expect(q[k]).toBeCloseTo(p[k]!, 9);
  });
  test('the generator repeats from its seed and differs by seed', () => {
    const a = seeded(42), b = seeded(42), c = seeded(43);
    const xs = Array.from({ length: 5 }, a), ys = Array.from({ length: 5 }, b), zs = Array.from({ length: 5 }, c);
    expect(xs).toEqual(ys);
    expect(xs).not.toEqual(zs);
    for (const x of xs) expect(x >= 0 && x < 1).toBe(true);
  });
});
