// The vote and shade passes, read back from the plate (AC7, AC10, AC11), and the anime style's bands (L1).
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { roles, stepNames } from '../../src/model/bands';
import { MATERIALS, partId } from '../../src/model/ramps';
import { launch, open, ready, serve, type Served } from './support/app';

let served: Served;
let browser: Browser;
let page: Page;
let anime: Page;

beforeAll(async () => {
  served = serve();
  browser = await launch();
  ({ page } = await open(browser, served.url, 'computer'));
  await ready(page);
  ({ page: anime } = await open(browser, served.url + '?style=anime', 'computer'));
  await ready(anime);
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

// L1, under ?style=anime on look test 1's body. The debug outline view gives each pixel's line flag (red), ramp
// step (green) and material (blue), so the bands are read as steps, never guessed from colours.
type Read = { line: boolean; step: number; mat: number };
const readAnime = (view: Record<string, unknown>, pose = 'stand'): Promise<Read[]> =>
  anime.evaluate(
    ({ view, pose }) => {
      const look = (window as any).__look;
      look.show({ ...view, debug: 'outline' }, pose);
      const d = look.pixels().data as Uint8ClampedArray;
      const out: { line: boolean; step: number; mat: number }[] = [];
      for (let i = 0; i < d.length; i += 4) out.push(d[i + 3] ? { line: d[i]! > 127, step: d[i + 1]!, mat: d[i + 2]! } : { line: false, step: -1, mat: 0 });
      return out;
    },
    { view, pose },
  );

const ROLES = new Map(MATERIALS.map((m) => [m.id, roles(stepNames(m.ramp.length))]));

describe('the anime style (L1)', () => {
  test('?style=anime picks it, and no param keeps five', async () => {
    expect(await anime.evaluate(() => (window as any).__look.view().style)).toBe('anime');
    expect(await page.evaluate(() => (window as any).__look.view().style)).toBe('five');
  });

  // Every material shows only its shadow, middle and base steps, and its line step only in outlines.
  test('only shadow, middle and base, and line only in outlines', async () => {
    const bad = await anime.evaluate(
      ({ roles }) => {
        const look = (window as any).__look;
        const byMat = new Map(roles);
        const out: string[] = [];
        for (const pose of ['stand', 'arms', 'crouch', 'guard'])
          for (const shot of ['front', 'angle', 'above'])
            for (let light = 0; light < 8; light++)
              for (const lines of [true, false]) {
                look.show({ shot, light, lines, debug: 'outline' }, pose);
                const d = look.pixels().data as Uint8ClampedArray;
                const odd = new Set<string>();
                for (let i = 0; i < d.length; i += 4) {
                  if (!d[i + 3]) continue;
                  const line = d[i]! > 127, step = d[i + 1]!, mat = d[i + 2]!;
                  const r = byMat.get(mat);
                  if (!r) { odd.add(`material ${mat}`); continue; }
                  const band = step === r.shadow || step === r.middle || step === r.base;
                  if (!band && !(line && step === r.line)) odd.add(`material ${mat} step ${step}${line ? ' (line)' : ''}`);
                }
                if (odd.size) out.push(`${pose} ${shot} light ${light} lines ${lines}: ${[...odd].slice(0, 4).join(', ')}`);
              }
        return out;
      },
      { roles: [...ROLES] },
    );
    expect(bad).toEqual([]);
  }, 180_000);

  // The thin middle: 1% to 15% of each smooth material's pixels in the standing front shot. The ground is a flat
  // disc with one normal, so it is one band all over, like the flat-faceted parts L1 leaves out.
  test('the middle step is thin: 1% to 15% of skin and of shorts', async () => {
    const px = await readAnime({ shot: 'front', light: 7 });
    for (const name of ['skin', 'shorts']) {
      const m = MATERIALS.find((x) => x.name === name)!;
      const mine = px.filter((p) => p.mat === m.id);
      const middle = mine.filter((p) => p.step === ROLES.get(m.id)!.middle && !p.line).length;
      expect(mine.length, `${name} pixels`).toBeGreaterThanOrEqual(200);
      const share = middle / mine.length;
      expect(share, `${name} middle share`).toBeGreaterThanOrEqual(0.01);
      expect(share, `${name} middle share`).toBeLessThanOrEqual(0.15);
    }
  }, 60_000);

  // Cast shadows drop base and middle to shadow, never below: shadow on against off, lines off.
  test('a cast shadow drops base and middle to shadow, never below', async () => {
    const view = { shot: 'front', light: 7, lines: false };
    let dropped = 0;
    const bad: string[] = [];
    for (const pose of ['stand', 'guard']) {
      const on = await readAnime({ ...view, shadow: true }, pose);
      const off = await readAnime({ ...view, shadow: false }, pose);
      on.forEach((p, i) => {
        const q = off[i]!;
        if (p.step < 0 || p.step === q.step) return;
        const r = ROLES.get(p.mat)!;
        if (p.step !== r.shadow || (q.step !== r.middle && q.step !== r.base)) bad.push(`${pose} pixel ${i}: ${q.step} to ${p.step}`);
        else dropped++;
      });
    }
    expect(bad.slice(0, 8)).toEqual([]);
    expect(dropped, 'pixels in cast shadow').toBeGreaterThan(100);
  }, 60_000);

  // AC10's two-direction check, kept: light in front lights more of the body than light behind.
  test('banded light follows the key light', async () => {
    const lit = async (light: number) =>
      (await readAnime({ light, ground: false })).filter((p) => p.step >= 0 && !p.line && p.step !== ROLES.get(p.mat)!.shadow).length;
    expect(await lit(0)).toBeGreaterThan((await lit(4)) * 1.5);
  }, 60_000);
});
