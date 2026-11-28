// AC16: 12 approved pictures in tests/golden/look/, compared exactly. The plate alone in the 3 views at the 3
// sizes, and the whole screen at the 3 device sizes, with the camera, pose and light fixed. A missing or
// changed picture fails, and the new one is saved under $JOURNEY_OUT/golden/ for CI to upload: pictures are
// recorded by a CI run in the pinned image and committed from its artifact, never from another machine.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright';
import { launch, open, ready, serve, sizes, type Served, type SizeName } from './support/app';

const golden = join(import.meta.dir, '../golden/look');
const out = join(process.env.JOURNEY_OUT ?? join(process.env.TMPDIR ?? '/tmp', 'journeys'), 'golden');

let served: Served;
let browser: Browser;

// Chromium rasters the page's tiles on several threads, and the edge pixels of the plate's rounded corner can come
// out a shade different from one run to the next (docs/superpowers/flaky/2026-11-28-golden-screen-tablet.md).
// One raster thread, without partial raster, paints the same picture every time.
const STEADY_RASTER = ['--num-raster-threads=1', '--disable-partial-raster'];

beforeAll(async () => {
  served = serve();
  browser = await launch(STEADY_RASTER);
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

/** Decodes two PNGs in the page and counts the pixels that differ. */
const differ = (page: Page, a: Buffer, b: Buffer) =>
  page.evaluate(
    async ([x, y]) => {
      const read = async (b64: string) => {
        const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
        const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext('2d')!;
        g.drawImage(bmp, 0, 0);
        return { w: bmp.width, h: bmp.height, d: g.getImageData(0, 0, bmp.width, bmp.height).data };
      };
      const [p, q] = [await read(x!), await read(y!)];
      if (p.w !== q.w || p.h !== q.h) return -1;
      let n = 0;
      for (let i = 0; i < p.d.length; i += 4)
        if (p.d[i] !== q.d[i] || p.d[i + 1] !== q.d[i + 1] || p.d[i + 2] !== q.d[i + 2] || p.d[i + 3] !== q.d[i + 3]) n++;
      return n;
    },
    [a.toString('base64'), b.toString('base64')],
  );

/** Compares a picture with its approved copy; saves the new one when they differ or there is none. */
async function compare(page: Page, name: string, png: Buffer) {
  const file = join(golden, `${name}.png`);
  const approved = existsSync(file) ? readFileSync(file) : null;
  const off = approved ? await differ(page, approved, png) : null;
  if (off !== 0) {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, `${name}.png`), png);
  }
  expect(approved, `${name}: no approved picture yet; the new one is in ${out}`).not.toBeNull();
  expect(off, `${name}: pixels that differ from the approved picture`).toBe(0);
}

/** The plate's art pixels as a PNG, one pixel each. */
const platePng = async (page: Page) =>
  Buffer.from(
    await page.evaluate(async () => {
      const p = (window as any).__look.pixels();
      const c = new OffscreenCanvas(p.width, p.height);
      c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.width, p.height), 0, 0);
      const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
      let s = '';
      for (const b of bytes) s += String.fromCharCode(b);
      return btoa(s);
    }),
    'base64',
  );

// One test for all 12, so a missing picture does not stop the rest from being recorded (CI runs with --bail).
describe('approved pictures', () => {
  test('the plate in 3 views at 3 sizes, and the whole screen on 3 devices', async () => {
    const failed: string[] = [];
    const note = (e: unknown) => failed.push(String(e).split('\n')[0]!);
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      for (const shot of ['front', 'angle', 'above'])
        for (const pixels of [110, 165, 220]) {
          await page.evaluate((v) => (window as any).__look.show(v, 'stand'), { shot, pixels, light: 7 });
          await compare(page, `plate-${shot}-${pixels}`, await platePng(page)).catch(note);
        }
    } finally {
      await context.close();
    }
    for (const size of Object.keys(sizes) as SizeName[]) {
      const { context, page } = await open(browser, served.url, size);
      try {
        await ready(page);
        // Fonts loaded, then two shown frames, so the page has painted with them.
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        });
        await compare(page, `screen-${size}`, await page.screenshot({ fullPage: true })).catch(note);
      } finally {
        await context.close();
      }
    }
    expect(failed).toEqual([]);
  }, 180_000);
});
