// A set of splats in memory, and the look test's splat file (a build output, not the saved character format).
import { Reader, Writer } from '../lib/binary';
import { rotate, type Q, type V3 } from '../lib/maths';

export type SplatSet = {
  count: number;
  centre: Float32Array; // 3 per splat, rest pose, metres
  rotation: Float32Array; // 4 per splat, unit quaternion; the disc's normal is rotation applied to +Z
  scale: Float32Array; // 3 per splat: the disc's two radii and its thickness
  joints: Uint8Array; // 4 per splat, bone indices
  weights: Uint8Array; // 4 per splat, summing to 255
  uv: Float32Array; // 2 per splat, the source mesh's UV
  material: Uint8Array; // 1 per splat, a material id (src/model/ramps.ts)
  part: Uint8Array; // 1 per splat, a part id
};

export const emptySplats = (count: number): SplatSet => ({
  count,
  centre: new Float32Array(count * 3),
  rotation: new Float32Array(count * 4),
  scale: new Float32Array(count * 3),
  joints: new Uint8Array(count * 4),
  weights: new Uint8Array(count * 4),
  uv: new Float32Array(count * 2),
  material: new Uint8Array(count),
  part: new Uint8Array(count),
});

export const normalOf = (s: SplatSet, i: number): V3 => rotate(Array.from(s.rotation.subarray(i * 4, i * 4 + 4)) as Q, [0, 0, 1]);

const MAGIC = 0x50534246; // "FBSP"
const VERSION = 1;

/** Quantised: rotation and UV to 16 bits, scale to 16 bits of the largest radius; centres stay 32-bit floats. */
export function encodeSplats(s: SplatSet): Uint8Array {
  let maxScale = 0;
  for (const v of s.scale) maxScale = Math.max(maxScale, v);
  const rot = Int16Array.from(s.rotation, (v) => Math.round(v * 32767));
  const sc = Uint16Array.from(s.scale, (v) => Math.round((v / maxScale) * 65535));
  const uv = Uint16Array.from(s.uv, (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535));
  return new Writer()
    .u32(MAGIC).u32(VERSION).u32(s.count).f32(maxScale)
    .array(s.centre).array(rot).array(sc).array(s.joints).array(s.weights).array(uv).array(s.material).array(s.part)
    .finish();
}

export function decodeSplats(bytes: Uint8Array): SplatSet {
  const r = new Reader(bytes);
  if (r.u32() !== MAGIC) throw new Error('This is not a splat file.');
  if (r.u32() !== VERSION) throw new Error('This splat file is from another version.');
  const count = r.u32();
  const maxScale = r.f32();
  const centre = r.f32s(count * 3);
  const rotation = Float32Array.from(r.i16s(count * 4), (v) => v / 32767);
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const l = Math.hypot(rotation[o]!, rotation[o + 1]!, rotation[o + 2]!, rotation[o + 3]!);
    for (let k = 0; k < 4; k++) rotation[o + k]! /= l;
  }
  const scale = Float32Array.from(r.u16s(count * 3), (v) => (v / 65535) * maxScale);
  const joints = r.u8s(count * 4), weights = r.u8s(count * 4);
  const uv = Float32Array.from(r.u16s(count * 2), (v) => v / 65535);
  const material = r.u8s(count), part = r.u8s(count);
  return { count, centre, rotation, scale, joints, weights, uv, material, part };
}
