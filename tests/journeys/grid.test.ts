import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser } from 'playwright';
import { launch, open, ready, serve, sizes, type Served, type SizeName } from './support/app';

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

// AC6: the canvas is art resolution, scaled by a whole number of device pixels, at every size and pixel ratio.
describe('one art-pixel grid', () => {
  for (const size of Object.keys(sizes) as SizeName[])
    for (const dpr of [1, 2, 2.625])
      test(`${size} at pixel ratio ${dpr}`, async () => {
        const { context, page } = await open(browser, served.url, size, dpr);
        try {
          await ready(page);
          // The canvas's size in device pixels, from its CSS box: headless Chromium reports the device box at the
          // machine's real pixel ratio, not the emulated one, so the CSS box times the ratio is what a phone shows.
          const r = await page.evaluate(() => {
            const c = document.querySelector('canvas')!;
            const b = c.getBoundingClientRect();
            const p = (window as any).__look.pixels();
            return { w: c.width, h: c.height, dw: b.width * devicePixelRatio, dh: b.height * devicePixelRatio, x: b.x * devicePixelRatio, y: b.y * devicePixelRatio, art: [p.width, p.height] };
          });
          expect(r.h).toBe(264);
          expect(r.w).toBeGreaterThanOrEqual(240);
          expect(r.w).toBeLessThanOrEqual(352);
          expect(r.art).toEqual([r.w, r.h]);
          const m = Math.round(r.dh / r.h);
          expect(m).toBeGreaterThanOrEqual(1);
          // Layout keeps 1/64 of a CSS pixel, so allow a twentieth of a device pixel.
          for (const [got, want] of [[r.dw, r.w * m], [r.dh, r.h * m], [r.x, Math.round(r.x)], [r.y, Math.round(r.y)]])
            expect(Math.abs(got! - want!)).toBeLessThan(0.05);
          // The canvas shows the art pixels as drawn, one to one.
          const same = await page.evaluate(() => {
            const c = document.querySelector('canvas')!;
            const copy = document.createElement('canvas');
            copy.width = c.width;
            copy.height = c.height;
            const g = copy.getContext('2d')!;
            g.drawImage(c, 0, 0);
            const shown = g.getImageData(0, 0, c.width, c.height).data;
            const art = (window as any).__look.pixels().data as Uint8ClampedArray;
            let off = 0;
            for (let i = 0; i < art.length; i += 4)
              if (art[i + 3] !== shown[i + 3] || (art[i + 3] && (art[i] !== shown[i] || art[i + 1] !== shown[i + 1] || art[i + 2] !== shown[i + 2]))) off++;
            return off;
          });
          expect(same, 'pixels on the canvas that differ from the art').toBe(0);
        } finally {
          await context.close();
        }
      }, 60_000);
});
