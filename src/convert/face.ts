// The painted face (look test 2's spec 5.4): a face splat takes its material from the face painting at its mesh
// UV. Its build is its own unit; until then every face splat stays skin.
import type { Character } from '../model/character';

/**
 * Reads a character's face painting once and returns the material number under a mesh UV, or undefined where
 * the painting leaves the skin. `material` gives a material id's number in the character's ramp table.
 */
export function facePainter(_ch: Character, _material: (id: string) => number): (uv: [number, number]) => number | undefined {
  return () => undefined;
}
