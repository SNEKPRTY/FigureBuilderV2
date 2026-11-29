// MakeHuman shape targets: sparse vertex offsets, one "index dx dy dz" line each, added with a weight.
import type { V3 } from '../lib/maths';

export type Target = { index: Uint32Array; delta: Float32Array };

export function readTarget(text: string): Target {
  const idx: number[] = [], d: number[] = [];
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const [i, x, y, z] = t.split(/\s+/);
    idx.push(+i!);
    d.push(+x!, +y!, +z!);
  }
  return { index: Uint32Array.from(idx), delta: Float32Array.from(d) };
}

export function applyTargets(positions: V3[], targets: { target: Target; weight: number }[]): V3[] {
  const out = positions.map((p): V3 => [p[0], p[1], p[2]]);
  for (const { target, weight } of targets)
    for (let k = 0; k < target.index.length; k++) {
      const p = out[target.index[k]!]!;
      p[0] += target.delta[k * 3]! * weight;
      p[1] += target.delta[k * 3 + 1]! * weight;
      p[2] += target.delta[k * 3 + 2]! * weight;
    }
  return out;
}
