import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { buildBody, buildCharacter, headsTall, readSource, REFERENCE_HEIGHT } from '../../src/convert/body';
import { characterIds, readCharacter } from '../../src/convert/characters';
import { add, length, scale, sub, transformPoint, type V3 } from '../../src/lib/maths';
import { seeded } from '../../src/lib/random';
import { numberedMaterials } from '../../src/model/character';
import { POSES, SCREEN_POSES } from '../../src/model/poses';
import { PARTS, partId } from '../../src/model/ramps';
import { skinMatrices, type Pose } from '../../src/model/skeleton';
import { encodeSplats, normalOf } from '../../src/model/splats';

const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');
const ids = characterIds();
const characters = ids.map((id) => readCharacter(id));
const bodies = new Map(characters.map((c) => [c.id, buildCharacter(c)]));

describe('the character files', () => {
  test('there are two, the man and the woman, and both pass the checker', () => expect(ids).toEqual(['man', 'woman']));

  test('A5: two builds of each give identical bytes', () => {
    for (const c of characters) {
      const again = buildCharacter(readCharacter(c.id));
      expect(sha(encodeSplats(again.splats)), c.id).toBe(sha(encodeSplats(bodies.get(c.id)!.splats)));
      expect(JSON.stringify(again.skeleton), c.id).toBe(JSON.stringify(bodies.get(c.id)!.skeleton));
    }
  }, 30_000);

  // Old against new: look test 1's body, built before this change, hashed. The 12 approved pictures rest on it.
  test("look test 1's body is byte for byte what it was", () => {
    const b = buildBody();
    expect(sha(encodeSplats(b.splats))).toBe('96b9c6ac6d4218cf5626b820bb583a064d7425ac64b957cc725c1b24bf9a7628');
    expect(sha(JSON.stringify(b.skeleton))).toBe('b92353b3b30490e1e599b0a5f7d3971ec230cdd4048ec202b389ff3c2f413aaf');
  });
});

describe('B2: proportions', () => {
  for (const c of characters)
    test(`the ${c.id} stands 7.2 to 7.8 heads tall`, () => {
      const h = headsTall(bodies.get(c.id)!.source);
      console.log(`${c.id}: ${h.toFixed(2)} heads, ${bodies.get(c.id)!.source.height.toFixed(3)} m`);
      expect(h).toBeGreaterThanOrEqual(7.2);
      expect(h).toBeLessThanOrEqual(7.8);
    });

  test('each is as tall as its file says, at one scale, so the woman is shorter by her ratio', () => {
    for (const c of characters) expect(bodies.get(c.id)!.source.height).toBeCloseTo(c.proportions.height * REFERENCE_HEIGHT, 6);
    const [man, woman] = ['man', 'woman'].map((id) => bodies.get(id)!.source.height);
    expect(woman! / man!).toBeCloseTo(readCharacter('woman').proportions.height / readCharacter('man').proportions.height, 6);
  });

  test('a bone scale grows the head about the neck and leaves the hands and feet where they were', () => {
    // Without a height, so nothing is scaled after the bone scale and the two can be compared in place.
    const { targets } = readCharacter('man').proportions;
    const plain = readSource(undefined, { targets });
    const big = readSource(undefined, { targets, boneScale: { head: [1.2, 1.2, 1.2] } });
    const bone = (s: typeof plain, name: string) => s.skeleton.bones.find((b) => b.name === name)!;
    const headLength = (s: typeof plain) => length(sub(bone(s, 'head').tail, bone(s, 'head').head));
    expect(headLength(big) / headLength(plain)).toBeCloseTo(1.2, 6);
    expect(big.height).toBeGreaterThan(plain.height);
    for (const name of ['foot.L', 'wrist.R', 'neck01']) expect(bone(big, name).head, name).toEqual(bone(plain, name).head);
  });
});

describe('B3: every splat of each bare body', () => {
  for (const c of characters) {
    const body = bodies.get(c.id)!;
    const s = body.splats;

    test(`the ${c.id}: unit normal and rotation, 4 weights summing to 255, a material and a part it has`, () => {
      const materials = new Set(numberedMaterials(c).map((m) => m.id));
      const bad: string[] = [];
      for (let i = 0; i < s.count && bad.length < 10; i++) {
        if (Math.abs(Math.hypot(...s.rotation.subarray(i * 4, i * 4 + 4)) - 1) > 1e-5) bad.push(`${i} rotation`);
        if (Math.abs(length(normalOf(s, i)) - 1) > 1e-5) bad.push(`${i} normal`);
        if (s.weights.subarray(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0) !== 255) bad.push(`${i} weights`);
        for (const j of s.joints.subarray(i * 4, i * 4 + 4)) if (j >= body.skeleton.bones.length) bad.push(`${i} joint`);
        if (!materials.has(s.material[i]!)) bad.push(`${i} material ${s.material[i]}`);
        if (!(s.part[i]! > 0 && s.part[i]! < PARTS.length)) bad.push(`${i} part`);
      }
      expect(bad).toEqual([]);
    });

    test(`the ${c.id}: the body is all skin and the ground all ground`, () => {
      const [skin, ground] = [1, numberedMaterials(c).at(-1)!.id];
      for (let i = 0; i < s.count; i++) expect(s.material[i]).toBe(s.part[i] === partId('ground') ? ground : skin);
    });

    test(`the ${c.id}: in the 3 screen poses, skinned splat centres stay within 0.5% of body height of the skinned mesh`, () => {
      const sk = body.skeleton, src = body.source;
      const picks = Array.from({ length: 2000 }, ((r) => () => Math.floor(r() * body.samples.length))(seeded(5)));
      let worst = 0;
      for (const pose of SCREEN_POSES.map((p): Pose => POSES[p])) {
        const m = skinMatrices(sk, pose);
        const skin = (p: V3, infl: [number, number][]) => {
          const total = infl.reduce((a, [, w]) => a + w, 0);
          return infl.reduce((acc, [bone, w]) => add(acc, scale(transformPoint(m[bone]!, p), w / total)), [0, 0, 0] as V3);
        };
        for (const i of picks) {
          const posed = skin(Array.from(s.centre.subarray(i * 3, i * 3 + 3)) as V3, [0, 1, 2, 3].map((k) => [s.joints[i * 4 + k]!, s.weights[i * 4 + k]!]));
          const { tri, b } = body.samples[i]!;
          const ref = src.tris[tri]!.reduce((acc, v, k) => add(acc, scale(skin(src.positions[v]!, src.weights[v]!), b[k]!)), [0, 0, 0] as V3);
          worst = Math.max(worst, length(sub(posed, ref)));
        }
      }
      console.log(`${c.id} B3 worst: ${((worst / sk.height) * 100).toFixed(3)}% of body height`);
      expect(worst / sk.height).toBeLessThan(0.005);
    });

    test(`the ${c.id}: the splat file is at most 3,500,000 bytes (B7)`, () => expect(encodeSplats(s).length).toBeLessThanOrEqual(3_500_000));
  }
});
