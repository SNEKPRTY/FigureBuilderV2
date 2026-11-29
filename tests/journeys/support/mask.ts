// The body's outline as the camera sees it, rasterised in the test from the reshaped source mesh, so the
// renderer's picture can be checked against something it did not draw (AC4). Look test 1's body unless given
// another source, such as a character's (look test 2's B6).
import { readSource, type Source } from '../../../src/convert/body';
import { add, scale, transformPoint, type V3 } from '../../../src/lib/maths';
import { skinMatrices, type Pose } from '../../../src/model/skeleton';

let cached: Source | undefined;
const source = () => (cached ??= readSource());

/** The source mesh's vertices skinned to a pose with all of MakeHuman's weights, as the splats' weights try to match. */
function posed(pose: Pose, src: Source): V3[] {
  const { positions, weights, skeleton } = src;
  const m = skinMatrices(skeleton, pose);
  return positions.map((p, v) => {
    const ws = weights[v]!;
    const total = ws.reduce((t, [, w]) => t + w, 0);
    if (!total) return p;
    return ws.reduce((acc, [b, w]) => add(acc, scale(transformPoint(m[b]!, p), w / total)), [0, 0, 0] as V3);
  });
}

/** 1 where a pixel's centre falls inside a body triangle seen through `vp` (column-major), top row first. */
export function sourceMask(vp: number[], width: number, height: number, pose: Pose = {}, src: Source = source()): Uint8Array {
  const { tris } = src;
  const positions = posed(pose, src);
  const sx = new Float64Array(positions.length), sy = new Float64Array(positions.length);
  positions.forEach(([x, y, z], i) => {
    const w = vp[3]! * x + vp[7]! * y + vp[11]! * z + vp[15]!;
    sx[i] = (((vp[0]! * x + vp[4]! * y + vp[8]! * z + vp[12]!) / w + 1) / 2) * width;
    sy[i] = ((1 - (vp[1]! * x + vp[5]! * y + vp[9]! * z + vp[13]!) / w) / 2) * height;
  });
  const mask = new Uint8Array(width * height);
  for (const [a, b, c] of tris) {
    const ax = sx[a]!, ay = sy[a]!, bx = sx[b]!, by = sy[b]!, cx = sx[c]!, cy = sy[c]!;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area === 0) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const e0 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area;
        const e1 = ((cx - bx) * (py - by) - (cy - by) * (px - bx)) / area;
        const e2 = ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) / area;
        if (e0 >= 0 && e1 >= 0 && e2 >= 0) mask[y * width + x] = 1;
      }
  }
  return mask;
}

/** Whether any pixel within one art pixel (the 3 x 3 block) of (x, y) is set. */
const near = (m: ArrayLike<number>, w: number, h: number, x: number, y: number) => {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const u = x + dx, v = y + dy;
      if (u >= 0 && v >= 0 && u < w && v < h && m[v * w + u]) return true;
    }
  return false;
};

export type Coverage = { inside: number; edgeGaps: number; outside: number; insideCount: number };

/** AC4's three numbers: share of the shrunk mask that is solid, edge pixels with no solid pixel near, solid pixels far outside. */
export function coverage(mask: Uint8Array, solid: Uint8Array, w: number, h: number): Coverage {
  const empty = mask.map((v) => 1 - v);
  let insideCount = 0, insideSolid = 0, edgeGaps = 0, outside = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (mask[i]) {
        const onEdge = near(empty, w, h, x, y) || x === 0 || y === 0 || x === w - 1 || y === h - 1;
        if (!onEdge) {
          insideCount++;
          if (solid[i]) insideSolid++;
        } else if (!near(solid, w, h, x, y)) edgeGaps++;
      } else if (solid[i] && !near(mask, w, h, x, y)) outside++;
    }
  return { inside: insideCount ? insideSolid / insideCount : 0, edgeGaps, outside, insideCount };
}
