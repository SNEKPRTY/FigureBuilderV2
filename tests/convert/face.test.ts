// The painted face, built: the painting's own rules (F1), what a bad painting is told, and how the face is
// sampled, on the test-only character face-test and on every committed character that has a face.
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCharacter, readSource } from '../../src/convert/body';
import { characterIds, readCharacter, readPainting } from '../../src/convert/characters';
import { FINE, facePainter, headHeight, MAX_PAINTING } from '../../src/convert/face';
import type { Picture } from '../../src/convert/png';
import type { Character } from '../../src/model/character';
import { partId } from '../../src/model/ramps';
import { normalOf } from '../../src/model/splats';
import { encodePng } from './support/png';

const FIXTURES = join(import.meta.dir, '../fixtures/characters');
const faceTest = readCharacter('face-test', FIXTURES);
const painting = readPainting(faceTest, FIXTURES)!;
const body = buildCharacter(faceTest, undefined, painting);
const number = (ch: Character) => (id: string) => ch.materials.findIndex((m) => m.id === id) + 1;

/** Every character with a face painting: the fixture, and each committed one whose file has a face. */
const painted = [
  { ch: faceTest, picture: painting },
  ...characterIds().map((id) => readCharacter(id)).filter((ch) => ch.face).map((ch) => ({ ch, picture: readPainting(ch)! })),
];

describe('F1: a face painting is in its character\'s own colours', () => {
  for (const { ch, picture } of painted)
    test(`the ${ch.id}: every texel is clear or solid, and every solid one is a colour of exactly one of its ramps`, () => {
      const owners = (c: string) => ch.materials.filter((m) => m.ramp.includes(c)).map((m) => m.id);
      const bad = new Map<string, number>();
      let solid = 0;
      for (let i = 0; i < picture.width * picture.height; i++) {
        const a = picture.data[i * 4 + 3]!;
        if (a === 0) continue;
        solid++;
        const hex = Array.from(picture.data.subarray(i * 4, i * 4 + 3), (v) => v.toString(16).padStart(2, '0')).join('');
        const why = a !== 255 ? `half clear ${hex}` : owners(hex).length !== 1 ? `${hex} in ${owners(hex).length} ramps` : '';
        if (why) bad.set(why, (bad.get(why) ?? 0) + 1);
      }
      expect([...bad]).toEqual([]);
      expect(solid).toBeGreaterThan(0);
      expect(Math.max(picture.width, picture.height)).toBeLessThanOrEqual(MAX_PAINTING);
    });
});

describe('a painting the build cannot use is refused, saying why', () => {
  const source = readSource(undefined, faceTest.proportions);
  const paint = (texels: [number, number, number, number][], width = 4, height = 4): Picture => {
    const data = new Uint8Array(width * height * 4);
    texels.forEach((t, i) => data.set(t, i * 4));
    return { width, height, data };
  };
  const refuse = (p: Picture | undefined, ch: Character = faceTest) => {
    try {
      facePainter(ch, source, p, number(ch));
    } catch (e) {
      return String(e);
    }
    return 'built';
  };

  test('a colour that is in none of its ramps', () => expect(refuse(paint([[1, 2, 3, 255]]))).toContain("uses 010203, which is in none of the face-test's ramps (1 texel)"));
  test('a texel that is half clear', () => expect(refuse(paint([[0xf5, 0xf7, 0xfa, 128]]))).toContain('half clear'));
  test('a painting too large', () => expect(refuse(paint([], MAX_PAINTING + 1, 2))).toContain(`at most ${MAX_PAINTING} by ${MAX_PAINTING}`));
  test('a colour two of its ramps share', () => {
    const twice: Character = { ...faceTest, materials: [...faceTest.materials, { id: 'sclera', name: 'Sclera', ramp: ['828b98', 'cdd2da', 'f5f7fa'] }] };
    expect(refuse(paint([[0xf5, 0xf7, 0xfa, 255]]), twice)).toContain('in the ramps of eye-white and sclera');
  });
  test('a face entry with no painting given', () => expect(refuse(undefined)).toContain('has a face entry but no face painting'));
  test('a face entry whose painting is not in its folder', () => {
    const dir = mkdtempSync(join(tmpdir(), 'face-'));
    mkdirSync(join(dir, 'face-test'));
    expect(() => readPainting(faceTest, dir)).toThrow('names the face painting face.png, which is not in');
    writeFileSync(join(dir, 'face-test', 'face.png'), encodePng(1, 1, new Uint8Array([0, 0, 0, 0])));
    expect(readPainting(faceTest, dir)!.width).toBe(1);
  });
  test('no face entry: nothing is painted, nothing read', () => {
    const { face: _, ...bare } = faceTest;
    expect(facePainter(bare, source, undefined, number(bare))).toBeUndefined();
    expect(readPainting(bare, '/nowhere')).toBeUndefined();
  });
});

