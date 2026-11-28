// The engine spike's five questions, answered by pixels (deleted with src/render/spike/).
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser } from 'playwright';
import { launch, serve, type Served } from './support/app';

let served: Served;
let browser: Browser;
let r: { width: number; height: number; data: number[]; error?: string };

beforeAll(async () => {
  served = serve();
  browser = await launch();
  const page = await browser.newPage();
  await page.goto(served.url + '?spike');
  await page.waitForFunction(() => (window as any).__spike, null, { timeout: 60_000 });
  r = await page.evaluate(() => (window as any).__spike);
}, 90_000);

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

// World (x, y) to the pixel the orthographic camera puts it on: 4 world units across 64 pixels.
const at = (wx: number, wy: number) => {
  const x = Math.floor(((wx + 2) / 4) * r.width), y = Math.floor(((2 - wy) / 4) * r.height);
  return r.data.slice((y * r.width + x) * 4, (y * r.width + x) * 4 + 4).join(',');
};
const colours = () => {
  const set = new Map<string, number>();
  for (let i = 0; i < r.data.length; i += 4) {
    const k = r.data.slice(i, i + 4).join(',');
    set.set(k, (set.get(k) ?? 0) + 1);
  }
  return set;
};
const LIT1 = '17,133,201,255', LIT2 = '201,74,33,255', DARK2 = '100,30,11,255', EMPTY = '0,0,0,0';

describe('engine spike on @pixi/3d 0.1.0', () => {
  test('it drew', () => expect(r.error).toBeUndefined());
  test('1. a bit replaces gl_Position after skinning and reads the bone rows', () => {
    // The splat's own corners all sit at its centre, so only the bit gives it area; joint 1 moves it +0.5 in x.
    expect(at(-0.7, 0.8)).toBe(LIT1);
    expect(at(-1.2, 0.8)).toBe(LIT2);
  });
  test('2. ramp colours arrive unchanged, and 3. ids are read unmixed', () => {
    expect([...colours().keys()].sort()).toEqual([DARK2, EMPTY, LIT1, LIT2].sort());
  });
  test('4. a bit reaches the engine shadow lookup, and 5. the squares cast it', () => {
    // The shadowed ground shows only at the square's corners, past the disc that hides the rest.
    expect(colours().get(DARK2) ?? 0).toBeGreaterThan(4);
    expect(at(0.5, -0.12)).toBe(DARK2);
  });
});
