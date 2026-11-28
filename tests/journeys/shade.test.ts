// Unit 6: the vote and shade passes, read back from the plate (AC7, AC10, AC11).
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { MATERIALS, partId } from '../../src/model/ramps';
import { launch, open, ready, serve, type Served } from './support/app';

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

type Plate = { w: number; h: number; d: number[] };

/** Draws a view in a pose and reads the plate back. */
const plate = (view: Record<string, unknown>, pose = 'stand'): Promise<Plate> =>
  page.evaluate(
    ({ view, pose }) => {
      const look = (window as any).__look;
      look.show(view, pose);
      const p = look.pixels();
      return { w: p.width, h: p.height, d: Array.from(p.data as Uint8ClampedArray) };
    },
    { view, pose },
  );

describe('vote and shade', () => {
  // AC7: every opaque pixel is a ramp colour, in every pose and view, at the 8 light stops, outlines on and off.
  test('only ramp colours, everywhere', async () => {
    const ramp = MATERIALS.flatMap((m) => m.ramp.map((h) => parseInt(h, 16)));
    const off = await page.evaluate(
      ({ ramp }) => {
        const look = (window as any).__look;
        const allowed = new Set(ramp);
        const bad: string[] = [];
        for (const pose of ['stand', 'arms', 'crouch', 'guard'])
          for (const shot of ['front', 'angle', 'above'])
            for (let light = 0; light < 8; light++)
              for (const lines of [true, false]) {
                look.show({ shot, light, lines }, pose);
                const d = look.pixels().data as Uint8ClampedArray;
                const odd = new Set<string>();
                for (let i = 0; i < d.length; i += 4)
                  if (d[i + 3] && !allowed.has((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!)) odd.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
                if (odd.size) bad.push(`${pose} ${shot} light ${light} lines ${lines}: ${[...odd].slice(0, 4).join(' ')}`);
              }
        return bad;
      },
      { ramp },
    );
    expect(off).toEqual([]);
  }, 180_000);

  // AC10: the debug step view gives each pixel's ramp step; light in front lights more of the body than light behind.
  test('banded light follows the key light', async () => {
    const lit = async (light: number) => {
      const p = await plate({ light, debug: 'step', ground: false });
      const steps = new Map<number, number>();
      let litPixels = 0;
      for (let i = 0; i < p.d.length; i += 4)
        if (p.d[i + 3]) {
          steps.set(p.d[i]!, (steps.get(p.d[i]!) ?? 0) + 1);
          if (p.d[i]! >= 2) litPixels++;
        }
      return { litPixels, steps };
    };
    const front = await lit(0), behind = await lit(4);
    expect(front.steps.size, 'several steps in use').toBeGreaterThan(2);
    expect(front.litPixels).toBeGreaterThan(behind.litPixels * 1.5);
  }, 60_000);

  // AC11: pose guard, front view, light upper left (stop 7). Windows are offsets from the plate's centre,
  // set from that pose: the band the raised arm throws across the chest, and the legs' shadow on the ground.
  test('the raised arm casts a shadow on the chest, and the body on the ground', async () => {
    const view = { shot: 'front', light: 7, debug: 'step', lines: false };
    const on = await plate({ ...view, shadow: true }, 'guard');
    const off = await plate({ ...view, shadow: false }, 'guard');
    const ids = await plate({ ...view, debug: 'ids' }, 'guard');
    const drops = (x0: number, x1: number, y0: number, y1: number, part: number) => {
      let n = 0, darker = 0, lighter = 0;
      const cx = on.w / 2;
      for (let y = y0; y <= y1; y++)
        for (let x = cx + x0; x <= cx + x1; x++) {
          const i = (y * on.w + x) * 4;
          if (!on.d[i + 3] || ids.d[i + 1] !== part) continue;
          n++;
          if (off.d[i]! - on.d[i]! >= 1) darker++;
          if (on.d[i]! > off.d[i]!) lighter++;
        }
      return { n, darker, lighter };
    };
    const chest = drops(-16, -6, 59, 63, partId('torso'));
    expect(chest.n).toBeGreaterThan(40);
    expect(chest.darker / chest.n).toBeGreaterThan(0.9);
    expect(chest.lighter).toBe(0);
    const ground = drops(4, 64, 232, 240, partId('ground'));
    expect(ground.darker).toBeGreaterThan(30);
    expect(ground.lighter).toBe(0);
  }, 60_000);
});
