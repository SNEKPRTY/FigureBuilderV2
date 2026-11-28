import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { launch, open, ready, serve, shoot, type Served } from './support/app';
import { coverage, sourceMask } from './support/mask';

let served: Served;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  served = serve();
  browser = await launch();
  ({ page } = await open(browser, served.url));
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

/** The plate's art pixels, read back from the renderer through the test hook. */
const pixels = (p: Page) =>
  p.evaluate(async () => {
    const look = (window as any).__look;
    if (!look) return { width: 0, height: 0, data: [] as number[] };
    return look.pixels();
  });

describe('the look test', () => {
  test('the plate shows the body', async () => {
    await ready(page).catch(() => {});
    await shoot(page, 'look-first');
    const { data } = await pixels(page);
    let solid = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] === 255) solid++;
    expect(solid, 'solid pixels on the plate').toBeGreaterThan(1000);
  }, 90_000);

  // AC9: alpha is 0 or 255 everywhere on the plate.
  test('no pixel is partly see-through', async () => {
    const { data } = await pixels(page);
    const partial = data.filter((v: number, i: number) => i % 4 === 3 && v !== 0 && v !== 255).length;
    expect(partial).toBe(0);
  });

  // AC4: bind pose, ground hidden, outlines off; 6 angles at the 3 sizes, against the source mesh's own outline.
  const angles = [
    { shot: 'front', turn: 0 },
    { shot: 'front', turn: 90 },
    { shot: 'front', turn: 180 },
    { shot: 'front', turn: 270 },
    { shot: 'angle', turn: 0 },
    { shot: 'above', turn: 0 },
  ];
  for (const size of [110, 165, 220])
    test(`no holes and nothing outside the body at ${size} pixels tall`, async () => {
      const report: string[] = [];
      for (const a of angles) {
        const r = await page.evaluate(
          ({ view }) => {
            const look = (window as any).__look;
            look.show({ ...view, lines: false, ground: false }, 'bind');
            const p = look.pixels();
            return { width: p.width, height: p.height, alpha: Array.from(p.data as Uint8ClampedArray).filter((_, i) => i % 4 === 3), vp: look.camera().viewProjection };
          },
          { view: { ...a, pixels: size } },
        );
        const solid = Uint8Array.from(r.alpha, (v: number) => (v === 255 ? 1 : 0));
        const c = coverage(sourceMask(r.vp, r.width, r.height), solid, r.width, r.height);
        if (process.env.LOOK_LOG) console.log(size, a.shot, a.turn, JSON.stringify(c), solid.reduce((t, v) => t + v, 0));
        if (c.inside < 0.995 || c.edgeGaps > 0 || c.outside > 0 || c.insideCount < 100)
          report.push(`${a.shot} turned ${a.turn}: inside ${(c.inside * 100).toFixed(2)}% of ${c.insideCount}, edge gaps ${c.edgeGaps}, outside ${c.outside}`);
      }
      expect(report).toEqual([]);
    }, 120_000);
});
