// Converts MakeHuman's base mesh into splats and a skeleton: look test 1's body (its spec 5.2), and a character's
// bare body reshaped by its character file (look test 2's spec 5.4).
import { gunzipSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { add, cross, normalize, quatFromZ, scale, sub, type V3 } from '../lib/maths';
import { seeded } from '../lib/random';
import { numberedMaterials, SKIN, type Character, type Known, type Proportions } from '../model/character';
import { partId, type PartName } from '../model/ramps';
import type { SkeletonData } from '../model/skeleton';
import { emptySplats, normalOf, type SplatSet } from '../model/splats';
import { facePainter, FINE } from './face';
import { boneOrder, place, readObj, vertexWeights, type RigJson, type Source, type WeightsJson } from './makehuman';
import { partSplats } from './parts';
import type { Picture } from './png';
import { KOF_PROPORTIONS } from './proportions/kof';
import { sampleTriangles, type Sample } from './sampler';
import { applyTargets, readTarget } from './targets';
import { blendInfluences, fitWeights, trainingPoses } from './weights';

export const SEED = 20261128;
/** Art pixels tall at the largest size the screen offers; spacing is set so one splat covers 0.8 of a pixel there. */
export const TALLEST = 220;
export const SPLATS_PER_PIXEL = 0.8;
export const GROUND_MAX = 4000;
export const MATERIAL = { skin: 1, shorts: 2, ground: 3 } as const;
/** Metres a character of height 1 stands, crown to sole: the man, whose file says 1 (spec 5.2). */
export const REFERENCE_HEIGHT = 1.8;

export type { Source };
/** How a body is reshaped: shape targets, and for a character, bone scales and a height relative to the man. */
export type Shape = Pick<Proportions, 'targets' | 'boneScale'> & { height?: number };

const assets = join(import.meta.dir, '../../assets/makehuman');

/** What a character file may use: the rig's bones, and every vendored target, each weighed from 0 to 1. */
export function known(dir = assets): Known {
  const rig: RigJson = JSON.parse(readFileSync(join(dir, 'rig.default.json'), 'utf8'));
  const files = readdirSync(join(dir, 'targets')).filter((f) => f.endsWith('.target.gz')).sort();
  return { bones: boneOrder(rig), targets: new Map(files.map((f) => [f, [0, 1] as const])) };
}

/** The reshaped source mesh and its skeleton, in the units the splats use; look test 1's shape unless told. */
export function readSource(dir = assets, shape: Shape = { targets: [...KOF_PROPORTIONS] }): Source {
  const obj = readObj(readFileSync(join(dir, 'base.obj'), 'utf8'));
  const rig: RigJson = JSON.parse(readFileSync(join(dir, 'rig.default.json'), 'utf8'));
  const w: WeightsJson = JSON.parse(readFileSync(join(dir, 'weights.default.json'), 'utf8'));
  const targets = shape.targets.map(({ file, weight }) => ({
    target: readTarget(gunzipSync(readFileSync(join(dir, 'targets', file))).toString('utf8')),
    weight,
  }));
  const shaped = applyTargets(obj.positions, targets);
  // Bones are placed from the moved joint cubes, so the skeleton follows the reshape.
  const order = boneOrder(rig);
  // Copies: a bone end placed on one vertex would otherwise be that vertex, and move twice in a bone scale.
  const ends = order.map((name) => ({ head: [...place(rig[name]!.head, shaped, obj.groups)] as V3, tail: [...place(rig[name]!.tail, shaped, obj.groups)] as V3 }));
  const weights = vertexWeights(w, order, shaped.length);
  if (shape.boneScale) scaleBones(shaped, ends, order, rig, weights, shape.boneScale);

  const bodyVerts = obj.groups.get('body')!;
  let minY = Infinity, maxY = -Infinity;
  for (const i of bodyVerts) {
    minY = Math.min(minY, shaped[i]![1]);
    maxY = Math.max(maxY, shaped[i]![1]);
  }
  // Decimetres to metres, feet on the ground; a character is then scaled to its height.
  const k = shape.height === undefined ? 0.1 : (shape.height * REFERENCE_HEIGHT) / (maxY - minY);
  const toWorld = (p: V3): V3 => [p[0] * k, (p[1] - minY) * k, p[2] * k];
  const positions = shaped.map(toWorld);

  const tris: [number, number, number][] = [], triUv: [number, number][][] = [];
  for (const f of obj.body)
    for (let k = 1; k + 1 < f.v.length; k++) {
      tris.push([f.v[0]!, f.v[k]!, f.v[k + 1]!]);
      triUv.push([0, k, k + 1].map((c) => obj.uvs[f.vt[c]!] ?? [0, 0]));
    }
  const normals: V3[] = positions.map(() => [0, 0, 0]);
  for (const [a, b, c] of tris) {
    const n = cross(sub(positions[b]!, positions[a]!), sub(positions[c]!, positions[a]!)); // area-weighted
    for (const i of [a, b, c]) normals[i] = add(normals[i]!, n);
  }
  return {
    positions,
    normals: normals.map(normalize),
    tris,
    triUv,
    weights,
    skeleton: {
      bones: order.map((name, i) => ({
        name,
        parent: rig[name]!.parent ? order.indexOf(rig[name]!.parent) : -1,
        head: toWorld(ends[i]!.head),
        tail: toWorld(ends[i]!.tail),
      })),
    },
    height: (maxY - minY) * k,
  };
}

/**
 * Scales bones in the rest pose (spec 5.4), parents first: each vertex moves about the bone's head by the share
 * of its weight on that bone and the bones below it, so a scaled hand stays joined to the wrist.
 */
function scaleBones(shaped: V3[], ends: { head: V3; tail: V3 }[], order: string[], rig: RigJson, weights: [number, number][][], scales: Record<string, V3>) {
  const parent = order.map((name) => order.indexOf(rig[name]!.parent));
  for (const [b, name] of order.entries()) {
    const s = scales[name];
    if (!s) continue;
    const below = new Set([b]);
    for (let i = b + 1; i < order.length; i++) if (below.has(parent[i]!)) below.add(i);
    const pivot: V3 = [...ends[b]!.head];
    const move = (p: V3, f: number) => {
      for (let a = 0; a < 3; a++) p[a] = p[a]! + f * (p[a]! - pivot[a]!) * (s[a]! - 1);
    };
    shaped.forEach((p, v) => {
      let on = 0, all = 0;
      for (const [bone, wt] of weights[v]!) {
        all += wt;
        if (below.has(bone)) on += wt;
      }
      if (on) move(p, on / all);
    });
    for (const i of below) {
      move(ends[i]!.head, 1);
      move(ends[i]!.tail, 1);
    }
  }
}

const partRules: [RegExp, PartName][] = [
  [/^(head|neck|jaw|eye|tongue|levator|oculi|orbicularis|oris|risorius|temporalis|special)/, 'head'],
  [/^(upperarm|lowerarm)\d*\.L/, 'arm.L'], [/^(upperarm|lowerarm)\d*\.R/, 'arm.R'],
  [/^(wrist|metacarpal|finger)[\d-]*\.L/, 'hand.L'], [/^(wrist|metacarpal|finger)[\d-]*\.R/, 'hand.R'],
  [/^(upperleg|lowerleg)\d*\.L/, 'leg.L'], [/^(upperleg|lowerleg)\d*\.R/, 'leg.R'],
  [/^(foot|toe)[\d-]*\.L/, 'foot.L'], [/^(foot|toe)[\d-]*\.R/, 'foot.R'],
  [/^(spine|pelvis|root|breast|clavicle|shoulder)/, 'torso'],
];

/** A bone's part, from its own name or the nearest named ancestor. */
export function partOfBone(sk: SkeletonData, bone: number): number {
  for (let b = bone; b >= 0; b = sk.bones[b]!.parent) {
    const rule = partRules.find(([re]) => re.test(sk.bones[b]!.name));
    if (rule) return partId(rule[1]);
  }
  return partId('torso');
}

export type Body = { splats: SplatSet; skeleton: SkeletonData & { height: number; spacing: number }; samples: Sample[]; source: Source };

/**
 * What each body splat is drawn in, and the ground's material: look test 1 paints shorts on by height. `fine`
 * names the triangles sampled at a finer spacing (a painted face); with none, every triangle takes the body's.
 */
export type Paint = { material: (part: number, p: V3, source: Source) => number; ground: number; fine?: (tri: number) => boolean };

const SHORTS: Paint = {
  material(part, p, { skeleton, height }) {
    const top = skeleton.bones.find((b) => b.name === 'spine05')!.head[1] + height * 0.01;
    const bottom = skeleton.bones.find((b) => b.name === 'upperleg01.L')!.head[1] - height * 0.13;
    const onTrunk = part === partId('torso') || part === partId('leg.L') || part === partId('leg.R');
    return onTrunk && p[1] < top && p[1] > bottom ? MATERIAL.shorts : MATERIAL.skin; // not the hands
  },
  ground: MATERIAL.ground,
};

export function buildBody(source = readSource(), paint: Paint = SHORTS): Body {
  const { positions, normals, tris, triUv, weights, skeleton, height } = source;
  const h = (height / TALLEST) * SPLATS_PER_PIXEL;
  const rnd = seeded(SEED);
  const fine = paint.fine;
  const spacing = fine ? (tri: number) => (fine(tri) ? h / FINE : h) : () => h;
  const samples = sampleTriangles(tris.map((t) => t.map((i) => positions[i]!) as [V3, V3, V3]), fine ? spacing : h, rnd);

  // The ground: a disc of surfels under the feet, its own part, on the root bone.
  const groundR = height * 0.42;
  const gh = Math.sqrt((Math.PI * groundR * groundR) / (GROUND_MAX - 200));
  const ground: V3[] = [];
  for (let x = -groundR; x <= groundR; x += gh)
    for (let z = -groundR; z <= groundR; z += gh)
      if (x * x + z * z <= groundR * groundR) ground.push([x + (rnd() - 0.5) * gh * 0.3, -0.001, z + (rnd() - 0.5) * gh * 0.3]);

  const s = emptySplats(samples.length + ground.length);
  const root = skeleton.bones.findIndex((b) => b.name === 'root');
  const poses = trainingPoses(skeleton);

  samples.forEach(({ tri, b }, i) => {
    const t = tris[tri]!;
    const p = t.reduce((acc, v, c) => add(acc, scale(positions[v]!, b[c]!)), [0, 0, 0] as V3);
    const n = normalize(t.reduce((acc, v, c) => add(acc, scale(normals[v]!, b[c]!)), [0, 0, 0] as V3));
    const uv = triUv[tri]!.reduce((acc, q, c) => [acc[0] + q[0] * b[c]!, acc[1] + q[1] * b[c]!], [0, 0]);
    const wts = fitWeights(p, blendInfluences(t.map((v) => weights[v]!), b), poses);
    s.centre.set(p, i * 3);
    s.rotation.set(quatFromZ(n), i * 4);
    const hs = spacing(tri);
    s.scale.set([0.66 * hs, 0.66 * hs, 0.3 * hs], i * 3); // spec 5.2 step 4
    s.joints.set(wts.joints, i * 4);
    s.weights.set(wts.weights, i * 4);
    s.uv.set(uv, i * 2);
    s.part[i] = partOfBone(skeleton, wts.joints[0]!);
    s.material[i] = paint.material(s.part[i]!, p, source);
  });
  ground.forEach((p, k) => {
    const i = samples.length + k;
    s.centre.set(p, i * 3);
    s.rotation.set(quatFromZ([0, 1, 0]), i * 4);
    s.scale.set([0.55 * gh, 0.55 * gh, 0.2 * gh], i * 3);
    s.joints.set([root, 0, 0, 0], i * 4);
    s.weights.set([255, 0, 0, 0], i * 4);
    s.material[i] = paint.ground;
    s.part[i] = partId('ground');
  });
  return { splats: s, skeleton: { ...skeleton, height, spacing: h }, samples, source };
}

/**
 * A character's body from its file: the base mesh reshaped by its proportions, all in its skin, with its face
 * painting (`painting`, read from the character's folder) baked on the head, sampled finely there, and its
 * parts' splats after the body's (empty until their unit fills them).
 */
export function buildCharacter(ch: Character, dir = assets, painting?: Picture): Body {
  const source = readSource(dir, ch.proportions);
  const numbered = numberedMaterials(ch);
  const number = (id: string) => ch.materials.findIndex((m) => m.id === id) + 1;
  const skin = number(SKIN);
  const face = facePainter(ch, source, painting, number);
  const fine = face && ((tri: number) => face.fine(source.tris[tri]!.map((v) => source.positions[v]!)));
  const body = buildBody(source, { material: () => skin, ground: numbered.at(-1)!.id, fine });
  const s = body.splats;
  // Only the finely sampled splats take paint: a coarse one is three times as wide and would blot it.
  if (face)
    body.samples.forEach(({ tri }, i) => {
      if (s.part[i] === partId('head') && fine!(tri)) s.material[i] = face.at(Array.from(s.centre.subarray(i * 3, i * 3 + 3)) as V3, normalOf(s, i)) ?? skin;
    });
  const parts = partSplats(ch, source, body.skeleton.spacing, number);
  return { ...body, splats: joinSplats(s, parts) };
}

/** Two splat sets as one, the first's splats first. */
function joinSplats(a: SplatSet, b: SplatSet): SplatSet {
  if (!b.count) return a;
  const s = emptySplats(a.count + b.count);
  for (const key of ['centre', 'rotation', 'scale', 'joints', 'weights', 'uv', 'material', 'part'] as const) {
    (s[key] as Float32Array | Uint8Array).set(a[key] as never);
    (s[key] as Float32Array | Uint8Array).set(b[key] as never, a[key].length);
  }
  return s;
}

/** Heads tall, crown to sole over crown to the neck joint (where neck01 starts), on the reshaped mesh (B2). */
export function headsTall(source: Source): number {
  const neck = source.skeleton.bones.find((b) => b.name === 'neck01')!.head[1];
  return source.height / (source.height - neck);
}
