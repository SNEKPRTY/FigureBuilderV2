// Converts MakeHuman's base mesh into the look test's splats and skeleton (spec 5.2).
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { add, cross, normalize, quatFromZ, scale, sub, type V3 } from '../lib/maths';
import { seeded } from '../lib/random';
import { partId, type PartName } from '../model/ramps';
import type { SkeletonData } from '../model/skeleton';
import { emptySplats, type SplatSet } from '../model/splats';
import { boneOrder, place, readObj, vertexWeights, type RigJson, type WeightsJson } from './makehuman';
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

export type Source = {
  positions: V3[]; // reshaped, metres, Y up, feet at 0
  normals: V3[];
  tris: [number, number, number][];
  triUv: [number, number][][];
  weights: [number, number][][]; // per vertex, all of MakeHuman's influences
  skeleton: SkeletonData;
  height: number;
};

const assets = join(import.meta.dir, '../../assets/makehuman');

/** The reshaped source mesh and its skeleton, in the units the splats use. */
export function readSource(dir = assets): Source {
  const obj = readObj(readFileSync(join(dir, 'base.obj'), 'utf8'));
  const rig: RigJson = JSON.parse(readFileSync(join(dir, 'rig.default.json'), 'utf8'));
  const w: WeightsJson = JSON.parse(readFileSync(join(dir, 'weights.default.json'), 'utf8'));
  const targets = KOF_PROPORTIONS.map(({ file, weight }) => ({
    target: readTarget(gunzipSync(readFileSync(join(dir, 'targets', file))).toString('utf8')),
    weight,
  }));
  const shaped = applyTargets(obj.positions, targets);
  // Bones are placed from the moved joint cubes, so the skeleton follows the reshape.
  const order = boneOrder(rig);
  const ends = order.map((name) => ({ head: place(rig[name]!.head, shaped, obj.groups), tail: place(rig[name]!.tail, shaped, obj.groups) }));

  const bodyVerts = obj.groups.get('body')!;
  let minY = Infinity, maxY = -Infinity;
  for (const i of bodyVerts) {
    minY = Math.min(minY, shaped[i]![1]);
    maxY = Math.max(maxY, shaped[i]![1]);
  }
  // Decimetres to metres, feet on the ground.
  const toWorld = (p: V3): V3 => [p[0] * 0.1, (p[1] - minY) * 0.1, p[2] * 0.1];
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
    weights: vertexWeights(w, order, positions.length),
    skeleton: {
      bones: order.map((name, i) => ({
        name,
        parent: rig[name]!.parent ? order.indexOf(rig[name]!.parent) : -1,
        head: toWorld(ends[i]!.head),
        tail: toWorld(ends[i]!.tail),
      })),
    },
    height: (maxY - minY) * 0.1,
  };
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

export function buildBody(source = readSource()): Body {
  const { positions, normals, tris, triUv, weights, skeleton, height } = source;
  const h = (height / TALLEST) * SPLATS_PER_PIXEL;
  const rnd = seeded(SEED);
  const samples = sampleTriangles(tris.map((t) => t.map((i) => positions[i]!) as [V3, V3, V3]), h, rnd);

  // The ground: a disc of surfels under the feet, its own part, on the root bone.
  const groundR = height * 0.42;
  const gh = Math.sqrt((Math.PI * groundR * groundR) / (GROUND_MAX - 200));
  const ground: V3[] = [];
  for (let x = -groundR; x <= groundR; x += gh)
    for (let z = -groundR; z <= groundR; z += gh)
      if (x * x + z * z <= groundR * groundR) ground.push([x + (rnd() - 0.5) * gh * 0.3, -0.001, z + (rnd() - 0.5) * gh * 0.3]);

  const s = emptySplats(samples.length + ground.length);
  const shortsTop = skeleton.bones.find((b) => b.name === 'spine05')!.head[1] + height * 0.01;
  const shortsBottom = skeleton.bones.find((b) => b.name === 'upperleg01.L')!.head[1] - height * 0.13;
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
    s.scale.set([0.66 * h, 0.66 * h, 0.3 * h], i * 3); // spec 5.2 step 4
    s.joints.set(wts.joints, i * 4);
    s.weights.set(wts.weights, i * 4);
    s.uv.set(uv, i * 2);
    s.part[i] = partOfBone(skeleton, wts.joints[0]!);
    const onTrunk = s.part[i] === partId('torso') || s.part[i] === partId('leg.L') || s.part[i] === partId('leg.R');
    s.material[i] = onTrunk && p[1] < shortsTop && p[1] > shortsBottom ? MATERIAL.shorts : MATERIAL.skin; // not the hands
  });
  ground.forEach((p, k) => {
    const i = samples.length + k;
    s.centre.set(p, i * 3);
    s.rotation.set(quatFromZ([0, 1, 0]), i * 4);
    s.scale.set([0.55 * gh, 0.55 * gh, 0.2 * gh], i * 3);
    s.joints.set([root, 0, 0, 0], i * 4);
    s.weights.set([255, 0, 0, 0], i * 4);
    s.material[i] = MATERIAL.ground;
    s.part[i] = partId('ground');
  });
  return { splats: s, skeleton: { ...skeleton, height, spacing: h }, samples, source };
}
