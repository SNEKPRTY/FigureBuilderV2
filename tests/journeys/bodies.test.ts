// The two characters' bare bodies, opened with ?body=man and ?body=woman (look test 2, unit 3): each loads in its
// own ramps, and has no holes and nothing outside its reshaped mesh, standing (B6 on the bare bodies).
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { readSource } from '../../src/convert/body';
import { readCharacter } from '../../src/convert/characters';
import { numberedMaterials } from '../../src/model/character';
import { POSES } from '../../src/model/poses';
import { MATERIALS } from '../../src/model/ramps';
import { launch, open, ready, serve, shoot, type Served } from './support/app';
import { coverage, sourceMask } from './support/mask';

let served: Served;
let browser: Browser;

beforeAll(async () => {
  served = serve();
  browser = await launch();
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

const draw = (page: Page, view: object, pose: string) =>
  page.evaluate(
    ({ view, pose }) => {
      const look = (window as any).__look;
      look.show(view, pose);
      const p = look.pixels();
      return { width: p.width, height: p.height, data: Array.from(p.data as Uint8ClampedArray), vp: look.camera().viewProjection as number[] };
    },
    { view, pose },
  );

const angles = [
  { shot: 'front', turn: 0 },
  { shot: 'front', turn: 90 },
  { shot: 'front', turn: 180 },
  { shot: 'front', turn: 270 },
  { shot: 'angle', turn: 0 },
  { shot: 'above', turn: 0 },
];

for (const id of ['man', 'woman'] as const)
  describe(`the ${id}'s bare body`, () => {
    const character = readCharacter(id);
    let page: Page;
    let errors: string[];

    beforeAll(async () => {
      ({ page, errors } = await open(browser, `${served.url}?body=${id}`));
      await ready(page);
      await shoot(page, `body-${id}`);
    }, 90_000);
    afterAll(() => page?.context().close());

    test('opens with ?body= and draws every pixel in its own ramps, lines and ground on', async () => {
      const own = new Set(numberedMaterials(character).flatMap((m) => m.ramp.map((h) => parseInt(h, 16))));
      const r = await draw(page, { lines: true, ground: true }, 'stand');
      const stray = new Map<number, number>();
      let solid = 0, skin = 0;
      const skinRamp = new Set(character.materials[0]!.ramp.map((h) => parseInt(h, 16)));
      for (let i = 0; i < r.data.length; i += 4) {
        if (r.data[i + 3] !== 255) continue;
        solid++;
        const c = (r.data[i]! << 16) | (r.data[i + 1]! << 8) | r.data[i + 2]!;
        if (!own.has(c)) stray.set(c, (stray.get(c) ?? 0) + 1);
        if (skinRamp.has(c)) skin++;
      }
      expect([...stray].map(([c, n]) => `${c.toString(16).padStart(6, '0')} x${n}`)).toEqual([]);
      expect(solid).toBeGreaterThan(1000);
      expect(skin, 'pixels in its skin ramp').toBeGreaterThan(1000);
      expect(errors).toEqual([]);
    });

    // B6 on the bare body: standing, ground hidden, outlines off, against the character's own reshaped mesh.
    for (const size of [110, 165, 220])
      test(`no holes and nothing outside the body at ${size} pixels tall, standing`, async () => {
        const source = readSource(undefined, character.proportions);
        const report: string[] = [];
        for (const a of angles) {
          const r = await draw(page, { ...a, pixels: size, lines: false, ground: false }, 'stand');
          const solid = Uint8Array.from({ length: r.width * r.height }, (_, i) => (r.data[i * 4 + 3] === 255 ? 1 : 0));
          const c = coverage(sourceMask(r.vp, r.width, r.height, POSES.stand, source), solid, r.width, r.height);
          if (c.inside < 0.995 || c.edgeGaps > 0 || c.outside > 0 || c.insideCount < 100)
            report.push(`${a.shot} turned ${a.turn}: inside ${(c.inside * 100).toFixed(2)}% of ${c.insideCount}, edge gaps ${c.edgeGaps}, outside ${c.outside}`);
        }
        expect(report).toEqual([]);
      }, 120_000);
  });

describe('the address', () => {
  test("the woman's skin is her own, not look test 1's", () => {
    const first = new Set(MATERIALS.flatMap((m) => m.ramp));
    expect(readCharacter('woman').materials[0]!.ramp.filter((h) => first.has(h))).toEqual([]);
  });

  test('?pose=apose opens a character in the A-pose the sheet renders use', async () => {
    const { page, errors } = await open(browser, `${served.url}?body=woman&pose=apose`);
    await ready(page);
    expect(await page.evaluate(() => (window as any).__look.state)).toBe('ready');
    expect(errors).toEqual([]);
    await page.context().close();
  }, 90_000);

  test('a body that does not exist says it did not load, with Try again', async () => {
    for (const name of ['nobody', '..%2Fbody']) {
      const { page } = await open(browser, `${served.url}?body=${name}`);
      await page.getByText("The body didn't load.").waitFor({ timeout: 30_000 });
      expect(await page.getByRole('button', { name: 'Try again' }).isVisible()).toBe(true);
      await page.context().close();
    }
  }, 90_000);
});
