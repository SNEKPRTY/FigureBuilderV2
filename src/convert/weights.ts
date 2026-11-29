// Fits four bone weights per splat. MakeHuman gives a vertex up to 8 influences; the engine skins with 4.
// Keeping the strongest 4 and renormalising moves shoulder splats over 1% of body height in a raised-arm
// pose, so the 4 are chosen and weighted to best match full skinning over a fixed set of training poses.
import { add, quatFromAxisAngle, scale, transformPoint, type V3 } from '../lib/maths';
import { seeded } from '../lib/random';
import { POSES, type PoseName } from '../model/poses';
import { skinMatrices, type Pose, type SkeletonData } from '../model/skeleton';

// A fixed list, so a pose added for another use (the A-pose for the sheet renders) leaves every built file as it was.
const TRAINED: PoseName[] = ['stand', 'arms', 'crouch', 'guard'];

/** The screen's own poses, plus seeded ones with every bone turned up to 50 degrees about a random axis. */
export function trainingPoses(sk: SkeletonData, count = 8, seed = 99): Float64Array[][] {
  const rnd = seeded(seed);
  return Array.from({ length: count }, () => {
    const pose: Pose = {};
    for (const b of sk.bones) {
      const axis: V3 = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
      pose[b.name] = quatFromAxisAngle(axis, ((rnd() - 0.5) * 100 * Math.PI) / 180);
    }
    return skinMatrices(sk, pose);
  }).concat(TRAINED.map((p) => skinMatrices(sk, POSES[p])));
}

/** Solves the small least-squares problem with weights summing to 1, then drops negatives and solves again. */
function fit(columns: number[][], target: number[]): number[] | null {
  let active = columns.map((_, i) => i);
  for (let round = 0; round < 4 && active.length; round++) {
    const k = active.length;
    // Substitute w_last = 1 - sum(others): minimise |B x - (t - c_last)| with B_j = c_j - c_last.
    const last = columns[active[k - 1]!]!;
    const B = active.slice(0, -1).map((j) => columns[j]!.map((v, r) => v - last[r]!));
    const t = target.map((v, r) => v - last[r]!);
    const n = B.length;
    const A = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => B[a]!.reduce((s, v, r) => s + v * B[b]![r]!, 0)));
    const y = B.map((col) => col.reduce((s, v, r) => s + v * t[r]!, 0));
    for (let i = 0; i < n; i++) A[i]![i]! += 1e-9;
    const x = solve(A, y);
    if (!x) return null;
    const w = [...x, 1 - x.reduce((s, v) => s + v, 0)];
    if (w.every((v) => v >= 0)) {
      const out = columns.map(() => 0);
      active.forEach((j, i) => (out[j] = w[i]!));
      return out;
    }
    active = active.filter((_, i) => w[i]! > 0);
  }
  return null;
}

function solve(A: number[][], y: number[]): number[] | null {
  const n = y.length, M = A.map((row, i) => [...row, y[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[p]![c]!)) p = r;
    if (Math.abs(M[p]![c]!) < 1e-14) return null;
    [M[c], M[p]] = [M[p]!, M[c]!];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  return M.map((row, i) => row[n]! / row[i]!);
}

/** Four joints and byte weights summing to 255 for a point with the given full influences. */
export function fitWeights(p: V3, influences: [number, number][], poses: Float64Array[][]): { joints: number[]; weights: number[] } {
  const ranked = [...influences].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  let best = ranked.slice(0, 4).map(([j, w]) => ({ j, w }));
  if (ranked.length > 4) {
    const total = ranked.reduce((s, [, w]) => s + w, 0);
    const target = poses.flatMap((m) => ranked.reduce((acc, [b, w]) => add(acc, scale(transformPoint(m[b]!, p), w / total)), [0, 0, 0] as V3));
    const candidates = ranked.slice(0, Math.min(7, ranked.length)).map(([j]) => j);
    const columnOf = (j: number) => poses.flatMap((m) => transformPoint(m[j]!, p));
    let bestErr = Infinity;
    for (let a = 0; a < candidates.length; a++)
      for (let b = a + 1; b < candidates.length; b++)
        for (let c = b + 1; c < candidates.length; c++)
          for (let d = c + 1; d < candidates.length; d++) {
            const js = [candidates[a]!, candidates[b]!, candidates[c]!, candidates[d]!];
            const cols = js.map(columnOf);
            const w = fit(cols, target);
            if (!w) continue;
            let err = 0;
            for (let r = 0; r < target.length; r++) err += (cols.reduce((s, col, i) => s + col[r]! * w[i]!, 0) - target[r]!) ** 2;
            if (err < bestErr) {
              bestErr = err;
              best = js.map((j, i) => ({ j, w: w[i]! }));
            }
          }
  }
  best = best.filter((x) => x.w > 0).sort((x, y) => y.w - x.w || x.j - y.j);
  const total = best.reduce((s, x) => s + x.w, 0) || 1;
  const weights = best.map((x) => Math.floor((x.w / total) * 255));
  weights[0] = (weights[0] ?? 0) + 255 - weights.reduce((s, x) => s + x, 0);
  const joints = best.map((x) => x.j);
  while (joints.length < 4) {
    joints.push(0);
    weights.push(0);
  }
  return { joints, weights };
}

export const blendInfluences = (corners: [number, number][][], b: V3): [number, number][] => {
  const sum = new Map<number, number>();
  corners.forEach((list, c) => {
    for (const [bone, w] of list) sum.set(bone, (sum.get(bone) ?? 0) + w * b[c]!);
  });
  return [...sum.entries()];
};
