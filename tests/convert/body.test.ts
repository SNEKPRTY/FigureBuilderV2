import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { add, length, scale, sub, transformPoint, type V3 } from '../../src/lib/maths';
import { POSES, SCREEN_POSES } from '../../src/model/poses';
import { seeded } from '../../src/lib/random';
import { buildBody, readSource } from '../../src/convert/body';
import { MATERIALS, PARTS } from '../../src/model/ramps';
import { skinMatrices, type Pose } from '../../src/model/skeleton';
import { encodeSplats, normalOf } from '../../src/model/splats';

const source = readSource();
const body = buildBody(source);
const s = body.splats;

describe('conversion', () => {
  test('AC1: two runs give identical bytes', () => {
    const again = buildBody(readSource());
    const hash = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
    expect(hash(encodeSplats(again.splats))).toBe(hash(encodeSplats(s)));
    expect(JSON.stringify(again.skeleton)).toBe(JSON.stringify(body.skeleton));
  });

  test('AC2: the body has 40,000 to 64,000 splats', () => {
    expect(s.count).toBeGreaterThanOrEqual(40_000);
    expect(s.count).toBeLessThanOrEqual(64_000);
  });

  test('AC2: every splat has a unit normal and rotation, 4 weights summing to 255, real ids', () => {
    const bad: string[] = [];
    const materials = new Set(MATERIALS.map((m) => m.id));
    for (let i = 0; i < s.count; i++) {
      const q = s.rotation.subarray(i * 4, i * 4 + 4);
      if (Math.abs(Math.hypot(...q) - 1) > 1e-5) bad.push(`${i} rotation`);
      if (Math.abs(length(normalOf(s, i)) - 1) > 1e-5) bad.push(`${i} normal`);
      const w = s.weights.subarray(i * 4, i * 4 + 4);
      if (w.reduce((a, b) => a + b, 0) !== 255) bad.push(`${i} weights`);
      for (const j of s.joints.subarray(i * 4, i * 4 + 4)) if (j >= body.skeleton.bones.length) bad.push(`${i} joint`);
      if (!materials.has(s.material[i]!)) bad.push(`${i} material`);
      if (!(s.part[i]! > 0 && s.part[i]! < PARTS.length)) bad.push(`${i} part`);
      if (bad.length > 10) break;
    }
    expect(bad).toEqual([]);
  });

  test('AC2: the ground is its own part and at most 4,000 splats', () => {
    const ground = s.part.filter((p) => p === PARTS.indexOf('ground')).length;
    expect(ground).toBeGreaterThan(0);
    expect(ground).toBeLessThanOrEqual(4000);
  });

  test('AC3: in the 3 screen poses, skinned splat centres stay within 0.5% of body height of the skinned source surface', () => {
    const sk = body.skeleton;
    const poses: Pose[] = SCREEN_POSES.map((p) => POSES[p]);
    const rnd = seeded(5);
    const picks = Array.from({ length: 2000 }, () => Math.floor(rnd() * body.samples.length));
    let worst = 0;
    for (const pose of poses) {
      const m = skinMatrices(sk, pose);
      const skin = (p: V3, infl: [number, number][]) => {
        const total = infl.reduce((a, [, w]) => a + w, 0);
        return infl.reduce((acc, [bone, w]) => add(acc, scale(transformPoint(m[bone]!, p), w / total)), [0, 0, 0] as V3);
      };
      for (const i of picks) {
        const c = Array.from(s.centre.subarray(i * 3, i * 3 + 3)) as V3;
        const infl: [number, number][] = [0, 1, 2, 3].map((k) => [s.joints[i * 4 + k]!, s.weights[i * 4 + k]!]);
        const posed = skin(c, infl);
        const { tri, b } = body.samples[i]!;
        const ref = source.tris[tri]!.reduce(
          (acc, v, k) => add(acc, scale(skin(source.positions[v]!, source.weights[v]!), b[k]!)),
          [0, 0, 0] as V3,
        );
        worst = Math.max(worst, length(sub(posed, ref)));
      }
    }
    console.log(`AC3 worst: ${((worst / sk.height) * 100).toFixed(3)}% of body height`);
    expect(worst / sk.height).toBeLessThan(0.005);
  });

  test('the splat file is at most 2,500,000 bytes (AC20)', () => expect(encodeSplats(s).length).toBeLessThanOrEqual(2_500_000));
});
