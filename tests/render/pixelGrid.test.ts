import { describe, expect, test } from 'bun:test';
import { gridFor } from '../../src/render/pixelGrid';

describe('the pixel grid (spec 5.6)', () => {
  test('a whole number of device pixels per art pixel, and a plate 240 to 352 wide', () => {
    for (const dpr of [1, 2, 2.625])
      for (const [w, h] of [[360, 400], [768, 600], [1440, 700], [250, 270]]) {
        const g = gridFor(Math.round(w * dpr), Math.round(h * dpr), dpr);
        expect(Number.isInteger(g.m) && g.m >= 1).toBe(true);
        expect(g.width).toBeGreaterThanOrEqual(240);
        expect(g.width).toBeLessThanOrEqual(352);
        // The canvas's device size is the backing store times m, exactly.
        expect(Math.round(g.cssWidth * dpr)).toBe(g.width * g.m);
        expect(Math.round(g.cssHeight * dpr)).toBe(264 * g.m);
        // Centred, on whole device pixels.
        expect(Number.isInteger(Math.round(g.left * dpr * 1e6) / 1e6)).toBe(true);
        expect(Number.isInteger(Math.round(g.top * dpr * 1e6) / 1e6)).toBe(true);
      }
  });

  test('m and the width follow the box', () => {
    expect(gridFor(1000, 800, 1)).toMatchObject({ m: 3, width: 333 });
    expect(gridFor(2000, 800, 2)).toMatchObject({ m: 3, width: 352 });
    expect(gridFor(240, 264, 1)).toMatchObject({ m: 1, width: 240 });
  });
});
