// Unit 8: poses and the camera (AC14, and the sizes and margins of AC15).
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { POSES, SCREEN_POSES } from '../../src/model/poses';
import { launch, open, ready, serve, sizes, type Served, type SizeName } from './support/app';
import { coverage, sourceMask } from './support/mask';

let served: Served;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  served = serve();
  browser = await launch();
  ({ page } = await open(browser, served.url, 'computer'));
  await ready(page);
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

type Shot = { w: number; h: number; solid: number[]; vp: number[] };
const shoot = (p: Page, view: Record<string, unknown>, pose: string): Promise<Shot> =>
  p.evaluate(
    ({ view, pose }) => {
      const look = (window as any).__look;
      look.show({ ...view, ground: false }, pose);
      const px = look.pixels();
      const d = px.data as Uint8ClampedArray;
      const solid: number[] = [];
      for (let i = 3; i < d.length; i += 4) solid.push(d[i] === 255 ? 1 : 0);
      return { w: px.width, h: px.height, solid, vp: look.camera().viewProjection };
    },
    { view, pose },
  );

/** The solid pixels' bounding box: [left, top, right, bottom], inclusive. */
const box = (s: Shot) => {
  let l = s.w, t = s.h, r = -1, b = -1;
  s.solid.forEach((v, i) => {
    if (!v) return;
    const x = i % s.w, y = Math.floor(i / s.w);
    l = Math.min(l, x);
    r = Math.max(r, x);
    t = Math.min(t, y);
    b = Math.max(b, y);
  });
  return [l, t, r, b] as const;
};

describe('poses', () => {
  // AC14: each screen pose changes the silhouette, and passes AC4's checks with (a) at 99%.
  test('each pose has its own silhouette', async () => {
    const shots = await Promise.all(SCREEN_POSES.map((p) => shoot(page, { shot: 'front', lines: false }, p)));
    for (let a = 0; a < shots.length; a++)
      for (let b = a + 1; b < shots.length; b++) {
        const differ = shots[a]!.solid.filter((v, i) => v !== shots[b]!.solid[i]).length;
        expect(differ, `${SCREEN_POSES[a]} against ${SCREEN_POSES[b]}`).toBeGreaterThan(500);
      }
  }, 60_000);

  for (const pose of SCREEN_POSES)
    for (const shot of ['front', 'angle'])
      test(`no holes and nothing outside: ${pose}, ${shot}, 220 tall`, async () => {
        const s = await shoot(page, { shot, pixels: 220, lines: false }, pose);
        const c = coverage(sourceMask(s.vp, s.w, s.h, POSES[pose]), Uint8Array.from(s.solid), s.w, s.h);
        if (process.env.LOOK_LOG) console.log(pose, shot, JSON.stringify(c));
        expect(c.inside).toBeGreaterThanOrEqual(0.99);
        expect(c.edgeGaps).toBe(0);
        expect(c.outside).toBe(0);
      }, 60_000);
});

describe('sizes and framing', () => {
  // AC15: the standing body is 110, 165 or 220 art pixels tall, each within 4.
  for (const pixels of [110, 165, 220])
    test(`the standing body is ${pixels} pixels tall`, async () => {
      const [, t, , b] = box(await shoot(page, { shot: 'front', pixels }, 'stand'));
      expect(Math.abs(b - t + 1 - pixels)).toBeLessThanOrEqual(4);
    });

  // AC15: the whole body is inside the plate with 2 pixels to spare, in every pose, view and size, on 3 screens.
  for (const size of Object.keys(sizes) as SizeName[])
    test(`the body stays inside the plate on a ${size}`, async () => {
      const { context, page: p } = await open(browser, served.url, size);
      try {
        await ready(p);
        const out: string[] = [];
        for (const pose of SCREEN_POSES)
          for (const shot of ['front', 'angle', 'above'])
            for (const pixels of [110, 165, 220]) {
              const s = await shoot(p, { shot, pixels }, pose);
              const [l, t, r, b] = box(s);
              if (r < 0 || l < 2 || t < 2 || r > s.w - 3 || b > s.h - 3) out.push(`${pose} ${shot} ${pixels}: box ${l},${t} to ${r},${b} in ${s.w}x${s.h}`);
            }
        expect(out).toEqual([]);
      } finally {
        await context.close();
      }
    }, 120_000);
});
