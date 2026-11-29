// Parts from shapes (look test 2's spec 5.4): each part's shapes become meshes, sampled at the body's spacing,
// with weights from the nearest body surface. Its build is its own unit; until then a part makes no splats.
import type { Character } from '../model/character';
import { emptySplats, type SplatSet } from '../model/splats';
import type { Source } from './makehuman';

/**
 * Every part's splats, in file order, for a body sampled at `spacing`. `material` gives a material id's number
 * in the character's ramp table.
 */
export function partSplats(_ch: Character, _source: Source, _spacing: number, _material: (id: string) => number): SplatSet {
  return emptySplats(0);
}
