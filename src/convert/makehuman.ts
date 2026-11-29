// Reads MakeHuman's CC0 data files (vendored in assets/makehuman/): the base mesh, its default rig and weights.
import type { V3 } from '../lib/maths';
import type { SkeletonData } from '../model/skeleton';

/** The reshaped source mesh and its skeleton, the converter's input for one body. */
export type Source = {
  positions: V3[]; // reshaped, metres, Y up, feet at 0
  normals: V3[];
  tris: [number, number, number][];
  triUv: [number, number][][];
  weights: [number, number][][]; // per vertex, all of MakeHuman's influences
  skeleton: SkeletonData;
  height: number;
};

export type Obj = {
  positions: V3[]; // every vertex, in the file's units (decimetres, Y up)
  uvs: [number, number][];
  groups: Map<string, Set<number>>; // vertex indices each group's faces use
  body: { v: number[]; vt: number[] }[]; // the `body` group's faces, as written (triangles and quads)
};

export function readObj(text: string): Obj {
  const positions: V3[] = [], uvs: [number, number][] = [], groups = new Map<string, Set<number>>(), body: Obj['body'] = [];
  let group = '';
  for (const line of text.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') positions.push([+p[1]!, +p[2]!, +p[3]!]);
    else if (p[0] === 'vt') uvs.push([+p[1]!, +p[2]!]);
    else if (p[0] === 'g') group = p[1] ?? '';
    else if (p[0] === 'f') {
      const v: number[] = [], vt: number[] = [];
      for (const c of p.slice(1)) {
        const [a, b] = c.split('/');
        v.push(+a! - 1);
        vt.push(b ? +b - 1 : -1);
      }
      let set = groups.get(group);
      if (!set) groups.set(group, (set = new Set()));
      for (const i of v) set.add(i);
      if (group === 'body') body.push({ v, vt });
    }
  }
  return { positions, uvs, groups, body };
}

type Place = { strategy: 'CUBE'; cube_name: string } | { strategy: 'VERTEX'; vertex_index: number } | { strategy: 'MEAN'; vertex_indices: number[] };
export type RigJson = Record<string, { parent: string; head: Place; tail: Place }>;

/** Where a rig places a bone end: the centre of a joint cube, one vertex, or the mean of some vertices. */
export function place(p: Place, positions: V3[], groups: Obj['groups']): V3 {
  const mean = (ids: Iterable<number>): V3 => {
    const s: V3 = [0, 0, 0];
    let n = 0;
    for (const i of ids) {
      const q = positions[i]!;
      s[0] += q[0];
      s[1] += q[1];
      s[2] += q[2];
      n++;
    }
    if (!n) throw new Error('A bone end has no vertices to sit on.');
    return [s[0] / n, s[1] / n, s[2] / n];
  };
  if (p.strategy === 'CUBE') {
    const g = groups.get(p.cube_name);
    if (!g) throw new Error(`No joint cube ${p.cube_name}.`);
    return mean(g);
  }
  if (p.strategy === 'VERTEX') return positions[p.vertex_index]!;
  return mean(p.vertex_indices);
}

/** Bone names in an order where every parent comes before its children; ties by name, so it never varies. */
export function boneOrder(rig: RigJson): string[] {
  const out: string[] = [], seen = new Set<string>();
  const visit = (name: string) => {
    if (seen.has(name)) return;
    const parent = rig[name]!.parent;
    if (parent) visit(parent);
    seen.add(name);
    out.push(name);
  };
  for (const name of Object.keys(rig).sort()) visit(name);
  return out;
}

export type WeightsJson = { weights: Record<string, [number, number][]> };

/** Each vertex's bone weights, as [bone index, weight], from the rig's per-bone lists. */
export function vertexWeights(w: WeightsJson, order: string[], vertexCount: number): [number, number][][] {
  const out: [number, number][][] = Array.from({ length: vertexCount }, () => []);
  order.forEach((name, bone) => {
    for (const [v, weight] of w.weights[name] ?? []) if (weight > 0) out[v]!.push([bone, weight]);
  });
  return out;
}
