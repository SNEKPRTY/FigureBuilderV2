// Builds the engine geometry for a splat set: four vertices per splat, a small square on the surface.
// The square is what the engine's own passes see (shadow casting); the splat bit redraws it as an ellipse.
import { Box, Geometry3D, Vector3 } from '@pixi/3d';
import { Buffer, BufferUsage } from 'pixi.js';
import type { SplatSet } from '../model/splats';

/** A splat is a solid disc cut at 1.5 of its scale, as cobanov's source draws it (spec 2.2, step 2). */
export const CUT = 1.5;

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

function rotateQ(q: ArrayLike<number>, o: number, v: [number, number, number]): [number, number, number] {
  const x = q[o]!, y = q[o + 1]!, z = q[o + 2]!, w = q[o + 3]!;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}

export type SplatGeometry = { geometry: Geometry3D; vertices: number; bytes: number };

export function splatGeometry(s: SplatSet): SplatGeometry {
  const n = s.count * 4;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3);
  const centre = new Float32Array(n * 3), axisU = new Float32Array(n * 3), axisV = new Float32Array(n * 3);
  const joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4), ids = new Uint8Array(n * 4);
  const index = n < 65536 ? new Uint16Array(s.count * 6) : new Uint32Array(s.count * 6);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < s.count; i++) {
    const c: [number, number, number] = [s.centre[i * 3]!, s.centre[i * 3 + 1]!, s.centre[i * 3 + 2]!];
    const u = rotateQ(s.rotation, i * 4, [s.scale[i * 3]! * CUT, 0, 0]);
    const v = rotateQ(s.rotation, i * 4, [0, s.scale[i * 3 + 1]! * CUT, 0]);
    const nrm = rotateQ(s.rotation, i * 4, [0, 0, 1]);
    for (let k = 0; k < 4; k++) {
      const o = i * 4 + k, [a, b] = CORNERS[k]!;
      for (let d = 0; d < 3; d++) {
        const p = c[d]! + a * u[d]! + b * v[d]!;
        position[o * 3 + d] = p;
        lo[d] = Math.min(lo[d]!, p);
        hi[d] = Math.max(hi[d]!, p);
      }
      normal.set(nrm, o * 3);
      centre.set(c, o * 3);
      axisU.set(u, o * 3);
      axisV.set(v, o * 3);
      joints.set(s.joints.subarray(i * 4, i * 4 + 4), o * 4);
      for (let j = 0; j < 4; j++) weights[o * 4 + j] = s.weights[i * 4 + j]! / 255;
      ids.set([s.material[i]!, s.part[i]!, a > 0 ? 255 : 0, b > 0 ? 255 : 0], o * 4);
    }
    index.set([0, 1, 2, 0, 2, 3].map((x) => x + i * 4), i * 6);
  }
  const vb = (data: Float32Array | Uint8Array, format: string, stride: number) => ({
    buffer: new Buffer({ data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST }),
    format,
    stride,
    offset: 0,
  });
  const attributes = {
    aPosition: vb(position, 'float32x3', 12),
    aNormal: vb(normal, 'float32x3', 12),
    aJoints: vb(joints, 'uint8x4', 4),
    aWeights: vb(weights, 'float32x4', 16),
    aCentre: vb(centre, 'float32x3', 12),
    aAxisU: vb(axisU, 'float32x3', 12),
    aAxisV: vb(axisV, 'float32x3', 12),
    aIds: vb(ids, 'unorm8x4', 4),
  };
  const bytes = Object.values(attributes).reduce((t, a) => t + a.buffer.data.byteLength, 0) + index.byteLength;
  const geometry = new Geometry3D({
    attributes,
    indices: index,
    bounds3D: new Box(new Vector3(lo[0], lo[1], lo[2]), new Vector3(hi[0], hi[1], hi[2])),
  } as never);
  return { geometry, vertices: n, bytes };
}
