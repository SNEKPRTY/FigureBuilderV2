// The look test's poses: a turn per bone, in world axes at rest, about the bone's head (src/model/skeleton.ts).
// Front is +Z, the body's left is +X. Kept in the model layer so the converter fits its weights to them too.
import { quatFromAxisAngle, quatMul, type Q, type V3 } from '../lib/maths';
import type { Pose } from './skeleton';

const turn = (axis: V3, deg: number): Q => quatFromAxisAngle(axis, (deg * Math.PI) / 180);
const X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0], Z: V3 = [0, 0, 1];

export const POSES = {
  stand: {
    'upperarm01.L': turn(Z, -28), 'upperarm01.R': turn(Z, 28),
    'lowerarm01.L': turn(X, 25), 'lowerarm01.R': turn(X, 25),
  },
  arms: {
    'upperarm01.L': turn(Z, 42), 'upperarm01.R': turn(Z, -42),
    'lowerarm01.L': turn(Y, 35), 'lowerarm01.R': turn(Y, -35),
  },
  crouch: {
    spine03: turn(X, 18), spine01: turn(X, 8), neck01: turn(X, -18),
    'upperleg01.L': quatMul(turn(Z, 12), turn(X, -75)), 'upperleg01.R': quatMul(turn(Z, -12), turn(X, -75)),
    'lowerleg01.L': turn(X, 115), 'lowerleg01.R': turn(X, 115),
    'foot.L': turn(X, -40), 'foot.R': turn(X, -40),
    'upperarm01.L': turn(Z, -20), 'upperarm01.R': turn(Z, 20),
  },
  // For the sheet renders only (?pose=apose), never on the screen: MakeHuman's own rest pose is the A-pose a sheet
  // draws (brief 5.4), arms about 45 degrees down and straight, so the pose turns no bone.
  apose: {},
  // For tests only (?pose=guard): the right arm raised toward the upper left and forward, so it shades the chest; the left forearm across the torso, a hand's width in front of it.
  guard: {
    'upperarm01.R': quatMul(turn(X, 45), turn(Z, -140)),
    'upperarm01.L': quatMul(turn(X, -15), quatMul(turn(Y, -30), turn(Z, -30))), 'lowerarm01.L': turn(Y, -75),
  },
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;
export const SCREEN_POSES: PoseName[] = ['stand', 'arms', 'crouch'];
