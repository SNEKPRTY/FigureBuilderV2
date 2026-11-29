import { describe, expect, test } from 'bun:test';
import { seeded } from '../../src/lib/random';
import { checkCharacter, MAX_SHAPES, numberedMaterials, REGIONS, type Character, type Known, type Shape } from '../../src/model/character';
import { DUEL } from '../../src/model/duel';
import { GROUND } from '../../src/model/ramps';

// A small stand-in for the rig and the vendored targets, so the checker is tested on its own.
const known: Known = {
  bones: ['root', 'spine01', 'head', 'neck01', 'wrist.L', 'wrist.R', 'foot.L', 'foot.R', 'upperarm01.L'],
  targets: new Map([
    ['a.target.gz', [0, 1]],
    ['b.target.gz', [0, 1]],
  ]),
};

/** A good character made from a seed: every number and pick comes from it, so each run checks the same files. */
function goodCharacter(seed: number): Character {
  const rnd = seeded(seed);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)]!;
  const ramp = (n: number) => Array.from({ length: n }, () => pick(DUEL));
  const shape = (): Shape =>
    pick([
      { kind: 'ellipsoid', bone: pick(known.bones), centre: [0, rnd(), 0], radii: [0.1, 0.1, 0.1] },
      { kind: 'tube', bones: [pick(known.bones)], points: [{ at: [0, 0, 0], radius: 0.05 }, { at: [0, rnd(), 0], radius: 0.02 }] },
      { kind: 'shell', region: pick(REGIONS), offset: 0.01, from: 0.2, to: 0.6 },
    ] as Shape[]);
  return {
    id: 'test-' + Math.floor(rnd() * 100),
    name: 'Test',
    proportions: {
      targets: [{ file: 'a.target.gz', weight: rnd() }, { file: 'b.target.gz', weight: rnd() }],
      boneScale: { head: [0.8 + rnd() * 0.45, 1, 1] },
      height: 0.85 + rnd() * 0.15,
    },
    materials: [
      { id: 'skin', name: 'Skin', ramp: ramp(3 + Math.floor(rnd() * 4)) },
      { id: 'cloth', name: 'Cloth', ramp: ramp(4), steps: { line: 0, shadow: 1, middle: 2, base: 3 } },
    ],
    parts: [{ id: 'coat', kind: 'garment', material: 'cloth', shapes: Array.from({ length: 1 + Math.floor(rnd() * 5) }, shape), covers: [pick(REGIONS)] }],
    face: { painting: 'face.png', eyeHeight: 0.55, eyeGap: 0.24 },
  };
}

const failures = (c: unknown) => {
  const r = checkCharacter(c, known);
  return r.ok ? [] : r.failures;
};

describe('the character checker (A1)', () => {
  test('20 good files from fixed seeds pass', () => {
    for (let seed = 1; seed <= 20; seed++) expect(failures(goodCharacter(seed)), `seed ${seed}`).toEqual([]);
  });

  // Each bad file is a good one with one thing broken; the checker names that thing and nothing else.
  const bad: [string, (c: Character) => void, RegExp][] = [
    ['a colour outside DUEL', (c) => (c.materials[0]!.ramp[0] = '123456'), /123456, which is not a DUEL colour/],
    ['a ramp of 2 steps', (c) => (c.materials[0]!.ramp = c.materials[0]!.ramp.slice(0, 2)), /skin needs a ramp of 3 to 6 steps/],
    ['a ramp of 7 steps', (c) => (c.materials[0]!.ramp = Array(7).fill(DUEL[0])), /skin needs a ramp of 3 to 6 steps/],
    ['a bone the rig lacks', (c) => (c.parts[0]!.shapes = [{ kind: 'ellipsoid', bone: 'tail', centre: [0, 0, 0], radii: [1, 1, 1] }]), /bone tail, which the rig does not have/],
    ['a tube on a bone the rig lacks', (c) => (c.parts[0]!.shapes = [{ kind: 'tube', bones: ['head', 'wing'], points: [] }]), /bone wing, which the rig does not have/],
    ['a target not vendored', (c) => c.proportions.targets.push({ file: 'z.target.gz', weight: 0.5 }), /z.target.gz is not in the vendored set/],
    ['a weight out of range', (c) => (c.proportions.targets[0]!.weight = 1.5), /a.target.gz has weight 1.5, outside 0 to 1/],
    ['more than 200 shapes', (c) => (c.parts[0]!.shapes = Array(MAX_SHAPES + 1).fill(c.parts[0]!.shapes[0])), /201 shapes; at most 200/],
    ['a bone that may not be scaled', (c) => (c.proportions.boneScale = { spine01: [1, 1, 1] }), /spine01 cannot be scaled/],
    ['a bone scale out of range', (c) => (c.proportions.boneScale = { head: [1.3, 1, 1] }), /scale of head must be three numbers from 0.8 to 1.25/],
    ['a height out of range', (c) => (c.proportions.height = 1.1), /height must be from 0.85 to 1/],
    ['no skin', (c) => (c.materials[0]!.id = 'hide'), /needs a material with the id skin/],
    ['a part in a missing material', (c) => (c.parts[0]!.material = 'silk'), /material silk, which the character does not have/],
    ['a shell off no region', (c) => (c.parts[0]!.shapes = [{ kind: 'shell', region: 'tail', offset: 0, from: 0, to: 1 }]), /lifts off tail, which is not a body region/],
    ['a step past the ramp', (c) => (c.materials[1]!.steps = { line: 0, shadow: 1, base: 9 }), /puts base on step 9/],
    ['a part id taken by a body region', (c) => (c.parts[0]!.id = 'head'), /part id head is already taken/],
    ['a face painting outside its folder', (c) => (c.face!.painting = '../man/face.png'), /face.painting must be the name of a PNG picture/],
    ['a face painting that is not a PNG', (c) => (c.face!.painting = 'face.jpg'), /face.painting must be the name of a PNG picture/],
    ['eyes too high on the head', (c) => (c.face!.eyeHeight = 0.95), /face.eyeHeight must be from 0.3 to 0.8 head heights/],
    ['an eye height that is not a number', (c) => (c.face!.eyeHeight = 'x' as never), /face.eyeHeight must be from/],
    ['eyes too far apart', (c) => (c.face!.eyeGap = 0.5), /face.eyeGap must be from 0.15 to 0.4 head heights/],
    ['a face that is not an object', (c) => (c.face = 'face.png' as never), /face must give painting, eyeHeight and eyeGap/],
  ];
  for (const [what, breakIt, says] of bad)
    test(`a file with ${what} fails, saying so`, () => {
      const c = structuredClone(goodCharacter(7));
      breakIt(c);
      const f = failures(c);
      expect(f.some((m) => says.test(m)), f.join(' | ')).toBe(true);
      expect(f).toHaveLength(1);
    });

  test('something that is not a character file fails in plain words', () => {
    expect(failures(null)).toEqual(['The character file is not an object.']);
    expect(failures({}).length).toBeGreaterThan(3);
  });
});

describe('a character in the ramp table', () => {
  test('its materials are numbered from 1 in file order, then the ground, with named steps in ramp order', () => {
    const c = goodCharacter(3);
    const n = numberedMaterials(c);
    expect(n.map((m) => [m.id, m.name])).toEqual([[1, 'Skin'], [2, 'Cloth'], [3, 'ground']]);
    expect(n[1]!.steps).toEqual(['line', 'shadow', 'middle', 'base']);
    expect(n[0]!.steps).toBeUndefined();
    expect(n[2]!.ramp).toEqual(GROUND.ramp);
  });
});
