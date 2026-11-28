// A skeleton in memory: bones with a parent, a rest head and tail. Rest frames carry no rotation, so a pose is a
// rotation per bone in world axes about its head, which keeps poses easy to write and to check.
import { compose, identity, mul, quatMul, rotate, sub, add, type Q, type V3 } from '../lib/maths';

export type Bone = { name: string; parent: number; head: V3; tail: V3 };
export type SkeletonData = { bones: Bone[] };
export type Pose = Record<string, Q>;

/** World matrices of every bone for a pose: each takes a rest-pose point to its posed place. */
export function skinMatrices(sk: SkeletonData, pose: Pose = {}): Float64Array[] {
  const out: Float64Array[] = [];
  const worldRot: Q[] = [];
  const worldHead: V3[] = [];
  sk.bones.forEach((b, i) => {
    const local: Q = pose[b.name] ?? [0, 0, 0, 1];
    if (b.parent < 0) {
      worldRot[i] = local;
      worldHead[i] = b.head;
    } else {
      const p = sk.bones[b.parent]!;
      worldRot[i] = quatMul(worldRot[b.parent]!, local);
      worldHead[i] = add(worldHead[b.parent]!, rotate(worldRot[b.parent]!, sub(b.head, p.head)));
    }
    // posed = worldHead + R * (rest - head)
    out[i] = mul(compose(worldHead[i]!, worldRot[i]!), compose([-b.head[0], -b.head[1], -b.head[2]], [0, 0, 0, 1]));
  });
  return out;
}

export const restMatrices = (sk: SkeletonData) => sk.bones.map(() => identity());
export const boneIndex = (sk: SkeletonData, name: string) => {
  const i = sk.bones.findIndex((b) => b.name === name);
  if (i < 0) throw new Error(`No bone named ${name}.`);
  return i;
};
