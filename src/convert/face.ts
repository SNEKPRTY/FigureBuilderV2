// The painted face (look test 2's spec 5.4, choice 10): the face painting is baked onto the face's splats, each
// taking the material painted under it, and the face is sampled finer so one texel can be one art pixel close up.
//
// The painting is the face seen from the front, laid on the head straight along its forward axis, not through
// the mesh's own UV: MakeHuman's head is cut into several islands there, turned on its side, so a picture
// painted in it could not be drawn by hand from a sheet's front view of the head. Seen from the front, the
// painting's middle row is the eye line, its eyes are centred a quarter and three quarters across, and the
// character file's `face` entry says where those two eyes sit on the head; that sets the painting's size.
import { cross, normalize, sub, type V3 } from '../lib/maths';
import type { Character } from '../model/character';
import type { Source } from './makehuman';
import type { Picture } from './png';

/** Face splats are sampled at the body's spacing over this (spec 5.4). */
export const FINE = 3;
/** The largest painting, texels a side: four times the 100 art pixels a head stands close up is plenty. */
export const MAX_PAINTING = 128;
/** How far toward the front a surface must face to be painted: the painting stops before the cheeks turn away. */
const FRONT = 0.2;
/** Texels round what is painted that are still sampled finely, so a stroke's edge is not drawn in coarse splats. */
const MARGIN = 1;

export type FacePainting = {
  /** Whether a triangle (its corners in the rest pose) lies on the painted face, and so is sampled finely. */
  fine(corners: readonly V3[]): boolean;
  /** The material number painted at a face point with normal `n`, or undefined where the skin shows. */
  at(p: V3, n: V3): number | undefined;
};

/** Head height as B2 measures it: crown to the neck joint, where neck01 starts. */
export function headHeight(source: Source): { neck: number; size: number } {
  const neck = source.skeleton.bones.find((b) => b.name === 'neck01')!.head[1];
  return { neck, size: source.height - neck };
}

/**
 * Reads a character's face painting once. `material` gives a material id's number in the character's ramp table.
 * Undefined for a character with no `face` entry. Throws, with every problem on its own line, on a painting that
 * is missing, too large, half clear anywhere, or has a colour that is not one of the character's own ramps.
 */
export function facePainter(ch: Character, source: Source, painting: Picture | undefined, material: (id: string) => number): FacePainting | undefined {
  if (!ch.face) return undefined;
  if (!painting) throw new Error(`The ${ch.id} has a face entry but no face painting was given.`);
  const { width: w, height: h, data } = painting;
  const fail: string[] = [];
  if (w > MAX_PAINTING || h > MAX_PAINTING) fail.push(`The face painting is ${w} by ${h}; at most ${MAX_PAINTING} by ${MAX_PAINTING} is allowed.`);

  // Each colour of the character's own ramps names one material; a texel's colour says which it paints.
  const owner = new Map<number, string[]>();
  for (const m of ch.materials)
    for (const hex of new Set(m.ramp)) {
      const c = parseInt(hex, 16);
      owner.set(c, [...(owner.get(c) ?? []), m.id]);
    }
  const texels = new Int16Array(w * h).fill(-1);
  // What is painted, as a box in texels: only that is sampled finely, which keeps the face in its budget (spec 5.7).
  const box = { left: w, top: h, right: -1, bottom: -1 };
  const bad = new Map<string, number>();
  const note = (why: string) => bad.set(why, (bad.get(why) ?? 0) + 1);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3]!;
    if (a === 0) continue;
    const c = (data[i * 4]! << 16) | (data[i * 4 + 1]! << 8) | data[i * 4 + 2]!;
    const hex = c.toString(16).padStart(6, '0');
    if (a !== 255) note('has texels that are half clear; each must be fully clear or fully solid');
    const ids = owner.get(c);
    if (!ids) note(`uses ${hex}, which is in none of the ${ch.id}'s ramps`);
    else if (ids.length > 1) note(`uses ${hex}, which is in the ramps of ${ids.join(' and ')}, so it could be either`);
    else texels[i] = material(ids[0]!);
    const [x, y] = [i % w, Math.floor(i / w)];
    Object.assign(box, { left: Math.min(box.left, x), right: Math.max(box.right, x), top: Math.min(box.top, y), bottom: Math.max(box.bottom, y) });
  }
  for (const [why, n] of bad) fail.push(`The face painting ${why} (${n} texel${n === 1 ? '' : 's'}).`);
  if (fail.length) throw new Error(`The ${ch.id}'s face painting has problems:\n${fail.map((f) => `- ${f}`).join('\n')}`);

  const head = headHeight(source);
  const eyeLine = head.neck + ch.face.eyeHeight * head.size;
  const texel = (ch.face.eyeGap * head.size) / (w / 2); // the eyes are w / 2 texels apart
  const axis = source.skeleton.bones.find((b) => b.name === 'head')!.head[2];
  // Where a point falls on the painting, in texels from its top left corner.
  const onPainting = (p: V3): [number, number] => [w / 2 + p[0] / texel, h / 2 - (p[1] - eyeLine) / texel];
  const inFront = (p: V3, n: V3) => n[2] > FRONT && p[2] > axis && p[1] > head.neck;

  return {
    fine(corners) {
      const p = corners.reduce((s, q) => [s[0] + q[0] / 3, s[1] + q[1] / 3, s[2] + q[2] / 3] as V3, [0, 0, 0] as V3);
      const n = normalize(cross(sub(corners[1]!, corners[0]!), sub(corners[2]!, corners[0]!)));
      const [u, v] = onPainting(p);
      return inFront(p, n) && u >= box.left - MARGIN && u < box.right + 1 + MARGIN && v >= box.top - MARGIN && v < box.bottom + 1 + MARGIN;
    },
    at(p, n) {
      if (!inFront(p, n)) return undefined;
      const [u, v] = onPainting(p).map(Math.floor) as [number, number];
      if (u < 0 || u >= w || v < 0 || v >= h) return undefined;
      const t = texels[v * w + u]!;
      return t < 0 ? undefined : t;
    },
  };
}
