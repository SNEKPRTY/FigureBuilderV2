// Scatters points over triangles at spacing h with a seeded generator, after the method in cobanov's MIT
// converter: a jittered lattice inside each triangle, kept with the probability its area asks for.
import type { V3 } from '../lib/maths';
import { cross, length, sub } from '../lib/maths';

export type Sample = { tri: number; b: V3 }; // a triangle and barycentric weights

/** `h` is one spacing for every triangle, or each triangle's own, such as the face's finer one. */
export function sampleTriangles(tris: [V3, V3, V3][], h: number | ((tri: number) => number), rnd: () => number): Sample[] {
  const out: Sample[] = [];
  tris.forEach(([a, b, c], tri) => {
    const spacing = typeof h === 'number' ? h : h(tri);
    const cell = spacing * spacing; // one sample per h² of surface
    const area = length(cross(sub(b, a), sub(c, a))) / 2;
    const want = area / cell;
    // n² sub-triangles of the triangle's own lattice; each keeps a sample with probability want / n².
    const n = Math.max(1, Math.ceil(Math.sqrt(want)));
    const keep = want / (n * n);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n - i; j++)
        for (const up of j < n - i - 1 ? [false, true] : [false]) {
          if (rnd() >= keep) continue;
          // A point inside sub-triangle (i, j, up), jittered within it.
          let r1 = rnd(), r2 = rnd();
          if (r1 + r2 > 1) {
            r1 = 1 - r1;
            r2 = 1 - r2;
          }
          const u = up ? (i + 1 - r1) / n : (i + r1) / n;
          const v = up ? (j + 1 - r2) / n : (j + r2) / n;
          out.push({ tri, b: [1 - u - v, u, v] });
        }
  });
  return out;
}