describe('the face-test body', () => {
  const s = body.splats;
  const h = body.skeleton.spacing;
  const fine = [...Array(s.count).keys()].filter((i) => s.scale[i * 3]! < h * 0.66 * 0.5);
  const painted = [...Array(s.count).keys()].filter((i) => s.material[i]! > 1 && s.part[i] !== partId('ground'));

  test('the face is sampled at a third of the body\'s spacing, about 4,000 splats at most (spec 5.4, 5.7)', () => {
    console.log(`${fine.length} fine face splats of ${s.count}`);
    expect(fine.length).toBeGreaterThan(1000);
    expect(fine.length).toBeLessThanOrEqual(4000);
    for (const i of fine) expect(s.scale[i * 3]).toBeCloseTo((0.66 * h) / FINE, 6);
  });

  test('every painted splat is a fine one on the front of the head, and each colour of the painting is there', () => {
    expect(painted.filter((i) => !fine.includes(i) || s.part[i] !== partId('head') || normalOf(s, i)[2] <= 0.2)).toEqual([]);
    const used = new Set(painted.map((i) => s.material[i]));
    expect([...used].sort()).toEqual([2, 3, 4, 5, 6, 7]); // eye whites, irises, pupils, lids, brows, mouth
  });

  test('each paint lands where it is painted: the pupils in the eyes, the eyes either side of the middle, level', () => {
    const head = headHeight(body.source);
    const eyeLine = head.neck + faceTest.face!.eyeHeight * head.size;
    const texel = (faceTest.face!.eyeGap * head.size) / (painting.width / 2);
    const pupils = painted.filter((i) => s.material[i] === 4).map((i) => [s.centre[i * 3]!, s.centre[i * 3 + 1]!]);
    for (const side of [-1, 1]) {
      const these = pupils.filter(([x]) => Math.sign(x!) === side);
      expect(these.length, `side ${side}`).toBeGreaterThan(2);
      const [mx, my] = [0, 1].map((k) => these.reduce((a, p) => a + p[k]!, 0) / these.length);
      // The fixture's pupils are centred on the painting's eye centres, a quarter and three quarters across.
      expect(Math.abs(mx! - (side * painting.width * texel) / 4) / texel, `side ${side} across`).toBeLessThan(1.5);
      expect(Math.abs(my! - eyeLine) / texel, `side ${side} up`).toBeLessThan(1.5);
    }
  });

  test('outside the face nothing changes: all skin, and the same splats as with no face where the face is not', () => {
    for (let i = 0; i < s.count; i++) if (s.part[i] !== partId('head') && s.part[i] !== partId('ground')) expect(s.material[i]).toBe(1);
    const { face: _, ...bare } = faceTest;
    const plain = buildCharacter(bare);
    const coarse = s.count - fine.length;
    // Only the face's triangles are sampled differently, so the rest is within the face's share of the count.
    expect(Math.abs(coarse - plain.splats.count)).toBeLessThan(fine.length);
  });
});
