// Loads a body the build wrote (public/look/), the way the app ships it: look test 1's, or a character's bare
// body named with ?body=<id>, drawn in that character's own ramps.
import { MATERIALS, type Material } from '../model/ramps';
import type { SkeletonData } from '../model/skeleton';
import { decodeSplats } from '../model/splats';

const DEFAULT = 'body';
const ID = /^[a-z][a-z0-9-]*$/;

/** The body the address asks for with ?body=, or look test 1's. */
export function bodyName(search = location.search): string {
  return new URLSearchParams(search).get('body') ?? DEFAULT;
}

export async function loadBody(name = bodyName(), base = '/look/') {
  // A name that is not an id is a file that does not exist, never a path to follow.
  if (!ID.test(name)) throw new Error('no-file');
  const own = name !== DEFAULT;
  const [s, k, m] = await Promise.all([
    fetch(`${base}${name}.splats`),
    fetch(`${base}${name}.skeleton.json`),
    own ? fetch(`${base}${name}.materials.json`) : undefined,
  ]);
  if (!s.ok || !k.ok || (m && !m.ok)) throw new Error('no-file');
  const splats = decodeSplats(new Uint8Array(await s.arrayBuffer()));
  const skeleton = (await k.json()) as SkeletonData & { height: number; spacing: number };
  const materials = m ? ((await m.json()) as Material[]) : MATERIALS;
  return { splats, skeleton, materials };
}
