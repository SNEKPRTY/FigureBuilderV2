// Unit 7: clean and outline, read back from the plate (AC12, AC13).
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

const hex = (d: number[], i: number) => ((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!).toString(16).padStart(6, '0');

describe('clean and outline', () => {
  // AC12: the debug outline view marks line pixels; each is its own material's darkest step, or one step
  // darker than the step it has with lines off.
  for (const pose of ['stand', 'guard'])
    for (const light of [1, 3, 5, 7])
      test(`outlines are ramp coloured: ${pose}, light ${light}`, async () => {
        const view = { light, ground: false };
        const mask = await plate({ ...view, debug: 'outline' }, pose);
        const base = await plate({ ...view, lines: false, debug: 'step' }, pose);
        const colour = await plate(view, pose);
        let lines = 0;
        const bad: string[] = [];
        for (let i = 0; i < mask.d.length; i += 4) {
          if (!mask.d[i + 3] || mask.d[i]! < 128) continue;
          lines++;
          const ramp = MATERIALS.find((m) => m.id === mask.d[i + 2])!.ramp;
          const allowed = [ramp[0], ramp[Math.max(0, base.d[i]! - 1)]];
          if (!allowed.includes(hex(colour.d, i))) bad.push(`${(i / 4) % mask.w},${Math.floor(i / 4 / mask.w)} ${hex(colour.d, i)}`);
        }
        expect(lines).toBeGreaterThan(100);
        expect(bad.slice(0, 5)).toEqual([]);
      }, 60_000);

  // AC13: pose guard, front, light upper left (stop 7). Windows are offsets from the plate's centre, set from
  // that pose: the torso's lit edge, its shadowed edge, and the torso round the forearm that crosses it.
  test('outlines are selective', async () => {
    const view = { shot: 'front', light: 7, ground: false };
    const mask = await plate({ ...view, debug: 'outline' }, 'guard');
    const ids = await plate({ ...view, debug: 'ids' }, 'guard');
    const count = (x0: number, x1: number, y0: number, y1: number, part?: number) => {
      let n = 0;
      const cx = mask.w / 2;
      for (let y = y0; y <= y1; y++)
        for (let x = cx + x0; x <= cx + x1; x++) {
          const i = (y * mask.w + x) * 4;
          if (mask.d[i + 3] && mask.d[i]! >= 128 && (part === undefined || ids.d[i + 1] === part)) n++;
        }
      return n;
    };
    const lit = count(-31, -16, 66, 92, partId('torso'));
    const shadowed = count(14, 30, 66, 92, partId('torso'));
    const overlap = count(-10, 20, 87, 101, partId('torso'));
    if (process.env.LOOK_LOG) console.log({ lit, shadowed, overlap });
    expect(lit).toBeLessThan(shadowed);
    expect(overlap).toBeGreaterThanOrEqual(20);
  }, 60_000);
});
