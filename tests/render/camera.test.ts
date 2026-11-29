import { describe, expect, test } from 'bun:test';
import { frame, HEAD_PIXELS, headAim, lightDirection, lightOnPlate, SHOTS, type Framing } from '../../src/render/camera';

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

// Where a point lands on a plate `plate` art pixels tall, in rows from the top, through a framing (perspective).
function row(f: Framing, plate: number, p: [number, number, number]) {
  const fw = f.target.map((t, i) => t - f.position[i]!);
  const l = Math.hypot(...fw);
  const [fx, fy, fz] = fw.map((v) => v / l) as [number, number, number];
  const right = [-fz, 0, fx].map((v) => v / Math.hypot(fz, fx));
  const up = [-right[2]! * fy, right[2]! * fx - right[0]! * fz, right[0]! * fy];
  const d = p.map((v, i) => v - f.position[i]!);
  const depth = d[0]! * fx + d[1]! * fy + d[2]! * fz;
  const y = d[0]! * up[0]! + d[1]! * up[1]! + d[2]! * up[2]!;
  return plate / 2 - (y / depth / Math.tan((f.fov / 2) * (Math.PI / 180))) * (plate / 2);
}

describe('the close camera (?zoom=head)', () => {
  // A stand-in skeleton: the neck joint at 1.56, crown at 1.8, the head's axis 4 cm forward.
  const sk = {
    bones: [
      { name: 'neck01', parent: -1, head: [0, 1.56, 0.02] as [number, number, number], tail: [0, 1.6, 0.03] as [number, number, number] },
      { name: 'head', parent: 0, head: [0, 1.65, 0.04] as [number, number, number], tail: [0, 1.8, 0.04] as [number, number, number] },
    ],
    height: 1.8,
  };

  test('aims at the head, crown to the neck joint, and stands it HEAD_PIXELS tall, straight on and turned', () => {
    const aim = headAim(sk);
    expect(aim.size).toBeCloseTo(0.24, 9);
    aim.target.forEach((v, i) => expect(v).toBeCloseTo([0, 1.68, 0.04][i]!, 9));
    for (const turn of [0, 35, -90]) {
      const f = frame(SHOTS.front, sk.height, HEAD_PIXELS, 352, 264, turn, 0, aim);
      expect(f.target).toEqual(aim.target);
      const tall = row(f, 264, [0, 1.56, 0.04]) - row(f, 264, [0, 1.8, 0.04]);
      expect(tall, `turned ${turn}`).toBeGreaterThan(HEAD_PIXELS - 2);
      expect(tall, `turned ${turn}`).toBeLessThan(HEAD_PIXELS + 2);
    }
  });
});
