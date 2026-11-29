import { describe, expect, test } from 'bun:test';
import { frame, lightDirection, lightOnPlate, SHOTS } from '../../src/render/camera';

describe('the key light on the plate', () => {
  test('stop 7 is upper left from the front, and turns with the body', () => {
    const front = frame(SHOTS.front, 2, 220, 352, 264);
    const [x, y] = lightOnPlate(front, lightDirection(7));
    expect(x).toBeLessThan(-0.4);
    expect(y).toBeGreaterThan(0.4);
    expect(Math.hypot(x, y)).toBeCloseTo(1, 6);
    // Turned half way round, the same light is on the viewer's right.
    const back = frame(SHOTS.front, 2, 220, 352, 264, 180);
    expect(lightOnPlate(back, lightDirection(7))[0]).toBeGreaterThan(0.4);
  });
});
