import { describe, expect, test } from 'bun:test';
import { quatFromAxisAngle, transformPoint } from '../../src/lib/maths';
import { skinMatrices, type SkeletonData } from '../../src/model/skeleton';

const arm: SkeletonData = {
  bones: [
    { name: 'root', parent: -1, head: [0, 0, 0], tail: [0, 1, 0] },
    { name: 'upper', parent: 0, head: [0, 1, 0], tail: [1, 1, 0] },
    { name: 'lower', parent: 1, head: [1, 1, 0], tail: [2, 1, 0] },
  ],
};

describe('skeleton', () => {
  test('the rest pose moves nothing', () => {
    for (const m of skinMatrices(arm)) expect(transformPoint(m, [2, 1, 0])).toEqual([2, 1, 0]);
  });
  test('a child follows its parent, turning about the parent head', () => {
    const m = skinMatrices(arm, { upper: quatFromAxisAngle([0, 0, 1], Math.PI / 2) });
    const tip = transformPoint(m[2]!, [2, 1, 0]);
    expect(tip[0]).toBeCloseTo(0, 9);
    expect(tip[1]).toBeCloseTo(3, 9);
  });
});
